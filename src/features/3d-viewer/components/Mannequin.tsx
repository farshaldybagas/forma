import { useMemo, useRef } from 'react'
import { useFrame, type ThreeElements } from '@react-three/fiber'
import { Color, MathUtils, type MeshStandardMaterial } from 'three'
import type { MuscleId } from '@/features/workout/domain/types'

type MeshProps = ThreeElements['mesh']
type Role = 'primary' | 'secondary' | 'neutral'

const BASE = new Color('#1a2620')
const MUSCLE_IDLE = new Color('#22342b')
const PRIMARY = new Color('#10b981')
const SECONDARY = new Color('#38bdf8')
const BLACK = new Color('#000000')
const EMERALD_EMISSIVE = new Color('#0b7a57')
const SKY_EMISSIVE = new Color('#0b5f7a')

function PartMaterial({ role, base }: { role: Role; base?: 'base' | 'muscle' }) {
  const ref = useRef<MeshStandardMaterial>(null)
  const targetColor = useMemo(
    () => (role === 'primary' ? PRIMARY : role === 'secondary' ? SECONDARY : base === 'base' ? BASE : MUSCLE_IDLE),
    [role, base],
  )
  const targetEmissive = useMemo(
    () => (role === 'primary' ? EMERALD_EMISSIVE : role === 'secondary' ? SKY_EMISSIVE : BLACK),
    [role],
  )

  useFrame((_, delta) => {
    const material = ref.current
    if (!material) return
    const speed = 1 - Math.exp(-8 * delta)
    material.color.lerp(targetColor, speed)
    material.emissive.lerp(targetEmissive, speed)
    material.emissiveIntensity = MathUtils.damp(
      material.emissiveIntensity,
      role === 'primary' ? 0.55 : role === 'secondary' ? 0.4 : 0,
      7,
      delta,
    )
  })

  return (
    <meshStandardMaterial
      ref={ref}
      color={base === 'base' ? '#1a2620' : '#22342b'}
      emissive="#000000"
      roughness={role === 'neutral' ? 0.82 : 0.38}
      metalness={0.18}
      flatShading
    />
  )
}

interface BodyPartProps extends MeshProps {
  muscle?: MuscleId
  base?: 'base' | 'muscle'
  primarySet: Set<MuscleId>
  secondarySet: Set<MuscleId>
  children: React.ReactNode
}

function BodyPart({ muscle, base, primarySet, secondarySet, children, ...props }: BodyPartProps) {
  const role: Role = muscle
    ? primarySet.has(muscle)
      ? 'primary'
      : secondarySet.has(muscle)
        ? 'secondary'
        : 'neutral'
    : 'neutral'
  return (
    <mesh {...props}>
      {children}
      <PartMaterial role={role} base={base} />
    </mesh>
  )
}

function Arm({
  side,
  primarySet,
  secondarySet,
}: {
  side: 1 | -1
  primarySet: Set<MuscleId>
  secondarySet: Set<MuscleId>
}) {
  const x = side * 0.57
  return (
    <group>
      <BodyPart
        muscle="shoulders"
        base="muscle"
        primarySet={primarySet}
        secondarySet={secondarySet}
        position={[x, 2.24, 0]}
        scale={[1.05, 0.95, 1.05]}
      >
        <icosahedronGeometry args={[0.19, 1]} />
      </BodyPart>
      <BodyPart
        position={[side * 0.63, 1.92, 0]}
        rotation={[0, 0, side * -0.045]}
        primarySet={primarySet}
        secondarySet={secondarySet}
      >
        <capsuleGeometry args={[0.11, 0.4, 3, 7]} />
      </BodyPart>
      <BodyPart
        muscle="biceps"
        primarySet={primarySet}
        secondarySet={secondarySet}
        position={[side * 0.635, 1.95, 0.085]}
        scale={[0.75, 0.95, 0.5]}
      >
        <icosahedronGeometry args={[0.13, 1]} />
      </BodyPart>
      <BodyPart
        muscle="triceps"
        primarySet={primarySet}
        secondarySet={secondarySet}
        position={[side * 0.635, 1.9, -0.075]}
        scale={[0.78, 1.15, 0.5]}
      >
        <icosahedronGeometry args={[0.13, 1]} />
      </BodyPart>
      <BodyPart
        position={[side * 0.65, 1.64, 0]}
        primarySet={primarySet}
        secondarySet={secondarySet}
      >
        <icosahedronGeometry args={[0.105, 1]} />
      </BodyPart>
      <BodyPart
        muscle="forearms"
        base="muscle"
        primarySet={primarySet}
        secondarySet={secondarySet}
        position={[side * 0.665, 1.43, 0]}
        rotation={[0, 0, side * -0.03]}
      >
        <capsuleGeometry args={[0.098, 0.32, 3, 7]} />
      </BodyPart>
      <BodyPart position={[side * 0.68, 1.19, 0.015]} scale={[0.85, 0.9, 0.7]} primarySet={primarySet} secondarySet={secondarySet}>
        <icosahedronGeometry args={[0.1, 1]} />
      </BodyPart>
    </group>
  )
}

function Leg({
  side,
  primarySet,
  secondarySet,
}: {
  side: 1 | -1
  primarySet: Set<MuscleId>
  secondarySet: Set<MuscleId>
}) {
  const x = side * 0.22
  return (
    <group>
      <BodyPart
        position={[x, 0.92, 0]}
        primarySet={primarySet}
        secondarySet={secondarySet}
      >
        <capsuleGeometry args={[0.165, 0.42, 3, 8]} />
      </BodyPart>
      <BodyPart
        muscle="quads"
        primarySet={primarySet}
        secondarySet={secondarySet}
        position={[x, 0.94, 0.115]}
        scale={[1, 1.12, 0.46]}
      >
        <icosahedronGeometry args={[0.15, 1]} />
      </BodyPart>
      <BodyPart
        muscle="hamstrings"
        primarySet={primarySet}
        secondarySet={secondarySet}
        position={[x, 0.9, -0.125]}
        scale={[0.95, 1.18, 0.45]}
      >
        <icosahedronGeometry args={[0.15, 1]} />
      </BodyPart>
      <BodyPart position={[x, 0.59, 0.015]} primarySet={primarySet} secondarySet={secondarySet}>
        <icosahedronGeometry args={[0.145, 1]} />
      </BodyPart>
      <BodyPart
        position={[x, 0.32, -0.01]}
        primarySet={primarySet}
        secondarySet={secondarySet}
      >
        <capsuleGeometry args={[0.115, 0.34, 3, 7]} />
      </BodyPart>
      <BodyPart
        muscle="calves"
        primarySet={primarySet}
        secondarySet={secondarySet}
        position={[x, 0.36, -0.085]}
        scale={[0.9, 1.15, 0.55]}
      >
        <icosahedronGeometry args={[0.12, 1]} />
      </BodyPart>
      <BodyPart position={[x, 0.045, 0.075]} scale={[0.8, 0.4, 1.45]} primarySet={primarySet} secondarySet={secondarySet}>
        <boxGeometry args={[0.22, 0.14, 0.34]} />
      </BodyPart>
    </group>
  )
}

export function Mannequin({
  primaryMuscles,
  secondaryMuscles,
}: {
  primaryMuscles: MuscleId[]
  secondaryMuscles: MuscleId[]
}) {
  const primarySet = useMemo(() => new Set(primaryMuscles), [primaryMuscles])
  const secondarySet = useMemo(() => new Set(secondaryMuscles), [secondaryMuscles])

  return (
    <group position={[0, 0, 0]}>
      {/* Head & neck */}
      <BodyPart position={[0, 2.78, 0]} scale={[0.88, 1.08, 0.92]} primarySet={primarySet} secondarySet={secondarySet}>
        <icosahedronGeometry args={[0.28, 1]} />
      </BodyPart>
      <BodyPart position={[0, 2.5, 0]} primarySet={primarySet} secondarySet={secondarySet}>
        <cylinderGeometry args={[0.105, 0.13, 0.18, 7]} />
      </BodyPart>

      {/* Torso base */}
      <BodyPart position={[0, 1.78, 0]} scale={[0.98, 1.04, 0.7]} primarySet={primarySet} secondarySet={secondarySet}>
        <icosahedronGeometry args={[0.5, 1]} />
      </BodyPart>
      <BodyPart position={[0, 2.12, 0]} scale={[1.18, 0.82, 0.78]} primarySet={primarySet} secondarySet={secondarySet}>
        <icosahedronGeometry args={[0.5, 1]} />
      </BodyPart>
      <BodyPart position={[0, 1.34, 0]} scale={[1, 0.62, 0.72]} primarySet={primarySet} secondarySet={secondarySet}>
        <icosahedronGeometry args={[0.45, 1]} />
      </BodyPart>

      {/* Chest */}
      <BodyPart
        muscle="chest"
        base="muscle"
        primarySet={primarySet}
        secondarySet={secondarySet}
        position={[-0.21, 2.18, 0.3]}
        rotation={[0, 0.08, -0.06]}
        scale={[1.05, 0.72, 0.45]}
      >
        <icosahedronGeometry args={[0.205, 1]} />
      </BodyPart>
      <BodyPart
        muscle="chest"
        base="muscle"
        primarySet={primarySet}
        secondarySet={secondarySet}
        position={[0.21, 2.18, 0.3]}
        rotation={[0, -0.08, 0.06]}
        scale={[1.05, 0.72, 0.45]}
      >
        <icosahedronGeometry args={[0.205, 1]} />
      </BodyPart>

      {/* Shoulders / traps */}
      <BodyPart
        muscle="traps"
        base="muscle"
        primarySet={primarySet}
        secondarySet={secondarySet}
        position={[0, 2.4, -0.1]}
        scale={[1.45, 0.3, 0.55]}
      >
        <icosahedronGeometry args={[0.24, 1]} />
      </BodyPart>

      {/* Back: upper back, lats, lower back */}
      <BodyPart
        muscle="upperBack"
        base="muscle"
        primarySet={primarySet}
        secondarySet={secondarySet}
        position={[-0.19, 2.02, -0.28]}
        rotation={[0.08, 0, 0.15]}
        scale={[0.85, 1.1, 0.25]}
      >
        <icosahedronGeometry args={[0.23, 1]} />
      </BodyPart>
      <BodyPart
        muscle="upperBack"
        base="muscle"
        primarySet={primarySet}
        secondarySet={secondarySet}
        position={[0.19, 2.02, -0.28]}
        rotation={[0.08, 0, -0.15]}
        scale={[0.85, 1.1, 0.25]}
      >
        <icosahedronGeometry args={[0.23, 1]} />
      </BodyPart>
      <BodyPart
        muscle="lats"
        base="muscle"
        primarySet={primarySet}
        secondarySet={secondarySet}
        position={[-0.36, 1.82, -0.16]}
        rotation={[0, 0, 0.28]}
        scale={[0.55, 1.3, 0.42]}
      >
        <icosahedronGeometry args={[0.24, 1]} />
      </BodyPart>
      <BodyPart
        muscle="lats"
        base="muscle"
        primarySet={primarySet}
        secondarySet={secondarySet}
        position={[0.36, 1.82, -0.16]}
        rotation={[0, 0, -0.28]}
        scale={[0.55, 1.3, 0.42]}
      >
        <icosahedronGeometry args={[0.24, 1]} />
      </BodyPart>
      <BodyPart
        muscle="lowerBack"
        base="muscle"
        primarySet={primarySet}
        secondarySet={secondarySet}
        position={[0, 1.55, -0.24]}
        scale={[1.1, 0.55, 0.35]}
      >
        <icosahedronGeometry args={[0.2, 1]} />
      </BodyPart>

      {/* Abs & obliques */}
      {[1.82, 1.68, 1.54].map((y) => (
        <group key={y}>
          <BodyPart
            muscle="abs"
            base="muscle"
            primarySet={primarySet}
            secondarySet={secondarySet}
            position={[-0.095, y, 0.265]}
            scale={[0.72, 0.46, 0.28]}
          >
            <icosahedronGeometry args={[0.115, 1]} />
          </BodyPart>
          <BodyPart
            muscle="abs"
            base="muscle"
            primarySet={primarySet}
            secondarySet={secondarySet}
            position={[0.095, y, 0.265]}
            scale={[0.72, 0.46, 0.28]}
          >
            <icosahedronGeometry args={[0.115, 1]} />
          </BodyPart>
        </group>
      ))}
      <BodyPart
        muscle="obliques"
        base="muscle"
        primarySet={primarySet}
        secondarySet={secondarySet}
        position={[-0.32, 1.63, 0.17]}
        rotation={[0, 0, -0.22]}
        scale={[0.42, 1.15, 0.5]}
      >
        <icosahedronGeometry args={[0.16, 1]} />
      </BodyPart>
      <BodyPart
        muscle="obliques"
        base="muscle"
        primarySet={primarySet}
        secondarySet={secondarySet}
        position={[0.32, 1.63, 0.17]}
        rotation={[0, 0, 0.22]}
        scale={[0.42, 1.15, 0.5]}
      >
        <icosahedronGeometry args={[0.16, 1]} />
      </BodyPart>

      {/* Glutes */}
      <BodyPart
        muscle="glutes"
        base="muscle"
        primarySet={primarySet}
        secondarySet={secondarySet}
        position={[-0.18, 1.23, -0.19]}
        scale={[1, 0.85, 0.8]}
      >
        <icosahedronGeometry args={[0.23, 1]} />
      </BodyPart>
      <BodyPart
        muscle="glutes"
        base="muscle"
        primarySet={primarySet}
        secondarySet={secondarySet}
        position={[0.18, 1.23, -0.19]}
        scale={[1, 0.85, 0.8]}
      >
        <icosahedronGeometry args={[0.23, 1]} />
      </BodyPart>

      <Arm side={-1} primarySet={primarySet} secondarySet={secondarySet} />
      <Arm side={1} primarySet={primarySet} secondarySet={secondarySet} />
      <Leg side={-1} primarySet={primarySet} secondarySet={secondarySet} />
      <Leg side={1} primarySet={primarySet} secondarySet={secondarySet} />
    </group>
  )
}
