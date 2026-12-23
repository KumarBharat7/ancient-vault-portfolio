import React, { Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';

function ScrollRoller({ positionY, rollAngle, parchmentTex }) {
  return (
    <group position={[0, positionY, 0.08]}>
      {/* Rolled parchment cylinder */}
      <mesh rotation={[rollAngle, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.21, 0.21, 3.85, 28]} />
        <meshStandardMaterial
          map={parchmentTex}
          color="#faf6ee"
          roughness={0.72}
          metalness={0.02}
        />
      </mesh>

      {/* Dark carved teakwood inner rod */}
      <mesh rotation={[rollAngle, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.078, 0.078, 4.48, 20]} />
        <meshStandardMaterial color="#3c200d" roughness={0.62} metalness={0.12} />
      </mesh>

      {/* Left & Right ornate brass finial collars & knobs */}
      {[-1.96, 1.96].map((xPos, i) => (
        <mesh key={i} position={[xPos, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.228, 0.228, 0.07, 24]} />
          <meshStandardMaterial color="#c9963b" roughness={0.34} metalness={0.85} />
        </mesh>
      ))}

      {[-2.28, 2.28].map((xPos, i) => (
        <group key={i} position={[xPos, 0, 0]}>
          <mesh>
            <sphereGeometry args={[0.105, 18, 18]} />
            <meshStandardMaterial color="#d4a043" roughness={0.32} metalness={0.86} />
          </mesh>
          <mesh position={[xPos > 0 ? 0.1 : -0.1, 0, 0]}>
            <sphereGeometry args={[0.055, 14, 14]} />
            <meshStandardMaterial color="#8f5d1a" roughness={0.42} metalness={0.78} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

const BASE_HALF_HEIGHT = 7.2 * Math.tan((44 * Math.PI) / 360);

function ClothParchmentRig({ unrollRef, feedRef }) {
  const { camera, size } = useThree();
  const baseTex = useTexture('./assets/plain-parchment.webp');
  const meshRef = useRef(null);
  const topRollerRef = useRef(null);
  const botRollerRef = useRef(null);

  const stageAspect = Math.max(0.38, size.width / Math.max(1, size.height));
  const isCompactStage = stageAspect < 0.78;
  const neededHalfW = isCompactStage ? 2.36 : 2.52;
  const neededHalfH = Math.max(BASE_HALF_HEIGHT, neededHalfW / stageAspect);
  const spanScale = neededHalfH / BASE_HALF_HEIGHT;
  const targetCamZ = neededHalfH / Math.tan((44 * Math.PI) / 360);

  useEffect(() => {
    camera.position.z = targetCamZ;
    camera.updateProjectionMatrix();
  }, [camera, targetCamZ]);

  const parchmentTex = useMemo(() => {
    const cloned = baseTex.clone();
    cloned.colorSpace = THREE.SRGBColorSpace;
    cloned.wrapS = THREE.ClampToEdgeWrapping;
    cloned.wrapT = THREE.RepeatWrapping;
    cloned.anisotropy = 4;
    cloned.needsUpdate = true;
    return cloned;
  }, [baseTex]);

  // Store rest vertex positions once for cloth/curl deformation
  const geometry = useMemo(() => new THREE.PlaneGeometry(3.78, 1, 16, 34), []);
  const restPos = useMemo(() => {
    return Float32Array.from(geometry.attributes.position.array);
  }, [geometry]);

  const smoothUnroll = useRef(0.05);
  const smoothFeed = useRef(0);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    smoothUnroll.current = THREE.MathUtils.lerp(
      smoothUnroll.current,
      unrollRef.current,
      0.16
    );
    smoothFeed.current = THREE.MathUtils.lerp(
      smoothFeed.current,
      feedRef.current,
      0.16
    );

    const u = Math.max(0.04, Math.min(1, smoothUnroll.current));
    const f = smoothFeed.current;

    // Scales vertically with tall portrait mobile stages while keeping exact CSS percentage alignment
    const topY = 2.42 * spanScale;
    const maxSpan = 4.84 * spanScale;
    const span = Math.max(0.28, u * maxSpan);
    const botY = topY - span;

    if (meshRef.current) {
      meshRef.current.position.y = (topY + botY) / 2;

      const posAttr = geometry.attributes.position;
      const uvAttr = geometry.attributes.uv;
      for (let i = 0; i < posAttr.count; i++) {
        const rx = restPos[i * 3];
        const ry = restPos[i * 3 + 1];
        const worldY = ry * span;
        const normFromCenter = ry * 2;

        const edgeDist = Math.max(0, Math.abs(normFromCenter) - 0.78) / 0.22;
        const curlZ = -Math.pow(edgeDist, 2) * 0.14;

        const waveZ =
          Math.sin(worldY * 2.2 + t * 1.45) * 0.015 +
          Math.cos(rx * 1.7 + t * 0.9) * 0.01;

        posAttr.setXYZ(i, rx, worldY, curlZ + waveZ);

        const vCoord = 0.5 - ry * (span / maxSpan) - f * 0.85;
        uvAttr.setY(i, vCoord);
      }
      posAttr.needsUpdate = true;
      uvAttr.needsUpdate = true;
      geometry.computeVertexNormals();
    }

    if (topRollerRef.current && botRollerRef.current) {
      topRollerRef.current.position.y = topY;
      botRollerRef.current.position.y = botY;
      topRollerRef.current.rotation.x = -f * 8.5;
      botRollerRef.current.rotation.x = u * 9.0 + f * 8.5;
    }
  });

  return (
    <group>
      <group ref={topRollerRef} position={[0, 2.42 * spanScale, 0.08]}>
        <ScrollRoller positionY={0} rollAngle={0} parchmentTex={parchmentTex} />
      </group>

      <mesh ref={meshRef} geometry={geometry} position={[0, 0, -0.02]}>
        <meshStandardMaterial
          map={parchmentTex}
          color="#ffffff"
          emissive="#fffdf8"
          emissiveIntensity={0.62}
          roughness={0.86}
          metalness={0.01}
          side={THREE.DoubleSide}
        />
      </mesh>

      <group ref={botRollerRef} position={[0, 2.1 * spanScale, 0.08]}>
        <ScrollRoller positionY={0} rollAngle={0} parchmentTex={parchmentTex} />
      </group>
    </group>
  );
}

export default function VerticalScroll3D({ unrollRef, feedRef }) {
  return (
    <Canvas
      dpr={[1, 2]}
      camera={{ position: [0, 0, 7.2], fov: 44, near: 0.1, far: 30 }}
      gl={{
        alpha: true,
        antialias: true,
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.05
      }}
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 1
      }}
    >
      <ambientLight intensity={1.45} color="#fffcf6" />
      <directionalLight position={[1.5, 4, 6]} intensity={0.95} color="#fff7e8" />
      <pointLight position={[-2.5, -1.5, 4]} intensity={0.45} color="#ffe3b3" />
      <Suspense fallback={null}>
        <ClothParchmentRig unrollRef={unrollRef} feedRef={feedRef} />
      </Suspense>
    </Canvas>
  );
}
