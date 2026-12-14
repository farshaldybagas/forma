import { Suspense, useEffect, useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { Mannequin } from './Mannequin'
import type { MuscleId } from '@/features/workout/domain/types'
import { useMediaQuery } from '@/shared/hooks/useNow'
import { cn } from '@/shared/lib/utils'

function SceneLights() {
  return (
    <>
      <ambientLight intensity={0.65} color="#c8f5e1" />
      <hemisphereLight intensity={0.5} color="#e8fff5" groundColor="#06100c" />
      <directionalLight position={[3.5, 5, 4]} intensity={2.4} color="#f0fff8" />
      <directionalLight position={[-4, 2.5, -2.5]} intensity={1.35} color="#38bdf8" />
      <pointLight position={[0, 1.4, 3.4]} intensity={9} distance={8} decay={2} color="#10b981" />
      <pointLight position={[0, 2.7, -2.8]} intensity={7} distance={7} decay={2} color="#0ea5e9" />
    </>
  )
}

function Stage() {
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]} receiveShadow>
        <circleGeometry args={[1.35, 48]} />
        <meshBasicMaterial color="#0b1511" transparent opacity={0.55} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, 0]}>
        <ringGeometry args={[0.92, 0.945, 64]} />
        <meshBasicMaterial color="#10b981" transparent opacity={0.24} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, 0]}>
        <ringGeometry args={[1.3, 1.31, 64]} />
        <meshBasicMaterial color="#10b981" transparent opacity={0.08} />
      </mesh>
    </>
  )
}

export function MannequinCanvas({
  primaryMuscles,
  secondaryMuscles,
  className,
}: {
  primaryMuscles: MuscleId[]
  secondaryMuscles: MuscleId[]
  className?: string
}) {
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)')
  const [autoRotate, setAutoRotate] = useState(!reducedMotion)
  const resumeTimer = useRef<number | null>(null)

  useEffect(() => {
    setAutoRotate(!reducedMotion)
  }, [reducedMotion])

  useEffect(
    () => () => {
      if (resumeTimer.current) window.clearTimeout(resumeTimer.current)
    },
    [],
  )

  return (
    <div className={cn('relative h-full w-full', className)}>
      <Canvas
        dpr={[1, 1.75]}
        camera={{ position: [0, 1.6, 6.6], fov: 30, near: 0.1, far: 50 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        style={{ background: 'transparent' }}
      >
        <Suspense fallback={null}>
          <SceneLights />
          <Stage />
          <group position={[0, -0.02, 0]}>
            <Mannequin primaryMuscles={primaryMuscles} secondaryMuscles={secondaryMuscles} />
          </group>
          <OrbitControls
            makeDefault
            target={[0, 1.5, 0]}
            enablePan={false}
            enableDamping
            dampingFactor={0.075}
            rotateSpeed={0.8}
            zoomSpeed={0.55}
            minDistance={4.2}
            maxDistance={8.5}
            minPolarAngle={0.55}
            maxPolarAngle={1.78}
            autoRotate={autoRotate}
            autoRotateSpeed={0.85}
            onStart={() => {
              setAutoRotate(false)
              if (resumeTimer.current) window.clearTimeout(resumeTimer.current)
            }}
            onEnd={() => {
              if (resumeTimer.current) window.clearTimeout(resumeTimer.current)
              resumeTimer.current = window.setTimeout(() => setAutoRotate(true), 3200)
            }}
          />
        </Suspense>
      </Canvas>
    </div>
  )
}
