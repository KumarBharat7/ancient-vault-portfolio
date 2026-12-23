import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html, useTexture } from '@react-three/drei';
import gsap from 'gsap';
import * as THREE from 'three';

function createSoftShadowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(64, 64, 12, 64, 64, 62);
  grad.addColorStop(0, 'rgba(4, 2, 1, 0.82)');
  grad.addColorStop(0.55, 'rgba(4, 2, 1, 0.45)');
  grad.addColorStop(1, 'rgba(4, 2, 1, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates deterministic scattered 3D gold coins and faceted gemstones
 * nestled inside the velvet interior of the chest.
 */
function ChestTreasureBed({ isOpen }) {
  const coins = useMemo(() => {
    let seed = 91823;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const arr = [];
    for (let i = 0; i < 38; i++) {
      arr.push({
        x: (rand() - 0.5) * 1.48,
        y: 0.72 + rand() * 0.055,
        z: (rand() - 0.5) * 0.72,
        rx: (rand() - 0.5) * 0.45,
        rz: (rand() - 0.5) * 0.45,
        s: 0.82 + rand() * 0.32
      });
    }
    return arr;
  }, []);

  const gems = useMemo(
    () => [
      { x: -0.46, y: 0.76, z: 0.14, color: '#d42038', scale: 0.058 },
      { x: 0.34, y: 0.77, z: -0.1, color: '#1b8f52', scale: 0.062 },
      { x: -0.12, y: 0.76, z: 0.22, color: '#2466c2', scale: 0.054 },
      { x: 0.58, y: 0.75, z: 0.18, color: '#d42038', scale: 0.05 },
      { x: -0.62, y: 0.75, z: -0.16, color: '#2466c2', scale: 0.052 },
      { x: 0.12, y: 0.77, z: -0.22, color: '#e69b1e', scale: 0.056 },
      { x: -0.28, y: 0.75, z: -0.05, color: '#1b8f52', scale: 0.048 }
    ],
    []
  );

  return (
    <group>
      {/* Crimson Velvet Cushion Bed */}
      <mesh position={[0, 0.69, 0]}>
        <boxGeometry args={[1.76, 0.08, 1.0]} />
        <meshStandardMaterial color="#4c0f11" roughness={0.92} metalness={0.04} />
      </mesh>

      {/* Gold Coins */}
      {coins.map((c, idx) => (
        <mesh
          key={`coin-${idx}`}
          position={[c.x, c.y, c.z]}
          rotation={[c.rx, 0, c.rz]}
          scale={[c.s, c.s, c.s]}
        >
          <cylinderGeometry args={[0.065, 0.065, 0.016, 14]} />
          <meshStandardMaterial
            color="#f5c656"
            roughness={0.26}
            metalness={0.92}
            emissive="#5c3905"
            emissiveIntensity={isOpen ? 0.35 : 0}
          />
        </mesh>
      ))}

      {/* Faceted Gems */}
      {gems.map((g, idx) => (
        <mesh
          key={`gem-${idx}`}
          position={[g.x, g.y, g.z]}
          rotation={[0.4 * idx, 0.6 * idx, 0.25]}
        >
          <octahedronGeometry args={[g.scale, 0]} />
          <meshStandardMaterial
            color={g.color}
            roughness={0.14}
            metalness={0.25}
            emissive={g.color}
            emissiveIntensity={isOpen ? 0.28 : 0}
          />
        </mesh>
      ))}
    </group>
  );
}

export default function TreasureChest({
  isOpen,
  layout,
  onToggle,
  onLidCloseStart,
  hiddenPrompt
}) {
  const chestGroupRef = useRef(null);
  const lidGroupRef = useRef(null);
  const glowLightRef = useRef(null);
  const prevOpenRef = useRef(isOpen);
  const lidCloseStartRef = useRef(onLidCloseStart);
  lidCloseStartRef.current = onLidCloseStart;
  const [hovered, setHovered] = useState(false);
  const shadowTex = useMemo(() => createSoftShadowTexture(), []);
  const tmpScaleVec = useMemo(() => new THREE.Vector3(1, 1, 1), []);

  const [woodTex, brassTex, sealTex] = useTexture([
    './assets/chest-wood.webp',
    './assets/chest-brass.webp',
    './assets/wax-seal.webp'
  ]);

  useMemo(() => {
    woodTex.colorSpace = THREE.SRGBColorSpace;
    woodTex.wrapS = THREE.RepeatWrapping;
    woodTex.wrapT = THREE.RepeatWrapping;
    woodTex.anisotropy = 16;

    brassTex.colorSpace = THREE.SRGBColorSpace;
    brassTex.wrapS = THREE.RepeatWrapping;
    brassTex.wrapT = THREE.RepeatWrapping;
    brassTex.anisotropy = 16;

    sealTex.colorSpace = THREE.SRGBColorSpace;
  }, [woodTex, brassTex, sealTex]);

  useEffect(() => {
    document.body.style.cursor = hovered ? 'pointer' : 'auto';
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, [hovered]);

  useEffect(() => {
    if (!lidGroupRef.current) return;
    gsap.killTweensOf(lidGroupRef.current.rotation);
    if (glowLightRef.current) gsap.killTweensOf(glowLightRef.current);

    if (isOpen) {
      gsap.to(lidGroupRef.current.rotation, {
        x: -1.62,
        duration: 1.35,
        ease: 'back.out(1.2)'
      });
      if (glowLightRef.current) {
        gsap.to(glowLightRef.current, {
          intensity: 3.4,
          duration: 1.25,
          delay: 0.65,
          ease: 'power2.out'
        });
      }
    } else if (prevOpenRef.current) {
      // Wait for settling motes to stream out first, THEN swing the lid shut
      gsap.to(lidGroupRef.current.rotation, {
        x: 0,
        duration: 0.72,
        delay: 0.62,
        ease: 'power3.inOut',
        onStart: () => lidCloseStartRef.current?.()
      });
      if (glowLightRef.current) {
        gsap.to(glowLightRef.current, {
          intensity: 0.15,
          duration: 0.55,
          delay: 0.35
        });
      }
    }
    prevOpenRef.current = isOpen;
  }, [isOpen]);

  const baseChestScale = layout?.chestScale ?? 1;
  const chestPos = layout?.chestPos ?? [0, -0.88, -0.15];

  useFrame(() => {
    if (chestGroupRef.current && !isOpen) {
      const targetScale = baseChestScale * (hovered ? 1.032 : 1.0);
      tmpScaleVec.set(targetScale, targetScale, targetScale);
      chestGroupRef.current.scale.lerp(tmpScaleVec, 0.1);
    } else if (chestGroupRef.current && isOpen) {
      tmpScaleVec.set(baseChestScale, baseChestScale, baseChestScale);
      chestGroupRef.current.scale.lerp(tmpScaleVec, 0.1);
    }
  });

  const woodMatProps = {
    map: woodTex,
    bumpMap: woodTex,
    bumpScale: 0.032,
    color: '#e5be92',
    roughness: 0.72,
    metalness: 0.08
  };

  const woodFrameMatProps = {
    map: woodTex,
    bumpMap: woodTex,
    bumpScale: 0.024,
    color: '#b88c60',
    roughness: 0.68,
    metalness: 0.12
  };

  const brassMatProps = {
    map: brassTex,
    bumpMap: brassTex,
    bumpScale: 0.025,
    color: hovered && !isOpen ? '#ffe8a3' : '#f0c46c',
    roughness: 0.3,
    metalness: 0.86,
    emissive: hovered && !isOpen ? '#5c3c09' : '#1f1103',
    emissiveIntensity: hovered && !isOpen ? 0.45 : 0.16
  };

  const strapXPositions = [-0.89, -0.36, 0.36, 0.89];
  const baseRivetYs = [0.16, 0.39, 0.62];
  const lidRivetAngles = [0.22, 0.55, 0.9, 1.28, 1.86, 2.24, 2.59, 2.92];

  return (
    <group
      ref={chestGroupRef}
      position={chestPos}
      scale={[baseChestScale, baseChestScale, baseChestScale]}
      rotation={[0.14, 0, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
      }}
      onPointerOut={() => setHovered(false)}
    >
      {/* Soft radial contact shadow seated behind & beneath the chest */}
      <mesh position={[0, 0.015, -0.18]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2.85, 2.02]} />
        <meshBasicMaterial map={shadowTex} transparent depthWrite={false} />
      </mesh>

      {/* Four Carved Corner Feet */}
      {[
        [-0.86, 0.04, 0.5],
        [0.86, 0.04, 0.5],
        [-0.86, 0.04, -0.5],
        [0.86, 0.04, -0.5]
      ].map(([fx, fy, fz], idx) => (
        <mesh key={`foot-${idx}`} position={[fx, fy, fz]} castShadow receiveShadow>
          <boxGeometry args={[0.24, 0.09, 0.22]} />
          <meshStandardMaterial {...woodFrameMatProps} />
        </mesh>
      ))}

      {/* Main Wooden Plank Body */}
      <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.92, 0.72, 1.14]} />
        <meshStandardMaterial {...woodMatProps} />
      </mesh>

      {/* Raised Outer Timber Framing Rails (3D recessed panel depth) */}
      <mesh position={[0, 0.1, 0]} castShadow>
        <boxGeometry args={[1.98, 0.08, 1.2]} />
        <meshStandardMaterial {...woodFrameMatProps} />
      </mesh>
      {[-0.95, 0.95].map((cx, i) => (
        <mesh key={`stile-${i}`} position={[cx, 0.42, 0]} castShadow>
          <boxGeometry args={[0.08, 0.72, 1.2]} />
          <meshStandardMaterial {...woodFrameMatProps} />
        </mesh>
      ))}

      {/* Velvet Cushion + Shimmering 3D Gold Coins & Gems Inside */}
      <ChestTreasureBed isOpen={isOpen} />

      {/* Engraved Brass Corner & Center Straps + 3D Dome Rivets on Base */}
      {strapXPositions.map((xPos, idx) => (
        <group key={`base-strap-${idx}`}>
          <mesh position={[xPos, 0.42, 0]} castShadow>
            <boxGeometry args={[0.095, 0.76, 1.21]} />
            <meshStandardMaterial {...brassMatProps} />
          </mesh>
          {baseRivetYs.map((ry, rIdx) => (
            <mesh key={`r-f-${idx}-${rIdx}`} position={[xPos, ry, 0.61]}>
              <sphereGeometry args={[0.022, 10, 10]} />
              <meshStandardMaterial {...brassMatProps} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Stepped Engraved Brass Upper Rim Collar */}
      <mesh position={[0, 0.78, 0]}>
        <boxGeometry args={[2.02, 0.065, 1.25]} />
        <meshStandardMaterial {...brassMatProps} />
      </mesh>

      {/* Side 3D Brass Carrying Ring Handles */}
      {[-1, 1].map((sideDir) => (
        <group key={`handle-${sideDir}`} position={[sideDir * 1.0, 0.44, 0]}>
          {/* Engraved backplate */}
          <mesh>
            <boxGeometry args={[0.04, 0.22, 0.26]} />
            <meshStandardMaterial {...brassMatProps} />
          </mesh>
          {/* Pivot loop */}
          <mesh position={[sideDir * 0.03, 0.04, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.03, 0.03, 0.06, 12]} />
            <meshStandardMaterial {...brassMatProps} />
          </mesh>
          {/* Hanging heavy brass ring */}
          <mesh
            position={[sideDir * 0.055, -0.07, 0]}
            rotation={[0, Math.PI / 2, sideDir * 0.16]}
          >
            <torusGeometry args={[0.125, 0.023, 12, 24]} />
            <meshStandardMaterial {...brassMatProps} />
          </mesh>
        </group>
      ))}

      {/* Sculpted Front Brass Lockplate, Keyhole & Royal Wax Seal */}
      <group position={[0, 0.61, 0.615]}>
        {/* Outer ornate escutcheon shield */}
        <mesh>
          <boxGeometry args={[0.34, 0.36, 0.045]} />
          <meshStandardMaterial {...brassMatProps} />
        </mesh>
        <mesh position={[0, 0.16, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.14, 0.14, 0.045, 20]} />
          <meshStandardMaterial {...brassMatProps} />
        </mesh>

        {/* Keyhole recess below seal */}
        <mesh position={[0, -0.1, 0.028]}>
          <boxGeometry args={[0.03, 0.075, 0.015]} />
          <meshStandardMaterial color="#120904" roughness={0.9} />
        </mesh>
        <mesh position={[0, -0.068, 0.028]}>
          <sphereGeometry args={[0.024, 12, 12]} />
          <meshStandardMaterial color="#120904" roughness={0.9} />
        </mesh>

        {/* Royal Wax Seal Medallion */}
        <mesh position={[0, 0.045, 0.032]}>
          <planeGeometry args={[0.23, 0.23]} />
          <meshStandardMaterial
            map={sealTex}
            transparent
            alphaTest={0.05}
            emissive="#701812"
            emissiveIntensity={hovered ? 0.5 : 0.2}
          />
        </mesh>
      </group>

      {/* Rear Brass Hinges */}
      {[-0.56, 0.56].map((hx, i) => (
        <mesh key={`hinge-${i}`} position={[hx, 0.79, -0.62]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.042, 0.042, 0.18, 14]} />
          <meshStandardMaterial {...brassMatProps} />
        </mesh>
      ))}

      {/* Hinged Curved Barrel Chest Lid (Pivoted at back edge z = -0.61) */}
      <group ref={lidGroupRef} position={[0, 0.8, -0.61]}>
        {/* Curved wooden barrel vault lid */}
        <mesh position={[0, 0, 0.61]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.585, 0.585, 1.92, 28, 1, false, 0, Math.PI]} />
          <meshStandardMaterial {...woodMatProps} side={THREE.DoubleSide} />
        </mesh>

        {/* Solid Semicircular Wooden Side End-Caps */}
        {[-0.96, 0.96].map((xPos, idx) => (
          <mesh
            key={`lid-cap-${idx}`}
            position={[xPos, 0, 0.61]}
            rotation={[0, Math.PI / 2, 0]}
            castShadow
          >
            <circleGeometry args={[0.585, 28, 0, Math.PI]} />
            <meshStandardMaterial {...woodMatProps} side={THREE.DoubleSide} />
          </mesh>
        ))}

        {/* Solid Wooden Underside Plate so open lid is completely opaque */}
        <mesh position={[0, 0.015, 0.61]} castShadow receiveShadow>
          <boxGeometry args={[1.95, 0.05, 1.18]} />
          <meshStandardMaterial {...woodFrameMatProps} />
        </mesh>

        {/* Recessed Crimson Velvet Inner Lid Lining */}
        <mesh position={[0, -0.008, 0.61]}>
          <boxGeometry args={[1.74, 0.025, 0.98]} />
          <meshStandardMaterial color="#4e1212" roughness={0.88} metalness={0.05} />
        </mesh>

        {/* Engraved Brass Lid Bands + Curved Dome Rivets */}
        {strapXPositions.map((xPos, idx) => (
          <group key={`lid-strap-${idx}`}>
            <mesh position={[xPos, 0, 0.61]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.612, 0.612, 0.095, 28, 1, false, 0, Math.PI]} />
              <meshStandardMaterial {...brassMatProps} side={THREE.DoubleSide} />
            </mesh>
            {lidRivetAngles.map((ang, aIdx) => (
              <mesh
                key={`lr-${idx}-${aIdx}`}
                position={[
                  xPos,
                  Math.sin(ang) * 0.614,
                  0.61 + Math.cos(ang) * 0.614
                ]}
              >
                <sphereGeometry args={[0.02, 8, 8]} />
                <meshStandardMaterial {...brassMatProps} />
              </mesh>
            ))}
          </group>
        ))}

        {/* Lid Front & Back Engraved Brass Trim Lips */}
        <mesh position={[0, 0.02, 1.21]}>
          <boxGeometry args={[2.02, 0.085, 0.065]} />
          <meshStandardMaterial {...brassMatProps} />
        </mesh>
        <mesh position={[0, 0.02, 0.01]}>
          <boxGeometry args={[2.02, 0.085, 0.065]} />
          <meshStandardMaterial {...brassMatProps} />
        </mesh>

        {/* Hinged Front Brass Hasp Clasp extending from Lid Lip */}
        <mesh position={[0, -0.06, 1.235]}>
          <boxGeometry args={[0.16, 0.18, 0.035]} />
          <meshStandardMaterial {...brassMatProps} />
        </mesh>
      </group>

      {/* Warm Inner Golden Treasure Glow */}
      <pointLight
        ref={glowLightRef}
        position={[0, 1.0, 0.08]}
        color="#ffbe55"
        intensity={0.15}
        distance={5.5}
        decay={2}
      />

      {/* Floating Prompt Badge before opening */}
      {!isOpen && !hiddenPrompt && (
        <Html position={[0, 1.72, 0.2]} center distanceFactor={8}>
          <button
            type="button"
            className="chest-prompt-pill"
            onClick={(e) => {
              e.stopPropagation();
              onToggle();
            }}
          >
            <span className="chest-prompt-dot" />
            <span>Unlock the Vault Chest</span>
          </button>
        </Html>
      )}
    </group>
  );
}
