import { createHash } from 'node:crypto'
import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { NodeIO } from '@gltf-transform/core'
import { dedup, prune, weld } from '@gltf-transform/functions'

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
const MAX_TOTAL_BYTES = 35 * 1024 * 1024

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

async function main() {
  const ifMissing = process.argv.includes('--if-missing')
  if (ifMissing && existsSync(MANIFEST_PATH)) {
    return
  }
  if (!existsSync(SRC_DIR)) {
    throw new Error(`Missing source asset directory: ${SRC_DIR}`)
  }

  mkdirSync(OUT_DIR, { recursive: true })

  const io = new NodeIO()
  const materials: AssetManifest['materials'] = {}
  const models: AssetManifest['models'] = {}
  let totalBytes = 0

  for (const key of PBR_MATERIALS) {
    const color = copyAsset(`${key}-color.jpg`, `textures/${key}-color.jpg`)
    const normal = copyAsset(`${key}-normal.jpg`, `textures/${key}-normal.jpg`)
    const rough = copyAsset(`${key}-rough.jpg`, `textures/${key}-rough.jpg`)
    materials[key] = { color, normal, rough }
    totalBytes += color.bytes + normal.bytes + rough.bytes
  }

  const environment = copyAsset('room.hdr', 'env/room.hdr')
  totalBytes += environment.bytes

  if (existsSync(join(SRC_DIR, 'credits.json'))) {
    copyAsset('credits.json', 'credits.json')
  }

  mkdirSync(join(OUT_DIR, 'models'), { recursive: true })
  for (const key of MODEL_KEYS) {
    const srcGltf = join(SRC_DIR, key, 'model.gltf')
    const outGlb = join(OUT_DIR, 'models', `${key}.glb`)
    const document = await io.read(srcGltf)
    await document.transform(weld(), dedup(), prune())
    await io.write(outGlb, document)
    const entry = hashFile(outGlb)
    models[key] = entry
    totalBytes += entry.bytes
  }

  if (totalBytes > MAX_TOTAL_BYTES) {
    throw new Error(
      `Compiled assets exceed budget: ${(totalBytes / 1024 / 1024).toFixed(2)} MB > ${(MAX_TOTAL_BYTES / 1024 / 1024).toFixed(2)} MB`,
    )
  }

  const manifest: AssetManifest = {
    version: 1,
    generatedAt: new Date().toISOString(),
    totalBytes,
    environment,
    materials,
    models,
  }
  writeFileSync(MANIFEST_PATH, `${JSON.stringify(manifest, null, 2)}\n`)
  console.log(
    `[assets] Built ${MODEL_KEYS.length} GLB models + ${PBR_MATERIALS.length} PBR sets (${(totalBytes / 1024 / 1024).toFixed(2)} MB)`,
  )
}

await main()
