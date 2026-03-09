import { useRef, useEffect, Suspense } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Float, useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import type { Group, Mesh } from 'three'
import earthUrl from './Earth.glb?url'

useGLTF.preload(earthUrl)

function LoadingPlaceholder() {
  const meshRef = useRef<Mesh>(null)
  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.rotation.y = state.clock.elapsedTime * 0.5
    }
  })
  return (
    <mesh ref={meshRef}>
      <sphereGeometry args={[1.2, 16, 12]} />
      <meshStandardMaterial color="#e8e4df" wireframe />
    </mesh>
  )
}

function EarthModel() {
  const groupRef = useRef<Group>(null)
  const { scene } = useGLTF(earthUrl)

  useEffect(() => {
    if (scene) {
      const box = new THREE.Box3().setFromObject(scene)
      const center = box.getCenter(new THREE.Vector3())
      scene.position.sub(center)
    }
  }, [scene])

  useFrame((state) => {
    if (groupRef.current) {
      groupRef.current.rotation.y = state.clock.elapsedTime * 0.15
    }
  })

  return (
    <Float speed={1.2} rotationIntensity={0.15} floatIntensity={0.4}>
      <group ref={groupRef} position={[0, 0, 0]}>
        <primitive object={scene} scale={2} />
      </group>
    </Float>
  )
}

function CameraSetup() {
  const { camera } = useThree()
  useEffect(() => {
    camera.lookAt(0, 0, 0)
  }, [camera])
  return null
}

export default function Scene3D() {
  return (
    <Canvas
      camera={{ position: [0, 0, 5], fov: 45 }}
      gl={{
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      }}
      dpr={1}
      style={{ background: 'transparent' }}
    >
      <CameraSetup />
      <ambientLight intensity={0.9} />
      <directionalLight position={[5, 5, 5]} intensity={1} />
      <directionalLight position={[-3, 2, -3]} intensity={0.4} />
      <Suspense fallback={<LoadingPlaceholder />}>
        <EarthModel />
      </Suspense>
    </Canvas>
  )
}
