import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html, useTexture } from '@react-three/drei';
import gsap from 'gsap';
import * as THREE from 'three';

/**
 * Desktop: seated inside the open velvet treasure chest in an upright royal fan.
 */
const DESKTOP_CHEST_SLOTS = [
  { x: -0.62, y: 0.05, z: -0.16, rotX: -0.24, rotY: 0.24, rotZ: Math.PI / 2 + 0.2 },
  { x: -0.31, y: 0.11, z: -0.1, rotX: -0.22, rotY: 0.12, rotZ: Math.PI / 2 + 0.1 },
  { x: 0, y: 0.14, z: -0.06, rotX: -0.2, rotY: 0, rotZ: Math.PI / 2 },
  { x: 0.31, y: 0.11, z: -0.1, rotX: -0.22, rotY: -0.12, rotZ: Math.PI / 2 - 0.1 },
  { x: 0.62, y: 0.05, z: -0.16, rotX: -0.24, rotY: -0.24, rotZ: Math.PI / 2 - 0.2 }
];

/**
 * Mobile / Portrait: scrolls emerge out of the chest one by one and align
 * horizontally stacked one above another in the center above the chest,
 * completely clear of the left/right diyas.
 */
const MOBILE_STACK_SLOTS = [
  { x: 0, y: 2.45, z: 1.45, rotX: 0.08, rotY: 0, rotZ: 0 },
  { x: 0, y: 1.92, z: 1.45, rotX: 0.08, rotY: 0, rotZ: 0 },
  { x: 0, y: 1.39, z: 1.45, rotX: 0.08, rotY: 0, rotZ: 0 },
  { x: 0, y: 0.86, z: 1.45, rotX: 0.08, rotY: 0, rotZ: 0 },
  { x: 0, y: 0.33, z: 1.45, rotX: 0.08, rotY: 0, rotZ: 0 }
];

function NestedChestScroll({
  scroll,
  index,
  isPortrait,
  isChestOpen,
  isSelected,
  anySelected,
  externalHovered,
  onSelect,
  onHover,
  onHoverEnd,
  parchmentTex,
  sealTex
}) {
  const groupRef = useRef(null);
  const [localHovered, setLocalHovered] = useState(false);
  const hovered = localHovered || externalHovered;
  const slot = isPortrait
    ? MOBILE_STACK_SLOTS[index] || MOBILE_STACK_SLOTS[2]
    : DESKTOP_CHEST_SLOTS[index] || DESKTOP_CHEST_SLOTS[2];

  // Emerge from chest (one-by-one stack on mobile, royal fan inside chest on desktop) or tuck back inside
  useEffect(() => {
    if (!groupRef.current) return;

    if (!isChestOpen) {
      gsap.to(groupRef.current.position, {
        x: isPortrait ? 0 : slot.x * 0.45,
        y: -0.36,
        z: -0.18,
        duration: 0.42,
        ease: 'power2.in'
      });
      gsap.to(groupRef.current.scale, {
        x: 0.01,
        y: 0.01,
        z: 0.01,
        duration: 0.38,
        ease: 'power2.in'
      });
      return;
    }

    if (isSelected) {
      gsap.to(groupRef.current.position, {
        x: 0,
        y: isPortrait ? 1.15 : 0.68,
        z: 2.35,
        duration: 0.68,
        ease: 'power3.out'
      });
      gsap.to(groupRef.current.rotation, {
        x: 0,
        y: 0,
        z: 0,
        duration: 0.58,
        ease: 'power2.out'
      });
      gsap.to(groupRef.current.scale, {
        x: 1.22,
        y: 1.22,
        z: 1.22,
        duration: 0.68,
        ease: 'power3.out'
      });
    } else {
      const baseScale = isPortrait ? 0.88 : 0.56;
      const targetScale = anySelected ? baseScale * 0.72 : baseScale;
      const emergeDelay = anySelected ? 0 : 0.22 + index * (isPortrait ? 0.11 : 0.07);

      gsap.to(groupRef.current.position, {
        x: slot.x,
        y: slot.y,
        z: slot.z,
        duration: isPortrait ? 0.78 : 0.85,
        delay: emergeDelay,
        ease: 'back.out(1.22)'
      });
      gsap.to(groupRef.current.rotation, {
        x: slot.rotX,
        y: slot.rotY,
        z: slot.rotZ,
        duration: 0.75,
        delay: emergeDelay
      });
      gsap.to(groupRef.current.scale, {
        x: targetScale,
        y: targetScale,
        z: targetScale,
        duration: 0.68,
        delay: emergeDelay,
        ease: 'power3.out'
      });
    }
  }, [isChestOpen, isSelected, anySelected, isPortrait, index, slot]);

  useFrame((state) => {
    if (!groupRef.current || !isChestOpen || isSelected) return;
    const t = state.clock.elapsedTime;
    const idleFloat = Math.sin(t * 1.9 + index * 1.15) * (isPortrait ? 0.012 : 0.016);
    const hoverLift = hovered && !anySelected ? (isPortrait ? 0.06 : 0.18) : 0;
    const hoverZ = hovered && !anySelected ? slot.z + 0.16 : slot.z;

    groupRef.current.position.y = THREE.MathUtils.lerp(
      groupRef.current.position.y,
      slot.y + idleFloat + hoverLift,
      0.12
    );
    groupRef.current.position.z = THREE.MathUtils.lerp(
      groupRef.current.position.z,
      hoverZ,
      0.12
    );
  });

  useEffect(() => {
    if (!isChestOpen) return;
    document.body.style.cursor = localHovered ? 'pointer' : 'auto';
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, [localHovered, isChestOpen]);

  const showLabel = isChestOpen && !anySelected && (isPortrait || hovered);

  return (
    <group
      ref={groupRef}
      position={[isPortrait ? 0 : slot.x * 0.45, -0.36, -0.18]}
      scale={[0.01, 0.01, 0.01]}
      onClick={(e) => {
        if (!isChestOpen) return;
        e.stopPropagation();
        onSelect(scroll.id);
      }}
      onPointerOver={(e) => {
        if (!isChestOpen || anySelected) return;
        e.stopPropagation();
        setLocalHovered(true);
        onHover?.(scroll.id);
      }}
      onPointerOut={() => {
        setLocalHovered(false);
        onHoverEnd?.(scroll.id);
      }}
    >
      {/* Rolled Parchment Body */}
      <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.145, 0.145, 0.96, 24]} />
        <meshStandardMaterial
          map={parchmentTex}
          color={hovered ? '#ffecc4' : '#e6c58b'}
          roughness={0.76}
          emissive={hovered ? '#a66914' : '#241404'}
          emissiveIntensity={hovered ? 0.55 : 0.14}
        />
      </mesh>

      {/* Wooden End Rods & Carved Brass Knobs */}
      {[-0.53, 0.53].map((xPos, i) => (
        <group key={i} position={[xPos, 0, 0]}>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.055, 0.055, 0.14, 16]} />
            <meshStandardMaterial color="#3b200d" roughness={0.65} />
          </mesh>
          <mesh position={[xPos > 0 ? 0.08 : -0.08, 0, 0]}>
            <sphereGeometry args={[0.068, 16, 16]} />
            <meshStandardMaterial
              color={hovered ? '#f7cf78' : '#c8953a'}
              roughness={0.32}
              metalness={0.82}
            />
          </mesh>
        </group>
      ))}

      {/* Crimson Ribbon Tie */}
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.152, 0.152, 0.11, 24]} />
        <meshStandardMaterial color="#7d1818" roughness={0.55} />
      </mesh>

      {/* Front Wax Seal Stamp */}
      <mesh position={[0, 0, 0.16]}>
        <planeGeometry args={[0.2, 0.2]} />
        <meshStandardMaterial
          map={sealTex}
          transparent
          alphaTest={0.05}
          emissive="#63140d"
          emissiveIntensity={hovered ? 0.72 : 0.22}
        />
      </mesh>

      {/* Desktop: clean hover tooltip; Mobile: crisp pill directly under each stacked scroll */}
      {showLabel && (
        <Html
          position={isPortrait ? [0, -0.19, 0.2] : [0.72, 0, 0.22]}
          center
          distanceFactor={isPortrait ? 7.2 : 6.5}
        >
          <button
            type="button"
            className={`scroll-plaque ${hovered ? 'is-hovered' : ''} ${
              isPortrait ? 'is-mobile-stack' : ''
            }`}
            onClick={(e) => {
              e.stopPropagation();
              onSelect(scroll.id);
            }}
          >
            <span className="scroll-plaque-roman">{scroll.roman}</span>
            <span className="scroll-plaque-title">{scroll.title}</span>
          </button>
        </Html>
      )}
    </group>
  );
}

export default function ScrollOrbit({
  scrolls,
  isChestOpen,
  activeScrollId,
  hoveredScrollId,
  layout,
  onSelectScroll,
  onHoverScroll,
  onHoverEndScroll
}) {
  const [parchmentTex, sealTex] = useTexture([
    './assets/plain-parchment.webp',
    './assets/wax-seal.webp'
  ]);

  useMemo(() => {
    parchmentTex.colorSpace = THREE.SRGBColorSpace;
    sealTex.colorSpace = THREE.SRGBColorSpace;
  }, [parchmentTex, sealTex]);

  const origin = layout?.scrollOrbitOrigin ?? [0, 0, 0];
  const s = layout?.scrollOrbitScale ?? 1;
  const isPortrait = Boolean(layout?.isPortrait);

  return (
    <group position={origin} scale={[s, s, s]}>
      {scrolls.map((scroll, idx) => (
        <NestedChestScroll
          key={scroll.id}
          scroll={scroll}
          index={idx}
          isPortrait={isPortrait}
          isChestOpen={isChestOpen}
          isSelected={activeScrollId === scroll.id}
          anySelected={Boolean(activeScrollId)}
          externalHovered={hoveredScrollId === scroll.id}
          onSelect={onSelectScroll}
          onHover={onHoverScroll}
          onHoverEnd={onHoverEndScroll}
          parchmentTex={parchmentTex}
          sealTex={sealTex}
        />
      ))}
    </group>
  );
}
