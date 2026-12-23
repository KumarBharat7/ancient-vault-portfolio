import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html, useTexture } from '@react-three/drei';
import gsap from 'gsap';
import * as THREE from 'three';

function createEmberCircleTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255, 248, 215, 1)');
  grad.addColorStop(0.35, 'rgba(255, 178, 56, 0.85)');
  grad.addColorStop(1, 'rgba(255, 110, 16, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createWindStreakTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 32;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 128, 0);
  grad.addColorStop(0, 'rgba(255, 244, 224, 0)');
  grad.addColorStop(0.35, 'rgba(235, 224, 205, 0.72)');
  grad.addColorStop(0.75, 'rgba(255, 232, 190, 0.85)');
  grad.addColorStop(1, 'rgba(255, 244, 224, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 10, 128, 12);

  // Soft vertical edge feather
  ctx.globalCompositeOperation = 'destination-in';
  const vGrad = ctx.createLinearGradient(0, 0, 0, 32);
  vGrad.addColorStop(0, 'rgba(0,0,0,0)');
  vGrad.addColorStop(0.5, 'rgba(0,0,0,1)');
  vGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = vGrad;
  ctx.fillRect(0, 0, 128, 32);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createContactShadowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(64, 64, 10, 64, 64, 62);
  grad.addColorStop(0, 'rgba(3, 2, 1, 0.85)');
  grad.addColorStop(0.55, 'rgba(3, 2, 1, 0.45)');
  grad.addColorStop(1, 'rgba(3, 2, 1, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createDeskBackFadeAlphaMap() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  // Top of canvas (y=0) maps to far back edge of desk: fade smoothly to black (transparent)
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#000000');
  grad.addColorStop(0.22, '#ffffff');
  grad.addColorStop(1, '#ffffff');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function evalQuadBezier(p0, p1, p2, t, out) {
  const u = 1 - t;
  out.x = u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0];
  out.y = u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1];
  out.z = u * u * p0[2] + 2 * u * t * p1[2] + t * t * p2[2];
}

/**
 * Glowing flame wisp that sweeps in from the left/right outer side onto the diya wick.
 */
function FlameIgniteWisp({ active, xSign, wispSpread = 2.25, onImpact, onComplete }) {
  const trailCount = 24;
  const headRef = useRef(null);
  const lightRef = useRef(null);
  const trailRef = useRef(null);
  const progressRef = useRef({ t: 0 });
  const impactFiredRef = useRef(false);
  const onImpactRef = useRef(onImpact);
  const onCompleteRef = useRef(onComplete);
  onImpactRef.current = onImpact;
  onCompleteRef.current = onComplete;
  const tex = useMemo(() => createEmberCircleTexture(), []);
  const tmpVec = useMemo(() => new THREE.Vector3(), []);

  const { positions, colors } = useMemo(() => {
    const pos = new Float32Array(trailCount * 3);
    const col = new Float32Array(trailCount * 3);
    const headCol = new THREE.Color('#fff2aa');
    const tailCol = new THREE.Color('#ff5e0e');
    const c = new THREE.Color();
    for (let i = 0; i < trailCount; i++) {
      c.lerpColors(headCol, tailCol, i / (trailCount - 1));
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }
    return { positions: pos, colors: col };
  }, []);

  useEffect(() => {
    if (!active) return;
    impactFiredRef.current = false;
    progressRef.current.t = 0;

    const tween = gsap.to(progressRef.current, {
      t: 1,
      duration: 0.58,
      ease: 'power2.inOut',
      onUpdate: () => {
        if (progressRef.current.t >= 0.86 && !impactFiredRef.current) {
          impactFiredRef.current = true;
          onImpactRef.current?.();
        }
      },
      onComplete: () => {
        onCompleteRef.current?.();
      }
    });

    return () => tween.kill();
  }, [active]);

  useFrame((state) => {
    if (!active) return;
    const t = progressRef.current.t;
    const elapsed = state.clock.elapsedTime;

    const p0 = [-xSign * wispSpread, 1.32, 0.55];
    const p1 = [-xSign * (wispSpread * 0.32), 1.52, 0.36];
    const p2 = [xSign * 0.275, 0.52, 0.07];

    evalQuadBezier(p0, p1, p2, Math.min(1, t), tmpVec);

    if (headRef.current) {
      headRef.current.position.copy(tmpVec);
      const impactFlash = t > 0.82 ? 1 + (1 - Math.abs(t - 0.9) * 10) * 0.8 : 1;
      const fade = t > 0.9 ? Math.max(0, (1 - t) / 0.1) : Math.min(1, t * 5);
      headRef.current.scale.setScalar(0.32 * Math.max(0.6, impactFlash));
      headRef.current.material.opacity = 0.95 * fade;
    }

    if (lightRef.current) {
      lightRef.current.position.copy(tmpVec);
      const fade = t > 0.9 ? Math.max(0, (1 - t) / 0.1) : 1;
      lightRef.current.intensity = 1.65 * fade;
    }

    if (trailRef.current) {
      const posAttr = trailRef.current.geometry.attributes.position;
      const fade = t > 0.9 ? Math.max(0, (1 - t) / 0.1) : 1;
      trailRef.current.material.opacity = 0.88 * fade;
      for (let i = 0; i < trailCount; i++) {
        const sampleT = Math.max(0, Math.min(1, t - i * 0.015));
        evalQuadBezier(p0, p1, p2, sampleT, tmpVec);
        const flutter = (i / trailCount) * 0.05;
        posAttr.setXYZ(
          i,
          tmpVec.x + Math.sin(elapsed * 18 + i) * flutter,
          tmpVec.y + Math.cos(elapsed * 15 + i * 0.7) * flutter,
          tmpVec.z
        );
      }
      posAttr.needsUpdate = true;
    }
  });

  if (!active) return null;

  return (
    <group>
      <sprite ref={headRef}>
        <spriteMaterial
          map={tex}
          color="#ffd870"
          transparent
          opacity={0.95}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>
      <pointLight ref={lightRef} color="#ff9d2e" intensity={1.5} distance={4.5} decay={2} />
      <points ref={trailRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={trailCount}
            array={positions}
            itemSize={3}
          />
          <bufferAttribute
            attach="attributes-color"
            count={trailCount}
            array={colors}
            itemSize={3}
          />
        </bufferGeometry>
        <pointsMaterial
          map={tex}
          size={0.14}
          vertexColors
          transparent
          opacity={0.88}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          sizeAttenuation
        />
      </points>
    </group>
  );
}

/**
 * Visible sweeping wind-gust streaks entering from the outer side to blow out the diya.
 */
function WindBlowEffect({ active, xSign, windBendRef, onSnuff, onComplete }) {
  const streakCount = 34;
  const pointsRef = useRef(null);
  const progressRef = useRef({ t: 0 });
  const snuffFiredRef = useRef(false);
  const onSnuffRef = useRef(onSnuff);
  const onCompleteRef = useRef(onComplete);
  onSnuffRef.current = onSnuff;
  onCompleteRef.current = onComplete;
  const streakTex = useMemo(() => createWindStreakTexture(), []);

  const { positions, seeds } = useMemo(() => {
    const pos = new Float32Array(streakCount * 3);
    const rnd = new Float32Array(streakCount * 4);
    for (let i = 0; i < streakCount; i++) {
      rnd[i * 4] = Math.random() * 0.35; // delay offset
      rnd[i * 4 + 1] = 0.25 + Math.random() * 0.65; // y height
      rnd[i * 4 + 2] = (Math.random() - 0.5) * 0.35; // z depth
      rnd[i * 4 + 3] = Math.random() * Math.PI * 2; // wave phase
    }
    return { positions: pos, seeds: rnd };
  }, []);

  useEffect(() => {
    if (!active) {
      windBendRef.current = 0;
      return;
    }
    snuffFiredRef.current = false;
    progressRef.current.t = 0;

    const tween = gsap.to(progressRef.current, {
      t: 1,
      duration: 0.72,
      ease: 'power1.out',
      onUpdate: () => {
        const p = progressRef.current.t;
        // Peak wind bend across the wick between t = 0.12 and t = 0.48
        if (p < 0.36) {
          windBendRef.current = Math.min(1, p / 0.28);
        } else {
          windBendRef.current = Math.max(0, 1 - (p - 0.36) / 0.32);
        }

        if (p >= 0.36 && !snuffFiredRef.current) {
          snuffFiredRef.current = true;
          onSnuffRef.current?.();
        }
      },
      onComplete: () => {
        windBendRef.current = 0;
        onCompleteRef.current?.();
      }
    });

    return () => {
      tween.kill();
      windBendRef.current = 0;
    };
  }, [active, windBendRef]);

  useFrame(() => {
    if (!active || !pointsRef.current) return;
    const t = progressRef.current.t;
    const posAttr = pointsRef.current.geometry.attributes.position;

    // Fade in quickly then dissipate smoothly as gust passes
    const envelope = t < 0.2 ? t / 0.2 : Math.max(0, 1 - (t - 0.2) / 0.8);
    pointsRef.current.material.opacity = 0.62 * envelope;

    for (let i = 0; i < streakCount; i++) {
      const delay = seeds[i * 4];
      const baseY = seeds[i * 4 + 1];
      const baseZ = seeds[i * 4 + 2];
      const phase = seeds[i * 4 + 3];

      const localT = Math.max(0, Math.min(1, (t - delay * 0.45) / 0.72));
      // Sweep from outer side (-xSign) across wick toward center (+xSign)
      const x = THREE.MathUtils.lerp(-xSign * 2.15, xSign * 1.95, localT);
      const y = baseY + Math.sin(localT * 6.5 + phase) * 0.08;
      posAttr.setXYZ(i, x, y, 0.14 + baseZ);
    }
    posAttr.needsUpdate = true;
  });

  if (!active) return null;

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={streakCount}
          array={positions}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        map={streakTex}
        color="#f0e4d2"
        size={0.55}
        transparent
        opacity={0.6}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        sizeAttenuation
      />
    </points>
  );
}

/**
 * Interactive Three.js Diya flame particle system + post-extinguish smoke wisps.
 * Bends sideways when struck by WindBlowEffect, then leaves brief rising smoke.
 */
function DiyaFlameParticles({ lit, offsetX = -0.275, windBendRef, xSign }) {
  const count = 42;
  const smokeCount = 12;
  const pointsRef = useRef(null);
  const haloRef = useRef(null);
  const smokeRef = useRef(null);
  const flameTex = useMemo(() => createEmberCircleTexture(), []);
  const orangeColor = useMemo(() => new THREE.Color('#ff6e14'), []);
  const yellowColor = useMemo(() => new THREE.Color('#ffe875'), []);
  const tempColor = useMemo(() => new THREE.Color(), []);
  const intensityRef = useRef(lit ? 1 : 0);
  const prevLitRef = useRef(lit);
  const smokeLifeRef = useRef(0);

  const { positions, colors, seeds, smokePositions, smokeSeeds } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const rnd = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const life = Math.random();
      pos[i * 3] = (Math.random() - 0.5) * 0.06;
      pos[i * 3 + 1] = life * 0.24;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 0.04;
      col[i * 3] = 1.0;
      col[i * 3 + 1] = 0.55;
      col[i * 3 + 2] = 0.1;
      rnd[i * 3] = life;
      rnd[i * 3 + 1] = 0.6 + Math.random() * 0.9;
      rnd[i * 3 + 2] = Math.random() * Math.PI * 2;
    }

    const sPos = new Float32Array(smokeCount * 3);
    const sRnd = new Float32Array(smokeCount * 2);
    for (let i = 0; i < smokeCount; i++) {
      sRnd[i * 2] = i / smokeCount;
      sRnd[i * 2 + 1] = Math.random() * Math.PI * 2;
    }

    return {
      positions: pos,
      colors: col,
      seeds: rnd,
      smokePositions: sPos,
      smokeSeeds: sRnd
    };
  }, []);

  useEffect(() => {
    gsap.to(intensityRef, {
      current: lit ? 1 : 0,
      duration: lit ? 0.35 : 0.22,
      ease: 'power2.out'
    });

    if (prevLitRef.current && !lit) {
      // Trigger brief curling smoke trail from the extinguished wick
      smokeLifeRef.current = 1;
      gsap.to(smokeLifeRef, {
        current: 0,
        duration: 1.45,
        ease: 'power1.out'
      });
    }
    prevLitRef.current = lit;
  }, [lit]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const strength = intensityRef.current;
    const wind = windBendRef?.current || 0;
    const isVisible = strength > 0.01;

    if (haloRef.current) {
      haloRef.current.visible = isVisible;
      const pulse = 1 + Math.sin(t * 9.5) * 0.08 + Math.cos(t * 15) * 0.05;
      haloRef.current.scale.setScalar(0.4 * pulse * Math.max(0.001, strength));
      haloRef.current.position.x = xSign * wind * 0.12;
      haloRef.current.material.opacity = 0.6 * strength * (1 - wind * 0.35);
    }

    if (pointsRef.current) {
      pointsRef.current.visible = isVisible;
      if (isVisible) {
        const posAttr = pointsRef.current.geometry.attributes.position;
        const colAttr = pointsRef.current.geometry.attributes.color;
        pointsRef.current.material.opacity = 0.94 * strength;

        for (let i = 0; i < count; i++) {
          const speedMult = 1.15 + wind * 1.4;
          let life = seeds[i * 3] + delta * seeds[i * 3 + 1] * speedMult;
          if (life > 1) life -= 1;
          seeds[i * 3] = life;

          const phase = seeds[i * 3 + 2];
          const spread = (1 - life * 0.78) * 0.042;
          const gustShear = xSign * wind * (0.06 + life * 0.42);
          const x = Math.sin(t * (7.5 + wind * 12) + phase + life * 4) * spread + gustShear;
          const y = life * 0.28 * Math.max(0.08, strength) * (1 - wind * 0.38);
          const z = Math.cos(t * 6.2 + phase) * (spread * 0.6);

          posAttr.setXYZ(i, x, y, z);

          const colorMix = Math.min(
            1,
            life * 0.85 + (Math.sin(t * 8 + phase) * 0.5 + 0.5) * 0.35
          );
          tempColor.lerpColors(orangeColor, yellowColor, colorMix);
          colAttr.setXYZ(i, tempColor.r, tempColor.g, tempColor.b);
        }

        posAttr.needsUpdate = true;
        colAttr.needsUpdate = true;
      }
    }

    // Update post-snuff curling smoke wisps
    if (smokeRef.current) {
      const sLife = smokeLifeRef.current;
      smokeRef.current.visible = sLife > 0.02;
      if (sLife > 0.02) {
        const sPosAttr = smokeRef.current.geometry.attributes.position;
        smokeRef.current.material.opacity = 0.36 * sLife;
        const riseProgress = 1 - sLife;
        for (let i = 0; i < smokeCount; i++) {
          const offset = smokeSeeds[i * 2];
          const phase = smokeSeeds[i * 2 + 1];
          const y = 0.03 + (riseProgress * 0.48 + offset * 0.18);
          const x =
            xSign * (riseProgress * 0.16 + offset * 0.08) +
            Math.sin(t * 3.5 + phase + y * 8) * 0.035;
          sPosAttr.setXYZ(i, x, y, 0.02);
        }
        sPosAttr.needsUpdate = true;
      }
    }
  });

  return (
    <group position={[offsetX, 0.52, 0.07]}>
      <sprite ref={haloRef} visible={lit}>
        <spriteMaterial
          map={flameTex}
          color="#ffb742"
          transparent
          opacity={0.6}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>

      <points ref={pointsRef} visible={lit}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={count}
            array={positions}
            itemSize={3}
          />
          <bufferAttribute
            attach="attributes-color"
            count={count}
            array={colors}
            itemSize={3}
          />
        </bufferGeometry>
        <pointsMaterial
          map={flameTex}
          size={0.115}
          vertexColors
          transparent
          opacity={0.94}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          sizeAttenuation
        />
      </points>

      <points ref={smokeRef} visible={false}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={smokeCount}
            array={smokePositions}
            itemSize={3}
          />
        </bufferGeometry>
        <pointsMaterial
          map={flameTex}
          color="#c8bfb4"
          size={0.14}
          transparent
          opacity={0.35}
          depthWrite={false}
          sizeAttenuation
        />
      </points>
    </group>
  );
}

function InteractiveDiya({
  side,
  position,
  rotationY,
  scale = 1,
  wispSpread = 2.25,
  compactLabel = false,
  mirror,
  lit,
  oilLampCleanTex,
  shadowTex,
  diyaCommand,
  onStartTransition,
  onCommitDiya,
  hideHints
}) {
  const [hovered, setHovered] = useState(false);
  const [phase, setPhase] = useState('idle'); // 'idle' | 'igniting' | 'blowing'
  const lightRef = useRef(null);
  const baseIntensity = useRef(lit ? 2.45 : 0);
  const windBendRef = useRef(0);
  const lastSeqRef = useRef(0);

  useEffect(() => {
    gsap.to(baseIntensity, {
      current: lit ? 2.45 : 0,
      duration: 0.55,
      ease: 'power2.out'
    });
  }, [lit]);

  // Allow HUD pill / keyboard controls to trigger the exact same 3D wisp/wind transition
  useEffect(() => {
    if (!diyaCommand || diyaCommand.side !== side || diyaCommand.seq === lastSeqRef.current) {
      return;
    }
    lastSeqRef.current = diyaCommand.seq;
    if (phase !== 'idle') return;
    if (!lit) {
      setPhase('igniting');
      onStartTransition?.(true);
    } else {
      setPhase('blowing');
      onStartTransition?.(false);
    }
  }, [diyaCommand, side, lit, phase, onStartTransition]);

  useEffect(() => {
    document.body.style.cursor = hovered ? 'pointer' : 'auto';
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, [hovered]);

  useFrame((state) => {
    if (!lightRef.current) return;
    const t = state.clock.elapsedTime + (side === 'left' ? 0 : 1.7);
    const windFlutter = windBendRef.current * Math.sin(t * 26) * 0.35;
    const flicker = 1 + Math.sin(t * 7.5) * 0.1 + Math.cos(t * 13.2) * 0.06 + windFlutter;
    lightRef.current.intensity = Math.max(0, baseIntensity.current * flicker);
  });

  const xSign = mirror ? 1 : -1;

  const handleClick = (e) => {
    e.stopPropagation();
    if (phase !== 'idle') return;
    if (!lit) {
      setPhase('igniting');
      onStartTransition?.(true);
    } else {
      setPhase('blowing');
      onStartTransition?.(false);
    }
  };

  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={[scale, scale, scale]}>
      {/* Grounding radial contact shadow flush on the desk surface */}
      <mesh
        position={[0, -0.89, -0.02]}
        rotation={[-Math.PI / 2 + 0.16, 0, 0]}
        raycast={() => null}
      >
        <planeGeometry args={[1.05, 0.72]} />
        <meshBasicMaterial map={shadowTex} transparent depthWrite={false} />
      </mesh>

      {/* Tight raycast hitbox covering only the lamp body & spout (prevents transparent edges stealing scroll clicks) */}
      <mesh
        position={[xSign * 0.04, -0.06, 0.02]}
        onClick={handleClick}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
        }}
        onPointerOut={() => setHovered(false)}
      >
        <planeGeometry args={[0.76, 1.54]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>

      <mesh scale={[mirror ? -1 : 1, 1, 1]} raycast={() => null}>
        <planeGeometry args={[1.85, 1.85]} />
        <meshStandardMaterial
          map={oilLampCleanTex}
          transparent
          alphaTest={0.05}
          side={THREE.DoubleSide}
          roughness={0.44}
          metalness={0.34}
          color={lit ? '#ffefd2' : hovered ? '#d6be9c' : '#806e5c'}
          emissive={hovered ? '#7a480a' : lit ? '#3d2004' : '#261404'}
          emissiveIntensity={hovered ? 0.55 : lit ? 0.28 : 0.18}
        />
      </mesh>

      <DiyaFlameParticles
        lit={lit}
        offsetX={xSign * 0.275}
        windBendRef={windBendRef}
        xSign={xSign}
      />

      <FlameIgniteWisp
        active={phase === 'igniting'}
        xSign={xSign}
        wispSpread={wispSpread}
        onImpact={() => onCommitDiya?.(side, true)}
        onComplete={() => setPhase('idle')}
      />

      <WindBlowEffect
        active={phase === 'blowing'}
        xSign={xSign}
        windBendRef={windBendRef}
        onSnuff={() => onCommitDiya?.(side, false)}
        onComplete={() => setPhase('idle')}
      />

      <pointLight
        ref={lightRef}
        position={[xSign * 0.28, 0.62, 0.42]}
        color="#ff9e36"
        intensity={lit ? 2.35 : 0}
        distance={9.5}
        decay={1.9}
      />

      {!hideHints && phase === 'idle' && (!lit || hovered) && (
        <Html position={[xSign * 0.16, compactLabel ? 0.92 : 0.88, 0.12]} center distanceFactor={compactLabel ? 8.8 : 7.6}>
          <button
            type="button"
            className={`diya-beacon-btn ${lit ? 'is-lit' : 'is-unlit'}`}
            onClick={handleClick}
          >
            <span className="diya-beacon-dot" />
            <span>
              {lit
                ? compactLabel
                  ? 'Blow Out'
                  : 'Blow Out Diya'
                : compactLabel
                  ? `Light ${side === 'left' ? 'Left' : 'Right'}`
                  : `Light ${side === 'left' ? 'Left' : 'Right'} Diya`}
            </span>
          </button>
        </Html>
      )}
    </group>
  );
}

function createTableShimmerTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(128, 128, 8, 128, 128, 124);
  grad.addColorStop(0, 'rgba(255, 224, 144, 0.88)');
  grad.addColorStop(0.45, 'rgba(244, 178, 68, 0.36)');
  grad.addColorStop(0.78, 'rgba(208, 128, 28, 0.1)');
  grad.addColorStop(1, 'rgba(180, 96, 12, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function AltarTableShimmer({ chestOpen, layout }) {
  const meshRef = useRef(null);
  const matRef = useRef(null);
  const prevOpenRef = useRef(chestOpen);
  const shimmerTex = useMemo(() => createTableShimmerTexture(), []);
  const pulseRef = useRef({ amp: 0 });

  const deskYAtChest =
    layout.deskPos[1] - (-0.15 - layout.deskPos[2]) * Math.sin(0.16) + 0.012;
  const baseScale = layout.isPortrait ? 3.2 : 4.8;

  useEffect(() => {
    const mesh = meshRef.current;
    const mat = matRef.current;
    if (!mesh || !mat) return;

    gsap.killTweensOf([mesh.scale, pulseRef.current]);

    if (chestOpen && !prevOpenRef.current) {
      mesh.scale.set(1.2, 1.2, 1);
      pulseRef.current.amp = 0;
      gsap.to(mesh.scale, {
        x: baseScale,
        y: baseScale,
        duration: 1.65,
        delay: 0.68,
        ease: 'power2.out'
      });
      gsap.to(pulseRef.current, {
        amp: 0.44,
        duration: 0.75,
        delay: 0.68,
        ease: 'power2.out',
        onComplete: () => {
          gsap.to(pulseRef.current, {
            amp: 0.22,
            duration: 1.2,
            ease: 'power2.out'
          });
        }
      });
    } else if (!chestOpen) {
      gsap.to(pulseRef.current, {
        amp: 0,
        duration: 0.65,
        delay: 0.35,
        ease: 'power2.out'
      });
    }
    prevOpenRef.current = chestOpen;
  }, [chestOpen, baseScale]);

  useFrame((state) => {
    if (!matRef.current || !meshRef.current) return;
    const baseAmp = pulseRef.current.amp;
    if (baseAmp <= 0.005) {
      meshRef.current.visible = false;
      return;
    }
    meshRef.current.visible = true;
    const t = state.clock.elapsedTime;
    matRef.current.opacity = Math.max(
      0,
      Math.min(0.85, baseAmp + (chestOpen ? Math.sin(t * 2.4) * 0.05 : 0))
    );
  });

  return (
    <mesh
      ref={meshRef}
      position={[0, deskYAtChest, -0.15]}
      rotation={[-Math.PI / 2 + 0.16, 0, 0]}
      scale={[baseScale, baseScale, 1]}
      visible={false}
    >
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial
        ref={matRef}
        map={shimmerTex}
        transparent
        opacity={0}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </mesh>
  );
}

export default function ParallaxLayers({
  chestOpen,
  diyasLit,
  litCount,
  diyaCommand,
  layout,
  onStartDiyaTransition,
  onCommitDiya,
  onOpenTableNote,
  hideHints
}) {
  const [
    backdropTex,
    deskTex,
    pillarsTex,
    oilLampCleanTex,
    goldDustTex,
    bharatScrollTex
  ] = useTexture([
    './assets/vault-backdrop.webp',
    './assets/vault-desk.webp',
    './assets/vault-pillars.webp',
    './assets/prop-oil-lamp-clean.webp',
    './assets/gold-dust.webp',
    './assets/origin-portrait-scroll-ancient.webp'
  ]);

  useMemo(() => {
    [
      backdropTex,
      deskTex,
      pillarsTex,
      oilLampCleanTex,
      goldDustTex,
      bharatScrollTex
    ].forEach((tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 8;
    });
    bharatScrollTex.anisotropy = 16;
    bharatScrollTex.minFilter = THREE.LinearMipmapLinearFilter;
    bharatScrollTex.magFilter = THREE.LinearFilter;
    bharatScrollTex.needsUpdate = true;
  }, [
    backdropTex,
    deskTex,
    pillarsTex,
    oilLampCleanTex,
    goldDustTex,
    bharatScrollTex
  ]);

  const emberTex = useMemo(() => createEmberCircleTexture(), []);
  const shadowTex = useMemo(() => createContactShadowTexture(), []);
  const deskAlphaMap = useMemo(() => createDeskBackFadeAlphaMap(), []);
  const tmpScaleVec = useMemo(() => new THREE.Vector3(1, 1, 1), []);
  const backdropMatRef = useRef(null);
  const dustBackRef = useRef(null);
  const dustFrontRef = useRef(null);
  const particlesRef = useRef(null);
  const tableScrollRef = useRef(null);
  const gatherRef = useRef({ t: 0 });
  const [scrollHovered, setScrollHovered] = useState(false);

  useEffect(() => {
    gsap.killTweensOf(gatherRef.current);
    if (chestOpen) {
      gsap.to(gatherRef.current, {
        t: 1,
        duration: 1.7,
        delay: 0,
        ease: 'power2.out'
      });
    } else {
      gsap.to(gatherRef.current, {
        t: 0,
        duration: 1.05,
        ease: 'power2.out'
      });
    }
  }, [chestOpen]);

  useEffect(() => {
    document.body.style.cursor = scrollHovered ? 'pointer' : 'auto';
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, [scrollHovered]);

  // Smoothly reveal the background temple hall and warm slightly further when chest opens
  useEffect(() => {
    if (!backdropMatRef.current) return;
    const targetHex =
      litCount === 0
        ? '#4d3c2e'
        : litCount === 1
          ? '#826a54'
          : chestOpen
            ? '#ebd3b3'
            : '#d2ba9c';
    const targetCol = new THREE.Color(targetHex);
    gsap.to(backdropMatRef.current.color, {
      r: targetCol.r,
      g: targetCol.g,
      b: targetCol.b,
      duration: 0.85,
      ease: 'power2.out'
    });
  }, [litCount, chestOpen]);

  const particleCount = 74;
  const { particlePositions, airPositions, chestLocals, particleSeeds } = useMemo(() => {
    const pos = new Float32Array(particleCount * 3);
    const air = new Float32Array(particleCount * 3);
    const local = new Float32Array(particleCount * 3);
    const seeds = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      const ax = (Math.random() - 0.5) * 9.8;
      const ay = Math.random() * 5.4 - 1.0;
      const az = (Math.random() - 0.5) * 5.6;
      pos[i * 3] = ax;
      pos[i * 3 + 1] = ay;
      pos[i * 3 + 2] = az;
      air[i * 3] = ax;
      air[i * 3 + 1] = ay;
      air[i * 3 + 2] = az;

      local[i * 3] = (Math.random() - 0.5) * 1.44;
      local[i * 3 + 1] = 0.76 + Math.random() * 0.18;
      local[i * 3 + 2] = (Math.random() - 0.5) * 0.68;

      seeds[i * 3] = Math.random() * 0.12; // tight gather stagger delay
      seeds[i * 3 + 1] = 0.08 + Math.random() * 0.16; // mid-flight swirl radius
      seeds[i * 3 + 2] = Math.random() * Math.PI * 2; // phase
    }
    return {
      particlePositions: pos,
      airPositions: air,
      chestLocals: local,
      particleSeeds: seeds
    };
  }, []);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;

    if (dustBackRef.current) {
      dustBackRef.current.position.x = Math.sin(t * 0.25) * 0.28;
      dustBackRef.current.position.y = 0.7 + Math.cos(t * 0.18) * 0.14;
      const targetOpacity =
        litCount === 0 ? 0.12 : litCount === 1 ? 0.45 : chestOpen ? 0.92 : 0.75;
      dustBackRef.current.material.opacity = THREE.MathUtils.lerp(
        dustBackRef.current.material.opacity,
        targetOpacity,
        0.08
      );
    }
    if (dustFrontRef.current) {
      dustFrontRef.current.position.x = -Math.sin(t * 0.2) * 0.35;
      dustFrontRef.current.position.y = 0.3 + Math.sin(t * 0.22) * 0.12;
      const targetFront = litCount === 0 ? 0.08 : litCount === 1 ? 0.32 : 0.58;
      dustFrontRef.current.material.opacity = THREE.MathUtils.lerp(
        dustFrontRef.current.material.opacity,
        targetFront,
        0.08
      );
    }

    if (tableScrollRef.current) {
      const targetScale =
        layout.tableScrollScale * (scrollHovered ? 1.045 : 1.0);
      tmpScaleVec.set(targetScale, targetScale, targetScale);
      tableScrollRef.current.scale.lerp(tmpScaleVec, 0.1);
    }

    if (particlesRef.current) {
      const posAttr = particlesRef.current.geometry.attributes.position;
      const rawGather = gatherRef.current.t;
      const airMotion = 1 - rawGather;
      const cp = layout.chestPos;
      const cs = layout.chestScale;

      for (let i = 0; i < particleCount; i++) {
        const i3 = i * 3;
        // Advance ambient air drift smoothly when particles are free in the room
        if (airMotion > 0.02) {
          airPositions[i3 + 1] += delta * 0.16 * airMotion;
          airPositions[i3] += Math.sin(t * 0.65 + i) * delta * 0.06 * airMotion;
          if (airPositions[i3 + 1] > 4.4) {
            airPositions[i3 + 1] = -1.0;
            airPositions[i3] = (Math.random() - 0.5) * 9.8;
          }
        }

        const ax = airPositions[i3];
        const ay = airPositions[i3 + 1];
        const az = airPositions[i3 + 2];

        if (rawGather <= 0.002) {
          posAttr.setXYZ(i, ax, ay, az);
          continue;
        }

        const lx = chestLocals[i3];
        const ly = chestLocals[i3 + 1];
        const lz = chestLocals[i3 + 2];
        const tx = cp[0] + lx * cs;
        const ty = cp[1] + (ly * 0.9902 - lz * 0.1395) * cs;
        const tz = cp[2] + (ly * 0.1395 + lz * 0.9902) * cs;

        const delay = particleSeeds[i3];
        const swirlRadius = particleSeeds[i3 + 1];
        const phase = particleSeeds[i3 + 2];

        const localG = Math.max(0, Math.min(1, (rawGather - delay) / (1 - delay)));
        const ease = localG * localG * (3 - 2 * localG);
        const swirl = Math.sin(localG * Math.PI) * swirlRadius;
        const settledBob = ease > 0.92 ? Math.sin(t * 1.6 + phase) * 0.022 : 0;

        const x = THREE.MathUtils.lerp(ax, tx, ease) + Math.sin(t * 1.8 + phase) * swirl;
        const y = THREE.MathUtils.lerp(ay, ty, ease) + settledBob;
        const z = THREE.MathUtils.lerp(az, tz, ease) + Math.cos(t * 1.6 + phase) * (swirl * 0.75);

        posAttr.setXYZ(i, x, y, z);
      }
      posAttr.needsUpdate = true;
    }
  });

  return (
    <group>
      {/* Layer 0: Deep Ancient Temple Vault Backdrop (z = -11.5) */}
      <mesh
        position={[0, 1.55, -11.5]}
        scale={[layout.backdropScale, layout.backdropScale, 1]}
        receiveShadow={false}
      >
        <planeGeometry args={[28.5, 16]} />
        <meshBasicMaterial
          ref={backdropMatRef}
          map={backdropTex}
          color="#4d3c2e"
          toneMapped={false}
        />
      </mesh>

      {/* Layer 2: Antique Carved Teakwood Altar Tabletop feathered seamlessly at back edge */}
      <mesh
        position={layout.deskPos}
        scale={layout.deskScale}
        rotation={[-Math.PI / 2 + 0.16, 0, 0]}
        receiveShadow
      >
        <planeGeometry args={[14.2, 7.8]} />
        <meshStandardMaterial
          map={deskTex}
          alphaMap={deskAlphaMap}
          transparent
          roughness={0.82}
          metalness={0.14}
        />
      </mesh>

      {/* Subtle golden altar table shimmer when the treasure chest opens */}
      <AltarTableShimmer chestOpen={chestOpen} layout={layout} />

      {/* Weathered Keeper's Guide Scroll on the Left Table (clickable even in the dark) */}
      <group
        ref={tableScrollRef}
        position={layout.tableScrollPos}
        scale={[layout.tableScrollScale, layout.tableScrollScale, layout.tableScrollScale]}
        rotation={[-0.86, 0.16, 0.03]}
        onClick={(e) => {
          e.stopPropagation();
          onOpenTableNote?.();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setScrollHovered(true);
        }}
        onPointerOut={() => setScrollHovered(false)}
      >
        {/* Grounding shadow directly beneath the scroll on the tabletop */}
        <mesh position={[0, -0.01, -0.022]}>
          <planeGeometry args={[2.12, 1.36]} />
          <meshBasicMaterial map={shadowTex} transparent opacity={0.76} depthWrite={false} />
        </mesh>

        <mesh>
          <planeGeometry args={[1.95, 1.28]} />
          <meshStandardMaterial
            map={bharatScrollTex}
            transparent
            alphaTest={0.06}
            roughness={0.88}
            emissive={scrollHovered ? '#59330a' : '#0f0701'}
            emissiveIntensity={scrollHovered ? 0.24 : 0.04}
          />
        </mesh>

        {!hideHints && (
          <Html
            transform
            position={[-0.275, 0.02, 0.015]}
            distanceFactor={1}
          >
            <div
              className={`table-scroll-caption ${scrollHovered ? 'is-hovered' : ''} ${
                litCount === 0 ? 'is-dim' : ''
              }`}
              onClick={(e) => {
                e.stopPropagation();
                onOpenTableNote?.();
              }}
            >
              <span className="table-scroll-hindi">सृजनकर्ता • भारत कुमार</span>
            </div>
          </Html>
        )}
      </group>

      {/* Left Sacred Diya (flame & wind enter from left side) */}
      <InteractiveDiya
        side="left"
        position={layout.leftDiyaPos}
        rotationY={0.24}
        scale={layout.diyaScale}
        wispSpread={layout.diyaWispSpread}
        compactLabel={layout.isCompact}
        mirror
        lit={diyasLit.left}
        oilLampCleanTex={oilLampCleanTex}
        shadowTex={shadowTex}
        diyaCommand={diyaCommand}
        onStartTransition={onStartDiyaTransition}
        onCommitDiya={onCommitDiya}
        hideHints={hideHints}
      />

      {/* Right Sacred Diya (flame & wind enter from right side) */}
      <InteractiveDiya
        side="right"
        position={layout.rightDiyaPos}
        rotationY={-0.24}
        scale={layout.diyaScale}
        wispSpread={layout.diyaWispSpread}
        compactLabel={layout.isCompact}
        mirror={false}
        lit={diyasLit.right}
        oilLampCleanTex={oilLampCleanTex}
        shadowTex={shadowTex}
        diyaCommand={diyaCommand}
        onStartTransition={onStartDiyaTransition}
        onCommitDiya={onCommitDiya}
        hideHints={hideHints}
      />

      {/* Layer 3C: Drifting 2.5D Golden Dust & Light-Shaft Planes */}
      <mesh ref={dustBackRef} position={[0, 0.7, -2.1]}>
        <planeGeometry args={[13.6, 7.65]} />
        <meshBasicMaterial
          map={goldDustTex}
          transparent
          opacity={0.12}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      <mesh ref={dustFrontRef} position={[0.4, 0.3, 1.7]}>
        <planeGeometry args={[11.2, 6.3]} />
        <meshBasicMaterial
          map={goldDustTex}
          transparent
          opacity={0.08}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* Layer 3D: Floating 3D Golden Embers */}
      <points ref={particlesRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={particleCount}
            array={particlePositions}
            itemSize={3}
          />
        </bufferGeometry>
        <pointsMaterial
          map={emberTex}
          size={0.14}
          transparent
          opacity={litCount === 0 ? 0.18 : litCount === 1 ? 0.48 : 0.85}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          sizeAttenuation
        />
      </points>

      {/* Layer 4: Foreground Framing Temple Pillars (z = +2.85) */}
      <mesh position={[0, 0.78, 2.85]}>
        <planeGeometry args={[12.8, 7.2]} />
        <meshStandardMaterial
          map={pillarsTex}
          transparent
          alphaTest={0.05}
          roughness={0.92}
        />
      </mesh>
    </group>
  );
}
