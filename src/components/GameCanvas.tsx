import React, { useEffect, useRef } from 'react';
import {
  ITEMS,
  STRUCTURES,
  getRegionBounds,
} from '../data/gameData';
import {
  FloatingText,
  GameSettings,
  GameState,
  GrassDetail,
  InteractionTarget,
  Particle,
  RegionId,
  ResolvedGraphicsQuality,
  ResourceNode,
  ShockwaveRing,
  StructureType,
  WeatherType,
  WorldAnimal,
  WorldEnemy,
} from '../types/game';
import {
  CASCADE_STREAM_POINTS,
  MAIN_STREAM_POINTS,
  canPlaceStructure,
  getEffectiveDarkness,
  getIslandCoastlinePoints,
  getRegionEllipse,
  isBeachAt,
  isWaterAt,
} from '../utils/gameSimulation';

interface GameCanvasProps {
  gameState: GameState;
  buildModeStructure: StructureType | null;
  buildPreviewPos: { x: number; y: number };
  onMoveBuildPreview: (pos: { x: number; y: number }) => void;
  nearestTarget: InteractionTarget | null;
  particles: Particle[];
  floatingTexts: FloatingText[];
  shockwaves?: ShockwaveRing[];
  shakeIntensity?: number;
  settings?: GameSettings;
  graphicsQuality?: ResolvedGraphicsQuality;
  onCanvasTapWorld?: (worldX: number, worldY: number) => void;
}

const MYSTERIOUS_FOOTPRINT_TRACKS: Record<RegionId, [number, number, number][]> = {
  main: [
    [1310, 1460, 0.3],
    [1340, 1485, 0.35],
    [1375, 1515, 0.3],
    [1780, 900, -0.6],
    [1815, 875, -0.5],
    [1845, 845, -0.45],
    [2460, 1230, 1.1],
    [2495, 1260, 1.05],
    [2750, 920, 0.45],
    [790, 1620, -0.2],
  ],
  mist_reef: [
    [760, 680, -0.2],
    [795, 665, -0.15],
    [830, 655, -0.1],
  ],
  shadow_hollow: [
    [820, 960, 0.1],
    [860, 945, 0.15],
    [905, 935, 0.1],
    [1360, 880, 0.05],
    [1405, 875, 0.0],
    [1455, 870, -0.05],
    [1640, 850, 0.4],
  ],
  ashpeak_isle: [
    [740, 940, -0.3],
    [780, 915, -0.28],
    [1160, 660, 0.25],
    [1205, 675, 0.2],
  ],
  emerald_jungle: [
    [660, 920, -0.15],
    [705, 905, -0.18],
    [920, 800, -0.25],
    [1260, 770, -0.1],
    [1420, 720, -0.05],
  ],
  sunken_vault: [
    [620, 640, 0.0],
    [665, 635, 0.05],
    [820, 610, -0.15],
    [865, 595, -0.1],
  ],
};

function getDprForQuality(q: ResolvedGraphicsQuality): number {
  const nativeDpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
  switch (q) {
    case 'low':
      return Math.min(nativeDpr, 1.0);
    case 'medium':
      return Math.min(nativeDpr, 1.35);
    case 'high':
      return Math.min(nativeDpr, 1.75);
    case 'ultra':
      return Math.min(nativeDpr, 2.0);
  }
}

interface TerrainPatterns {
  sandWarm: CanvasPattern | null;
  sandShadow: CanvasPattern | null;
  sandAsh: CanvasPattern | null;
  grassMain: CanvasPattern | null;
  grassEmerald: CanvasPattern | null;
  grassMist: CanvasPattern | null;
  grassShadow: CanvasPattern | null;
  grassAsh: CanvasPattern | null;
  vaultStone: CanvasPattern | null;
}

function buildTilePattern(
  targetCtx: CanvasRenderingContext2D,
  baseColor: string,
  drawFn: (pctx: CanvasRenderingContext2D, size: number) => void
): CanvasPattern | null {
  if (typeof document === 'undefined') return null;
  const size = 256;
  const off = document.createElement('canvas');
  off.width = size;
  off.height = size;
  const pctx = off.getContext('2d');
  if (!pctx) return null;
  pctx.fillStyle = baseColor;
  pctx.fillRect(0, 0, size, size);
  drawFn(pctx, size);
  return targetCtx.createPattern(off, 'repeat');
}

function createTerrainPatterns(ctx: CanvasRenderingContext2D): TerrainPatterns {
  const drawGrassTile = (
    pctx: CanvasRenderingContext2D,
    size: number,
    mottleLight: string,
    mottleDark: string,
    bladeLight: string,
    bladeDark: string,
    flowerAccent?: string
  ) => {
    // Organic soil & sunlit patches (tiled cleanly with wrap-around)
    for (let i = 0; i < 42; i++) {
      const x = ((i * 73 + 19) % size);
      const y = ((i * 137 + 31) % size);
      const r = 18 + (i % 4) * 9;
      pctx.fillStyle = i % 2 === 0 ? mottleLight : mottleDark;
      pctx.beginPath();
      pctx.arc(x, y, r, 0, Math.PI * 2);
      pctx.fill();
    }
    // Crisp micro grass strokes across tile
    pctx.lineCap = 'round';
    for (let i = 0; i < 240; i++) {
      const gx = (i * 53 + (i % 7) * 19) % size;
      const gy = (i * 89 + (i % 5) * 23) % size;
      const h = 4 + (i % 4) * 1.4;
      pctx.strokeStyle = i % 3 === 0 ? bladeLight : bladeDark;
      pctx.lineWidth = i % 4 === 0 ? 1.6 : 1.15;
      pctx.beginPath();
      pctx.moveTo(gx, gy);
      pctx.quadraticCurveTo(gx - 1.5, gy - h * 0.6, gx - 2.5, gy - h);
      pctx.moveTo(gx + 2.5, gy + 0.5);
      pctx.quadraticCurveTo(gx + 3.5, gy - h * 0.55, gx + 4.5, gy - h * 0.85);
      pctx.stroke();
    }
    if (flowerAccent) {
      pctx.fillStyle = flowerAccent;
      for (let i = 0; i < 14; i++) {
        const fx = (i * 97 + 14) % size;
        const fy = (i * 61 + 22) % size;
        pctx.beginPath();
        pctx.arc(fx, fy, 1.5, 0, Math.PI * 2);
        pctx.fill();
      }
    }
  };

  const drawSandTile = (
    pctx: CanvasRenderingContext2D,
    size: number,
    speckA: string,
    speckB: string,
    rippleColor: string
  ) => {
    pctx.strokeStyle = rippleColor;
    pctx.lineWidth = 2;
    for (let y = 16; y < size; y += 32) {
      pctx.beginPath();
      for (let x = 0; x <= size; x += 32) {
        const wy = y + Math.sin((x / size) * Math.PI * 4) * 3;
        if (x === 0) pctx.moveTo(x, wy);
        else pctx.lineTo(x, wy);
      }
      pctx.stroke();
    }
    for (let i = 0; i < 190; i++) {
      const sx = (i * 67 + 11) % size;
      const sy = (i * 109 + 7) % size;
      pctx.fillStyle = i % 3 === 0 ? speckA : speckB;
      pctx.fillRect(sx, sy, i % 5 === 0 ? 2.5 : 1.5, 1.5);
    }
  };

  return {
    sandWarm: buildTilePattern(ctx, '#F2CF7E', (p, s) =>
      drawSandTile(p, s, 'rgba(255,248,225,0.45)', 'rgba(181,134,58,0.28)', 'rgba(218,176,94,0.34)')
    ),
    sandShadow: buildTilePattern(ctx, '#8E7D60', (p, s) =>
      drawSandTile(p, s, 'rgba(215,204,185,0.22)', 'rgba(54,44,32,0.32)', 'rgba(72,62,46,0.32)')
    ),
    sandAsh: buildTilePattern(ctx, '#524C48', (p, s) =>
      drawSandTile(p, s, 'rgba(255,138,101,0.18)', 'rgba(28,24,22,0.42)', 'rgba(38,34,32,0.38)')
    ),
    grassMain: buildTilePattern(ctx, '#62AC36', (p, s) =>
      drawGrassTile(
        p,
        s,
        'rgba(134, 211, 66, 0.22)',
        'rgba(48, 114, 28, 0.20)',
        'rgba(162, 232, 92, 0.42)',
        'rgba(40, 96, 24, 0.34)',
        'rgba(255, 249, 196, 0.55)'
      )
    ),
    grassEmerald: buildTilePattern(ctx, '#2E9141', (p, s) =>
      drawGrassTile(
        p,
        s,
        'rgba(52, 211, 153, 0.16)',
        'rgba(16, 78, 36, 0.26)',
        'rgba(110, 231, 183, 0.34)',
        'rgba(15, 72, 32, 0.42)',
        'rgba(244, 114, 182, 0.45)'
      )
    ),
    grassMist: buildTilePattern(ctx, '#47A264', (p, s) =>
      drawGrassTile(
        p,
        s,
        'rgba(116, 218, 168, 0.18)',
        'rgba(32, 98, 62, 0.22)',
        'rgba(154, 236, 188, 0.34)',
        'rgba(26, 86, 52, 0.36)'
      )
    ),
    grassShadow: buildTilePattern(ctx, '#355034', (p, s) =>
      drawGrassTile(
        p,
        s,
        'rgba(78, 120, 74, 0.18)',
        'rgba(24, 38, 24, 0.28)',
        'rgba(104, 148, 92, 0.28)',
        'rgba(18, 32, 20, 0.42)',
        'rgba(167, 139, 250, 0.35)'
      )
    ),
    grassAsh: buildTilePattern(ctx, '#453F3D', (p, s) =>
      drawGrassTile(
        p,
        s,
        'rgba(96, 86, 82, 0.2)',
        'rgba(34, 28, 28, 0.32)',
        'rgba(130, 118, 112, 0.24)',
        'rgba(26, 22, 22, 0.4)',
        'rgba(255, 112, 67, 0.38)'
      )
    ),
    vaultStone: buildTilePattern(ctx, '#313749', (p, s) => {
      pctxFillVaultStone(p, s);
    }),
  };
}

function pctxFillVaultStone(p: CanvasRenderingContext2D, s: number) {
  p.strokeStyle = 'rgba(18, 22, 34, 0.48)';
  p.lineWidth = 2;
  for (let y = 0; y < s; y += 64) {
    p.beginPath();
    p.moveTo(0, y);
    p.lineTo(s, y);
    p.stroke();
    const off = (y / 64) % 2 === 0 ? 0 : 32;
    for (let x = off; x < s; x += 64) {
      p.beginPath();
      p.moveTo(x, y);
      p.lineTo(x, y + 64);
      p.stroke();
    }
  }
  for (let i = 0; i < 65; i++) {
    const cx = (i * 83 + 17) % s;
    const cy = (i * 47 + 9) % s;
    p.fillStyle = i % 3 === 0 ? 'rgba(77, 208, 225, 0.14)' : 'rgba(148, 163, 184, 0.1)';
    p.fillRect(cx, cy, 4, 3);
  }
}

export const GameCanvas: React.FC<GameCanvasProps> = ({
  gameState,
  buildModeStructure,
  buildPreviewPos,
  onMoveBuildPreview,
  nearestTarget,
  particles,
  floatingTexts,
  shockwaves = [],
  shakeIntensity = 0,
  settings,
  graphicsQuality = 'high',
  onCanvasTapWorld,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const lightCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const patternsRef = useRef<TerrainPatterns | null>(null);
  const cameraRef = useRef({ x: gameState.player.x, y: gameState.player.y });
  const prevRegionRef = useRef(gameState.activeRegion || 'main');
  const latestRef = useRef({
    gameState,
    buildModeStructure,
    buildPreviewPos,
    nearestTarget,
    particles,
    floatingTexts,
    shockwaves,
    shakeIntensity,
    settings,
    graphicsQuality,
  });

  latestRef.current = {
    gameState,
    buildModeStructure,
    buildPreviewPos,
    nearestTarget,
    particles,
    floatingTexts,
    shockwaves,
    shakeIntensity,
    settings,
    graphicsQuality,
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    const startTime = performance.now();

    const resize = (dpr: number) => {
      const w = canvas.clientWidth || window.innerWidth;
      const h = canvas.clientHeight || window.innerHeight;
      const targetW = Math.max(1, Math.floor(w * dpr));
      const targetH = Math.max(1, Math.floor(h * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
    };

    const render = (now: number) => {
      const {
        gameState: gs,
        buildModeStructure: bStruct,
        buildPreviewPos: bPos,
        nearestTarget: target,
        particles: parts,
        floatingTexts: floats,
        shockwaves: waves,
        shakeIntensity: shakeAmt,
        settings: cfg,
        graphicsQuality: quality,
      } = latestRef.current;

      if (!patternsRef.current) {
        patternsRef.current = createTerrainPatterns(ctx);
      }
      const patterns = patternsRef.current;

      const enableShadows = cfg?.dynamicShadows !== false;
      const enableWaterFx = cfg?.waterEffects !== false;
      const enableBloom = cfg?.bloomGlow !== false;
      const enableWeatherFx = cfg?.weatherParticles !== false;
      const enableWildlife = cfg?.ambientWildlife !== false;
      const enableFloatText = cfg?.showFloatingNumbers !== false;
      const enableShake = cfg?.screenShake !== false;
      const grassDetail = cfg?.grassDetail || 'ultra';
      const userZoom = cfg?.cameraZoom || 1.0;

      const dpr = getDprForQuality(quality);
      resize(dpr);
      const t = (now - startTime) / 1000;

      const region: RegionId = gs.activeRegion || 'main';
      if (prevRegionRef.current !== region) {
        cameraRef.current.x = gs.player.x;
        cameraRef.current.y = gs.player.y;
        prevRegionRef.current = region;
      }

      const bounds = getRegionBounds(region);
      const viewW = canvas.width / dpr;
      const viewH = canvas.height / dpr;
      const scale = Math.max(0.75, Math.min(1.65, (viewH / 680) * userZoom));

      cameraRef.current.x += (gs.player.x - cameraRef.current.x) * 0.14;
      cameraRef.current.y += (gs.player.y - cameraRef.current.y) * 0.14;
      const trauma = enableShake ? Math.min(14, shakeAmt || 0) : 0;
      const shakeOffX = trauma > 0.2 ? Math.sin(t * 68) * trauma : 0;
      const shakeOffY = trauma > 0.2 ? Math.cos(t * 79) * trauma * 0.85 : 0;
      const camX = cameraRef.current.x + shakeOffX;
      const camY = cameraRef.current.y + shakeOffY;

      const halfVisW = viewW / (2 * scale);
      const halfVisH = viewH / (2 * scale);
      const isInView = (wx: number, wy: number, pad = 180) =>
        wx >= camX - halfVisW - pad &&
        wx <= camX + halfVisW + pad &&
        wy >= camY - halfVisH - pad &&
        wy <= camY + halfVisH + pad;

      const weather: WeatherType = gs.weather || 'clear';
      const darkInfo = getEffectiveDarkness(gs.timeOfDay, region, weather);
      const isNight = darkInfo.isNight;

      // Sun/moon directional shadow vector
      const sunAngle = (gs.timeOfDay - 0.25) * Math.PI * 1.4;
      const sunShadowX = enableShadows ? Math.max(-14, Math.min(14, Math.sin(sunAngle) * 12)) : 0;
      const sunShadowY = enableShadows ? 6 + Math.abs(Math.cos(sunAngle)) * 4 : 4;

      ctx.save();
      ctx.scale(dpr, dpr);

      // 1. Deep Ocean / Cavern Backdrop with Depth Gradient
      if (region === 'sunken_vault') {
        ctx.fillStyle = '#07080F';
      } else if (region === 'shadow_hollow') {
        ctx.fillStyle = '#08262E';
      } else if (region === 'ashpeak_isle') {
        ctx.fillStyle = '#151D26';
      } else if (region === 'mist_reef') {
        ctx.fillStyle = '#08538C';
      } else if (region === 'emerald_jungle') {
        ctx.fillStyle = '#066694';
      } else {
        ctx.fillStyle = '#0A5FA3';
      }
      ctx.fillRect(0, 0, viewW, viewH);

      ctx.save();
      ctx.translate(viewW / 2, viewH / 2);
      ctx.scale(scale, scale);
      ctx.translate(-camX, -camY);

      // Ocean wave glints & caustics (culled)
      if (region !== 'sunken_vault' && quality !== 'low' && enableWaterFx) {
        ctx.strokeStyle =
          region === 'shadow_hollow'
            ? 'rgba(128, 203, 196, 0.22)'
            : region === 'ashpeak_isle'
            ? 'rgba(255, 138, 101, 0.20)'
            : region === 'emerald_jungle'
            ? 'rgba(110, 231, 183, 0.28)'
            : 'rgba(145, 230, 255, 0.30)';
        ctx.lineWidth = 2.6;
        const stepX = quality === 'medium' ? 260 : 195;
        const stepY = quality === 'medium' ? 155 : 115;
        for (let wy = 80; wy < bounds.height; wy += stepY) {
          for (let wx = 80; wx < bounds.width; wx += stepX) {
            if (!isInView(wx, wy, 90)) continue;
            const offset = Math.sin(t * 1.4 + wy * 0.02 + wx * 0.01) * 14;
            ctx.beginPath();
            ctx.moveTo(wx + offset, wy);
            ctx.quadraticCurveTo(wx + 24 + offset, wy - 7, wx + 48 + offset, wy);
            ctx.stroke();
          }
        }
      }

      // 2. Organic Island Coastline, Shallow Reef Shelf & Biomes
      const { cx, cy } = getRegionEllipse(region);
      const coastSteps = quality === 'low' ? 68 : 116;

      if (region === 'sunken_vault') {
        ctx.fillStyle = '#171A24';
        traceClosedCoastline(ctx, getIslandCoastlinePoints(region, coastSteps, 48));
        ctx.fill();

        ctx.fillStyle = '#272C3C';
        ctx.strokeStyle = '#0F1219';
        ctx.lineWidth = 6;
        traceClosedCoastline(ctx, getIslandCoastlinePoints(region, coastSteps, 12));
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = patterns.vaultStone || '#333A4D';
        traceClosedCoastline(ctx, getIslandCoastlinePoints(region, coastSteps, 0));
        ctx.fill();
      } else {
        // Outer Turquoise Swimmable Shallow Shelf
        ctx.fillStyle =
          region === 'mist_reef'
            ? '#24C7D4'
            : region === 'shadow_hollow'
            ? '#1A4B4B'
            : region === 'ashpeak_isle'
            ? '#33424A'
            : region === 'emerald_jungle'
            ? '#1AC4B8'
            : '#22ACE3';
        traceClosedCoastline(ctx, getIslandCoastlinePoints(region, coastSteps, 84 + Math.sin(t * 1.5) * 3));
        ctx.fill();

        // Inner Coral / Reef Shelf Shimmer
        ctx.fillStyle =
          region === 'mist_reef'
            ? '#47E5EE'
            : region === 'shadow_hollow'
            ? '#266160'
            : region === 'ashpeak_isle'
            ? '#455A64'
            : region === 'emerald_jungle'
            ? '#38DFCF'
            : '#3DC8F5';
        traceClosedCoastline(ctx, getIslandCoastlinePoints(region, coastSteps, 48 + Math.sin(t * 1.8) * 4));
        ctx.fill();

        // Animated Surf Foam Ring
        ctx.fillStyle =
          region === 'shadow_hollow'
            ? 'rgba(178, 223, 219, 0.36)'
            : region === 'ashpeak_isle'
            ? 'rgba(207, 216, 220, 0.44)'
            : 'rgba(255, 255, 255, 0.80)';
        traceClosedCoastline(ctx, getIslandCoastlinePoints(region, coastSteps, 14 + Math.sin(t * 2.2) * 3.5));
        ctx.fill();

        // Damp Shoreline Sand Rim
        ctx.fillStyle =
          region === 'shadow_hollow'
            ? 'rgba(54, 46, 34, 0.55)'
            : region === 'ashpeak_isle'
            ? 'rgba(34, 30, 28, 0.65)'
            : 'rgba(212, 169, 88, 0.88)';
        traceClosedCoastline(ctx, getIslandCoastlinePoints(region, coastSteps, 4));
        ctx.fill();

        // Textured Shoreline Sand / Peat / Basalt
        ctx.fillStyle =
          region === 'shadow_hollow'
            ? patterns.sandShadow || '#8E7D60'
            : region === 'ashpeak_isle'
            ? patterns.sandAsh || '#524C48'
            : patterns.sandWarm || '#F2CF7E';
        traceClosedCoastline(ctx, getIslandCoastlinePoints(region, coastSteps, 0));
        ctx.fill();

        // Soft Turf Transition Edge + Rich Textured Grass / Jungle Floor
        const innerEdgePts = getIslandCoastlinePoints(region, coastSteps, 0).map((p) => ({
          x: cx + (p.x - cx) * 0.875,
          y: cy + (p.y - cy) * 0.875,
        }));
        ctx.fillStyle =
          region === 'mist_reef'
            ? 'rgba(56, 142, 82, 0.52)'
            : region === 'shadow_hollow'
            ? 'rgba(38, 62, 38, 0.55)'
            : region === 'ashpeak_isle'
            ? 'rgba(56, 50, 48, 0.55)'
            : region === 'emerald_jungle'
            ? 'rgba(34, 128, 52, 0.52)'
            : 'rgba(84, 152, 44, 0.52)';
        traceClosedCoastline(ctx, innerEdgePts);
        ctx.fill();

        const innerPts = getIslandCoastlinePoints(region, coastSteps, 0).map((p) => ({
          x: cx + (p.x - cx) * 0.86,
          y: cy + (p.y - cy) * 0.86,
        }));
        ctx.fillStyle =
          region === 'mist_reef'
            ? patterns.grassMist || '#4DA866'
            : region === 'shadow_hollow'
            ? patterns.grassShadow || '#385436'
            : region === 'ashpeak_isle'
            ? patterns.grassAsh || '#47423F'
            : region === 'emerald_jungle'
            ? patterns.grassEmerald || '#3E9B47'
            : patterns.grassMain || '#6AB03D';
        traceClosedCoastline(ctx, innerPts);
        ctx.fill();
      }

      // Region-specific terrain features + ultra-lush animated grass blades & wildflowers
      drawRegionTerrainDetails(ctx, region, gs, t, quality, grassDetail, isInView);

      // Mysterious footprints across trails & camps (medium+)
      if (quality !== 'low') {
        const tracks = MYSTERIOUS_FOOTPRINT_TRACKS[region] || [];
        ctx.save();
        ctx.fillStyle = region === 'ashpeak_isle' ? 'rgba(20, 16, 16, 0.42)' : 'rgba(48, 30, 14, 0.34)';
        for (const [fx, fy, rot] of tracks) {
          if (!isInView(fx, fy, 60)) continue;
          ctx.save();
          ctx.translate(fx, fy);
          ctx.rotate(rot);
          ctx.beginPath();
          ctx.ellipse(-4, -3, 4.5, 2.3, 0, 0, Math.PI * 2);
          ctx.ellipse(4, 3, 4.5, 2.3, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ctx.restore();
      }

      // Water reflections for nearby shoreline/lagoon trees & lights
      if (enableWaterFx && quality !== 'low' && region !== 'sunken_vault') {
        drawWaterReflections(ctx, gs, region, t, isInView);
        if (quality === 'high' || quality === 'ultra') {
          drawShallowReefFish(ctx, gs, region, t, isInView);
        }
      }

      // 3. Draw Structures, Resource Nodes & Entities sorted by Y for 2.5D depth (viewport-culled)
      type Drawable = { y: number; draw: () => void };
      const drawables: Drawable[] = [];
      const discoveredWaystones = gs.discoveredWaystones || [];

      for (const node of gs.nodes) {
        if ((node.region || 'main') !== region) continue;
        if (node.hp <= 0) continue;
        if (!isInView(node.x, node.y, 170)) continue;
        const groundPlane =
          node.type === 'fresh_pond' ||
          node.type === 'shore_dock' ||
          node.type === 'tide_pool' ||
          node.type === 'swamp_pool' ||
          node.type === 'lava_vent' ||
          node.type === 'fishing_spot' ||
          node.type === 'treasure_buried';
        drawables.push({
          y: groundPlane ? node.y - 80 : node.y,
          draw: () =>
            drawNode(
              ctx,
              node,
              t,
              gs.boatBuilt,
              target?.kind === 'node' && target.id === node.id,
              discoveredWaystones.includes(node.id),
              sunShadowX,
              sunShadowY
            ),
        });
      }

      if (region === 'main') {
        for (const st of gs.structures) {
          if (!isInView(st.x, st.y, 170)) continue;
          drawables.push({
            y: st.type === 'farm' || st.type === 'bridge' ? st.y - 60 : st.y,
            draw: () =>
              drawStructure(
                ctx,
                st.type,
                st.x,
                st.y,
                t,
                target?.kind === 'structure' && target.id === st.id,
                isNight,
                sunShadowX,
                sunShadowY
              ),
          });
        }
      }

      for (const animal of gs.animals) {
        if ((animal.region || 'main') !== region) continue;
        if (!isInView(animal.x, animal.y, 90)) continue;
        drawables.push({
          y: animal.y,
          draw: () => drawAnimal(ctx, animal, t, target?.kind === 'animal' && target.id === animal.id),
        });
      }

      for (const enemy of gs.enemies) {
        if ((enemy.region || 'main') !== region) continue;
        if (enemy.hp <= 0 || enemy.respawnTimer > 0) continue;
        if (enemy.nightOnly && !isNight) continue;
        if (!isInView(enemy.x, enemy.y, 110)) continue;
        drawables.push({
          y: enemy.y,
          draw: () => drawEnemy(ctx, enemy, t, isNight),
        });
      }

      drawables.push({
        y: gs.player.y,
        draw: () => drawPlayer(ctx, gs, t, sunShadowX, sunShadowY),
      });

      drawables.sort((a, b) => a.y - b.y);
      for (const d of drawables) {
        d.draw();
      }

      // 4. Drifting Cloud Shadows, Leaves/Pollen & Living Ecosystem (Daytime)
      if (!isNight && region !== 'sunken_vault') {
        if (enableShadows && (quality === 'high' || quality === 'ultra')) {
          drawCloudShadows(ctx, camX, camY, viewW, viewH, t, weather);
        }
        if (enableWildlife) {
          if ((quality === 'high' || quality === 'ultra') && weather !== 'storm' && weather !== 'rain') {
            drawAmbientButterflies(ctx, gs.player.x, gs.player.y, t, region);
            drawDriftingLeavesAndPollen(ctx, gs.player.x, gs.player.y, t, region);
          }
          if (quality !== 'low' && weather !== 'storm') {
            drawSoaringSeabirds(ctx, camX, camY, viewW, viewH, t, region);
          }
        }
      }

      // 5. Night Fireflies in Lush Regions (high/ultra)
      if (enableWildlife && (isNight || region === 'emerald_jungle') && region !== 'sunken_vault' && (quality === 'high' || quality === 'ultra')) {
        drawFireflies(ctx, gs.player.x, gs.player.y, t, region);
      }

      // 6. Watchtower Scout Perimeter Compasses
      if ((gs.scoutTimer || 0) > 0) {
        drawScoutCompassIndicators(ctx, gs, region, t);
      }

      // 7. Build Mode Placement Footprint Preview
      if (bStruct) {
        const def = STRUCTURES[bStruct];
        const check = canPlaceStructure(bStruct, bPos.x, bPos.y, gs);
        ctx.save();
        ctx.translate(bPos.x, bPos.y);
        ctx.fillStyle = check.valid ? 'rgba(46, 125, 50, 0.35)' : 'rgba(186, 26, 26, 0.42)';
        ctx.strokeStyle = check.valid ? '#88D982' : '#FFB4AB';
        ctx.lineWidth = 3;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.roundRect(-def.width / 2, -def.height / 2, def.width, def.height, 10);
        ctx.fill();
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 13px Capriola, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(def.name, 0, -def.height / 2 - 10);
        ctx.restore();
      }

      // 8. Distant Eerie Fog Silhouettes (Night / Shadow Hollow / Sunken Vault on medium+)
      if (quality !== 'low' && (isNight || region === 'shadow_hollow' || region === 'sunken_vault')) {
        drawDistantSilhouettes(ctx, gs.player.x, gs.player.y, t, region);
      }

      // 8B. Expanding Combat & Event Shockwave Rings
      for (const sw of waves) {
        if (!isInView(sw.x, sw.y, sw.maxRadius + 20)) continue;
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(0.85, sw.life));
        ctx.strokeStyle = sw.color;
        ctx.lineWidth = 4.5 * Math.max(0.35, sw.life);
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 9. World Particles (culled)
      for (const p of parts) {
        if (!isInView(p.x, p.y, 40)) continue;
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // 10. Floating Feedback Texts
      if (enableFloatText) {
        for (const ft of floats) {
          ctx.save();
          ctx.globalAlpha = Math.max(0, Math.min(1, ft.life));
          ctx.font = 'bold 16px "Sometype Mono", monospace';
          ctx.textAlign = 'center';
          ctx.strokeStyle = '#241910';
          ctx.lineWidth = 4;
          ctx.strokeText(ft.text, ft.x, ft.y);
          ctx.fillStyle = ft.color;
          ctx.fillText(ft.text, ft.x, ft.y);
          ctx.restore();
        }
      }

      // 11. Warm Additive Light Halos & Dawn/Dusk Atmospheric Sunbeams
      if (enableBloom && (quality === 'high' || quality === 'ultra')) {
        drawAdditiveGlows(ctx, gs, region, t, isNight, isInView);
      }
      if (enableShadows && region !== 'sunken_vault' && quality !== 'low') {
        drawDawnDuskAndSunbeams(ctx, camX, camY, viewW, viewH, gs.timeOfDay, region, weather, quality);
      }

      // 12. Atmospheric Night / Subterranean Darkness & Dynamic Lights
      if (darkInfo.darknessAlpha > 0.02) {
        const lw = Math.max(1, Math.floor(viewW));
        const lh = Math.max(1, Math.floor(viewH));
        if (!lightCanvasRef.current) {
          lightCanvasRef.current = document.createElement('canvas');
        }
        const lightCanvas = lightCanvasRef.current;
        if (lightCanvas.width !== lw || lightCanvas.height !== lh) {
          lightCanvas.width = lw;
          lightCanvas.height = lh;
        }
        const lctx = lightCanvas.getContext('2d');
        if (lctx) {
          lctx.globalCompositeOperation = 'source-over';
          lctx.clearRect(0, 0, lw, lh);
          lctx.fillStyle =
            region === 'sunken_vault'
              ? `rgba(6, 7, 16, ${darkInfo.darknessAlpha})`
              : region === 'shadow_hollow'
              ? `rgba(7, 16, 18, ${darkInfo.darknessAlpha})`
              : `rgba(6, 14, 30, ${darkInfo.darknessAlpha})`;
          lctx.fillRect(0, 0, lw, lh);

          lctx.globalCompositeOperation = 'destination-out';
          const punchLight = (wx: number, wy: number, radiusWorld: number) => {
            if (!isInView(wx, wy, radiusWorld + 40)) return;
            const sx = (wx - camX) * scale + viewW / 2;
            const sy = (wy - camY) * scale + viewH / 2;
            const r = radiusWorld * scale;
            const grad = lctx.createRadialGradient(sx, sy, r * 0.14, sx, sy, r);
            grad.addColorStop(0, 'rgba(0,0,0,1)');
            grad.addColorStop(1, 'rgba(0,0,0,0)');
            lctx.fillStyle = grad;
            lctx.beginPath();
            lctx.arc(sx, sy, r, 0, Math.PI * 2);
            lctx.fill();
          };

          const toolLight = ITEMS[gs.player.equippedTool]?.toolPower?.lightRadius;
          const playerLight = toolLight ? toolLight + Math.sin(t * 9) * 5 : 148;
          punchLight(gs.player.x, gs.player.y, playerLight);

          if (region === 'main') {
            for (const st of gs.structures) {
              if (st.type === 'campfire') punchLight(st.x, st.y, 215 + Math.sin(t * 7) * 8);
              if (st.type === 'torch_post') punchLight(st.x, st.y, 185 + Math.sin(t * 9) * 6);
              if (st.type === 'watchtower' || st.type === 'house') punchLight(st.x, st.y, 225);
            }
          }

          for (const node of gs.nodes) {
            if ((node.region || 'main') !== region || node.hp <= 0) continue;
            if (node.type === 'mist_obelisk') punchLight(node.x, node.y, 185);
            else if (node.type === 'waystone') punchLight(node.x, node.y, 155 + Math.sin(t * 4) * 5);
            else if (node.type === 'lantern_shrine') punchLight(node.x, node.y, 225 + Math.sin(t * 6) * 6);
            else if (node.type === 'lava_vent') punchLight(node.x, node.y, 175 + Math.sin(t * 5) * 9);
            else if (node.type === 'cavern_exit') punchLight(node.x, node.y, 200);
            else if (node.type === 'reef_crystal' || node.type === 'obsidian_vein') {
              punchLight(node.x, node.y, 105);
            }
          }

          for (const enemy of gs.enemies) {
            if ((enemy.region || 'main') !== region || enemy.hp <= 0 || enemy.respawnTimer > 0) continue;
            if (enemy.species === 'bandit' || enemy.species === 'bandit_scout' || enemy.species === 'bandit_brute') {
              punchLight(enemy.x, enemy.y, 130 + Math.sin(t * 8 + enemy.x) * 4);
            }
          }

          ctx.save();
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.drawImage(lightCanvas, 0, 0);
          ctx.restore();
        }
      }

      ctx.restore(); // end world transform

      // 13. Screen-Space Weather, Rain/Storm/Ashfall & Vignette
      drawScreenSpaceWeatherAndVignette(
        ctx,
        viewW,
        viewH,
        t,
        region,
        enableWeatherFx ? weather : 'clear',
        quality,
        gs.tensionLevel || 0,
        gs.meters.health
      );

      ctx.restore(); // end dpr scale

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const viewW = rect.width;
    const viewH = rect.height;
    const userZoom = settings?.cameraZoom || 1.0;
    const scale = Math.max(0.75, Math.min(1.65, (viewH / 680) * userZoom));
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const worldX = (sx - viewW / 2) / scale + cameraRef.current.x;
    const worldY = (sy - viewH / 2) / scale + cameraRef.current.y;

    const bounds = getRegionBounds(gameState.activeRegion || 'main');
    if (buildModeStructure) {
      onMoveBuildPreview({
        x: Math.max(120, Math.min(bounds.width - 120, worldX)),
        y: Math.max(120, Math.min(bounds.height - 120, worldY)),
      });
    } else if (onCanvasTapWorld) {
      onCanvasTapWorld(worldX, worldY);
    }
  };

  return (
    <canvas
      ref={canvasRef}
      onPointerDown={handlePointerDown}
      className="absolute inset-0 w-full h-full block cursor-crosshair"
    />
  );
};

function drawAdditiveGlows(
  ctx: CanvasRenderingContext2D,
  gs: GameState,
  region: RegionId,
  t: number,
  isNight: boolean,
  isInView: (x: number, y: number, pad?: number) => boolean
) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const glow = (x: number, y: number, r: number, color: string) => {
    if (!isInView(x, y, r)) return;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  };

  if (region === 'main') {
    for (const st of gs.structures) {
      if (st.type === 'campfire' || st.type === 'torch_post') {
        glow(st.x, st.y - 6, 95 + Math.sin(t * 7) * 6, isNight ? 'rgba(255,140,40,0.34)' : 'rgba(255,160,60,0.14)');
      } else if (st.type === 'house' && isNight) {
        glow(st.x, st.y + 8, 95, 'rgba(255,205,95,0.22)');
      }
    }
  }

  for (const node of gs.nodes) {
    if ((node.region || 'main') !== region || node.hp <= 0) continue;
    if (node.type === 'lava_vent') {
      glow(node.x, node.y, 115 + Math.sin(t * 5) * 8, 'rgba(255,85,25,0.36)');
    } else if (node.type === 'lantern_shrine') {
      glow(node.x, node.y - 12, 105 + Math.sin(t * 6) * 5, 'rgba(255,190,60,0.32)');
    } else if (node.type === 'waystone') {
      glow(node.x, node.y - 16, 85 + Math.sin(t * 3.5) * 6, 'rgba(56,189,248,0.26)');
    } else if (node.type === 'mist_obelisk') {
      glow(node.x, node.y - 18, 95 + Math.sin(t * 3) * 6, 'rgba(45,212,191,0.28)');
    } else if (node.type === 'reef_crystal' || node.type === 'obsidian_vein') {
      glow(
        node.x,
        node.y - 8,
        68,
        node.type === 'obsidian_vein' ? 'rgba(139,92,246,0.24)' : 'rgba(34,211,238,0.22)'
      );
    }
  }

  if (gs.player.equippedTool === 'torch' || gs.player.equippedTool === 'lantern') {
    glow(
      gs.player.x,
      gs.player.y - 6,
      gs.player.equippedTool === 'lantern' ? 115 : 85,
      isNight ? 'rgba(255,175,65,0.26)' : 'rgba(255,190,90,0.1)'
    );
  }
  ctx.restore();
}

function drawWaterReflections(
  ctx: CanvasRenderingContext2D,
  gs: GameState,
  region: RegionId,
  t: number,
  isInView: (x: number, y: number, pad?: number) => boolean
) {
  ctx.save();
  for (const node of gs.nodes) {
    if ((node.region || 'main') !== region || node.hp <= 0) continue;
    if (node.type !== 'fresh_pond') continue;
    if (!isInView(node.x, node.y, 120)) continue;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    for (let i = 0; i < 4; i++) {
      const rx = node.x - 28 + i * 18 + Math.sin(t * 2 + i) * 4;
      const ry = node.y - 14 + (i % 2) * 18;
      ctx.beginPath();
      ctx.ellipse(rx, ry, 10, 3, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawCloudShadows(
  ctx: CanvasRenderingContext2D,
  camX: number,
  camY: number,
  viewW: number,
  viewH: number,
  t: number,
  weather: WeatherType
) {
  ctx.save();
  const alpha = weather === 'cloudy' ? 0.13 : 0.055;
  ctx.fillStyle = `rgba(12, 24, 34, ${alpha})`;
  for (let i = 0; i < 4; i++) {
    const wx = camX - viewW * 0.6 + ((t * (18 + i * 4) + i * 420) % (viewW * 1.4));
    const wy = camY - viewH * 0.4 + i * (viewH * 0.28) + Math.sin(t * 0.3 + i) * 35;
    ctx.beginPath();
    ctx.ellipse(wx, wy, 190 + i * 24, 75 + i * 10, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawFireflies(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  t: number,
  region: RegionId
) {
  ctx.save();
  const color = region === 'emerald_jungle' ? '110, 231, 183' : '253, 224, 71';
  for (let i = 0; i < 12; i++) {
    const fx = px + Math.sin(t * 0.7 + i * 1.9) * 280;
    const fy = py + Math.cos(t * 0.55 + i * 2.3) * 200;
    const pulse = 0.35 + Math.abs(Math.sin(t * 3 + i * 1.3)) * 0.65;
    ctx.fillStyle = `rgba(${color}, ${pulse * 0.85})`;
    ctx.beginPath();
    ctx.arc(fx, fy, 2.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawShallowReefFish(
  ctx: CanvasRenderingContext2D,
  gs: GameState,
  region: RegionId,
  t: number,
  isInView: (x: number, y: number, pad?: number) => boolean
) {
  ctx.save();
  for (const node of gs.nodes) {
    if ((node.region || 'main') !== region || node.hp <= 0) continue;
    if (node.type !== 'fishing_spot' && node.type !== 'tide_pool') continue;
    if (!isInView(node.x, node.y, 140)) continue;
    for (let f = 0; f < 3; f++) {
      const ang = t * (0.9 + f * 0.25) + f * 2.1 + node.x * 0.01;
      const rad = 16 + f * 7;
      const fx = node.x + Math.cos(ang) * rad;
      const fy = node.y + Math.sin(ang) * rad * 0.6;
      ctx.save();
      ctx.translate(fx, fy);
      ctx.rotate(ang + Math.PI / 2);
      ctx.fillStyle = region === 'ashpeak_isle' ? 'rgba(255, 138, 101, 0.55)' : 'rgba(14, 165, 233, 0.55)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 5.5, 2.3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-5, 0);
      ctx.lineTo(-9, -2.5);
      ctx.lineTo(-9, 2.5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.restore();
}

function drawAmbientButterflies(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  t: number,
  region: RegionId
) {
  if (region === 'ashpeak_isle') return;
  ctx.save();
  const palette =
    region === 'emerald_jungle'
      ? ['#34D399', '#F472B6', '#FACC15']
      : region === 'shadow_hollow'
      ? ['#A78BFA', '#67E8F9', '#C4B5FD']
      : ['#FDE047', '#FB923C', '#38BDF8'];
  for (let i = 0; i < 7; i++) {
    const bx = px + Math.sin(t * 0.52 + i * 2.4) * 230 + Math.cos(t * 1.4 + i) * 18;
    const by = py + Math.cos(t * 0.44 + i * 1.8) * 160 + Math.sin(t * 2.1 + i) * 12;
    const flap = Math.abs(Math.sin(t * 14 + i * 1.7));
    const wingW = 1.5 + flap * 3.5;
    ctx.fillStyle = palette[i % palette.length];
    ctx.beginPath();
    ctx.ellipse(bx - wingW * 0.6, by, wingW, 2.2, -0.3, 0, Math.PI * 2);
    ctx.ellipse(bx + wingW * 0.6, by, wingW, 2.2, 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawSoaringSeabirds(
  ctx: CanvasRenderingContext2D,
  camX: number,
  camY: number,
  viewW: number,
  viewH: number,
  t: number,
  region: RegionId
) {
  if (region === 'shadow_hollow') return;
  ctx.save();
  const spanW = viewW * 1.35;
  const spanH = viewH * 1.15;
  for (let i = 0; i < 3; i++) {
    const bx = camX - spanW * 0.5 + ((t * (38 + i * 9) + i * 390) % spanW);
    const by = camY - spanH * 0.35 + i * 145 + Math.sin(t * 0.9 + i * 2.1) * 28;
    const flap = Math.sin(t * 6.5 + i * 1.4) * 5;

    // Ground shadow beneath bird
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.16)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(bx - 10, by + 58 + flap * 0.3);
    ctx.quadraticCurveTo(bx - 4, by + 54, bx, by + 58);
    ctx.quadraticCurveTo(bx + 4, by + 54, bx + 10, by + 58 + flap * 0.3);
    ctx.stroke();

    // Bird wings
    ctx.strokeStyle = region === 'ashpeak_isle' ? '#CBD5E1' : '#FFFFFF';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(bx - 11, by + flap);
    ctx.quadraticCurveTo(bx - 4, by - 4, bx, by);
    ctx.quadraticCurveTo(bx + 4, by - 4, bx + 11, by + flap);
    ctx.stroke();
  }
  ctx.restore();
}

function drawDawnDuskAndSunbeams(
  ctx: CanvasRenderingContext2D,
  camX: number,
  camY: number,
  viewW: number,
  viewH: number,
  timeOfDay: number,
  region: RegionId,
  weather: WeatherType,
  quality: ResolvedGraphicsQuality
) {
  ctx.save();
  // Warm Dawn (0.0 - 0.16, 0.88 - 1.0) & Amber Dusk (0.50 - 0.64)
  let tintAlpha = 0;
  let tintColor = '255, 168, 92';
  if (timeOfDay < 0.16) {
    tintAlpha = (1 - timeOfDay / 0.16) * 0.13;
    tintColor = '255, 196, 132';
  } else if (timeOfDay > 0.88) {
    tintAlpha = ((timeOfDay - 0.88) / 0.12) * 0.12;
    tintColor = '255, 178, 128';
  } else if (timeOfDay > 0.5 && timeOfDay < 0.64) {
    tintAlpha = Math.sin(((timeOfDay - 0.5) / 0.14) * Math.PI) * 0.15;
    tintColor = region === 'ashpeak_isle' ? '255, 120, 72' : '251, 146, 60';
  }

  if (tintAlpha > 0.01) {
    ctx.fillStyle = `rgba(${tintColor}, ${tintAlpha})`;
    ctx.fillRect(camX - viewW, camY - viewH, viewW * 2, viewH * 2);
  }

  // Diagonal clear-day sunbeams (high/ultra)
  if (
    (quality === 'high' || quality === 'ultra') &&
    (weather === 'clear' || weather === 'cloudy') &&
    timeOfDay >= 0.06 &&
    timeOfDay <= 0.56
  ) {
    const beamAlpha = weather === 'clear' ? 0.065 : 0.03;
    ctx.globalCompositeOperation = 'lighter';
    for (let i = -1; i <= 1; i++) {
      const x0 = camX + i * 240 - 120;
      const y0 = camY - viewH * 0.7;
      const grad = ctx.createLinearGradient(x0, y0, x0 + 180, camY + viewH * 0.65);
      grad.addColorStop(0, `rgba(255, 236, 160, ${beamAlpha})`);
      grad.addColorStop(1, 'rgba(255, 236, 160, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x0 + 95, y0);
      ctx.lineTo(x0 + 290, camY + viewH * 0.7);
      ctx.lineTo(x0 + 175, camY + viewH * 0.7);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawDriftingLeavesAndPollen(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  t: number,
  region: RegionId
) {
  if (region === 'ashpeak_isle') return;
  ctx.save();
  for (let i = 0; i < 14; i++) {
    const mx = px + ((Math.sin(t * 0.25 + i * 1.7) * 320 + t * 18) % 640) - 320;
    const my = py + Math.cos(t * 0.42 + i * 2.1) * 210;
    if (i % 3 === 0) {
      // Wind-blown drifting leaf
      ctx.save();
      ctx.translate(mx, my);
      ctx.rotate(t * 2.2 + i);
      ctx.fillStyle = region === 'emerald_jungle' ? 'rgba(52, 211, 153, 0.72)' : 'rgba(132, 204, 22, 0.68)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 4.5, 2.0, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else {
      // Sunlit golden pollen mote
      const alpha = 0.28 + Math.abs(Math.sin(t * 2.4 + i)) * 0.4;
      ctx.fillStyle = `rgba(254, 240, 138, ${alpha})`;
      ctx.beginPath();
      ctx.arc(mx, my, 1.7, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawLushAnimatedGrassAndFlora(
  ctx: CanvasRenderingContext2D,
  region: RegionId,
  t: number,
  quality: ResolvedGraphicsQuality,
  grassDetail: GrassDetail,
  isInView: (x: number, y: number, pad?: number) => boolean
) {
  if (region === 'sunken_vault') return;
  const bounds = getRegionBounds(region);
  const baseStep =
    grassDetail === 'ultra'
      ? quality === 'low'
        ? 110
        : 64
      : grassDetail === 'dense'
      ? quality === 'low'
        ? 135
        : 84
      : quality === 'low'
      ? 175
      : 118;

  const isAsh = region === 'ashpeak_isle';
  const isShadow = region === 'shadow_hollow';
  const isJungle = region === 'emerald_jungle';
  const bladeColorPrimary = isAsh
    ? '#57534E'
    : isShadow
    ? '#4D7C46'
    : isJungle
    ? '#16A34A'
    : '#439422';
  const bladeColorHighlight = isAsh
    ? '#78716C'
    : isShadow
    ? '#65A35A'
    : isJungle
    ? '#4ADE80'
    : '#9AE654';

  ctx.save();
  ctx.lineCap = 'round';
  for (let gx = 320; gx < bounds.width - 320; gx += baseStep) {
    for (let gy = 300; gy < bounds.height - 280; gy += Math.round(baseStep * 0.88)) {
      const jitterX = ((gx * 37 + gy * 13) % 34) - 17;
      const jitterY = ((gx * 19 + gy * 41) % 30) - 15;
      const wx = gx + jitterX;
      const wy = gy + jitterY;
      if (!isInView(wx, wy, 40)) continue;
      if (isWaterAt(wx, wy, region) || isBeachAt(wx, wy, region)) continue;

      const seed = Math.abs(Math.sin(wx * 0.13 + wy * 0.07));
      if (seed < 0.72) {
        // Multi-blade wind-swaying grass tuft!
        const wind = Math.sin(t * 2.3 + wx * 0.0065 + wy * 0.0045) * 4.2;
        const h = isAsh ? 7 : 9.5 + (seed * 6);
        ctx.strokeStyle = bladeColorPrimary;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        // Left blade
        ctx.moveTo(wx - 4, wy + 1);
        ctx.quadraticCurveTo(wx - 5 + wind * 0.4, wy - h * 0.55, wx - 7 + wind, wy - h * 0.82);
        // Center tall blade
        ctx.moveTo(wx, wy + 2);
        ctx.quadraticCurveTo(wx + wind * 0.45, wy - h * 0.65, wx + 1 + wind * 1.1, wy - h);
        // Right blade
        ctx.moveTo(wx + 4, wy + 1);
        ctx.quadraticCurveTo(wx + 5 + wind * 0.4, wy - h * 0.5, wx + 7 + wind, wy - h * 0.78);
        ctx.stroke();

        // Sunlit grass tip highlights on dense/ultra
        if (grassDetail !== 'standard' && seed < 0.45) {
          ctx.strokeStyle = bladeColorHighlight;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(wx - 0.5 + wind * 0.45, wy - h * 0.5);
          ctx.lineTo(wx + 1 + wind * 1.1, wy - h);
          ctx.stroke();
        }
      } else if (seed < 0.87 && !isAsh) {
        // Lush multi-petal swaying wildflowers or swamp mushrooms
        const sway = Math.sin(t * 2.1 + wx * 0.01) * 2.2;
        const fColor = isShadow
          ? '#A78BFA'
          : isJungle
          ? (gx + gy) % 2 === 0
            ? '#F472B6'
            : '#FACC15'
          : (gx + gy) % 3 === 0
          ? '#FFFFFF'
          : (gx + gy) % 2 === 0
          ? '#FDE047'
          : '#FF7043';

        ctx.strokeStyle = '#2E7D32';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(wx, wy + 3);
        ctx.lineTo(wx + sway * 0.6, wy - 7);
        ctx.stroke();

        ctx.fillStyle = fColor;
        for (let p = 0; p < 4; p++) {
          const ang = (p / 4) * Math.PI * 2 + 0.4;
          ctx.beginPath();
          ctx.arc(wx + sway + Math.cos(ang) * 2.6, wy - 8 + Math.sin(ang) * 2.6, 2.0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#F59E0B';
        ctx.beginPath();
        ctx.arc(wx + sway, wy - 8, 1.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Organic pebbles & clover clusters
        ctx.fillStyle = isAsh ? '#292524' : 'rgba(100, 116, 139, 0.58)';
        ctx.beginPath();
        ctx.ellipse(wx, wy, 3.2, 2.1, 0.3, 0, Math.PI * 2);
        ctx.ellipse(wx + 5, wy + 2, 2.1, 1.4, -0.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

function drawRegionTerrainDetails(
  ctx: CanvasRenderingContext2D,
  region: RegionId,
  gs: GameState,
  t: number,
  quality: ResolvedGraphicsQuality,
  grassDetail: GrassDetail,
  isInView: (x: number, y: number, pad?: number) => boolean
) {
  if (region === 'main') {
    // Rich Biome Patches (Western Pine Woods, Eastern Forest, SE Dense Jungle, SW Mossy Valley, NW Rocky Highlands)
    ctx.fillStyle = 'rgba(72, 144, 38, 0.58)';
    ctx.beginPath();
    ctx.ellipse(1330, 1220, 420, 310, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(2450, 1170, 360, 280, -0.2, 0, Math.PI * 2);
    ctx.fill();

    // SE Dense Tropical Jungle Canopy Floor
    ctx.fillStyle = 'rgba(42, 128, 42, 0.56)';
    ctx.beginPath();
    ctx.ellipse(2940, 1480, 390, 290, -0.15, 0, Math.PI * 2);
    ctx.fill();

    // SW Hidden Mossy Valley
    ctx.fillStyle = 'rgba(60, 136, 54, 0.56)';
    ctx.beginPath();
    ctx.ellipse(760, 1740, 330, 235, 0.1, 0, Math.PI * 2);
    ctx.fill();

    // NW Rocky Highland Cliffs & Quarry Ridge
    ctx.fillStyle = '#6A716E';
    ctx.beginPath();
    ctx.ellipse(790, 740, 270, 195, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#848C88';
    ctx.beginPath();
    ctx.ellipse(790, 725, 225, 150, -0.2, 0, Math.PI * 2);
    ctx.fill();

    // NE Cascade Mountain Cliff Ledge (above Cascade Waterfall)
    ctx.fillStyle = '#636D6A';
    ctx.beginPath();
    ctx.ellipse(2820, 670, 190, 95, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7E8985';
    ctx.beginPath();
    ctx.ellipse(2820, 655, 160, 75, 0, 0, Math.PI * 2);
    ctx.fill();

    // Northern Stone Ruins highland plateau (v4 coords: 1950, 810)
    ctx.fillStyle = '#687366';
    ctx.beginPath();
    ctx.ellipse(1955, 830, 285, 150, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8F9B8C';
    ctx.beginPath();
    ctx.ellipse(1950, 810, 270, 136, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#A7B2A3';
    ctx.fillRect(1825, 745, 250, 125);
    ctx.strokeStyle = '#687366';
    ctx.lineWidth = 3;
    ctx.strokeRect(1825, 745, 250, 125);
    ctx.fillStyle = '#7C8779';
    [
      [1835, 755],
      [2050, 755],
      [1835, 850],
      [2050, 850],
    ].forEach(([rx, ry]) => {
      ctx.beginPath();
      ctx.arc(rx, ry, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });

    // Textured Dirt Footpaths with Shoulder Borders
    const drawFootpaths = () => {
      ctx.beginPath();
      ctx.moveTo(1920, 2170);
      ctx.quadraticCurveTo(1885, 1740, 1900, 1440);
      ctx.quadraticCurveTo(2035, 1405, 2135, 1365);
      ctx.moveTo(1900, 1440);
      ctx.quadraticCurveTo(1870, 1150, 1945, 865);
      ctx.moveTo(1890, 1440);
      ctx.quadraticCurveTo(1550, 1400, 1360, 1380);
      ctx.moveTo(2160, 1360);
      ctx.quadraticCurveTo(2560, 1180, 2790, 890);
      ctx.moveTo(2160, 1360);
      ctx.quadraticCurveTo(2640, 1520, 2890, 1740);
      ctx.moveTo(1360, 1380);
      ctx.quadraticCurveTo(1060, 1560, 780, 1690);
      ctx.moveTo(1360, 1380);
      ctx.quadraticCurveTo(1060, 1020, 830, 780);
      ctx.stroke();
    };
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(138, 102, 54, 0.45)';
    ctx.lineWidth = 42;
    drawFootpaths();
    ctx.strokeStyle = '#C9A46B';
    ctx.lineWidth = 32;
    drawFootpaths();

    // Winding Freshwater Streams (Northern & Cascade Falls)
    const drawStream = (pts: [number, number][]) => {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#798A76';
      ctx.lineWidth = 34;
      tracePolyline(ctx, pts);
      ctx.stroke();

      ctx.strokeStyle = '#1E88E5';
      ctx.lineWidth = 22;
      tracePolyline(ctx, pts);
      ctx.stroke();

      if (quality !== 'low') {
        ctx.strokeStyle = 'rgba(255,255,255,0.45)';
        ctx.lineWidth = 4;
        ctx.setLineDash([14, 16]);
        ctx.lineDashOffset = -t * 32;
        tracePolyline(ctx, pts);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.restore();
    };
    drawStream(MAIN_STREAM_POINTS);
    drawStream(CASCADE_STREAM_POINTS);

    drawLushAnimatedGrassAndFlora(ctx, region, t, quality, grassDetail, isInView);
    drawBaseFarmRows(ctx, gs);
  } else if (region === 'emerald_jungle') {
    // Lush Tropical Mossy Clearings & Jade Temple Courtyard
    ctx.fillStyle = 'rgba(34, 120, 48, 0.55)';
    ctx.beginPath();
    ctx.ellipse(980, 880, 420, 290, 0.1, 0, Math.PI * 2);
    ctx.fill();

    // Northern Waterfall Cliff
    ctx.fillStyle = '#56645F';
    ctx.beginPath();
    ctx.ellipse(1020, 460, 185, 86, 0, 0, Math.PI * 2);
    ctx.fill();

    // Carved Jade Temple Plaza
    ctx.fillStyle = '#536A61';
    ctx.fillRect(1420, 560, 320, 260);
    ctx.strokeStyle = '#10B981';
    ctx.lineWidth = 3;
    ctx.strokeRect(1420, 560, 320, 260);
    ctx.fillStyle = '#6F8B7F';
    ctx.fillRect(1450, 590, 260, 200);

    // Jungle Trails
    ctx.strokeStyle = 'rgba(130, 96, 52, 0.45)';
    ctx.lineWidth = 36;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(430, 960);
    ctx.quadraticCurveTo(780, 880, 1020, 720);
    ctx.quadraticCurveTo(1280, 760, 1560, 690);
    ctx.stroke();
    ctx.strokeStyle = '#B8955E';
    ctx.lineWidth = 28;
    ctx.stroke();

    drawLushAnimatedGrassAndFlora(ctx, region, t, quality, grassDetail, isInView);
  } else if (region === 'mist_reef') {
    ctx.fillStyle = '#388E52';
    ctx.beginPath();
    ctx.ellipse(980, 600, 260, 190, 0.15, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#78909C';
    ctx.beginPath();
    ctx.ellipse(1210, 510, 95, 62, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#37474F';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.strokeStyle = '#D9B679';
    ctx.lineWidth = 28;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(430, 750);
    ctx.quadraticCurveTo(690, 710, 960, 655);
    ctx.quadraticCurveTo(1100, 580, 1205, 510);
    ctx.stroke();
    drawLushAnimatedGrassAndFlora(ctx, region, t, quality, grassDetail, isInView);
  } else if (region === 'shadow_hollow') {
    ctx.fillStyle = 'rgba(42, 66, 43, 0.56)';
    ctx.beginPath();
    ctx.ellipse(1000, 880, 370, 260, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(1660, 890, 320, 230, 0.15, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#5D4E3B';
    ctx.lineWidth = 34;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(470, 1080);
    ctx.quadraticCurveTo(780, 980, 1150, 910);
    ctx.quadraticCurveTo(1480, 860, 1740, 880);
    ctx.stroke();

    ctx.fillStyle = '#5D4037';
    ctx.strokeStyle = '#2B1B17';
    ctx.lineWidth = 3;
    [
      [1480, 790, 96, 62],
      [1640, 960, 106, 68],
      [1390, 960, 84, 58],
    ].forEach(([rx, ry, rw, rh]) => {
      if (!isInView(rx, ry, 140)) return;
      ctx.fillRect(rx - rw / 2, ry - rh / 2, rw, rh);
      ctx.strokeRect(rx - rw / 2, ry - rh / 2, rw, rh);
      ctx.beginPath();
      ctx.moveTo(rx - rw / 2, ry);
      ctx.lineTo(rx + rw / 2, ry);
      ctx.stroke();
    });
    drawLushAnimatedGrassAndFlora(ctx, region, t, quality, grassDetail, isInView);
  } else if (region === 'ashpeak_isle') {
    ctx.fillStyle = 'rgba(44, 40, 38, 0.56)';
    ctx.beginPath();
    ctx.ellipse(1340, 790, 440, 310, 0.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.strokeStyle = `rgba(255, 87, 34, ${0.65 + Math.sin(t * 4) * 0.2})`;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(1400, 720);
    ctx.lineTo(1520, 780);
    ctx.lineTo(1660, 740);
    ctx.moveTo(1520, 780);
    ctx.lineTo(1580, 920);
    ctx.stroke();
    ctx.restore();

    ctx.strokeStyle = '#6E5A4F';
    ctx.lineWidth = 28;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(460, 990);
    ctx.quadraticCurveTo(840, 880, 1150, 790);
    ctx.quadraticCurveTo(1420, 780, 1620, 820);
    ctx.stroke();
    drawLushAnimatedGrassAndFlora(ctx, region, t, quality, grassDetail, isInView);
  } else if (region === 'sunken_vault') {
    ctx.fillStyle = '#2A3042';
    ctx.fillRect(1020, 460, 460, 400);
    ctx.strokeStyle = '#181C28';
    ctx.lineWidth = 4;
    ctx.strokeRect(1020, 460, 460, 400);

    ctx.strokeStyle = '#4B536E';
    ctx.lineWidth = 38;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(410, 720);
    ctx.lineTo(1260, 720);
    ctx.stroke();

    ctx.strokeStyle = `rgba(77, 208, 225, ${0.35 + Math.sin(t * 3) * 0.15})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(1320, 720, 76, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawDistantSilhouettes(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  t: number,
  region: RegionId
) {
  ctx.save();
  const baseOpacity = region === 'sunken_vault' ? 0.42 : 0.32;
  ctx.fillStyle = `rgba(4, 7, 14, ${baseOpacity})`;
  for (let i = 0; i < 3; i++) {
    const ang = t * 0.08 + i * 2.15;
    const dist = 250 + Math.sin(t * 0.6 + i) * 35;
    const sx = px + Math.cos(ang) * dist;
    const sy = py + Math.sin(ang) * dist;
    ctx.beginPath();
    ctx.ellipse(sx, sy, 14, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(sx, sy - 22, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 82, 82, 0.45)';
    ctx.beginPath();
    ctx.arc(sx - 3, sy - 22, 1.5, 0, Math.PI * 2);
    ctx.arc(sx + 3, sy - 22, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(4, 7, 14, ${baseOpacity})`;
  }
  ctx.restore();
}

function drawScreenSpaceWeatherAndVignette(
  ctx: CanvasRenderingContext2D,
  viewW: number,
  viewH: number,
  t: number,
  region: RegionId,
  weather: WeatherType,
  quality: ResolvedGraphicsQuality,
  tensionLevel: number,
  health: number
) {
  // Drifting mist / fog layers
  const showMist = weather === 'mist' || region === 'mist_reef' || region === 'shadow_hollow';
  if (showMist) {
    const bankCount = quality === 'low' ? 2 : quality === 'medium' ? 4 : 6;
    ctx.save();
    for (let i = 0; i < bankCount; i++) {
      const fx = ((t * (18 + i * 5) + i * 270) % (viewW + 460)) - 230;
      const fy = (viewH / (bankCount + 1)) * (i + 1) + Math.sin(t * 0.4 + i) * 28;
      const rad = 180 + (i % 3) * 45;
      const grad = ctx.createRadialGradient(fx, fy, rad * 0.15, fx, fy, rad);
      const mistColor =
        region === 'shadow_hollow'
          ? 'rgba(180, 215, 200, 0.16)'
          : 'rgba(220, 242, 248, 0.15)';
      grad.addColorStop(0, mistColor);
      grad.addColorStop(1, 'rgba(220, 242, 248, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(fx, fy, rad * 1.45, rad * 0.72, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Rain & Storm rain + splashes + lightning flash
  if ((weather === 'storm' || weather === 'rain') && region !== 'sunken_vault') {
    const isStorm = weather === 'storm';
    const dropCount = quality === 'low' ? 24 : quality === 'medium' ? 48 : isStorm ? 92 : 60;
    ctx.save();
    ctx.strokeStyle = isStorm ? 'rgba(195, 228, 255, 0.38)' : 'rgba(195, 232, 255, 0.28)';
    ctx.lineWidth = isStorm ? 1.7 : 1.3;
    ctx.beginPath();
    for (let i = 0; i < dropCount; i++) {
      const rx = ((i * 97 + t * (isStorm ? 290 : 140)) % (viewW + 80)) - 40;
      const ry = ((i * 53 + t * (isStorm ? 640 : 480)) % (viewH + 60)) - 30;
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - (isStorm ? 11 : 5), ry + (isStorm ? 21 : 15));
    }
    ctx.stroke();

    // Subtle rain ground splash rings on high/ultra
    if (quality === 'high' || quality === 'ultra') {
      ctx.strokeStyle = 'rgba(210, 240, 255, 0.25)';
      ctx.lineWidth = 1.1;
      for (let i = 0; i < 8; i++) {
        const sx = ((i * 211 + Math.floor(t * 4) * 53) % (viewW - 40)) + 20;
        const sy = ((i * 149 + Math.floor(t * 4) * 37) % (viewH - 40)) + 20;
        const r = ((t * 4 + i * 0.2) % 1) * 9;
        ctx.beginPath();
        ctx.ellipse(sx, sy, r, r * 0.5, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    if (isStorm) {
      const flashWave = Math.sin(t * 2.1) * Math.sin(t * 7.3);
      if (flashWave > 0.965) {
        ctx.fillStyle = `rgba(225, 245, 255, ${(flashWave - 0.965) * 9})`;
        ctx.fillRect(0, 0, viewW, viewH);
      }
    }
    ctx.restore();
  }

  // Ashpeak / Ashfall embers & ash flakes
  if (weather === 'ashfall' || region === 'ashpeak_isle') {
    const flakeCount = quality === 'low' ? 18 : quality === 'medium' ? 35 : 55;
    ctx.save();
    for (let i = 0; i < flakeCount; i++) {
      const ax = ((i * 113 + t * (28 + (i % 4) * 8)) % (viewW + 40)) - 20;
      const ay = ((i * 67 + t * (45 + (i % 3) * 14)) % (viewH + 40)) - 20;
      ctx.fillStyle = i % 5 === 0 ? 'rgba(255, 112, 67, 0.75)' : 'rgba(215, 210, 205, 0.45)';
      ctx.beginPath();
      ctx.arc(ax, ay, i % 5 === 0 ? 2.4 : 1.7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Danger / Pursuit / Low-Health Horror Vignette
  const lowHpFactor = health < 40 ? (40 - health) / 40 : 0;
  const horrorIntensity = Math.min(0.85, Math.max(tensionLevel * 0.65, lowHpFactor * 0.75));
  if (horrorIntensity > 0.08) {
    const pulse = 1 + Math.sin(t * 6) * 0.12;
    const outerR = Math.max(viewW, viewH) * 0.72;
    const grad = ctx.createRadialGradient(viewW / 2, viewH / 2, outerR * 0.35, viewW / 2, viewH / 2, outerR);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, `rgba(115, 10, 16, ${Math.min(0.62, horrorIntensity * 0.55 * pulse)})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, viewW, viewH);
  }
}

function traceClosedCoastline(ctx: CanvasRenderingContext2D, pts: { x: number; y: number }[]) {
  if (pts.length < 3) return;
  ctx.beginPath();
  const firstMidX = (pts[pts.length - 1].x + pts[0].x) / 2;
  const firstMidY = (pts[pts.length - 1].y + pts[0].y) / 2;
  ctx.moveTo(firstMidX, firstMidY);
  for (let i = 0; i < pts.length; i++) {
    const curr = pts[i];
    const next = pts[(i + 1) % pts.length];
    const midX = (curr.x + next.x) / 2;
    const midY = (curr.y + next.y) / 2;
    ctx.quadraticCurveTo(curr.x, curr.y, midX, midY);
  }
  ctx.closePath();
}

function tracePolyline(ctx: CanvasRenderingContext2D, pts: [number, number][]) {
  if (pts.length < 2) return;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(pts[i][0], pts[i][1]);
  }
}

function drawScoutCompassIndicators(
  ctx: CanvasRenderingContext2D,
  gs: GameState,
  region: RegionId,
  t: number
) {
  const px = gs.player.x;
  const py = gs.player.y;
  const undiscoveredClueIds = new Set(gs.clues.filter((c) => !c.discovered).map((c) => c.id));
  const undiscoveredBookIds = new Set(gs.books.filter((b) => !b.discovered).map((b) => b.id));

  const pointsOfInterest: { x: number; y: number; color: string }[] = [];
  for (const node of gs.nodes) {
    if ((node.region || 'main') !== region || node.hp <= 0) continue;
    if (
      (node.clueId && undiscoveredClueIds.has(node.clueId)) ||
      (node.bookId && undiscoveredBookIds.has(node.bookId)) ||
      node.type === 'ancient_chest' ||
      node.type === 'treasure_buried'
    ) {
      pointsOfInterest.push({ x: node.x, y: node.y, color: '#F5B82E' });
    }
  }
  for (const enemy of gs.enemies) {
    if ((enemy.region || 'main') !== region || enemy.hp <= 0 || enemy.respawnTimer > 0) continue;
    const d = Math.hypot(enemy.x - px, enemy.y - py);
    if (d < 560) {
      pointsOfInterest.push({ x: enemy.x, y: enemy.y, color: '#FF5252' });
    }
  }

  ctx.save();
  ctx.strokeStyle = 'rgba(245, 184, 46, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(px, py, 74 + Math.sin(t * 4) * 3, 0, Math.PI * 2);
  ctx.stroke();

  for (const poi of pointsOfInterest) {
    const dx = poi.x - px;
    const dy = poi.y - py;
    const dist = Math.hypot(dx, dy);
    if (dist < 65) continue;
    const ang = Math.atan2(dy, dx);
    const ix = px + Math.cos(ang) * 76;
    const iy = py + Math.sin(ang) * 76;
    ctx.save();
    ctx.translate(ix, iy);
    ctx.rotate(ang);
    ctx.fillStyle = poi.color;
    ctx.strokeStyle = '#241910';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(8, 0);
    ctx.lineTo(-5, -5);
    ctx.lineTo(-5, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

function drawBaseFarmRows(ctx: CanvasRenderingContext2D, gs: GameState) {
  const startX = 1950;
  const startY = 1500;
  ctx.save();
  ctx.fillStyle = '#754927';
  ctx.strokeStyle = '#4C2700';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(startX - 58, startY - 42, 116, 84, 8);
  ctx.fill();
  ctx.stroke();

  gs.plots.slice(0, 4).forEach((plot, idx) => {
    const px = startX - 32 + (idx % 2) * 64;
    const py = startY - 18 + Math.floor(idx / 2) * 36;
    ctx.fillStyle = plot.state === 'needs_water' ? '#9C683D' : '#5D361B';
    ctx.fillRect(px - 22, py - 10, 44, 20);
    if (plot.cropId) {
      const stage = plot.state === 'ready' ? 1 : 0.65;
      ctx.fillStyle = plot.cropId === 'berries' ? '#E53935' : plot.cropId === 'carrots' ? '#FB8C00' : '#F5B82E';
      ctx.beginPath();
      ctx.arc(px - 10, py, 4.5 * stage, 0, Math.PI * 2);
      ctx.arc(px + 10, py, 4.5 * stage, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#43A047';
      ctx.beginPath();
      ctx.arc(px - 10, py - 5, 5 * stage, 0, Math.PI * 2);
      ctx.arc(px + 10, py - 5, 5 * stage, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  ctx.restore();
}

function drawNode(
  ctx: CanvasRenderingContext2D,
  node: ResourceNode,
  t: number,
  boatBuilt: boolean,
  isTarget: boolean,
  isWaystoneAttuned: boolean,
  sunShadowX: number,
  sunShadowY: number
) {
  ctx.save();
  const shakeX = node.hitShake > 0 ? Math.sin(t * 55) * 4 * node.hitShake : 0;
  ctx.translate(node.x + shakeX, node.y);

  if (isTarget) {
    ctx.strokeStyle = '#F5B82E';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 6, node.radius + 10, (node.radius + 10) * 0.65, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (node.type === 'fresh_pond') {
    ctx.fillStyle = '#788875';
    ctx.beginPath();
    ctx.ellipse(0, 0, 74, 52, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1E88E5';
    ctx.beginPath();
    ctx.ellipse(0, 0, 64, 43, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(-10, -4, 24 + Math.sin(t * 2) * 3, 12 + Math.sin(t * 2) * 1.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (node.type === 'waterfall') {
    // Rock cliff & rushing cascade + plunge foam
    ctx.fillStyle = '#4B5557';
    ctx.strokeStyle = '#263238';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-42, -52, 84, 56, 12);
    ctx.fill();
    ctx.stroke();

    // Cascading water streams
    ctx.fillStyle = '#29B6F6';
    ctx.fillRect(-24, -44, 48, 56);
    ctx.fillStyle = 'rgba(255,255,255,0.68)';
    for (let i = -16; i <= 16; i += 10) {
      const yOff = ((t * 58 + i * 4) % 44) - 42;
      ctx.fillRect(i - 2, yOff, 4, 14);
    }
    // Splash pool foam at base
    ctx.fillStyle = 'rgba(224, 247, 250, 0.78)';
    ctx.beginPath();
    ctx.ellipse(0, 14, 34 + Math.sin(t * 5) * 4, 14 + Math.cos(t * 4) * 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (node.type === 'fishing_spot') {
    const ripple = (t * 0.9) % 1;
    ctx.strokeStyle = `rgba(179, 229, 252, ${1 - ripple})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 12 + ripple * 18, 7 + ripple * 11, 0, 0, Math.PI * 2);
    ctx.stroke();
    // Circling fish shadow
    const fang = t * 1.8;
    const fx = Math.cos(fang) * 12;
    const fy = Math.sin(fang) * 7;
    ctx.save();
    ctx.translate(fx, fy);
    ctx.rotate(fang + Math.PI / 2);
    ctx.fillStyle = '#0288D1';
    ctx.beginPath();
    ctx.ellipse(0, 0, 7, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.restore();
    return;
  }

  if (node.type === 'waystone') {
    ctx.fillStyle = 'rgba(0,0,0,0.26)';
    ctx.beginPath();
    ctx.ellipse(sunShadowX * 0.4, 10 + sunShadowY * 0.25, 24, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#475569';
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(-16, 10);
    ctx.lineTo(-12, -32);
    ctx.lineTo(0, -44);
    ctx.lineTo(12, -32);
    ctx.lineTo(16, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    const activeColor = isWaystoneAttuned ? '#38BDF8' : '#94A3B8';
    if (isWaystoneAttuned) {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(0, 8, 28 + Math.sin(t * 3) * 3, 13, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = activeColor;
    ctx.beginPath();
    ctx.arc(0, -20, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (node.type === 'treasure_buried') {
    ctx.fillStyle = '#C9A46B';
    ctx.strokeStyle = '#7C5324';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 4, 22, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#B91C1C';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-8, -2);
    ctx.lineTo(8, 8);
    ctx.moveTo(8, -2);
    ctx.lineTo(-8, 8);
    ctx.stroke();
    if (Math.sin(t * 4) > 0.2) {
      ctx.fillStyle = '#FDE047';
      ctx.beginPath();
      ctx.arc(9, -6, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  if (node.type === 'swamp_pool') {
    ctx.fillStyle = '#33422E';
    ctx.beginPath();
    ctx.ellipse(0, 0, 48, 32, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4B633F';
    ctx.beginPath();
    ctx.ellipse(0, 0, 39, 25, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(174, 213, 129, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(-8, -3, 7 + Math.sin(t * 2.5) * 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (node.type === 'lava_vent') {
    ctx.fillStyle = '#2A2322';
    ctx.strokeStyle = '#140F0E';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, 36, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    const pulse = 1 + Math.sin(t * 5) * 0.1;
    ctx.fillStyle = '#FF5722';
    ctx.beginPath();
    ctx.ellipse(0, 0, 21 * pulse, 13 * pulse, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFC107';
    ctx.beginPath();
    ctx.ellipse(0, 0, 10 * pulse, 6 * pulse, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (node.type === 'tide_pool') {
    ctx.fillStyle = '#9E9E9E';
    ctx.beginPath();
    ctx.ellipse(0, 0, 36, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#26C6DA';
    ctx.beginPath();
    ctx.ellipse(0, 0, 28, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FF8A65';
    ctx.beginPath();
    ctx.arc(-8, 2, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(4, -2, 11 + Math.sin(t * 2.4) * 2, 6, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (node.type === 'shore_dock') {
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(-34, -22, 68, 96);
    ctx.fillStyle = '#9C5A25';
    ctx.strokeStyle = '#4C2700';
    ctx.lineWidth = 3;
    for (let py = -22; py <= 58; py += 16) {
      ctx.fillRect(-34, py, 68, 13);
      ctx.strokeRect(-34, py, 68, 13);
    }
    if (boatBuilt) {
      ctx.save();
      ctx.translate(46, 36 + Math.sin(t * 2.5) * 3);
      ctx.fillStyle = '#A05A2C';
      ctx.strokeStyle = '#3E2009';
      ctx.beginPath();
      ctx.ellipse(0, 0, 26, 14, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFF8E1';
      ctx.beginPath();
      ctx.moveTo(0, -24);
      ctx.lineTo(16, -4);
      ctx.lineTo(0, -4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
    return;
  }

  if (node.type === 'cavern_entrance') {
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(0, 10, 32, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#454C59';
    ctx.strokeStyle = '#1B1E26';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -4, 28, Math.PI, 0);
    ctx.lineTo(28, 14);
    ctx.lineTo(-28, 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#090B12';
    ctx.beginPath();
    ctx.arc(0, 0, 18, Math.PI, 0);
    ctx.lineTo(18, 14);
    ctx.lineTo(-18, 14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = `rgba(77, 208, 225, ${0.22 + Math.sin(t * 3) * 0.1})`;
    ctx.beginPath();
    ctx.ellipse(0, 8, 15, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (node.type === 'cavern_exit') {
    ctx.fillStyle = 'rgba(255, 241, 168, 0.25)';
    ctx.beginPath();
    ctx.ellipse(0, 4, 34, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#D7A36B';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-10, -42);
    ctx.lineTo(-10, 12);
    ctx.moveTo(10, -42);
    ctx.lineTo(10, 12);
    for (let ry = -32; ry <= 4; ry += 11) {
      ctx.moveTo(-10, ry);
      ctx.lineTo(10, ry);
    }
    ctx.stroke();
  } else if (node.type === 'ancient_chest') {
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(0, 11, 24, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6D3B17';
    ctx.strokeStyle = '#241408';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.roundRect(-19, -15, 38, 26, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F5B82E';
    ctx.fillRect(-19, -5, 38, 4);
    ctx.fillRect(-4, -8, 8, 9);
  } else if (node.type === 'abandoned_camp') {
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(0, 12, 34, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8D7B68';
    ctx.strokeStyle = '#3E2E20';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-26, 8);
    ctx.lineTo(-4, -22);
    ctx.lineTo(24, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#37474F';
    ctx.beginPath();
    ctx.arc(12, 12, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (node.type === 'lantern_shrine') {
    ctx.fillStyle = 'rgba(0,0,0,0.26)';
    ctx.beginPath();
    ctx.ellipse(0, 12, 22, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#78909C';
    ctx.strokeStyle = '#263238';
    ctx.lineWidth = 2.5;
    ctx.fillRect(-11, -24, 22, 34);
    ctx.strokeRect(-11, -24, 22, 34);
    ctx.fillStyle = '#FFB300';
    ctx.beginPath();
    ctx.arc(0, -16, 7 + Math.sin(t * 7) * 1.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (node.type === 'obsidian_vein') {
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(0, 10, 27, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#251D33';
    ctx.strokeStyle = '#0D0814';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(-22, 8);
    ctx.lineTo(-15, -16);
    ctx.lineTo(4, -22);
    ctx.lineTo(22, -6);
    ctx.lineTo(18, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#7C4DFF';
    ctx.beginPath();
    ctx.moveTo(-10, -2);
    ctx.lineTo(-4, -18);
    ctx.lineTo(3, -3);
    ctx.moveTo(4, 2);
    ctx.lineTo(11, -15);
    ctx.lineTo(16, 3);
    ctx.fill();
  } else if (node.type === 'driftwood') {
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.beginPath();
    ctx.ellipse(0, 8, 26, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#BC8F5F';
    ctx.strokeStyle = '#4C2700';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-22, -6, 44, 12, 5);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-10, -6);
    ctx.lineTo(-18, -14);
    ctx.lineTo(-12, -16);
    ctx.lineTo(-4, -6);
    ctx.fill();
    ctx.stroke();
  } else if (node.type === 'supply_crate') {
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 11, 22, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#A8642D';
    ctx.strokeStyle = '#3E2009';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-17, -14, 34, 26, 4);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#546E7A';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-17, -3);
    ctx.lineTo(17, -3);
    ctx.stroke();
    ctx.fillStyle = '#F5B82E';
    ctx.fillRect(-3, -6, 6, 7);
  } else if (node.type === 'palm_tree') {
    // Directional shadow
    ctx.fillStyle = 'rgba(0,0,0,0.24)';
    ctx.beginPath();
    ctx.ellipse(sunShadowX, 12 + sunShadowY * 0.4, 28, 12, 0.2, 0, Math.PI * 2);
    ctx.fill();

    // Curved segmented trunk
    ctx.strokeStyle = '#8D5828';
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 10);
    ctx.quadraticCurveTo(9, -18, 4, -44);
    ctx.stroke();

    const sway = Math.sin(t * 2.0 + node.x * 0.015) * 2.4;
    ctx.save();
    ctx.translate(4 + sway, -44);
    // Hanging coconuts
    ctx.fillStyle = '#5C3317';
    ctx.beginPath();
    ctx.arc(-4, 4, 4.5, 0, Math.PI * 2);
    ctx.arc(4, 5, 4.5, 0, Math.PI * 2);
    ctx.fill();
    // Lush radiating palm fronds
    ctx.fillStyle = '#2E9E45';
    ctx.strokeStyle = '#144D1E';
    ctx.lineWidth = 2;
    for (let f = 0; f < 6; f++) {
      const ang = (f / 6) * Math.PI * 2 + sway * 0.03;
      ctx.save();
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(16, -9, 31, 4);
      ctx.quadraticCurveTo(15, 3, 0, 0);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  } else if (node.type === 'oak_tree') {
    ctx.fillStyle = 'rgba(0,0,0,0.24)';
    ctx.beginPath();
    ctx.ellipse(sunShadowX * 0.7, 12 + sunShadowY * 0.3, 30, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#79451E';
    ctx.strokeStyle = '#3B1E08';
    ctx.lineWidth = 3;
    ctx.fillRect(-9, -16, 18, 28);
    ctx.strokeRect(-9, -16, 18, 28);
    const sway = Math.sin(t * 1.6 + node.x * 0.01) * 1.6;
    ctx.fillStyle =
      node.region === 'shadow_hollow'
        ? '#235927'
        : node.region === 'emerald_jungle'
        ? '#1B8A3B'
        : '#2E7D32';
    ctx.beginPath();
    ctx.arc(sway - 12, -26, 22, 0, Math.PI * 2);
    ctx.arc(sway + 12, -26, 22, 0, Math.PI * 2);
    ctx.arc(sway, -40, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle =
      node.region === 'shadow_hollow'
        ? '#337538'
        : node.region === 'emerald_jungle'
        ? '#34B558'
        : '#43A047';
    ctx.beginPath();
    ctx.arc(sway - 4, -42, 16, 0, Math.PI * 2);
    ctx.fill();
  } else if (node.type === 'pine_tree') {
    ctx.fillStyle = 'rgba(0,0,0,0.24)';
    ctx.beginPath();
    ctx.ellipse(sunShadowX * 0.65, 12 + sunShadowY * 0.3, 26, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6D3B17';
    ctx.strokeStyle = '#3B1E08';
    ctx.lineWidth = 3;
    ctx.fillRect(-7, -10, 14, 22);
    ctx.strokeRect(-7, -10, 14, 22);
    const sway = Math.sin(t * 1.8 + node.y * 0.01) * 1.6;
    for (let layer = 0; layer < 3; layer++) {
      const yOff = -8 - layer * 16;
      const w = 30 - layer * 6;
      ctx.fillStyle =
        node.region === 'shadow_hollow'
          ? layer === 2
            ? '#33693A'
            : '#1B4423'
          : layer === 2
          ? '#43A047'
          : '#1B6D24';
      ctx.beginPath();
      ctx.moveTo(sway, yOff - 24);
      ctx.lineTo(w, yOff);
      ctx.lineTo(-w, yOff);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (node.type === 'stone_rock' || node.type === 'metal_vein') {
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.ellipse(sunShadowX * 0.4, 10, 26, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = node.type === 'metal_vein' ? '#546E7A' : '#8C939A';
    ctx.strokeStyle = '#263238';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-22, 8);
    ctx.lineTo(-16, -14);
    ctx.lineTo(4, -20);
    ctx.lineTo(22, -6);
    ctx.lineTo(18, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (node.type === 'metal_vein') {
      ctx.fillStyle = '#90CAF9';
      ctx.fillRect(-8, -10, 8, 7);
      ctx.fillRect(4, -4, 7, 6);
    }
  } else if (node.type === 'reef_crystal') {
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 10, 26, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#455A64';
    ctx.strokeStyle = '#1C313A';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, 4, 22, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#26C6DA';
    ctx.strokeStyle = '#006064';
    ctx.beginPath();
    ctx.moveTo(-14, 2);
    ctx.lineTo(-8, -20);
    ctx.lineTo(0, 2);
    ctx.moveTo(-2, 4);
    ctx.lineTo(6, -26);
    ctx.lineTo(14, 4);
    ctx.fill();
    ctx.stroke();
  } else if (node.type === 'berry_bush') {
    ctx.fillStyle = '#2E7D32';
    ctx.strokeStyle = '#143D17';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#E53935';
    [[-6, -4], [5, -6], [2, 4], [-5, 5]].forEach(([bx, by]) => {
      ctx.beginPath();
      ctx.arc(bx, by, 3.5, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (node.type === 'herb_patch') {
    ctx.fillStyle = '#43A047';
    ctx.strokeStyle = '#1B4D1E';
    ctx.lineWidth = 2;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.ellipse(i * 6, -2, 6, 10, i * 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (node.type === 'ruin_relic') {
    const pulse = 1 + Math.sin(t * 4) * 0.14;
    ctx.fillStyle = 'rgba(245, 184, 46, 0.32)';
    ctx.beginPath();
    ctx.arc(0, 0, 22 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = node.bookId ? '#8D5122' : '#F5B82E';
    ctx.strokeStyle = '#4C2700';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-12, -10, 24, 20, 4);
    ctx.fill();
    ctx.stroke();
  } else if (node.type === 'mist_obelisk') {
    const pulse = 1 + Math.sin(t * 3.5) * 0.12;
    ctx.fillStyle =
      node.region === 'emerald_jungle' ? 'rgba(16, 185, 129, 0.32)' : 'rgba(77, 208, 225, 0.28)';
    ctx.beginPath();
    ctx.arc(0, -16, 30 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = node.region === 'emerald_jungle' ? '#335E53' : '#546E7A';
    ctx.strokeStyle = '#1C313A';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-16, 12);
    ctx.lineTo(-11, -34);
    ctx.lineTo(0, -48);
    ctx.lineTo(11, -34);
    ctx.lineTo(16, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = node.region === 'emerald_jungle' ? '#34D399' : '#4DD0E1';
    ctx.beginPath();
    ctx.arc(0, -24, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Harvestable Resource Progress Bar when partially chopped or mined
  if (node.hp > 0 && node.hp < node.maxHp && node.maxHp < 200) {
    const pct = Math.max(0.05, node.hp / node.maxHp);
    ctx.fillStyle = '#1B1108';
    ctx.fillRect(-16, 16, 32, 5);
    ctx.fillStyle = '#88D982';
    ctx.fillRect(-15, 17, 30 * pct, 3);
  }

  ctx.restore();
}

function drawStructure(
  ctx: CanvasRenderingContext2D,
  type: StructureType,
  x: number,
  y: number,
  t: number,
  isTarget: boolean,
  isNight: boolean,
  sunShadowX: number,
  sunShadowY: number
) {
  ctx.save();
  ctx.translate(x, y);
  const def = STRUCTURES[type];

  if (isTarget) {
    ctx.strokeStyle = '#F5B82E';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-def.width / 2 - 6, -def.height / 2 - 6, def.width + 12, def.height + 12, 12);
    ctx.stroke();
  }

  if (type !== 'bridge') {
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.ellipse(sunShadowX * 0.5, def.height * 0.35 + sunShadowY * 0.2, def.width * 0.45, 14, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  if (type === 'campfire') {
    ctx.fillStyle = '#78909C';
    ctx.strokeStyle = '#263238';
    ctx.lineWidth = 2.5;
    for (let a = 0; a < 6; a++) {
      const ang = (a / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(Math.cos(ang) * 14, Math.sin(ang) * 9 + 4, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    const flicker = Math.sin(t * 14) * 3;
    ctx.fillStyle = '#FF6D00';
    ctx.beginPath();
    ctx.moveTo(0, -22 + flicker);
    ctx.quadraticCurveTo(14, -4, 0, 6);
    ctx.quadraticCurveTo(-14, -4, 0, -22 + flicker);
    ctx.fill();
    ctx.fillStyle = '#FFEB3B';
    ctx.beginPath();
    ctx.arc(0, -2, 6, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === 'torch_post') {
    ctx.fillStyle = '#6D3B17';
    ctx.strokeStyle = '#2A1405';
    ctx.lineWidth = 2.5;
    ctx.fillRect(-5, -18, 10, 34);
    ctx.strokeRect(-5, -18, 10, 34);
    const flicker = Math.sin(t * 16) * 2.5;
    ctx.fillStyle = '#FF7043';
    ctx.beginPath();
    ctx.arc(0, -22 + flicker * 0.4, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFEE58';
    ctx.beginPath();
    ctx.arc(0, -21 + flicker * 0.3, 4.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === 'well') {
    ctx.fillStyle = '#78909C';
    ctx.strokeStyle = '#263238';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.ellipse(0, 10, 30, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#29B6F6';
    ctx.beginPath();
    ctx.ellipse(0, 9, 20, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#5D361B';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-22, 6);
    ctx.lineTo(-22, -24);
    ctx.moveTo(22, 6);
    ctx.lineTo(22, -24);
    ctx.stroke();
    ctx.fillStyle = '#A05A2C';
    ctx.strokeStyle = '#4C2700';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-30, -22);
    ctx.lineTo(0, -40);
    ctx.lineTo(30, -22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (type === 'bridge') {
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(-54, -26, 108, 60);
    ctx.fillStyle = '#9C5A25';
    ctx.strokeStyle = '#4C2700';
    ctx.lineWidth = 2.6;
    for (let bx = -52; bx < 44; bx += 16) {
      ctx.fillRect(bx, -28, 14, 56);
      ctx.strokeRect(bx, -28, 14, 56);
    }
    // Corner rail posts
    ctx.fillStyle = '#6D3B17';
    [[-50, -28], [44, -28], [-50, 22], [44, 22]].forEach(([px, py]) => {
      ctx.fillRect(px, py, 7, 7);
    });
  } else if (type === 'house') {
    ctx.fillStyle = '#E3B57E';
    ctx.strokeStyle = '#4C2700';
    ctx.lineWidth = 3;
    ctx.fillRect(-52, -16, 104, 60);
    ctx.strokeRect(-52, -16, 104, 60);
    ctx.fillStyle = '#D84315';
    ctx.beginPath();
    ctx.moveTo(-62, -14);
    ctx.lineTo(0, -56);
    ctx.lineTo(62, -14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#5D3A1A';
    ctx.fillRect(-14, 12, 28, 32);
    ctx.strokeRect(-14, 12, 28, 32);
    // Warm lit cabin windows
    ctx.fillStyle = isNight ? '#FDE047' : '#93C5FD';
    ctx.fillRect(-40, 2, 16, 14);
    ctx.strokeRect(-40, 2, 16, 14);
    ctx.fillRect(24, 2, 16, 14);
    ctx.strokeRect(24, 2, 16, 14);
  } else if (type === 'workshop') {
    ctx.fillStyle = '#90A4AE';
    ctx.strokeStyle = '#263238';
    ctx.lineWidth = 3;
    ctx.fillRect(-46, -14, 92, 54);
    ctx.strokeRect(-46, -14, 92, 54);
    ctx.fillStyle = '#A05A2C';
    ctx.beginPath();
    ctx.moveTo(-54, -12);
    ctx.lineTo(0, -48);
    ctx.lineTo(54, -12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FF6D00';
    ctx.beginPath();
    ctx.arc(0, 20, 14, Math.PI, 0);
    ctx.lineTo(14, 40);
    ctx.lineTo(-14, 40);
    ctx.closePath();
    ctx.fill();
  } else if (type === 'storage') {
    ctx.fillStyle = '#BC7A3E';
    ctx.strokeStyle = '#4C2700';
    ctx.lineWidth = 3;
    ctx.fillRect(-44, -22, 88, 58);
    ctx.strokeRect(-44, -22, 88, 58);
    ctx.fillStyle = '#D84315';
    ctx.fillRect(-48, -32, 96, 16);
    ctx.strokeRect(-48, -32, 96, 16);
  } else if (type === 'farm') {
    ctx.fillStyle = '#6D4C41';
    ctx.strokeStyle = '#3E2723';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-48, -34, 96, 68, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#43A047';
    for (let fx = -28; fx <= 28; fx += 28) {
      ctx.beginPath();
      ctx.arc(fx, -8, 7, 0, Math.PI * 2);
      ctx.arc(fx, 14, 7, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (type === 'wall') {
    ctx.fillStyle = '#9C5A25';
    ctx.strokeStyle = '#4C2700';
    ctx.lineWidth = 2.5;
    for (let wx = -42; wx <= 30; wx += 14) {
      ctx.beginPath();
      ctx.moveTo(wx, 18);
      ctx.lineTo(wx, -14);
      ctx.lineTo(wx + 6, -22);
      ctx.lineTo(wx + 12, -14);
      ctx.lineTo(wx + 12, 18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (type === 'watchtower') {
    ctx.fillStyle = '#8D5122';
    ctx.strokeStyle = '#4C2700';
    ctx.lineWidth = 3;
    ctx.fillRect(-26, -24, 52, 58);
    ctx.strokeRect(-26, -24, 52, 58);
    ctx.fillStyle = '#D84315';
    ctx.beginPath();
    ctx.moveTo(-34, -24);
    ctx.lineTo(0, -56);
    ctx.lineTo(34, -24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F5B82E';
    ctx.beginPath();
    ctx.arc(0, -14, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawAnimal(ctx: CanvasRenderingContext2D, animal: WorldAnimal, t: number, isTarget: boolean) {
  ctx.save();
  const bob = Math.abs(Math.sin(t * 5 + animal.x)) * 2;
  ctx.translate(animal.x, animal.y - bob);

  if (isTarget) {
    ctx.strokeStyle = '#F5B82E';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 2, 22, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath();
  ctx.ellipse(0, 10 + bob, 14, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  if (animal.species === 'hen') {
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#3E2009';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, 2, 11, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(7, -6, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#E53935';
    ctx.beginPath();
    ctx.arc(7, -12, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (animal.species === 'sheep') {
    ctx.fillStyle = '#FFFDF8';
    ctx.strokeStyle = '#3E2009';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 15, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#D7B290';
    ctx.beginPath();
    ctx.arc(12, -2, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.fillStyle = '#CFD8DC';
    ctx.strokeStyle = '#37474F';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, 2, 10, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillRect(4, -14, 3, 8);
    ctx.fillRect(8, -14, 3, 8);
  }

  if (animal.tamed) {
    ctx.fillStyle = '#E53935';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('♥', 0, -18);
  }

  ctx.restore();
}

function drawEnemy(ctx: CanvasRenderingContext2D, enemy: WorldEnemy, t: number, isNight: boolean) {
  ctx.save();
  ctx.translate(enemy.x, enemy.y);

  // Leader / Boss Golden Authority Aura
  if (enemy.isLeader) {
    ctx.strokeStyle = `rgba(245, 184, 46, ${0.5 + Math.sin(t * 6) * 0.25})`;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(0, 12, 26 + Math.sin(t * 4) * 2, 12, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Windup strike telegraph ring
  if (enemy.aiState === 'windup') {
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 8, 30 + Math.sin(t * 28) * 3, 17, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(0, 13, 18, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  const flash = enemy.hitFlash > 0;
  const r =
    enemy.species === 'bear' || enemy.species === 'bandit_brute' || enemy.species === 'stone_golem'
      ? 21
      : 15;
  ctx.strokeStyle = '#1B1108';
  ctx.lineWidth = 2.4;

  if (enemy.species === 'wolf') {
    ctx.fillStyle = flash ? '#FFFFFF' : '#78909C';
    ctx.beginPath();
    ctx.ellipse(-2, 2, 14, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-8, -7);
    ctx.lineTo(-11, -17);
    ctx.lineTo(-2, -10);
    ctx.moveTo(4, -7);
    ctx.lineTo(8, -17);
    ctx.lineTo(10, -7);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = flash ? '#FFFFFF' : '#B0BEC5';
    ctx.beginPath();
    ctx.ellipse(10, 0, 7, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (enemy.species === 'jungle_panther') {
    ctx.fillStyle = flash ? '#FFFFFF' : '#1E293B';
    ctx.beginPath();
    ctx.ellipse(-2, 2, 16, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Sleek tail
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-16, 2);
    ctx.quadraticCurveTo(-26, -6 + Math.sin(t * 7) * 4, -22, -14);
    ctx.stroke();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(10, -2, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (enemy.species === 'stone_golem') {
    ctx.fillStyle = flash ? '#FFFFFF' : '#576268';
    ctx.strokeStyle = '#1C2428';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-19, -20, 38, 36, 8);
    ctx.fill();
    ctx.stroke();
    // Glowing emerald core rune
    ctx.fillStyle = '#10B981';
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(7, -1);
    ctx.lineTo(0, 8);
    ctx.lineTo(-7, -1);
    ctx.closePath();
    ctx.fill();
    // Massive boulder fists
    ctx.fillStyle = '#434C52';
    ctx.beginPath();
    ctx.arc(-22, 4, 8, 0, Math.PI * 2);
    ctx.arc(22, 4, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (enemy.species === 'bear') {
    ctx.fillStyle = flash ? '#FFFFFF' : '#6D3B17';
    ctx.beginPath();
    ctx.arc(-12, -14, 6, 0, Math.PI * 2);
    ctx.arc(12, -14, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, 0, 20, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = flash ? '#FFFFFF' : '#BC8F5F';
    ctx.beginPath();
    ctx.ellipse(0, 5, 8, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (enemy.species === 'goblin') {
    ctx.fillStyle = flash ? '#FFFFFF' : '#43A047';
    ctx.beginPath();
    ctx.moveTo(-12, -4);
    ctx.lineTo(-21, -10);
    ctx.lineTo(-11, 2);
    ctx.moveTo(12, -4);
    ctx.lineTo(21, -10);
    ctx.lineTo(11, 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#8D5122';
    ctx.fillRect(-10, 4, 20, 9);
    ctx.strokeStyle = '#4C2700';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(11, 4);
    ctx.lineTo(19, -8);
    ctx.stroke();
  } else if (enemy.species === 'bandit' || enemy.species === 'bandit_scout' || enemy.species === 'bandit_brute') {
    const isBrute = enemy.species === 'bandit_brute';
    const isScout = enemy.species === 'bandit_scout';
    const cloakColor = flash ? '#FFFFFF' : isBrute ? '#4A1B1B' : isScout ? '#243B40' : '#4E2A1E';
    const trimColor = flash ? '#FFFFFF' : isBrute ? '#B71C1C' : isScout ? '#00838F' : '#C62828';

    ctx.fillStyle = cloakColor;
    ctx.beginPath();
    ctx.roundRect(isBrute ? -15 : -11, -6, isBrute ? 30 : 22, 22, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = flash ? '#FFFFFF' : '#3E2723';
    ctx.beginPath();
    ctx.arc(0, -13, isBrute ? 12 : 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = trimColor;
    ctx.fillRect(-8, -13, 16, 6);
    ctx.strokeRect(-8, -13, 16, 6);

    ctx.strokeStyle = '#B0BEC5';
    ctx.lineWidth = isBrute ? 4.5 : 3;
    ctx.beginPath();
    ctx.moveTo(11, 2);
    ctx.lineTo(isBrute ? 23 : 19, isBrute ? -15 : -11);
    ctx.stroke();

    if (enemy.isLeader) {
      ctx.fillStyle = '#F5B82E';
      ctx.beginPath();
      ctx.moveTo(-6, -24);
      ctx.lineTo(0, -31);
      ctx.lineTo(6, -24);
      ctx.closePath();
      ctx.fill();
    }

    if (isNight) {
      ctx.fillStyle = '#FF8F00';
      ctx.beginPath();
      ctx.arc(-13, -4, 4 + Math.sin(t * 14) * 0.8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.fillStyle = 'rgba(106, 27, 154, 0.35)';
    ctx.beginPath();
    ctx.arc(0, 0, 21 + Math.sin(t * 7) * 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = flash ? '#FFFFFF' : '#4A148C';
    ctx.beginPath();
    ctx.moveTo(-10, -10);
    ctx.lineTo(-16, -22);
    ctx.lineTo(-3, -14);
    ctx.lineTo(3, -14);
    ctx.lineTo(16, -22);
    ctx.lineTo(10, -10);
    ctx.arc(0, 0, 15, -0.5, Math.PI + 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  const isChasing = enemy.aggro || enemy.aiState === 'chase' || enemy.aiState === 'windup';
  const isInvestigating = !isChasing && enemy.aiState === 'investigate';
  const eyeY = enemy.species.startsWith('bandit') ? -15 : enemy.species === 'stone_golem' ? -13 : -3;
  ctx.fillStyle =
    enemy.aiState === 'windup'
      ? '#EF4444'
      : isChasing
      ? '#FF5252'
      : enemy.species === 'jungle_panther'
      ? '#A3E635'
      : enemy.species === 'stone_golem'
      ? '#34D399'
      : '#FFE082';
  ctx.beginPath();
  ctx.arc(-4, eyeY, 2.3, 0, Math.PI * 2);
  ctx.arc(4, eyeY, 2.3, 0, Math.PI * 2);
  ctx.fill();

  if (isChasing) {
    ctx.fillStyle = enemy.aiState === 'windup' ? '#FDE047' : '#FF5252';
    ctx.font = 'bold 16px Boogaloo, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(enemy.aiState === 'windup' ? '⚡' : '!', 0, -r - 12 + Math.sin(t * 10) * 2);
  } else if (isInvestigating) {
    ctx.fillStyle = '#FFD54F';
    ctx.font = 'bold 15px Boogaloo, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('?', 0, -r - 12 + Math.sin(t * 6) * 2);
  }

  if (enemy.hp < enemy.maxHp) {
    ctx.fillStyle = '#1B1108';
    ctx.fillRect(-18, -r - 10, 36, 5);
    ctx.fillStyle = '#E53935';
    ctx.fillRect(-17, -r - 9, 34 * (enemy.hp / enemy.maxHp), 3);
  }

  ctx.restore();
}

function drawPlayer(
  ctx: CanvasRenderingContext2D,
  gs: GameState,
  t: number,
  sunShadowX: number,
  sunShadowY: number
) {
  const { player } = gs;
  ctx.save();
  ctx.translate(player.x, player.y);

  const jumpArc = player.jumpTimer && player.jumpTimer > 0 ? Math.sin((player.jumpTimer / 0.42) * Math.PI) * 18 : 0;
  const shadowScale = Math.max(0.55, 1 - jumpArc * 0.02);

  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(sunShadowX * 0.25, 15 + sunShadowY * 0.15, 16 * shadowScale, 7 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();

  // Swimming water ripple ring around waist
  if (player.isSwimming && jumpArc < 2) {
    ctx.strokeStyle = 'rgba(224, 247, 250, 0.78)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(0, 6, 17 + Math.sin(t * 6) * 3, 8 + Math.cos(t * 6) * 1.5, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Dodge-roll wind rings & Sprint trail puffs
  if (jumpArc > 2) {
    ctx.strokeStyle = 'rgba(255, 243, 196, 0.62)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(-player.facingX * 10, -jumpArc * 0.5, 16, 0, Math.PI * 2);
    ctx.stroke();
  } else if (player.isSprinting) {
    for (let d = 1; d <= 2; d++) {
      const puffAlpha = 0.28 - d * 0.08;
      ctx.fillStyle = player.isSwimming
        ? `rgba(224, 247, 250, ${puffAlpha})`
        : `rgba(215, 204, 200, ${puffAlpha})`;
      ctx.beginPath();
      ctx.arc(
        -player.facingX * (d * 11) + Math.sin(t * 18 + d) * 3,
        12 - player.facingY * (d * 6),
        4.5 - d * 0.9,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
  }

  const walkBob = jumpArc > 0 ? 0 : Math.abs(Math.sin(player.walkPhase)) * 3;
  ctx.translate(0, -walkBob - jumpArc + (player.isSwimming ? 5 : 0));

  // Legs (hidden beneath water surface when swimming)
  if (!player.isSwimming) {
    const legOffset = Math.sin(player.walkPhase) * 4;
    ctx.fillStyle = '#5D361B';
    ctx.strokeStyle = '#241910';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-8, 6 + legOffset * 0.4, 6, 10, 2);
    ctx.roundRect(2, 6 - legOffset * 0.4, 6, 10, 2);
    ctx.fill();
    ctx.stroke();
  }

  // Torso & Equipped Armor Style
  const torsoColor =
    player.hurtFlash > 0
      ? '#FF8A80'
      : player.equippedArmor === 'obsidian_armor'
      ? '#311B4F'
      : player.equippedArmor === 'explorer_cloak'
      ? '#2E7D32'
      : player.equippedArmor === 'leather_vest'
      ? '#8D5122'
      : '#F2E4CE';
  ctx.fillStyle = torsoColor;
  ctx.strokeStyle = '#241910';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-11, -10, 22, 19, 6);
  ctx.fill();
  ctx.stroke();

  // Rugged Explorer Backpack (matching reference art)
  ctx.fillStyle = '#A05A2C';
  ctx.beginPath();
  ctx.roundRect(-14, -9, 6, 14, 3);
  ctx.fill();
  ctx.stroke();

  // Head
  ctx.fillStyle = player.hurtFlash > 0 ? '#FFAB91' : '#FAD0AC';
  ctx.beginPath();
  ctx.arc(0, -18, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Hair
  ctx.fillStyle = '#6E3512';
  ctx.beginPath();
  ctx.arc(0, -22, 12, Math.PI * 0.9, Math.PI * 2.1);
  ctx.lineTo(10, -18);
  ctx.lineTo(-10, -18);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Eyes following facing direction
  const ex = player.facingX * 3;
  const ey = player.facingY * 1.5;
  ctx.fillStyle = '#241910';
  ctx.beginPath();
  ctx.arc(-4 + ex, -17 + ey, 1.8, 0, Math.PI * 2);
  ctx.arc(4 + ex, -17 + ey, 1.8, 0, Math.PI * 2);
  ctx.fill();

  // Equipped Tool / Weapon + Swing Trail
  const toolDef = ITEMS[player.equippedTool];
  const angleBase = Math.atan2(player.facingY, player.facingX);
  const swingAngle = player.swingTimer > 0 ? Math.sin(player.swingTimer * Math.PI * 4) * 1.15 : 0;

  ctx.save();
  ctx.rotate(angleBase + swingAngle);
  ctx.strokeStyle = '#6D3B17';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(8, 4);
  ctx.lineTo(24, 4);
  ctx.stroke();

  if (player.equippedTool === 'torch' || player.equippedTool === 'lantern') {
    ctx.fillStyle = player.equippedTool === 'lantern' ? '#FFEE58' : '#FF9800';
    ctx.beginPath();
    ctx.arc(25, 4, player.equippedTool === 'lantern' ? 6 : 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (toolDef.id.includes('spear')) {
    ctx.fillStyle =
      toolDef.id === 'obsidian_spear'
        ? '#7C4DFF'
        : toolDef.id === 'iron_spear'
        ? '#B0BEC5'
        : '#EFEBE9';
    ctx.beginPath();
    ctx.moveTo(23, 0);
    ctx.lineTo(34, 4);
    ctx.lineTo(23, 8);
    ctx.closePath();
    ctx.fill();
  } else if (toolDef.id === 'obsidian_pickaxe') {
    ctx.fillStyle = '#7C3AED';
    ctx.fillRect(20, -3, 8, 12);
  } else if (toolDef.id === 'steel_axe') {
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(20, -3, 8, 12);
  } else {
    ctx.fillStyle = '#B0BEC5';
    ctx.fillRect(20, -2, 7, 10);
  }

  if (player.swingTimer > 0) {
    ctx.strokeStyle = 'rgba(255, 248, 225, 0.82)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 32, -0.7, 0.7);
    ctx.stroke();
  }
  ctx.restore();

  ctx.restore();
}
