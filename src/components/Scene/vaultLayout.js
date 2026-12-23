/**
 * Computes responsive 3D world coordinates and scales for desktop vs. portrait/mobile viewports.
 * Desktop (aspect >= 1.0) preserves the exact original staging; portrait/narrow screens
 * rearrange the altar into a compact two-row layout so every prop stays visible & unclipped.
 */
export function getVaultLayout(width, height) {
  const safeW = Math.max(1, width || 1280);
  const safeH = Math.max(1, height || 720);
  const aspect = safeW / safeH;
  const isPortrait = aspect < 1.0;
  const isCompact = aspect < 0.72;

  if (!isPortrait) {
    // Desktop & landscape tablets (keep exact desktop staging)
    const tabletPullback = aspect < 1.38 ? Math.min(1.28, 1.38 / aspect) : 1.0;
    return {
      isPortrait: false,
      isCompact: false,
      fov: 44,
      cameraZIdle: 6.95 * tabletPullback,
      cameraZChest: 6.45 * tabletPullback,
      cameraZScroll: 5.5 * Math.min(1.2, tabletPullback),
      cameraYIdle: 0.62,
      cameraYChest: 0.88,
      cameraYScroll: 0.72,
      lookYIdle: 0.02,
      lookYChest: 0.22,
      parallaxStrength: 0.42,
      backdropScale: 1,
      deskPos: [0, -0.92, 0.15],
      deskScale: [1, 1, 1],
      chestPos: [0, -0.88, -0.15],
      chestScale: 1,
      leftDiyaPos: [-3.48, -0.13, 1.06],
      rightDiyaPos: [3.42, -0.13, 1.06],
      diyaScale: 1,
      diyaWispSpread: 2.25,
      tableScrollPos: [-1.96, -0.74, 1.15],
      tableScrollScale: 1,
      secretBoxPos: [1.92, -1.04, 0.92],
      secretBoxScale: 1,
      keyRestInside: { x: 1.92, y: -0.92, z: 0.92, rx: -Math.PI / 2 + 0.14, ry: -0.26, rz: 0, s: 0.68 },
      keyHoverPos: { x: 1.92, y: -0.52, z: 0.98, rx: 0.24, ry: -0.34, rz: 0.12, s: 1.0 },
      keyFrontAlign: { x: 0, y: -0.435, z: 0.92, rx: 0.14, ry: 0, rz: 0, s: 0.92 },
      keyInserted: { x: 0, y: -0.435, z: 0.6, rx: 0.14, ry: 0, rz: -Math.PI, s: 0.92 },
      scrollOrbitOrigin: [0, 0, 0],
      scrollOrbitScale: 1
    };
  }

  // Portrait phones & vertical tablets: two-row altar framing
  const chestScale = isCompact ? 0.74 : 0.86;
  const chestPos = [0, -0.78, -0.15];
  const diyaScale = isCompact ? 0.58 : 0.72;
  const diyaX = isCompact ? 1.08 : 1.52;
  const diyaZ = 0.38;
  // Seat diya base flush on tilted desk plane (y = -0.92 - (z - 0.15)*0.159)
  const diyaY = -0.92 - (diyaZ - 0.15) * 0.159 + 0.89 * diyaScale;

  const boxPos = isCompact ? [0.64, -1.12, 1.38] : [0.95, -1.1, 1.32];
  const boxScale = isCompact ? 0.74 : 0.86;

  // Compute exact world keyhole coordinates of scaled TreasureChest
  const keyholeY = chestPos[1] + chestScale * (0.54 * 0.9902 - 0.645 * 0.1395);
  const keyholeZ = chestPos[2] + chestScale * (0.54 * 0.1395 + 0.645 * 0.9902);
  const keyScale = chestScale * 0.92;

  return {
    isPortrait: true,
    isCompact,
    fov: 50,
    cameraZIdle: isCompact ? 7.65 : 7.35,
    cameraZChest: isCompact ? 7.35 : 7.0,
    cameraZScroll: 6.4,
    cameraYIdle: 0.36,
    cameraYChest: 0.52,
    cameraYScroll: 0.5,
    lookYIdle: -0.22,
    lookYChest: -0.04,
    parallaxStrength: 0.22,
    backdropScale: 1.24,
    deskPos: [0, -0.95, 0.48],
    deskScale: [1, 1.28, 1],
    chestPos,
    chestScale,
    leftDiyaPos: [-diyaX, diyaY, diyaZ],
    rightDiyaPos: [diyaX, diyaY, diyaZ],
    diyaScale,
    diyaWispSpread: 1.35,
    tableScrollPos: isCompact ? [-0.58, -0.91, 1.46] : [-0.95, -0.85, 1.38],
    tableScrollScale: isCompact ? 0.58 : 0.74,
    secretBoxPos: boxPos,
    secretBoxScale: boxScale,
    keyRestInside: {
      x: boxPos[0],
      y: boxPos[1] + 0.12 * boxScale,
      z: boxPos[2],
      rx: -Math.PI / 2 + 0.14,
      ry: -0.26,
      rz: 0,
      s: 0.68 * boxScale
    },
    keyHoverPos: {
      x: boxPos[0],
      y: boxPos[1] + 0.52 * boxScale,
      z: boxPos[2] + 0.06,
      rx: 0.24,
      ry: -0.34,
      rz: 0.12,
      s: 0.96 * boxScale
    },
    keyFrontAlign: {
      x: 0,
      y: keyholeY,
      z: keyholeZ + 0.32,
      rx: 0.14,
      ry: 0,
      rz: 0,
      s: keyScale
    },
    keyInserted: {
      x: 0,
      y: keyholeY,
      z: keyholeZ + 0.02,
      rx: 0.14,
      ry: 0,
      rz: -Math.PI,
      s: keyScale
    },
    scrollOrbitOrigin: [0, chestPos[1] + 0.88 * chestScale, -0.15 * (1 - chestScale)],
    scrollOrbitScale: chestScale
  };
}
