import { BoxGeometry, CylinderGeometry, Group, Mesh, MeshStandardMaterial } from 'three/webgpu'

export function createRover() {
  const body = new Group()
  const tires: Group[] = []
  const cube = new BoxGeometry()
  const materials = new Map<number, MeshStandardMaterial>()
  function paint(color: number) {
    let material = materials.get(color)
    if (!material) {
      material = new MeshStandardMaterial({ color, roughness: 0.72 })
      materials.set(color, material)
    }
    return material
  }
  function box(color: number, x: number, y: number, z: number, w: number, h: number, d: number) {
    const mesh = new Mesh(cube, paint(color))
    mesh.position.set(x, y, z)
    mesh.scale.set(w, h, d)
    body.add(mesh)
    return mesh
  }
  const orange = 0xff6015
  const ivory = 0xfff7de
  const dark = 0x253042
  const glass = 0x155679
  box(dark, 0, 0.43, 0, 1.36, 0.34, 2.18)
  box(orange, 0, 0.7, 0, 1.56, 0.37, 2.27)
  box(ivory, 0, 0.88, 0, 1.54, 0.1, 2.22)
  box(glass, 0, 1.1, -0.13, 1.26, 0.5, 1.33)
  box(ivory, 0, 1.4, -0.13, 1.42, 0.17, 1.48)
  box(orange, 0, 1.52, -0.18, 1.1, 0.1, 0.98)
  box(dark, 0, 0.66, 1.14, 1.26, 0.24, 0.08)
  box(dark, 0, 0.38, 1.14, 1.65, 0.12, 0.15)
  box(ivory, 0, 0.67, 1.19, 0.41, 0.13, 0.02)
  box(dark, 0.52, 1.88, 0.36, 0.036, 0.9, 0.036)
  box(orange, 0.52, 2.33, 0.36, 0.115, 0.14, 0.115)
  for (const side of [-1, 1]) {
    box(0xff321d, side * 0.48, 0.68, 1.2, 0.25, 0.11, 0.04)
    box(ivory, side * 0.48, 0.68, -1.14, 0.32, 0.18, 0.045)
    box(orange, side * 0.6, 1.13, 0.51, 0.1, 0.45, 0.11)
    box(orange, side * 0.6, 1.13, -0.76, 0.1, 0.45, 0.11)
    box(dark, side * 0.48, 1.56, -0.15, 0.065, 0.12, 1.28)
    box(dark, side * 0.84, 0.89, 0, 0.26, 0.13, 2.35)
    for (const z of [-0.84, 0, 0.84]) {
      const wheel = new Group()
      wheel.position.set(side * 0.85, 0.39, z)
      for (const [r, width, color] of [
        [0.39, 0.36, dark],
        [0.242, 0.38, ivory],
        [0.14, 0.4, orange],
      ] as const) {
        const part = new Mesh(new CylinderGeometry(r, r, width, 12), paint(color))
        part.rotation.z = Math.PI / 2
        wheel.add(part)
      }
      tires.push(wheel)
      body.add(wheel)
    }
  }
  body.traverse((node) => {
    node.castShadow = true
  })
  return { body, tires }
}
