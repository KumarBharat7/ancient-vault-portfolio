import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html, useTexture } from '@react-three/drei';
import gsap from 'gsap';
import * as THREE from 'three';
import { soundEngine } from '../../audio/soundEngine';

const BOX_WORLD_POS = [1.92, -1.04, 0.92];
const BOX_WORLD_ROT = [0.14, -0.26, 0];
const KEY_REST_INSIDE = { x: 1.92, y: -0.92, z: 0.92, rx: -Math.PI / 2 + 0.14, ry: -0.26, rz: 0, s: 0.68 };
const KEY_HOVER_POS = { x: 1.92, y: -0.52, z: 0.98, rx: 0.24, ry: -0.34, rz: 0.12, s: 1.0 };
const KEY_FRONT_ALIGN = { x: 0, y: -0.435, z: 0.92, rx: 0.14, ry: 0, rz: 0, s: 0.92 };
const KEY_INSERTED = { x: 0, y: -0.435, z: 0.6, rx: 0.14, ry: 0, rz: -Math.PI, s: 0.92 };

function createBoxShadowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(64, 64, 10, 64, 64, 62);
  grad.addColorStop(0, 'rgba(4, 2, 1, 0.85)');
  grad.addColorStop(0.55, 'rgba(4, 2, 1, 0.42)');
  grad.addColorStop(1, 'rgba(4, 2, 1, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Ornate 3D Ancient Brass & Ruby Key.
 * Oriented along -Z (warded teeth tip) to +Z (ornate bow facing the viewer)
 * so clockwise/anticlockwise Z rotation at the keyhole is clearly readable.
 */
function AncientVaultKey({ brassMatProps, hovered, glowing }) {
  return (
    <group>
      {/* Ornate Ring Bow (facing viewer on +Z) */}
      <mesh position={[0, 0, 0.17]}>
        <torusGeometry args={[0.072, 0.016, 12, 28]} />
        <meshStandardMaterial {...brassMatProps} />
      </mesh>
      {/* Inner Cross Filigree inside Bow */}
      <mesh position={[0, 0, 0.17]}>
        <boxGeometry args={[0.12, 0.015, 0.015]} />
        <meshStandardMaterial {...brassMatProps} />
      </mesh>
      <mesh position={[0, 0, 0.17]}>
        <boxGeometry args={[0.015, 0.12, 0.015]} />
        <meshStandardMaterial {...brassMatProps} />
      </mesh>
      {/* Center Ruby / Amber Gemstone in Bow */}
      <mesh position={[0, 0, 0.172]} rotation={[0.4, 0.5, 0]}>
        <octahedronGeometry args={[0.028, 0]} />
        <meshStandardMaterial
          color="#b81d2a"
          roughness={0.14}
          metalness={0.22}
          emissive="#ff4422"
          emissiveIntensity={glowing || hovered ? 0.85 : 0.3}
        />
      </mesh>

      {/* Decorative Collar Rings */}
      <mesh position={[0, 0, 0.088]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.028, 0.022, 0.024, 14]} />
        <meshStandardMaterial {...brassMatProps} />
      </mesh>
      <mesh position={[0, 0, -0.02]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.02, 0.02, 0.018, 12]} />
        <meshStandardMaterial {...brassMatProps} />
      </mesh>

      {/* Main Tapered Brass Shaft pointing toward -Z */}
      <mesh position={[0, 0, -0.04]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.014, 0.017, 0.28, 14]} />
        <meshStandardMaterial {...brassMatProps} />
      </mesh>

      {/* Finial Tip */}
      <mesh position={[0, 0, -0.19]}>
        <sphereGeometry args={[0.018, 10, 10]} />
        <meshStandardMaterial {...brassMatProps} />
      </mesh>

      {/* Stepped Ancient Warded Bit (Teeth pointing down on -Y so rotation is super clear) */}
      <group position={[0, -0.036, -0.135]}>
        <mesh position={[0, 0.01, 0]}>
          <boxGeometry args={[0.014, 0.044, 0.078]} />
          <meshStandardMaterial {...brassMatProps} />
        </mesh>
        <mesh position={[0, -0.014, -0.024]}>
          <boxGeometry args={[0.016, 0.024, 0.018]} />
          <meshStandardMaterial {...brassMatProps} />
        </mesh>
        <mesh position={[0, -0.016, 0.004]}>
          <boxGeometry args={[0.016, 0.028, 0.016]} />
          <meshStandardMaterial {...brassMatProps} />
        </mesh>
        <mesh position={[0, -0.012, 0.028]}>
          <boxGeometry args={[0.016, 0.02, 0.016]} />
          <meshStandardMaterial {...brassMatProps} />
        </mesh>
      </group>
    </group>
  );
}

export default function SecretKeyBox({
  litCount,
  keyPhase,
  wasChestOpenOnSeal,
  layout,
  hideHints,
  onUnlockChest,
  onKeyPhaseComplete
}) {
  const boxPos = layout?.secretBoxPos ?? BOX_WORLD_POS;
  const boxScale = layout?.secretBoxScale ?? 1;
  const restInside = layout?.keyRestInside ?? KEY_REST_INSIDE;
  const hoverPos = layout?.keyHoverPos ?? KEY_HOVER_POS;
  const frontAlign = layout?.keyFrontAlign ?? KEY_FRONT_ALIGN;
  const inserted = layout?.keyInserted ?? KEY_INSERTED;
  const boxLidRef = useRef(null);
  const keyGroupRef = useRef(null);
  const keyLightRef = useRef(null);
  const boxRuneMatRef = useRef(null);
  const [hovered, setHovered] = useState(false);

  const phaseCompleteRef = useRef(onKeyPhaseComplete);
  phaseCompleteRef.current = onKeyPhaseComplete;
  const scaleVec = useMemo(() => new THREE.Vector3(1, 1, 1), []);
  const shadowTex = useMemo(() => createBoxShadowTexture(), []);

  const [woodTex, brassTex, sealTex] = useTexture([
    './assets/chest-wood.webp',
    './assets/chest-brass.webp',
    './assets/wax-seal.webp'
  ]);

  useMemo(() => {
    woodTex.colorSpace = THREE.SRGBColorSpace;
    woodTex.wrapS = THREE.RepeatWrapping;
    woodTex.wrapT = THREE.RepeatWrapping;
    brassTex.colorSpace = THREE.SRGBColorSpace;
    brassTex.wrapS = THREE.RepeatWrapping;
    brassTex.wrapT = THREE.RepeatWrapping;
    sealTex.colorSpace = THREE.SRGBColorSpace;
  }, [woodTex, brassTex, sealTex]);

  useEffect(() => {
    document.body.style.cursor = hovered && keyPhase === 'revealed' ? 'pointer' : 'auto';
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, [hovered, keyPhase]);

  // Subtle amber rune glow on the box lid when 1 diya is lit, bright when box opens
  useEffect(() => {
    if (!boxRuneMatRef.current) return;
    const targetEmissive = litCount === 0 ? 0.08 : litCount === 1 ? 0.35 : 0.75;
    gsap.to(boxRuneMatRef.current, {
      emissiveIntensity: targetEmissive,
      duration: 0.65,
      ease: 'power2.out'
    });
  }, [litCount]);

  // Orchestrate Secret Box lid + 3D Key animations across ritual states
  useEffect(() => {
    const keyObj = keyGroupRef.current;
    const lidObj = boxLidRef.current;
    if (!keyObj || !lidObj) return;

    gsap.killTweensOf([keyObj.position, keyObj.rotation, keyObj.scale, lidObj.rotation]);
    if (keyLightRef.current) gsap.killTweensOf(keyLightRef.current);

    if (keyPhase === 'hidden') {
      // Tuck key inside secret box & close lid
      const tl = gsap.timeline();
      tl.to(keyObj.position, {
        x: restInside.x,
        y: restInside.y,
        z: restInside.z,
        duration: 0.42,
        ease: 'power2.in'
      })
        .to(
          keyObj.rotation,
          {
            x: restInside.rx,
            y: restInside.ry,
            z: restInside.rz,
            duration: 0.38
          },
          0
        )
        .to(
          keyObj.scale,
          {
            x: restInside.s,
            y: restInside.s,
            z: restInside.s,
            duration: 0.38
          },
          0
        )
        .to(
          lidObj.rotation,
          {
            x: 0,
            duration: 0.48,
            ease: 'power3.inOut',
            onStart: () => {
              if (lidObj.rotation.x < -0.2) soundEngine.playSecretBoxClose();
            }
          },
          0.25
        );

      if (keyLightRef.current) {
        gsap.to(keyLightRef.current, { intensity: 0, duration: 0.35 });
      }
      return () => tl.kill();
    }

    if (keyPhase === 'revealed') {
      // Open Secret Box lid and levitate the ornate Key into view
      const tl = gsap.timeline();
      const boxWasClosed = lidObj.rotation.x > -0.2;
      if (boxWasClosed) {
        soundEngine.playSecretBoxOpen();
      }
      tl.to(lidObj.rotation, {
        x: -1.68,
        duration: 0.65,
        ease: 'back.out(1.25)'
      })
        .to(
          keyObj.position,
          {
            x: hoverPos.x,
            y: hoverPos.y,
            z: hoverPos.z,
            duration: 0.78,
            ease: 'power3.out'
          },
          boxWasClosed ? 0.2 : 0
        )
        .to(
          keyObj.rotation,
          {
            x: hoverPos.rx,
            y: hoverPos.ry,
            z: hoverPos.rz,
            duration: 0.72,
            ease: 'power2.out'
          },
          boxWasClosed ? 0.2 : 0
        )
        .to(
          keyObj.scale,
          {
            x: hoverPos.s,
            y: hoverPos.s,
            z: hoverPos.s,
            duration: 0.65,
            ease: 'back.out(1.3)'
          },
          boxWasClosed ? 0.2 : 0
        );

      if (keyLightRef.current) {
        gsap.to(keyLightRef.current, { intensity: 1.55, duration: 0.7, delay: 0.2 });
      }
      return () => tl.kill();
    }

    if (keyPhase === 'unlocking') {
      // Keep Secret Box open while Key glides to the Chest keyhole, inserts, and turns CLOCKWISE
      const tl = gsap.timeline({
        onComplete: () => phaseCompleteRef.current?.('unlocked')
      });

      tl.to(lidObj.rotation, { x: -1.68, duration: 0.3 }, 0)
        // Glide to keyhole front
        .to(
          keyObj.position,
          {
            x: frontAlign.x,
            y: frontAlign.y,
            z: frontAlign.z,
            duration: 0.56,
            ease: 'power2.inOut'
          },
          0
        )
        .to(
          keyObj.rotation,
          {
            x: frontAlign.rx,
            y: frontAlign.ry,
            z: frontAlign.rz,
            duration: 0.52,
            ease: 'power2.out'
          },
          0
        )
        .to(
          keyObj.scale,
          {
            x: frontAlign.s,
            y: frontAlign.s,
            z: frontAlign.s,
            duration: 0.48
          },
          0
        )
        // Slide into keyhole
        .to(keyObj.position, {
          z: inserted.z,
          duration: 0.24,
          ease: 'power2.in'
        })
        // Turn CLOCKWISE (negative Z rotation facing viewer)
        .to(keyObj.rotation, {
          z: inserted.rz,
          duration: 0.44,
          ease: 'back.out(1.4)',
          onStart: () => soundEngine.playKeyTurn(true)
        });

      if (keyLightRef.current) {
        gsap.to(keyLightRef.current, { intensity: 1.9, duration: 0.4 });
      }
      return () => tl.kill();
    }

    if (keyPhase === 'unlocked') {
      keyObj.position.set(inserted.x, inserted.y, inserted.z);
      keyObj.rotation.set(inserted.rx, inserted.ry, inserted.rz);
      keyObj.scale.setScalar(inserted.s);
      lidObj.rotation.x = -1.68;
      if (keyLightRef.current) {
        gsap.to(keyLightRef.current, { intensity: 0.85, duration: 0.5 });
      }
      return;
    }

    if (keyPhase === 'sealing') {
      // Wait for motes to exit & chest lid to swing shut, then turn ANTICLOCKWISE
      const lidWait = wasChestOpenOnSeal ? 1.18 : 0;
      const shouldHide = litCount < 2;
      const tl = gsap.timeline({
        onComplete: () => phaseCompleteRef.current?.(shouldHide ? 'hidden' : 'revealed')
      });

      // Turn ANTICLOCKWISE (-Math.PI -> 0)
      tl.to(
        keyObj.rotation,
        {
          z: 0,
          duration: 0.44,
          ease: 'power2.inOut',
          onStart: () => soundEngine.playKeyTurn(false)
        },
        lidWait
      )
        // Pull back out of keyhole
        .to(keyObj.position, {
          z: frontAlign.z,
          duration: 0.24,
          ease: 'power2.out'
        });

      if (shouldHide) {
        // Return all the way back into the Secret Box and snap lid shut
        tl.to(keyObj.position, {
          x: restInside.x,
          y: restInside.y,
          z: restInside.z,
          duration: 0.58,
          ease: 'power2.inOut'
        })
          .to(
            keyObj.rotation,
            {
              x: restInside.rx,
              y: restInside.ry,
              z: restInside.rz,
              duration: 0.54,
              ease: 'power2.inOut'
            },
            '<'
          )
          .to(
            keyObj.scale,
            {
              x: restInside.s,
              y: restInside.s,
              z: restInside.s,
              duration: 0.52
            },
            '<'
          )
          .to(lidObj.rotation, {
            x: 0,
            duration: 0.48,
            ease: 'power3.inOut',
            onStart: () => soundEngine.playSecretBoxClose()
          });
        if (keyLightRef.current) {
          gsap.to(keyLightRef.current, { intensity: 0, duration: 0.45, delay: lidWait + 0.65 });
        }
      } else {
        // Return to hover above open Secret Box
        tl.to(keyObj.position, {
          x: hoverPos.x,
          y: hoverPos.y,
          z: hoverPos.z,
          duration: 0.62,
          ease: 'power3.out'
        })
          .to(
            keyObj.rotation,
            {
              x: hoverPos.rx,
              y: hoverPos.ry,
              z: hoverPos.rz,
              duration: 0.58,
              ease: 'power2.out'
            },
            '<'
          )
          .to(
            keyObj.scale,
            {
              x: hoverPos.s,
              y: hoverPos.s,
              z: hoverPos.s,
              duration: 0.52
            },
            '<'
          );
        if (keyLightRef.current) {
          gsap.to(keyLightRef.current, { intensity: 1.55, duration: 0.5, delay: lidWait + 0.5 });
        }
      }

      return () => tl.kill();
    }
  }, [keyPhase, litCount, wasChestOpenOnSeal, restInside, hoverPos, frontAlign, inserted]);

  useFrame((state) => {
    if (!keyGroupRef.current) return;
    if (keyPhase === 'revealed') {
      const t = state.clock.elapsedTime;
      const hoverBoost = hovered ? 0.07 : 0;
      keyGroupRef.current.position.y = hoverPos.y + Math.sin(t * 2.2) * 0.045 + hoverBoost;
      keyGroupRef.current.rotation.y = hoverPos.ry + Math.sin(t * 1.15) * 0.16;
      const targetS = (hovered ? 1.12 : 1.0) * hoverPos.s;
      scaleVec.set(targetS, targetS, targetS);
      keyGroupRef.current.scale.lerp(scaleVec, 0.12);
    }
  });

  const woodMatProps = {
    map: woodTex,
    bumpMap: woodTex,
    bumpScale: 0.024,
    color: '#cfa476',
    roughness: 0.72,
    metalness: 0.1
  };

  const brassMatProps = {
    map: brassTex,
    bumpMap: brassTex,
    bumpScale: 0.02,
    color: hovered && keyPhase === 'revealed' ? '#ffe9a6' : '#ecc068',
    roughness: 0.28,
    metalness: 0.88,
    emissive: hovered && keyPhase === 'revealed' ? '#7a4b0b' : '#291704',
    emissiveIntensity: hovered && keyPhase === 'revealed' ? 0.55 : 0.2
  };

  const canClickUnlock = keyPhase === 'revealed';

  return (
    <group>
      {/* Secret Brass-Inlaid Relic Lockbox on the right altar table */}
      <group
        position={boxPos}
        scale={[boxScale, boxScale, boxScale]}
        rotation={BOX_WORLD_ROT}
        onClick={(e) => {
          if (!canClickUnlock) return;
          e.stopPropagation();
          onUnlockChest?.();
        }}
        onPointerOver={(e) => {
          if (!canClickUnlock) return;
          e.stopPropagation();
          setHovered(true);
        }}
        onPointerOut={() => setHovered(false)}
      >
        {/* Grounding radial contact shadow */}
        <mesh position={[0, 0.008, -0.02]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[1.08, 0.82]} />
          <meshBasicMaterial map={shadowTex} transparent depthWrite={false} />
        </mesh>

        {/* Four Brass Corner Feet */}
        {[
          [-0.31, 0.018, 0.2],
          [0.31, 0.018, 0.2],
          [-0.31, 0.018, -0.2],
          [0.31, 0.018, -0.2]
        ].map(([fx, fy, fz], idx) => (
          <mesh key={idx} position={[fx, fy, fz]}>
            <boxGeometry args={[0.08, 0.036, 0.08]} />
            <meshStandardMaterial {...brassMatProps} />
          </mesh>
        ))}

        {/* Wooden Base Box */}
        <mesh position={[0, 0.13, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.68, 0.21, 0.46]} />
          <meshStandardMaterial {...woodMatProps} />
        </mesh>

        {/* Brass Corner Straps & Upper Trim */}
        {[-0.31, 0.31].map((sx, idx) => (
          <mesh key={idx} position={[sx, 0.13, 0]}>
            <boxGeometry args={[0.04, 0.22, 0.48]} />
            <meshStandardMaterial {...brassMatProps} />
          </mesh>
        ))}
        <mesh position={[0, 0.235, 0]}>
          <boxGeometry args={[0.71, 0.03, 0.49]} />
          <meshStandardMaterial {...brassMatProps} />
        </mesh>

        {/* Crimson Velvet Cushion Bed inside Secret Box */}
        <mesh position={[0, 0.22, 0]}>
          <boxGeometry args={[0.58, 0.025, 0.36]} />
          <meshStandardMaterial color="#4e0f11" roughness={0.92} />
        </mesh>

        {/* Hinged Secret Box Lid (Pivoted at back z = -0.23) */}
        <group ref={boxLidRef} position={[0, 0.245, -0.23]}>
          <mesh position={[0, 0.035, 0.23]} castShadow>
            <boxGeometry args={[0.7, 0.065, 0.48]} />
            <meshStandardMaterial {...woodMatProps} />
          </mesh>
          {/* Brass Lid Trim */}
          <mesh position={[0, 0.04, 0.23]}>
            <boxGeometry args={[0.72, 0.03, 0.5]} />
            <meshStandardMaterial {...brassMatProps} />
          </mesh>
          {/* Secret Rune Medallion on Lid Top */}
          <mesh position={[0, 0.072, 0.23]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.2, 0.2]} />
            <meshStandardMaterial
              ref={boxRuneMatRef}
              map={sealTex}
              transparent
              alphaTest={0.05}
              emissive="#c96b18"
              emissiveIntensity={0.08}
            />
          </mesh>
        </group>

        {!hideHints && keyPhase === 'revealed' && hovered && (
          <Html position={[0, 0.72, 0.12]} center distanceFactor={7.5}>
            <button
              type="button"
              className="chest-prompt-pill"
              onClick={(e) => {
                e.stopPropagation();
                onUnlockChest?.();
              }}
            >
              <span className="chest-prompt-dot" />
              <span>Use Sacred Key</span>
            </button>
          </Html>
        )}
      </group>

      {/* Animated 3D Ancient Vault Key (hovers over Secret Box -> flies to Chest Keyhole -> turns) */}
      <group
        ref={keyGroupRef}
        position={[KEY_REST_INSIDE.x, KEY_REST_INSIDE.y, KEY_REST_INSIDE.z]}
        rotation={[KEY_REST_INSIDE.rx, KEY_REST_INSIDE.ry, KEY_REST_INSIDE.rz]}
        scale={[KEY_REST_INSIDE.s, KEY_REST_INSIDE.s, KEY_REST_INSIDE.s]}
        onClick={(e) => {
          if (!canClickUnlock) return;
          e.stopPropagation();
          onUnlockChest?.();
        }}
        onPointerOver={(e) => {
          if (!canClickUnlock) return;
          e.stopPropagation();
          setHovered(true);
        }}
        onPointerOut={() => setHovered(false)}
      >
        <AncientVaultKey
          brassMatProps={brassMatProps}
          hovered={hovered}
          glowing={keyPhase === 'revealed' || keyPhase === 'unlocking'}
        />
        <pointLight
          ref={keyLightRef}
          position={[0, 0.06, 0.1]}
          color="#ffc454"
          intensity={0}
          distance={3.2}
          decay={2}
        />
      </group>
    </group>
  );
}

