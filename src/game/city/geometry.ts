import {
  BoxGeometry,
  BufferGeometry,
  Color,
  DodecahedronGeometry,
  DoubleSide,
  Float32BufferAttribute,
  InstancedMesh,
  type Material,
  Mesh,
  MeshLambertNodeMaterial,
  Object3D,
  type Scene,
  Vector3,
} from 'three/webgpu'

export type Point = [x: number, z: number]
export const tau = Math.PI * 2
export function randomStream(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

// Batch arbitrary strips, including curbs, cables' foundations and building facades.
export class Surface {
  private positions: number[] = []
  private colors: number[] = []
  private texcoords: number[] = []
  private indices: number[] = []
  private tint = new Color()
  quad(
    a: Vector3,
    b: Vector3,
    c: Vector3,
    d: Vector3,
    color: number,
    u = 1,
    v = 1,
    shade = 1,
    shine = 1,
  ) {
    const i = this.positions.length / 3
    for (const p of [a, b, c, d]) {
      this.tint.set(color).multiplyScalar(p === a || p === b ? shade : shine)
      this.positions.push(p.x, p.y, p.z)
      this.colors.push(this.tint.r, this.tint.g, this.tint.b)
    }
    this.texcoords.push(0, 0, u, 0, u, v, 0, v)
    this.indices.push(i, i + 1, i + 2, i, i + 2, i + 3)
  }
  add(scene: Scene, material: Material, shadow = true) {
    const geo = new BufferGeometry()
    geo.setAttribute('position', new Float32BufferAttribute(this.positions, 3))
    geo.setAttribute('color', new Float32BufferAttribute(this.colors, 3))
    geo.setAttribute('uv', new Float32BufferAttribute(this.texcoords, 2))
    geo.setIndex(this.indices)
    geo.computeVertexNormals()
    const mesh = new Mesh(geo, material)
    mesh.receiveShadow = true
    mesh.castShadow = shadow
    scene.add(mesh)
  }
}

class Instances {
  private matrices: number[] = []
  private colors: number[] = []
  private tint = new Color()
  readonly object = new Object3D()
  put(color: number) {
    this.object.updateMatrix()
    this.object.matrix.toArray(this.matrices, this.matrices.length)
    this.tint.set(color).toArray(this.colors, this.colors.length)
  }
  add(scene: Scene, geometry: BufferGeometry, material: Material, shadow = true) {
    const mesh = new InstancedMesh(geometry, material, this.colors.length / 3)
    mesh.instanceMatrix.array.set(this.matrices)
    mesh.setColorAt(0, this.tint)
    mesh.instanceColor!.array.set(this.colors)
    mesh.castShadow = shadow
    mesh.receiveShadow = true
    scene.add(mesh)
  }
}

const up = new Vector3(0, 1, 0)
const direction = new Vector3()
export class City {
  readonly rand = randomStream(626)
  readonly paving = new Surface()
  readonly structure = new Surface()
  private blocks = new Instances()
  private crowns = new Instances()
  private details = new Instances()
  pick(list: number[]) {
    return list[Math.floor(this.rand() * list.length)]!
  }
  box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: number,
    angle = 0,
    shadow = true,
  ) {
    const list = shadow ? this.blocks : this.details
    const o = list.object
    o.position.set(x, y, z)
    o.scale.set(w, h, d)
    o.rotation.set(0, angle, 0)
    list.put(color)
  }
  beam(a: Vector3, b: Vector3, width: number, color: number) {
    const o = this.blocks.object
    o.position.lerpVectors(a, b, 0.5)
    direction.subVectors(b, a)
    o.scale.set(width, direction.length(), width)
    o.quaternion.setFromUnitVectors(up, direction.normalize())
    this.blocks.put(color)
  }
  tree(x: number, z: number, size = 1, base = 2) {
    const h = (6 + this.rand() * 7) * size
    const r = (0.27 + this.rand() * 0.24) * h
    this.box(x, base + h * 0.23, z, 0.55, h * 0.46, 0.55, 0x625237, 0, false)
    const o = this.crowns.object
    o.position.set(x, base + h * 0.67, z)
    o.rotation.set(0.5 * this.rand(), this.rand() * tau, 0.4 * this.rand())
    o.scale.set(r, h * 0.45, r)
    this.crowns.put(
      this.pick([0x43673c, 0x527842, 0x86a846, 0x335c45, 0x799342, 0x598343, 0x3a603a, 0x97a951]),
    )
  }
  finish(scene: Scene) {
    const solid = new MeshLambertNodeMaterial()
    const cube = new BoxGeometry()
    this.blocks.add(scene, cube, solid)
    this.details.add(scene, cube, solid, false)
    this.crowns.add(scene, new DodecahedronGeometry(1), solid)
    const mat = new MeshLambertNodeMaterial({ vertexColors: true, side: DoubleSide })
    this.paving.add(scene, mat, false)
    this.structure.add(scene, mat)
  }
}
