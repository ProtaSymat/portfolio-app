'use client'
import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

const ACCENT = 0x8b0909

export default function SkillsHead() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const section = canvas.closest('section') ?? canvas
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100)
    camera.position.set(0, 0, -4)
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

    const material = new THREE.MeshStandardMaterial({ color: ACCENT, roughness: 0.6, metalness: 0.1 })
    let head: THREE.Object3D | null = null
    let disposed = false

    new GLTFLoader().load('/assets/head_base_mesh.glb', (gltf) => {
      if (disposed) return
      head = gltf.scene
      head.scale.setScalar(0.75)
      head.position.set(0, 0.25, 0)
      head.traverse((child) => {
        const mesh = child as THREE.Mesh
        if (mesh.isMesh) mesh.material = material
      })
      scene.add(head)
      render()
    })

    const resize = () => {
      const { clientWidth: w, clientHeight: h } = canvas
      if (!w || !h) return
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h, false) // false: keep the CSS size responsive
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

    function render() {
      renderer.render(scene, camera)
    }

    let frame = 0
    let visible = false
    const animate = () => {
      frame = 0
      if (!visible) return
      if (head) {
        const targetX = mouse.y * 0.4
        const targetY = mouse.x * 0.6
        head.rotation.x = THREE.MathUtils.clamp(head.rotation.x + (targetX - head.rotation.x) * 0.05, -0.4, 0.4)
        head.rotation.y = THREE.MathUtils.clamp(head.rotation.y + (targetY - head.rotation.y) * 0.05, -0.6, 0.6)
      }
      render()
      frame = requestAnimationFrame(animate)
    }

    // Only render while visible (saves battery / GPU)
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible && !frame && !reduceMotion) frame = requestAnimationFrame(animate)
    })
    observer.observe(canvas)

    const resizeObserver = new ResizeObserver(resize)
    resizeObserver.observe(canvas)
    resize()

    if (!reduceMotion) {
      section.addEventListener('mousemove', onMouseMove)
      section.addEventListener('mouseleave', onMouseLeave)
    }

    return () => {
      disposed = true
      cancelAnimationFrame(frame)
      observer.disconnect()
      resizeObserver.disconnect()
      section.removeEventListener('mousemove', onMouseMove)
      section.removeEventListener('mouseleave', onMouseLeave)
      head?.traverse((child) => {
        const mesh = child as THREE.Mesh
        if (mesh.isMesh) mesh.geometry.dispose()
      })
      material.dispose()
      renderer.dispose()
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      className="w-full max-w-sm h-[600px] animate-fade-in"
      aria-label="3D head model following the mouse"
      role="img"
    />
  )
}
