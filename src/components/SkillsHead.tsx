'use client'
import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { DecalGeometry } from 'three/examples/jsm/geometries/DecalGeometry.js'
import type { SkillHoverDetail } from './Skills'
import { skillIcons } from '@/lib/skill-icons'
import { createLearningScene } from './skills-head/learning-scene'
import { useI18n } from '@/i18n/client'

const ACCENT = 0x8b0909
const LOGO_COLOR = '#F2F2E6'
const FACE_HEIGHT = 0.66
const TEXTURE_SIZE = 512
const LOOK_DOWN = -0.38
const DISCO_CLICKS = 5
const POKE_WINDOW = 4000
const DISCO_MS = 6000
const SPIN_MS = 900
const DISCO_SPIN = 3
const DISCO_SPIN_MIN_OUTRO = 1.5
const DISCO_FADE_IN = 4
const DISCO_FADE_OUT = 2.5
const TAU = Math.PI * 2

function makeLogoTexture(skill: string | null) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = TEXTURE_SIZE
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = LOGO_COLOR
  const path = skill ? skillIcons[skill] : undefined

  if (path) {
    const scale = (TEXTURE_SIZE * 0.72) / 24
    ctx.translate((TEXTURE_SIZE - 24 * scale) / 2, (TEXTURE_SIZE - 24 * scale) / 2)
    ctx.scale(scale, scale)
    ctx.fill(new Path2D(path))
  } else {
    const family = getComputedStyle(document.documentElement).getPropertyValue('--ff-akira').trim() || 'sans-serif'
    ctx.font = `900 ${TEXTURE_SIZE * 0.78}px ${family}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('?', TEXTURE_SIZE / 2, TEXTURE_SIZE * 0.54)
  }

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

export default function SkillsHead({
  heightClass = 'h-[600px]',
  distance = 4,
}: {
  heightClass?: string
  // Distance de la caméra : plus petite = buste plus gros.
  distance?: number
}) {
  const { dict } = useI18n()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const pokeRef = useRef<() => 'poke' | 'disco' | 'dancing'>(null)

  const handlePoke = () => {
    pokeRef.current?.()
  }

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const section = canvas.closest('section') ?? canvas
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100)
    camera.position.set(0, 0, -distance)
    camera.rotation.y = Math.PI

    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))

    scene.add(new THREE.AmbientLight(0xffffff, 0.6))
    const dirLight = new THREE.DirectionalLight(0xffffff, 1.2)
    dirLight.position.set(5, 5, -5)
    scene.add(dirLight)
    const rimLight = new THREE.DirectionalLight(ACCENT, 0.8)
    rimLight.position.set(-5, 0, -3)
    scene.add(rimLight)

    const material = new THREE.MeshStandardMaterial({
      color: ACCENT,
      roughness: 0.6,
      metalness: 0.1,
      emissive: ACCENT,
      emissiveIntensity: 0,
    })
    const logoMaterial = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      toneMapped: false,
    })
    const textures = new Map<string, THREE.CanvasTexture>()
    const textureFor = (skill: string) => {
      const key = skillIcons[skill] ? skill : '?'
      let texture = textures.get(key)
      if (!texture) {
        texture = makeLogoTexture(key === '?' ? null : skill)
        textures.set(key, texture)
      }
      return texture
    }

    const learningScene = createLearningScene()
    scene.add(learningScene.group)

    let head: THREE.Object3D | null = null
    let decal: THREE.Mesh | null = null
    const look = { x: 0, y: 0, z: 0 }

    const egg = {
      pokes: [] as number[],
      spinSince: -Infinity,
      boingSince: -Infinity,
      discoUntil: 0,
      level: 0,
      spin: 0,
      spinVel: 0,
      outro: null as { from: number; to: number; start: number; duration: number; v0: number } | null,
    }
    let glow = 0
    const discoColor = new THREE.Color()
    const accentColor = new THREE.Color(ACCENT)
    const discoLogos = new THREE.Group()
    scene.add(discoLogos)
    function buildDiscoLogos() {
      if (discoLogos.children.length) return
      const picks = ['React', 'Next.js', 'TypeScript', 'Node.js', 'Symfony', 'Laravel', 'Docker', 'Three.js', 'Figma', 'Git']
      picks.forEach((skill, i) => {
        const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: textureFor(skill), transparent: true, depthWrite: false, opacity: 0 }))
        sprite.scale.setScalar(0.28)
        sprite.userData.phase = (i / picks.length) * Math.PI * 2
        discoLogos.add(sprite)
      })
    }
    pokeRef.current = () => {
      const now = performance.now()
      egg.boingSince = now
      if (now < egg.discoUntil) return 'dancing'
      egg.pokes = [...egg.pokes.filter((t) => now - t < POKE_WINDOW), now]
      egg.spinSince = now
      if (egg.pokes.length >= DISCO_CLICKS && now > egg.discoUntil) {
        egg.pokes = []
        egg.discoUntil = now + DISCO_MS
        buildDiscoLogos()
        if (visible && !frame && !reduceMotion) frame = requestAnimationFrame(animate)
        return 'disco'
      }
      if (visible && !frame && !reduceMotion) frame = requestAnimationFrame(animate)
      return 'poke'
    }
    let disposed = false

    new GLTFLoader().load('/assets/head_base_mesh.glb', (gltf) => {
      if (disposed) return
      head = gltf.scene
      head.scale.setScalar(0.75)
      head.position.set(0, 0.25, 0)
      let faceMesh: THREE.Mesh | null = null
      head.traverse((child) => {
        const mesh = child as THREE.Mesh
        if (!mesh.isMesh) return
        mesh.material = material
        const count = mesh.geometry.attributes.position?.count ?? 0
        if (!faceMesh || count > (faceMesh.geometry.attributes.position?.count ?? 0)) faceMesh = mesh
      })
      scene.add(head)
      head.updateMatrixWorld(true)
      if (faceMesh) decal = createFaceDecal(faceMesh, head)
      placeBook(head)
      render()
    })

    function createFaceDecal(mesh: THREE.Mesh, root: THREE.Object3D) {
      const box = new THREE.Box3().setFromObject(root)
      const size = box.getSize(new THREE.Vector3())
      const eye = new THREE.Vector3((box.min.x + box.max.x) / 2, box.min.y + size.y * FACE_HEIGHT, (box.min.z + box.max.z) / 2)
      const toCamera = new THREE.Vector3().subVectors(camera.position, eye).setY(0).normalize()

      const raycaster = new THREE.Raycaster(eye.clone().addScaledVector(toCamera, 10), toCamera.clone().negate())
      const hit = raycaster.intersectObject(mesh, false)[0]
      if (!hit) return null

      const projector = new THREE.Object3D()
      projector.position.copy(hit.point)
      projector.lookAt(hit.point.clone().add(toCamera))
      const width = Math.min(size.x, size.z) * 0.42
      const geometry = new DecalGeometry(mesh, hit.point, projector.rotation, new THREE.Vector3(width, width, width * 1.2))
      geometry.applyMatrix4(mesh.matrixWorld.clone().invert())
      const decalMesh = new THREE.Mesh(geometry, logoMaterial)
      decalMesh.renderOrder = 1
      mesh.add(decalMesh)
      return decalMesh
    }

    function placeBook(root: THREE.Object3D) {
      const box = new THREE.Box3().setFromObject(root)
      const size = box.getSize(new THREE.Vector3())
      learningScene.group.position.set((box.min.x + box.max.x) / 2, box.min.y + size.y * 0.16, box.min.z - 0.3)
      learningScene.group.rotation.x = -0.9
    }

    const resize = () => {
      const { clientWidth: w, clientHeight: h } = canvas
      if (!w || !h) return
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h, false)
      render()
    }

    const mouse = { x: 0, y: 0 }
    const onMouseMove = (e: Event) => {
      const { clientX, clientY } = e as MouseEvent
      const rect = canvas.getBoundingClientRect()
      mouse.x = ((clientX - rect.left) / rect.width - 0.5) * 2
      mouse.y = -((clientY - rect.top) / rect.height - 0.5) * 2
    }
    const onMouseLeave = () => {
      mouse.x = 0
      mouse.y = 0
    }

    const skillHover = { active: false, learning: false, x: 0, y: 0, since: 0 }
    const onSkillHover = (e: Event) => {
      const { skill, learning, x, y } = (e as CustomEvent<SkillHoverDetail>).detail
      if (skill) {
        const rect = canvas.getBoundingClientRect()
        skillHover.x = THREE.MathUtils.clamp(((x - rect.left) / rect.width - 0.5) * 2, -1.6, 1.6)
        skillHover.y = THREE.MathUtils.clamp(-((y - rect.top) / rect.height - 0.5) * 2, -1, 1)
        skillHover.learning = learning
        skillHover.since = performance.now()
        skillHover.active = true
        logoMaterial.map = textureFor(skill)
        logoMaterial.needsUpdate = true
        learningScene.setSkill(skillHover.learning ? skill : null)
        if (reduceMotion) logoMaterial.opacity = learningScene.isActive ? 0 : 1
      } else {
        skillHover.active = false
        learningScene.setSkill(null)
        if (reduceMotion) logoMaterial.opacity = 0
      }
      if (reduceMotion) {
        learningScene.update(0, true)
        render()
      }
      else if (visible && !frame) frame = requestAnimationFrame(animate)
    }

    function render() {
      renderer.render(scene, camera)
    }

    let frame = 0
    let visible = false
    let lastTime = performance.now()
    const animate = () => {
      frame = 0
      if (!visible) return
      const now = performance.now()
      const dt = Math.min((now - lastTime) / 1000, 0.1)
      lastTime = now
      learningScene.update(dt)
      if (head) {
        const reading = skillHover.active && skillHover.learning
        const targetX = reading ? LOOK_DOWN : skillHover.active ? skillHover.y * 0.12 : mouse.y * 0.4
        const targetY = reading ? 0 : skillHover.active ? skillHover.x * 0.12 : mouse.x * 0.6
        const targetZ = reading ? 0.14 : 0
        const speed = skillHover.active ? 0.1 : 0.05
        look.x = THREE.MathUtils.clamp(look.x + (targetX - look.x) * speed, -0.4, 0.4)
        look.y = THREE.MathUtils.clamp(look.y + (targetY - look.y) * speed, -0.8, 0.8)
        look.z += (targetZ - look.z) * 0.08

        const spinP = Math.min((now - egg.spinSince) / SPIN_MS, 1)
        const c = 1.4
        const spin = spinP < 1 ? (1 + (c + 1) * (spinP - 1) ** 3 + c * (spinP - 1) ** 2) * Math.PI * 2 : 0

        const disco = now < egg.discoUntil
        const beat = now / 1000
        egg.level += ((disco ? 1 : 0) - egg.level) * (1 - Math.exp(-(disco ? DISCO_FADE_IN : DISCO_FADE_OUT) * dt))
        if (egg.level < 0.001 && !disco) egg.level = 0
        if (disco) {
          if (egg.outro) {
            const s = Math.min((now - egg.outro.start) / egg.outro.duration, 1)
            egg.spinVel = egg.outro.v0 * (1 - s)
            egg.outro = null
          }
          egg.spinVel = Math.min(egg.spinVel + DISCO_SPIN * DISCO_FADE_IN * dt, DISCO_SPIN)
          egg.spin += egg.spinVel * dt
        } else if (egg.spinVel > 0) {
          const v0 = egg.spinVel
          const to = Math.ceil((egg.spin + DISCO_SPIN_MIN_OUTRO) / TAU) * TAU
          egg.outro = { from: egg.spin, to, start: now, duration: ((2 * (to - egg.spin)) / v0) * 1000, v0 }
          egg.spinVel = 0
        }
        if (egg.outro) {
          const s = Math.min((now - egg.outro.start) / egg.outro.duration, 1)
          egg.spin = egg.outro.from + (egg.outro.to - egg.outro.from) * (2 * s - s * s)
          if (s >= 1) {
            egg.outro = null
            egg.spin = 0
          }
        }
        const k = egg.level
        head.rotation.set(
          look.x + Math.sin(beat * 6) * 0.15 * k,
          look.y + spin + egg.spin,
          look.z + Math.sin(beat * 6 + 1) * 0.2 * k
        )
        head.position.y = 0.25 + Math.abs(Math.sin(beat * 6)) * 0.18 * k

        const t = (now - skillHover.since) / 1000
        const bounce = skillHover.active ? Math.exp(-6 * t) * Math.sin(t * 22) * 0.05 : 0
        const tb = (now - egg.boingSince) / 1000
        const boing = tb < 3 ? Math.exp(-5 * tb) * Math.sin(tb * 18) * 0.22 : 0
        head.scale.set(0.75 * (1 + bounce + boing * 0.5), 0.75 * (1 + bounce - boing), 0.75 * (1 + bounce + boing * 0.5))

        glow += ((skillHover.active ? 0.35 : 0) - glow) * 0.12
        discoColor.setHSL((beat * 0.6) % 1, 1, 0.5)
        material.emissive.copy(accentColor).lerp(discoColor, k)
        material.emissiveIntensity = glow + (0.55 - glow) * k
        discoLogos.visible = k > 0
        if (k > 0) {
          const radius = 0.4 + 0.6 * k
          discoLogos.children.forEach((child) => {
            const sprite = child as THREE.Sprite
            const a = sprite.userData.phase + beat * 1.6
            sprite.position.set(Math.cos(a) * 0.92 * radius, 0.35 + Math.sin(a * 2) * 0.25 * k, Math.sin(a) * 0.75 * radius)
            sprite.scale.setScalar(0.28 * (0.5 + 0.5 * k))
            sprite.material.opacity = k
          })
        }
        const showLogo = skillHover.active && !skillHover.learning && decal
        logoMaterial.opacity += ((showLogo ? 1 : 0) - logoMaterial.opacity) * 0.18
      }
      render()
      frame = requestAnimationFrame(animate)
    }

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      lastTime = performance.now()
      if (visible && !frame && !reduceMotion) frame = requestAnimationFrame(animate)
    })
    observer.observe(canvas)

    const resizeObserver = new ResizeObserver(resize)
    resizeObserver.observe(canvas)
    resize()

    window.addEventListener('skill-hover', onSkillHover)
    if (!reduceMotion) {
      section.addEventListener('mousemove', onMouseMove)
      section.addEventListener('mouseleave', onMouseLeave)
    }

    return () => {
      disposed = true
      cancelAnimationFrame(frame)
      observer.disconnect()
      resizeObserver.disconnect()
      window.removeEventListener('skill-hover', onSkillHover)
      section.removeEventListener('mousemove', onMouseMove)
      section.removeEventListener('mouseleave', onMouseLeave)
      head?.traverse((child) => {
        const mesh = child as THREE.Mesh
        if (mesh.isMesh) mesh.geometry.dispose()
      })
      textures.forEach((t) => t.dispose())
      discoLogos.children.forEach((sprite) => ((sprite as THREE.Sprite).material as THREE.SpriteMaterial).dispose())
      pokeRef.current = null
      learningScene.dispose()
      logoMaterial.dispose()
      material.dispose()
      renderer.dispose()
    }
  }, [distance])

  return (
    <div className="relative w-full h-full">
      <canvas
        ref={canvasRef}
        className={`w-full ${heightClass} animate-fade-in cursor-pointer focus:outline-none focus-visible:outline-2 focus-visible:outline-secondary`}
        aria-label={dict.skills.head}
        role="button"
        tabIndex={0}
        onClick={handlePoke}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            handlePoke()
          }
        }}
      />
    </div>
  )
}
