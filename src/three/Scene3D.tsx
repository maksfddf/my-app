import { Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

export interface ScenePalette {
  bg: string
  surface: string
  surface2: string
  accent: string
  accent2: string
  mint: string
  light: boolean
}

const FALLBACK: ScenePalette = {
  bg: '#171311',
  surface: '#231d18',
  surface2: '#2c241d',
  accent: '#f0b27a',
  accent2: '#b9a7f0',
  mint: '#9ed8c4',
  light: false,
}

function stripAlpha(value: string) {
  return value.replace(/rgba?\(([^)]+)\)/, (_match, body: string) => {
    const [r, g, b] = body.split(',').map((part) => part.trim())
    return `rgb(${r}, ${g}, ${b})`
  })
}

function tint(base: string, toward: string, amount: number) {
  return '#' + new THREE.Color(base).lerp(new THREE.Color(toward), amount).getHexString()
}

function cssVar(name: string, fallback: string) {
  if (typeof window === 'undefined') return fallback
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim()
  return value ? stripAlpha(value) : fallback
}

function readPalette(fallback: ScenePalette): ScenePalette {
  const bg = cssVar('--bg', fallback.bg)
  const color = new THREE.Color(bg)
  return {
    bg,
    surface: cssVar('--surface', fallback.surface),
    surface2: cssVar('--surface-2', fallback.surface2),
    accent: cssVar('--accent', fallback.accent),
    accent2: cssVar('--accent-2', fallback.accent2),
    mint: cssVar('--halo-3', fallback.mint),
    light: color.r * 0.299 + color.g * 0.587 + color.b * 0.114 > 0.55,
  }
}

export function useScenePalette(): ScenePalette {
  const [palette, setPalette] = useState<ScenePalette>(() => readPalette(FALLBACK))

  useEffect(() => {
    const update = () => setPalette(readPalette(FALLBACK))
    update()
    const observer = new MutationObserver(update)
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme', 'data-motion'],
    })
    return () => observer.disconnect()
  }, [])

  return palette
}

function EnvironmentRig({ intensity }: { intensity: number }) {
  const gl = useThree((state) => state.gl)
  const scene = useThree((state) => state.scene)

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl)
    const room = new RoomEnvironment()
    const env = pmrem.fromScene(room)
    scene.environment = env.texture
    scene.environmentIntensity = intensity
    return () => {
      scene.environment = null
      env.texture.dispose()
      pmrem.dispose()
      room.dispose()
    }
  }, [gl, scene, intensity])

  return null
}

function useGlow(color: string) {
  const texture = useMemo(() => {
    const size = 256
    const canvas = document.createElement('canvas')
    canvas.width = size
    canvas.height = size
    const ctx = canvas.getContext('2d')
    if (!ctx) return null
    const tint = new THREE.Color(color)
    const rgb = `${Math.round(tint.r * 255)}, ${Math.round(tint.g * 255)}, ${Math.round(tint.b * 255)}`
    const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
    gradient.addColorStop(0, `rgba(${rgb}, 0.7)`)
    gradient.addColorStop(0.18, `rgba(${rgb}, 0.4)`)
    gradient.addColorStop(0.38, `rgba(${rgb}, 0.16)`)
    gradient.addColorStop(0.62, `rgba(${rgb}, 0.05)`)
    gradient.addColorStop(1, `rgba(${rgb}, 0)`)
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, size, size)
    const tex = new THREE.CanvasTexture(canvas)
    tex.colorSpace = THREE.SRGBColorSpace
    return tex
  }, [color])

  useEffect(() => () => texture?.dispose(), [texture])

  return texture
}

function Glow({
  color,
  size,
  opacity,
  position,
}: {
  color: string
  size: number
  opacity: number
  position?: [number, number, number]
}) {
  const map = useGlow(color)
  if (!map) return null
  return (
    <sprite position={position} scale={[size, size, 1]}>
      <spriteMaterial
        map={map}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        opacity={opacity}
      />
    </sprite>
  )
}

function ContactShadow({
  color = '#000000',
  size = 2.6,
  opacity = 0.18,
  y = -1.15,
}: {
  color?: string
  size?: number
  opacity?: number
  y?: number
}) {
  const map = useGlow(color)
  if (!map) return null
  return (
    <mesh position={[0, y, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[size, size]} />
      <meshBasicMaterial map={map} transparent opacity={opacity} depthWrite={false} />
    </mesh>
  )
}

function LookAt({ target }: { target: [number, number, number] }) {
  const camera = useThree((state) => state.camera)
  useEffect(() => {
    camera.lookAt(target[0], target[1], target[2])
  }, [camera, target])
  return null
}

function glassMaterial(palette: ScenePalette) {  return (
    <meshPhysicalMaterial
      color={palette.accent}
      roughness={0.16}
      metalness={0}
      clearcoat={1}
      clearcoatRoughness={0.08}
      ior={1.46}
      envMapIntensity={1.35}
      transparent
      opacity={0.62}
      depthWrite={false}
    />
  )
}

/* ---------- background: a quiet stage at the edges of the frame ---------- */

const skyVertex = /* glsl */ `
  varying vec3 vWorld;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`

const skyFragment = /* glsl */ `
  uniform vec3 topColor;
  uniform vec3 bottomColor;
  uniform float exponent;
  varying vec3 vWorld;
  void main() {
    float h = normalize(vWorld).y;
    float k = pow(clamp(h * 0.5 + 0.5, 0.0, 1.0), exponent);
    gl_FragColor = vec4(mix(bottomColor, topColor, k), 1.0);
  }
`

function SkyDome({ palette }: { palette: ScenePalette }) {
  const uniforms = useMemo(
    () => ({
      topColor: { value: new THREE.Color(tint(palette.bg, palette.accent2, 0.05)) },
      bottomColor: { value: new THREE.Color(tint(palette.bg, palette.accent, 0.3)) },
      exponent: { value: 1.35 },
    }),
    [palette.bg, palette.accent, palette.accent2],
  )

  return (
    <mesh scale={40}>
      <sphereGeometry args={[1, 32, 24]} />
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={skyVertex}
        fragmentShader={skyFragment}
        side={THREE.BackSide}
        depthWrite={false}
        fog={false}
      />
    </mesh>
  )
}

function BackdropWorld({ palette, calm }: { palette: ScenePalette; calm: boolean }) {
  const orbit = useRef<THREE.Group>(null)

  useFrame((state, delta) => {
    if (!orbit.current || calm) return
    const step = Math.min(delta, 0.06)
    orbit.current.rotation.y += step * 0.045
    orbit.current.rotation.z = Math.sin(state.clock.elapsedTime * 0.06) * 0.07
  })

  return (
    <group>
      <SkyDome palette={palette} />
      <EnvironmentRig intensity={calm ? 0.5 : 0.75} />
      <fogExp2 attach="fog" args={[palette.bg, 0.06]} />
      <ambientLight intensity={0.4} />
      <hemisphereLight args={[palette.surface2, palette.bg, 0.5]} />
      <directionalLight
        position={[-5, 6, 3]}
        intensity={calm ? 1.5 : 2.1}
        color={tint(palette.surface2, '#ffffff', 0.42)}
      />
      <pointLight
        position={[-6.4, 2.2, -3.4]}
        intensity={calm ? 45 : 68}
        color={palette.accent}
        distance={22}
        decay={2}
      />
      <pointLight
        position={[7, -1, -4]}
        intensity={calm ? 38 : 58}
        color={palette.accent2}
        distance={22}
        decay={2}
      />

      <group position={[-8.9, 1.4, -6.4]}>
        <mesh>
          <sphereGeometry args={[2.35, 64, 64]} />
          <meshPhysicalMaterial
            color={tint(palette.surface, palette.accent, 0.16)}
            roughness={0.32}
            metalness={0.16}
            clearcoat={0.7}
            clearcoatRoughness={0.42}
            envMapIntensity={1.2}
          />
        </mesh>
        <Glow
          color={palette.accent}
          size={7.4}
          opacity={palette.light ? 0.08 : calm ? 0.1 : 0.22}
        />
      </group>

      <group ref={orbit} position={[9.2, -1.1, -6.4]}>
        <mesh rotation={[Math.PI / 2.6, 0.4, 0]}>
          <torusGeometry args={[2.3, 0.024, 18, 180]} />
          <meshStandardMaterial
            color={palette.accent2}
            metalness={1}
            roughness={0.24}
            envMapIntensity={1.3}
            emissive={palette.accent2}
            emissiveIntensity={palette.light ? 0.1 : calm ? 0.08 : 0.26}
          />
        </mesh>
        <mesh rotation={[-Math.PI / 3.4, 0.9, 0.3]}>
          <torusGeometry args={[1.75, 0.014, 14, 160]} />
          <meshStandardMaterial
            color={palette.mint}
            metalness={0.9}
            roughness={0.32}
            emissive={palette.mint}
            emissiveIntensity={palette.light ? 0.06 : calm ? 0.06 : 0.18}
          />
        </mesh>
      </group>

      <mesh position={[9.4, 2.7, -6.6]}>
        <sphereGeometry args={[0.44, 32, 32]} />
        <meshStandardMaterial
          color={palette.accent}
          metalness={0.9}
          roughness={0.26}
          emissive={palette.accent}
          emissiveIntensity={palette.light ? 0.05 : calm ? 0.06 : 0.16}
          envMapIntensity={1.2}
        />
      </mesh>

      <mesh position={[-8.2, -3.3, -5.2]}>
        <icosahedronGeometry args={[0.9, 1]} />
        <meshPhysicalMaterial
          color={tint(palette.surface2, palette.mint, 0.34)}
          roughness={0.44}
          metalness={0.45}
          clearcoat={0.5}
          clearcoatRoughness={0.45}
          envMapIntensity={0.9}
          emissive={palette.mint}
          emissiveIntensity={0.05}
        />
      </mesh>

      <Glow
        color={palette.accent}
        size={12}
        opacity={palette.light ? 0.06 : calm ? 0.07 : 0.14}
        position={[0, 2.2, -9]}
      />
    </group>
  )
}

function ParallaxRig({ calm, amount = 1 }: { calm: boolean; amount?: number }) {
  const target = useRef({ x: 0, y: 0 })

  useEffect(() => {
    if (calm) return
    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return
      target.current.x = (event.clientX / window.innerWidth - 0.5) * 2
      target.current.y = (event.clientY / window.innerHeight - 0.5) * 2
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => window.removeEventListener('pointermove', onMove)
  }, [calm])

  useFrame((state, delta) => {
    const camera = state.camera
    const step = Math.min(delta, 0.06)
    const goalX = calm ? 0 : target.current.x * 0.6 * amount
    const goalY = calm ? 0 : -target.current.y * 0.36 * amount
    camera.position.x = THREE.MathUtils.damp(camera.position.x, goalX, 1.6, step)
    camera.position.y = THREE.MathUtils.damp(camera.position.y, 1 + goalY, 1.6, step)
    camera.lookAt(0, 0, 0)
  })

  return null
}

/* ---------- hero orb: reacts to the running sound layers ---------- */

function HeroSculpture({
  palette,
  calm,
  active,
  level,
  model,
}: {
  palette: ScenePalette
  calm: boolean
  active: number
  level: number
  model: string | null
}) {
  const rings = useRef<THREE.Group>(null)
  const core = useRef<THREE.Mesh>(null)
  const shell = useRef<THREE.Mesh>(null)

  useFrame((state, delta) => {
    const step = Math.min(delta, 0.06)
    const t = state.clock.elapsedTime
    const energy = THREE.MathUtils.clamp(active * 0.34 + level * 0.4, 0, 1)
    if (rings.current && !calm) {
      rings.current.rotation.y += step * (0.16 + energy * 0.2)
      rings.current.rotation.x = Math.sin(t * 0.16) * 0.22
    }
    if (core.current) {
      const beat = calm ? 1 : 1 + Math.sin(t * 0.5) * 0.02
      core.current.scale.setScalar((0.94 + energy * 0.12) * beat)
    }
    if (shell.current) {
      const target = calm ? 1 : 1 + energy * 0.03
      shell.current.scale.setScalar(THREE.MathUtils.damp(shell.current.scale.x, target, 2, step))
    }
  })

  return (
    <group position={[0, 0.12, 0]}>
      <EnvironmentRig intensity={calm ? 0.55 : 0.85} />
      <ambientLight intensity={0.5} />
      <directionalLight
        position={[2.4, 3.4, 2.6]}
        intensity={2.4}
        color={palette.accent}
      />

      <group ref={rings}>
        {model ? (
          <Suspense fallback={null}>
            <FittedModel src={model} />
          </Suspense>
        ) : (
          <>
            <mesh>
              <torusGeometry args={[1.42, 0.012, 16, 180]} />
              <meshStandardMaterial
                color={palette.accent2}
                metalness={0.9}
                roughness={0.26}
                emissive={palette.accent2}
                emissiveIntensity={calm ? 0.1 : 0.3}
                envMapIntensity={1.2}
              />
            </mesh>
            <mesh rotation={[Math.PI / 2, 0.4, 0]}>
              <torusGeometry args={[1.66, 0.008, 12, 180]} />
              <meshStandardMaterial
                color={palette.mint}
                metalness={0.8}
                roughness={0.34}
                emissive={palette.mint}
                emissiveIntensity={calm ? 0.06 : 0.2}
              />
            </mesh>
          </>
        )}
      </group>

      <mesh ref={core}>
        <sphereGeometry args={[0.56, 48, 48]} />
        <meshStandardMaterial
          color={palette.accent}
          emissive={palette.accent}
          emissiveIntensity={calm ? 0.5 : 0.95}
          roughness={0.4}
          metalness={0.1}
        />
      </mesh>
      <Glow color={palette.accent} size={4.6} opacity={calm ? 0.2 : 0.42} position={[0, 0, -1.8]} />

      <mesh ref={shell}>
        <sphereGeometry args={[1.16, 64, 64]} />
        {glassMaterial(palette)}
      </mesh>

      <ContactShadow size={2.5} opacity={calm ? 0.1 : 0.16} y={-1.24} />
    </group>
  )
}

/* ---------- breathing sphere, driven by the breath phase ---------- */

function BreathSculpture({
  palette,
  calm,
  target,
  duration,
}: {
  palette: ScenePalette
  calm: boolean
  target: number
  duration: number
}) {
  const group = useRef<THREE.Group>(null)
  const halo = useRef<THREE.Group>(null)
  const goal = useRef(target)
  goal.current = target

  useEffect(() => {
    const node = group.current
    if (node) node.scale.setScalar(goal.current)
  }, [])

  useFrame((state, delta) => {
    const step = Math.min(delta, 0.06)
    const lambda = 3.4 / Math.max(duration, 0.6)
    if (group.current) {
      group.current.scale.x = THREE.MathUtils.damp(group.current.scale.x, goal.current, lambda, step)
      group.current.scale.y = group.current.scale.x
      group.current.scale.z = group.current.scale.x
    }
    if (halo.current) {
      const t = state.clock.elapsedTime
      const shimmer = calm ? 1 : 1 + Math.sin(t * 0.6) * 0.015
      halo.current.rotation.z += step * (calm ? 0.02 : 0.05)
      halo.current.scale.setScalar(shimmer)
    }
  })

  return (
    <group ref={group}>
      <EnvironmentRig intensity={0.8} />
      <ambientLight intensity={0.48} />
      <directionalLight position={[2.6, 3.2, 2.4]} intensity={2.3} color={palette.accent} />
      <pointLight position={[-2, -0.8, 2]} intensity={8} color={palette.accent2} decay={2} distance={9} />
      <pointLight position={[1.6, 1.4, -1.8]} intensity={5} color={palette.mint} decay={2} distance={8} />

      <mesh>
        <sphereGeometry args={[0.98, 64, 64]} />
        <meshPhysicalMaterial
          color={palette.accent}
          roughness={0.24}
          metalness={0.04}
          clearcoat={1}
          clearcoatRoughness={0.14}
          ior={1.44}
          emissive={palette.accent}
          emissiveIntensity={calm ? 0.14 : 0.2}
          envMapIntensity={1.1}
        />
      </mesh>
      <mesh scale={0.72}>
        <sphereGeometry args={[0.98, 32, 32]} />
        <meshBasicMaterial color={palette.accent} transparent opacity={0.14} depthWrite={false} />
      </mesh>
      <Glow color={palette.accent} size={4.4} opacity={calm ? 0.3 : 0.5} position={[0, 0, -1.7]} />

      <ContactShadow size={2.4} opacity={calm ? 0.1 : 0.16} y={-1.16} />

      <group ref={halo}>
        <mesh rotation={[Math.PI / 2.2, 0.3, 0]}>
          <torusGeometry args={[1.24, 0.006, 10, 160]} />
          <meshStandardMaterial
            color={palette.accent2}
            metalness={0.9}
            roughness={0.3}
            emissive={palette.accent2}
            emissiveIntensity={calm ? 0.08 : 0.24}
          />
        </mesh>
      </group>
    </group>
  )
}

/* ---------- optional Blender model, loaded from /public/models ---------- */

function FittedModel({ src }: { src: string }) {
  const gltf = useLoader(GLTFLoader, src)
  const object = useMemo(() => {
    const clone = gltf.scene.clone(true)
    const box = new THREE.Box3().setFromObject(clone)
    const size = new THREE.Vector3()
    const center = new THREE.Vector3()
    box.getSize(size)
    box.getCenter(center)
    const scale = 1.5 / (Math.max(size.x, size.y, size.z) || 1)
    clone.scale.setScalar(scale)
    clone.position.copy(center).multiplyScalar(-scale)
    clone.traverse((node) => {
      node.castShadow = true
      node.receiveShadow = true
    })
    return clone
  }, [gltf])
  return <primitive object={object} />
}

let heroModel: Promise<string | null> | null = null

function loadHeroModel() {
  if (!heroModel) {
    heroModel = fetch(`${import.meta.env.BASE_URL}models/manifest.json`)
      .then((response) => (response.ok ? response.json() : null))
      .then((data: { hero?: string | null } | null) =>
        data?.hero ? `${import.meta.env.BASE_URL}models/${data.hero}` : null,
      )
      .catch(() => null)
  }
  return heroModel
}

function useHeroModel() {
  const [src, setSrc] = useState<string | null>(null)
  useEffect(() => {
    let live = true
    loadHeroModel().then((value) => live && setSrc(value))
    return () => {
      live = false
    }
  }, [])
  return src
}

/* ---------- canvases ---------- */

const renderer = {
  antialias: true,
  alpha: true,
  powerPreference: 'low-power' as const,
}

function AutoInvalidate({ token }: { token: string }) {
  const invalidate = useThree((state) => state.invalidate)
  useEffect(() => {
    invalidate()
  }, [invalidate, token])
  return null
}

export function SceneBackdrop({ calm, paused }: { calm: boolean; paused: boolean }) {
  const palette = useScenePalette()
  const still = calm || paused
  return (
    <div className="scene-layer" aria-hidden="true">
      <Canvas
        className="scene-canvas"
        dpr={[1, 1.6]}
        camera={{ position: [0, 1, 9], fov: 44 }}
        gl={renderer}
        frameloop={still ? 'demand' : 'always'}
      >
        <BackdropWorld palette={palette} calm={calm} />
        <ParallaxRig calm={calm} />
        {still ? <AutoInvalidate token={`${palette.bg}${palette.accent}${calm}${paused}`} /> : null}
      </Canvas>
    </div>
  )
}

export function HeroOrb({ calm, active, level }: { calm: boolean; active: number; level: number }) {
  const palette = useScenePalette()
  const model = useHeroModel()
  return (
    <Canvas
      dpr={[1, 1.6]}
      camera={{ position: [0, 0.55, 4.6], fov: 42 }}
      gl={renderer}
      frameloop={calm ? 'demand' : 'always'}
    >
      <LookAt target={[0, 0, 0]} />
      <HeroSculpture palette={palette} calm={calm} active={active} level={level} model={model} />
      {calm ? <AutoInvalidate token={`${palette.bg}${palette.accent}${active}${level}`} /> : null}
    </Canvas>
  )
}

export function BreathCanvas({
  calm,
  target,
  duration,
  running,
}: {
  calm: boolean
  target: number
  duration: number
  running: boolean
}) {
  const palette = useScenePalette()
  return (
    <Canvas
      dpr={[1, 1.6]}
      camera={{ position: [0, 0.55, 2.95], fov: 40 }}
      gl={renderer}
      frameloop={running ? 'always' : 'demand'}
    >
      <LookAt target={[0, 0, 0]} />
      <BreathSculpture palette={palette} calm={calm} target={target} duration={duration} />
      {running ? null : <AutoInvalidate token={`${palette.bg}${target}${duration}`} />}
    </Canvas>
  )
}
