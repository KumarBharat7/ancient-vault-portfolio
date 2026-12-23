import React, { Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import gsap from 'gsap';
import * as THREE from 'three';
import { getVaultLayout } from './vaultLayout';
import ParallaxLayers from './ParallaxLayers';
import TreasureChest from './TreasureChest';
import SecretKeyBox from './SecretKeyBox';
import ScrollOrbit from './ScrollOrbit';

/**
 * 3-stage sanctuary illumination driven by litCount (0 = dark, 1 = half-lit, 2 = full golden vault).
 */
function SanctuaryLighting({ litCount, chestOpen }) {
  const ambientRef = useRef(null);
  const dirRef = useRef(null);
  const fogRef = useRef(null);

  useEffect(() => {
    const ambientTarget =
      litCount === 0 ? 0.14 : litCount === 1 ? 0.22 : chestOpen ? 0.44 : 0.32;
    const dirTarget =
      litCount === 0 ? 0.22 : litCount === 1 ? 0.48 : chestOpen ? 1.15 : 0.78;
    const fogTarget =
      litCount === 0 ? 0.066 : litCount === 1 ? 0.055 : chestOpen ? 0.035 : 0.044;

    if (ambientRef.current) {
      gsap.to(ambientRef.current, {
        intensity: ambientTarget,
        duration: 0.85,
        ease: 'power2.out'
      });
    }
    if (dirRef.current) {
      gsap.to(dirRef.current, {
        intensity: dirTarget,
        duration: 0.85,
        ease: 'power2.out'
      });
    }
    if (fogRef.current) {
      gsap.to(fogRef.current, {
        density: fogTarget,
        duration: 0.85,
        ease: 'power2.out'
      });
    }
  }, [litCount, chestOpen]);

  return (
    <>
      <fogExp2 ref={fogRef} attach="fog" args={['#090604', 0.088]} />
      <ambientLight ref={ambientRef} intensity={0.08} color="#f5d49c" />
      <directionalLight
        ref={dirRef}
        position={[0.4, 4.6, 3.8]}
        intensity={0.22}
        color="#ffe1ad"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-bias={-0.0005}
      />
    </>
  );
}

function CameraRig({ entered, chestOpen, activeScrollId, layout }) {
  const { camera, pointer } = useThree();
  const basePos = useRef({ x: 0, y: 0.72, z: 7.35 });
  const lookTarget = useRef(new THREE.Vector3(0, 0.25, 0));

  useEffect(() => {
    if (camera.fov !== layout.fov) {
      camera.fov = layout.fov;
      camera.updateProjectionMatrix();
    }
  }, [camera, layout.fov]);

  useEffect(() => {
    if (!entered) {
      gsap.set(basePos.current, { x: 0, y: 1.35, z: 8.8 });
      return;
    }

    if (activeScrollId) {
      gsap.to(basePos.current, {
        x: 0,
        y: layout.cameraYScroll,
        z: layout.cameraZScroll,
        duration: 0.9,
        ease: 'power3.out'
      });
    } else if (chestOpen) {
      gsap.to(basePos.current, {
        x: 0,
        y: layout.cameraYChest,
        z: layout.cameraZChest,
        duration: 1.15,
        ease: 'power3.out'
      });
    } else {
      gsap.to(basePos.current, {
        x: 0,
        y: layout.cameraYIdle,
        z: layout.cameraZIdle,
        duration: 1.35,
        ease: 'power3.out'
      });
    }
  }, [entered, chestOpen, activeScrollId, layout]);

  useFrame(() => {
    const parallaxStrength = activeScrollId ? 0.1 : layout.parallaxStrength;
    const targetX = basePos.current.x + pointer.x * parallaxStrength;
    const targetY = basePos.current.y + pointer.y * (parallaxStrength * 0.42);

    camera.position.x = THREE.MathUtils.lerp(camera.position.x, targetX, 0.055);
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, targetY, 0.055);
    camera.position.z = THREE.MathUtils.lerp(
      camera.position.z,
      basePos.current.z,
      0.065
    );

    const desiredLookY = chestOpen ? layout.lookYChest : layout.lookYIdle;
    lookTarget.current.y = THREE.MathUtils.lerp(
      lookTarget.current.y,
      desiredLookY,
      0.06
    );
    camera.lookAt(lookTarget.current);
  });

  return null;
}

function VaultStage({
  entered,
  chestOpen,
  diyasLit,
  litCount,
  diyaCommand,
  keyPhase,
  wasChestOpenOnSeal,
  activeScrollId,
  hoveredScrollId,
  tableNoteOpen,
  scrolls,
  onToggleChest,
  onLidCloseStart,
  onStartDiyaTransition,
  onCommitDiya,
  onKeyPhaseComplete,
  onSelectScroll,
  onOpenTableNote,
  onHoverScroll,
  onHoverEndScroll
}) {
  const size = useThree((state) => state.size);
  const layout = useMemo(
    () => getVaultLayout(size.width, size.height),
    [size.width, size.height]
  );

  const hideSceneHints = !entered || Boolean(activeScrollId) || Boolean(tableNoteOpen);

  return (
    <>
      <CameraRig
        entered={entered}
        chestOpen={chestOpen}
        activeScrollId={activeScrollId}
        layout={layout}
      />

      <ParallaxLayers
        chestOpen={chestOpen}
        diyasLit={diyasLit}
        litCount={litCount}
        diyaCommand={diyaCommand}
        layout={layout}
        onStartDiyaTransition={onStartDiyaTransition}
        onCommitDiya={onCommitDiya}
        onOpenTableNote={onOpenTableNote}
        hideHints={hideSceneHints}
      />

      <TreasureChest
        isOpen={chestOpen}
        layout={layout}
        onToggle={onToggleChest}
        onLidCloseStart={onLidCloseStart}
        hiddenPrompt={hideSceneHints || litCount < 2 || keyPhase !== 'revealed'}
      />

      <SecretKeyBox
        litCount={litCount}
        keyPhase={keyPhase}
        wasChestOpenOnSeal={wasChestOpenOnSeal}
        layout={layout}
        hideHints={hideSceneHints}
        onUnlockChest={onToggleChest}
        onKeyPhaseComplete={onKeyPhaseComplete}
      />

      <ScrollOrbit
        scrolls={scrolls}
        isChestOpen={chestOpen}
        activeScrollId={activeScrollId}
        hoveredScrollId={hoveredScrollId}
        layout={layout}
        onSelectScroll={onSelectScroll}
        onHoverScroll={onHoverScroll}
        onHoverEndScroll={onHoverEndScroll}
      />
    </>
  );
}

export default function VaultScene(props) {
  return (
    <Canvas
      shadows="pcf"
      dpr={[1, 2]}
      frameloop={props.activeScrollId || props.tableNoteOpen ? 'demand' : 'always'}
      camera={{ position: [0, 1.35, 8.8], fov: 44, near: 0.1, far: 50 }}
      gl={{
        antialias: true,
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 0.96
      }}
      style={{ position: 'absolute', inset: 0, zIndex: 1 }}
    >
      <color attach="background" args={['#060403']} />
      <SanctuaryLighting litCount={props.litCount} chestOpen={props.chestOpen} />

      <Suspense fallback={null}>
        <VaultStage {...props} />
      </Suspense>
    </Canvas>
  );
}
