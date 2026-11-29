import * as THREE from 'three'

const DARK = '#212120'
const PAPER = '#F2F2E6'
const PAGE_W = 0.5
const PAGE_D = 0.68
const SCENE_SCALE = 0.62

function akiraFamily() {
  return getComputedStyle(document.documentElement).getPropertyValue('--ff-akira').trim() || 'sans-serif'
}

function pageTexture(title?: string) {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 700
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = PAPER
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.strokeStyle = '#cfcfc0'
  ctx.lineWidth = 4
  for (let y = title ? 300 : 90; y < canvas.height - 50; y += 54) {
    ctx.beginPath()
    ctx.moveTo(56, y)
    ctx.lineTo(canvas.width - 56, y)
    ctx.stroke()
  }
  if (title) {
    ctx.fillStyle = DARK
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    let size = 150
    ctx.font = `900 ${size}px ${akiraFamily()}`
    while (ctx.measureText(title).width > canvas.width - 90 && size > 40) {
      size -= 6
      ctx.font = `900 ${size}px ${akiraFamily()}`
    }
    ctx.fillText(title, canvas.width / 2, 170)
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  texture.center.set(0.5, 0.5)
  texture.rotation = Math.PI
  return texture
}

function gearGeometry(teeth: number, outer: number, inner: number, hole: number, depth: number) {
  const shape = new THREE.Shape()
  const step = (Math.PI * 2) / teeth
  for (let i = 0; i < teeth; i++) {
    const a = i * step
    const points: [number, number][] = [
      [a, inner],
      [a + step * 0.12, outer],
      [a + step * 0.42, outer],
      [a + step * 0.54, inner],
    ]
    points.forEach(([angle, r], j) => {
      const x = Math.cos(angle) * r
      const y = Math.sin(angle) * r
      if (i === 0 && j === 0) shape.moveTo(x, y)
      else shape.lineTo(x, y)
    })
  }
  shape.closePath()
  const axle = new THREE.Path()
  axle.absarc(0, 0, hole, 0, Math.PI * 2, true)
  shape.holes.push(axle)
  const geometry = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 12 })
  geometry.center()
  return geometry
}

function pageMesh(geometry: THREE.PlaneGeometry, material: THREE.Material) {
  const mesh = new THREE.Mesh(geometry, material)
  mesh.rotation.x = -Math.PI / 2
  return mesh
}

export function createLearningScene() {
  const group = new THREE.Group()
  group.visible = false
  group.scale.setScalar(0.001)

  const disposables: { dispose: () => void }[] = []
  const track = <T extends { dispose: () => void }>(item: T) => {
    disposables.push(item)
    return item
  }

  const book = new THREE.Group()
  group.add(book)

  const coverMaterial = track(new THREE.MeshStandardMaterial({ color: DARK, roughness: 0.7 }))
  const coverGeometry = track(new THREE.BoxGeometry(PAGE_W + 0.04, 0.03, PAGE_D + 0.05))
  const blankTexture = track(pageTexture())
  const leftMaterial = track(new THREE.MeshStandardMaterial({ map: blankTexture, roughness: 0.9 }))
  const rightMaterial = track(new THREE.MeshStandardMaterial({ map: blankTexture, roughness: 0.9 }))
  const flipFrontMaterial = track(new THREE.MeshStandardMaterial({ map: blankTexture, roughness: 0.9, side: THREE.FrontSide }))
  const flipBackMaterial = track(new THREE.MeshStandardMaterial({ map: blankTexture, roughness: 0.9, side: THREE.BackSide }))
  const blockMaterial = track(new THREE.MeshStandardMaterial({ color: PAPER, roughness: 0.9 }))
  const blockGeometry = track(new THREE.BoxGeometry(PAGE_W, 0.05, PAGE_D))
  const pageGeometry = track(new THREE.PlaneGeometry(PAGE_W, PAGE_D))

  const halves: { side: 1 | -1; material: THREE.Material }[] = [
    { side: -1, material: rightMaterial },
    { side: 1, material: leftMaterial },
  ]
  for (const { side, material } of halves) {
    const half = new THREE.Group()
    half.rotation.z = side * 0.14
    book.add(half)
    const cover = new THREE.Mesh(coverGeometry, coverMaterial)
    cover.position.set((side * (PAGE_W + 0.04)) / 2, 0, 0)
    half.add(cover)
    const block = new THREE.Mesh(blockGeometry, blockMaterial)
    block.position.set((side * PAGE_W) / 2, 0.04, 0)
    half.add(block)
    const page = pageMesh(pageGeometry, material)
    page.position.set((side * PAGE_W) / 2, 0.066, 0)
    half.add(page)
  }

  const FLIP_START = -0.16
  const FLIP_END = -(Math.PI - 0.16)
  const flipPivot = new THREE.Group()
  flipPivot.position.y = 0.075
  book.add(flipPivot)
  const flipPage = new THREE.Group()
  flipPage.position.x = -PAGE_W / 2
  flipPage.add(pageMesh(pageGeometry, flipFrontMaterial), pageMesh(pageGeometry, flipBackMaterial))
  flipPivot.add(flipPage)

  const gearMaterials = [
    track(new THREE.MeshStandardMaterial({ color: PAPER, roughness: 0.45, metalness: 0.35, flatShading: true })),
    track(new THREE.MeshStandardMaterial({ color: '#b9b9ac', roughness: 0.45, metalness: 0.45, flatShading: true })),
  ]
  const gearSpecs = [
    { teeth: 12, size: 0.17, orbit: 0.66, speed: 0.55, spin: 2.2, phase: 0, height: 0.3, material: 0 },
    { teeth: 8, size: 0.11, orbit: 0.58, speed: 0.55, spin: -3.4, phase: 2.1, height: 0.46, material: 1 },
    { teeth: 16, size: 0.21, orbit: 0.72, speed: 0.55, spin: -1.6, phase: 4.2, height: 0.2, material: 0 },
  ]
  const gears = gearSpecs.map((spec) => {
    const geometry = track(gearGeometry(spec.teeth, spec.size, spec.size * 0.78, spec.size * 0.3, 0.05))
    const mesh = new THREE.Mesh(geometry, gearMaterials[spec.material])
    group.add(mesh)
    return { mesh, spec }
  })

  const textures = new Map<string, THREE.CanvasTexture>()

  let active = false
  let since = 0
  let elapsed = 0

  return {
    group,

    setSkill(skill: string | null) {
      if (!skill) {
        active = false
        return
      }
      let texture = textures.get(skill)
      if (!texture) {
        texture = pageTexture(skill)
        textures.set(skill, texture)
      }
      rightMaterial.map = texture
      flipFrontMaterial.map = texture
      rightMaterial.needsUpdate = true
      flipFrontMaterial.needsUpdate = true
      if (!active) since = performance.now()
      active = true
      group.visible = true
    },

    get isActive() {
      return active
    },

    update(dt: number, instant = false) {
      elapsed += dt
      const t = (performance.now() - since) / 1000

      let scale: number
      if (instant) scale = active ? 1 : 0
      else if (active) scale = 1 - Math.exp(-7 * t) * Math.cos(11 * t)
      else scale = (group.scale.x / SCENE_SCALE) * 0.8
      group.scale.setScalar(Math.max(scale, 0.001) * SCENE_SCALE)
      group.visible = active || scale > 0.01

      const cycle = (elapsed % 2) / 2
      const turning = cycle < 0.65
      const eased = turning ? 0.5 - Math.cos((cycle / 0.65) * Math.PI) / 2 : 1
      flipPivot.rotation.z = FLIP_START + (FLIP_END - FLIP_START) * eased
      flipPage.visible = turning && !instant

      for (const { mesh, spec } of gears) {
        const angle = spec.phase + elapsed * spec.speed
        mesh.position.set(Math.cos(angle) * spec.orbit, spec.height + Math.sin(elapsed * 1.3 + spec.phase) * 0.04, Math.sin(angle) * spec.orbit * 0.55)
        mesh.rotation.set(0.35, 0, elapsed * spec.spin)
      }
    },

    dispose() {
      textures.forEach((texture) => texture.dispose())
      disposables.forEach((item) => item.dispose())
    },
  }
}
