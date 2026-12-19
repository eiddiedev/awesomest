import { createHash } from 'node:crypto'
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { NodeIO } from '@gltf-transform/core'
import {
  EXTMeshoptCompression,
  EXTTextureWebP,
  KHRMaterialsSpecular,
  KHRMeshQuantization,
} from '@gltf-transform/extensions'
import { dedup, meshopt, prune, quantize, textureCompress, weld } from '@gltf-transform/functions'
import { MeshoptEncoder } from 'meshoptimizer'
import sharp from 'sharp'

const ROOT = resolve(import.meta.dirname, '..')
const SRC_DIR = join(ROOT, 'assets-src')
const OUT_DIR = join(ROOT, 'public', 'assets')
const MANIFEST_PATH = join(OUT_DIR, 'manifest.json')

const PBR_MATERIALS = [
  'oak',
  'walnut',
  'stone',
  'marble',
  'metal',
  'fabric',
  'leather',
  'plaster',
] as const

const MODEL_KEYS = ['chair', 'sofa', 'plant', 'table', 'whale'] as const
const MAX_TOTAL_BYTES = 15 * 1024 * 1024

interface TexturePreset {
  maxSize: number
  quality: number
  effort: number
}

const TEXTURE_PRESETS: Record<'color' | 'normal' | 'rough', TexturePreset> = {
  color: { maxSize: 1024, quality: 82, effort: 5 },
  normal: { maxSize: 1024, quality: 90, effort: 5 },
  rough: { maxSize: 1024, quality: 82, effort: 5 },
}

interface AssetEntry {
  path: string
  bytes: number
  sha256: string
}

interface AssetManifest {
  version: number
  generatedAt: string
  totalBytes: number
  environment: AssetEntry
  materials: Record<string, { color: AssetEntry; normal: AssetEntry; rough: AssetEntry }>
  models: Record<string, AssetEntry>
}

function formatMB(bytes: number): string {
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`
}

function hashFile(filePath: string): AssetEntry {
  const data = readFileSync(filePath)
  const sha256 = createHash('sha256').update(data).digest('hex').slice(0, 12)
  const rel = filePath.slice(OUT_DIR.length + 1).replaceAll('\\', '/')
  return { path: `assets/${rel}`, bytes: statSync(filePath).size, sha256 }
}

function copyAsset(srcRelative: string, outRelative: string): AssetEntry {
  const src = join(SRC_DIR, srcRelative)
  const out = join(OUT_DIR, outRelative)
  mkdirSync(dirname(out), { recursive: true })
  copyFileSync(src, out)
  return hashFile(out)
}

async function compressTextureToWebP(
  srcRelative: string,
  outRelative: string,
  preset: TexturePreset,
): Promise<AssetEntry> {
  const src = join(SRC_DIR, srcRelative)
  const out = join(OUT_DIR, outRelative)
  mkdirSync(dirname(out), { recursive: true })
  await sharp(src)
    .resize(preset.maxSize, preset.maxSize, { fit: 'inside', withoutEnlargement: true })
    .webp({ quality: preset.quality, effort: preset.effort })
    .toFile(out)
  return hashFile(out)
}

async function main() {
  const ifMissing = process.argv.includes('--if-missing')
  if (ifMissing && existsSync(MANIFEST_PATH)) {
    return
  }
  if (!existsSync(SRC_DIR)) {
    throw new Error(`Missing source asset directory: ${SRC_DIR}`)
  }

  // Clean generated subdirectories to avoid leaving stale files (e.g., legacy .jpg textures).
  rmSync(join(OUT_DIR, 'textures'), { recursive: true, force: true })
  rmSync(join(OUT_DIR, 'models'), { recursive: true, force: true })
  mkdirSync(join(OUT_DIR, 'textures'), { recursive: true })
  mkdirSync(join(OUT_DIR, 'models'), { recursive: true })

  await MeshoptEncoder.ready
  const io = new NodeIO()
    .registerExtensions([
      EXTMeshoptCompression,
      EXTTextureWebP,
      KHRMeshQuantization,
      KHRMaterialsSpecular,
    ])
    .registerDependencies({ 'meshopt.encoder': MeshoptEncoder })

  const materials: AssetManifest['materials'] = {}
  const models: AssetManifest['models'] = {}
  let texturesBytes = 0
  let modelsBytes = 0

  for (const key of PBR_MATERIALS) {
    const [color, normal, rough] = await Promise.all([
      compressTextureToWebP(
        `${key}-color.jpg`,
        `textures/${key}-color.webp`,
        TEXTURE_PRESETS.color,
      ),
      compressTextureToWebP(
        `${key}-normal.jpg`,
        `textures/${key}-normal.webp`,
        TEXTURE_PRESETS.normal,
      ),
      compressTextureToWebP(
        `${key}-rough.jpg`,
        `textures/${key}-rough.webp`,
        TEXTURE_PRESETS.rough,
      ),
    ])
    materials[key] = { color, normal, rough }
    texturesBytes += color.bytes + normal.bytes + rough.bytes
  }

  const environment = copyAsset('room.hdr', 'env/room.hdr')
  const envBytes = environment.bytes

  if (existsSync(join(SRC_DIR, 'credits.json'))) {
    copyAsset('credits.json', 'credits.json')
  }

  for (const key of MODEL_KEYS) {
    const srcGltf = join(SRC_DIR, key, 'model.gltf')
    const outGlb = join(OUT_DIR, 'models', `${key}.glb`)
    const document = await io.read(srcGltf)
    await document.transform(
      weld(),
      dedup(),
      prune(),
      textureCompress({
        encoder: sharp,
        targetFormat: 'webp',
        resize: [1024, 1024],
        quality: 82,
        effort: 5,
      }),
      quantize(),
      meshopt({ encoder: MeshoptEncoder, level: 'medium' }),
    )
    await io.write(outGlb, document)
    const entry = hashFile(outGlb)
    models[key] = entry
    modelsBytes += entry.bytes
  }

  const totalBytes = texturesBytes + modelsBytes + envBytes

  if (totalBytes > MAX_TOTAL_BYTES) {
    throw new Error(
      `Compiled assets exceed budget: ${formatMB(totalBytes)} > ${formatMB(MAX_TOTAL_BYTES)}`,
    )
  }

  const manifest: AssetManifest = {
    version: 2,
    generatedAt: new Date().toISOString(),
    totalBytes,
    environment,
    materials,
    models,
  }
  writeFileSync(MANIFEST_PATH, `${JSON.stringify(manifest, null, 2)}\n`)
  console.log(
    [
      `[assets] Built ${MODEL_KEYS.length} GLB models + ${PBR_MATERIALS.length} PBR sets`,
      `textures: ${formatMB(texturesBytes)}`,
      `models: ${formatMB(modelsBytes)}`,
      `env: ${formatMB(envBytes)}`,
      `total: ${formatMB(totalBytes)} / ${formatMB(MAX_TOTAL_BYTES)}`,
    ].join(' | '),
  )
}

await main()
