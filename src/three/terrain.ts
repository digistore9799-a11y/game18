import * as THREE from 'three';
import { RegionId } from '../types/game';
import {
  distanceToStream,
  getIslandNormalizedDistSq,
  getRegionEllipse,
  getStormfangDistSq,
  isOnMainSeaBridge,
  MAIN_SEA_BRIDGE,
} from '../utils/gameSimulation';

export const WORLD_SCALE = 0.05;

export function toThreeX(worldX: number): number {
  return worldX * WORLD_SCALE;
}

export function toThreeZ(worldY: number): number {
  return worldY * WORLD_SCALE;
}

export function fromThreeX(tx: number): number {
  return tx / WORLD_SCALE;
}

export function fromThreeY(tz: number): number {
  return tz / WORLD_SCALE;
}

export function getMainBridgeSurfaceHeight(worldX: number, worldY: number): number {
  if (!isOnMainSeaBridge(worldX, worldY)) return -99;
  const span = MAIN_SEA_BRIDGE.xMax - MAIN_SEA_BRIDGE.xMin;
  const t = Math.max(0, Math.min(1, (worldX - MAIN_SEA_BRIDGE.xMin) / span));
  return 0.85 + Math.sin(t * Math.PI) * 2.05;
}

export function getWalkableHeight(worldX: number, worldY: number, region: RegionId = 'main'): number {
  const th = getTerrainHeight(worldX, worldY, region);
  if (region === 'main' && isOnMainSeaBridge(worldX, worldY)) {
    return Math.max(th, getMainBridgeSurfaceHeight(worldX, worldY));
  }
  return th;
}

/**
 * Computes deterministic 3D terrain elevation (in Three.js meters) for any 2D game coordinate.
 * Water surface sits at y = 0.0.
 */
export function getTerrainHeight(worldX: number, worldY: number, region: RegionId = 'main'): number {
  const distSq = getIslandNormalizedDistSq(worldX, worldY, region);

  if (region === 'sunken_vault') {
    if (distSq > 1.0) {
      const wall = Math.min(8.5, (distSq - 1.0) * 16.0);
      return 0.7 + wall + Math.sin(worldX * 0.02) * 0.35;
    }
    return 0.45 + Math.sin(worldX * 0.008) * 0.14 + Math.cos(worldY * 0.009) * 0.12;
  }

  if (distSq > 1.0) {
    // Submerge smoothly into shallow reef shelf then deep seafloor
    const depth = Math.min(3.6, (distSq - 1.0) * 11.5);
    return -0.22 - depth;
  }

  // Smooth rise from shoreline (distSq=1) inland (distSq=0)
  const inlandFactor = Math.max(0, 1 - distSq);
  let h = 0.08 + Math.pow(inlandFactor, 0.72) * 1.45;

  // Natural rolling hills
  h +=
    (Math.sin(worldX * 0.0045 + 0.4) * Math.cos(worldY * 0.0048 - 0.2) * 0.52 +
      Math.sin(worldX * 0.011 - worldY * 0.009) * 0.22) *
    Math.min(1, inlandFactor * 2.2);

  if (region === 'main') {
    const stormDistSq = getStormfangDistSq(worldX, worldY);
    if (stormDistSq < 1.0) {
      // Stormfang Citadel Isle dramatic relief: highland obsidian cliffs, central Warlord Keep plateau, pond basin
      const dKeep = Math.hypot((worldX - 5260) / 390, (worldY - 1310) / 330);
      if (dKeep < 1.0) {
        const keepPlateau = Math.min(1, (1 - dKeep) * 1.6);
        h += keepPlateau * 2.35;
      }
      const dObsRidge = Math.hypot((worldX - 5420) / 360, (worldY - 940) / 280);
      if (dObsRidge < 1.1) {
        const m = Math.max(0, 1 - dObsRidge / 1.1);
        h += m * m * 4.2;
      }
      const dSouthCliff = Math.hypot((worldX - 5380) / 340, (worldY - 1780) / 270);
      if (dSouthCliff < 1.0) {
        const m = Math.max(0, 1 - dSouthCliff);
        h += m * m * 3.1;
      }
      // Stormfang freshwater basin (4860, 1680)
      const dStormPond = Math.hypot(worldX - 4860, worldY - 1680);
      if (dStormPond < 120) {
        const carve = Math.max(0, 1 - dStormPond / 120);
        h -= carve * carve * 1.35;
      }
      // Smooth bridge landing pad on western beachhead (4340, 1350)
      const dBridgeWest = Math.hypot(worldX - 4340, worldY - 1350);
      if (dBridgeWest < 150) {
        const blend = (1 - dBridgeWest / 150) * 0.65;
        h = h * (1 - blend) + 0.85 * blend;
      }
    } else {
      // Northern Rocky Highlands (x < 1050, y < 980)
      const dHigh = Math.hypot((worldX - 660) / 480, (worldY - 620) / 420);
      if (dHigh < 1.2) {
        const m = Math.max(0, 1 - dHigh / 1.2);
        h += m * m * 4.4;
      }

      // Cascade Falls Cliff Ridge (NE corner)
      const dFalls = Math.hypot((worldX - 2850) / 420, (worldY - 640) / 360);
      if (dFalls < 1.15) {
        const m = Math.max(0, 1 - dFalls / 1.15);
        h += m * m * 4.8;
      }

      // Northern Stone Ruins elevated terrace
      const dRuins = Math.hypot((worldX - 1880) / 420, (worldY - 760) / 280);
      if (dRuins < 1.0) {
        h += (1 - dRuins) * 1.4;
      }

      // Carve Forest Stream & Freshwater Pond depression smoothly
      const stream = distanceToStream(worldX, worldY);
      if (stream.dist < 62) {
        const carve = Math.max(0, 1 - stream.dist / 62);
        h -= carve * carve * 1.35;
      }
      const dPond = Math.hypot(worldX - 2160, worldY - 1360);
      if (dPond < 135) {
        const carve = Math.max(0, 1 - dPond / 135);
        h -= carve * carve * 1.45;
      }
      // Flatten gentle base clearing around starter camp (1890, 1410)
      const dCamp = Math.hypot(worldX - 1890, worldY - 1410);
      if (dCamp < 280) {
        const flatBlend = (1 - dCamp / 280) * 0.55;
        h = h * (1 - flatBlend) + 1.35 * flatBlend;
      }
      // Smooth bridge landing pad on eastern beachhead (3500, 1350)
      const dBridgeEast = Math.hypot(worldX - 3500, worldY - 1350);
      if (dBridgeEast < 150) {
        const blend = (1 - dBridgeEast / 150) * 0.65;
        h = h * (1 - blend) + 0.85 * blend;
      }
    }
  } else if (region === 'ashpeak_isle') {
    // Dramatic Volcanic Caldera cone around (1560, 810)
    const dVolc = Math.hypot(worldX - 1560, worldY - 810);
    if (dVolc < 620) {
      const rim = Math.exp(-Math.pow((dVolc - 210) / 140, 2));
      h += rim * 5.2;
      if (dVolc < 145) {
        h -= (1 - dVolc / 145) * 1.8;
      }
    }
  } else if (region === 'emerald_jungle') {
    // Jade Temple plateau
    const dTemple = Math.hypot(worldX - 1650, worldY - 820);
    if (dTemple < 420) {
      h += (1 - dTemple / 420) * 2.4;
    }
    // Twin Falls ridge
    const dTwin = Math.hypot(worldX - 960, worldY - 460);
    if (dTwin < 360) {
      h += (1 - dTwin / 360) * 3.1;
    }
  } else if (region === 'shadow_hollow') {
    // Hollow misty depression in southern swamps
    if (worldY > 1050 && inlandFactor > 0.2) {
      h -= 0.45 * Math.min(1, (worldY - 1050) / 400);
    }
  } else if (region === 'mist_reef') {
    // Gentle coral ridge toward center
    h += Math.max(0, 1 - distSq * 1.4) * 1.1;
  }

  return h;
}

export function getRegionColorPalette(region: RegionId) {
  switch (region) {
    case 'mist_reef':
      return {
        sand: new THREE.Color('#efd395'),
        grassLow: new THREE.Color('#3b945e'),
        grassHigh: new THREE.Color('#27724d'),
        rock: new THREE.Color('#64748b'),
        waterShallow: '#2bc7e8',
        waterDeep: '#095a8f',
        fog: '#b2dce8',
        skyTop: '#3c8ec4',
        skyHorizon: '#b9e3ee',
      };
    case 'shadow_hollow':
      return {
        sand: new THREE.Color('#8c7c61'),
        grassLow: new THREE.Color('#3d5a3b'),
        grassHigh: new THREE.Color('#273b29'),
        rock: new THREE.Color('#475569'),
        waterShallow: '#285e5a',
        waterDeep: '#10292b',
        fog: '#1c3335',
        skyTop: '#16282e',
        skyHorizon: '#2a4649',
      };
    case 'ashpeak_isle':
      return {
        sand: new THREE.Color('#5a514c'),
        grassLow: new THREE.Color('#3b3330'),
        grassHigh: new THREE.Color('#282220'),
        rock: new THREE.Color('#443c3a'),
        waterShallow: '#455a64',
        waterDeep: '#1c262b',
        fog: '#3a2b28',
        skyTop: '#241b1b',
        skyHorizon: '#5e3b31',
      };
    case 'emerald_jungle':
      return {
        sand: new THREE.Color('#e9cb87'),
        grassLow: new THREE.Color('#2f8f46'),
        grassHigh: new THREE.Color('#1d6131'),
        rock: new THREE.Color('#5c6f68'),
        waterShallow: '#1bb3cc',
        waterDeep: '#095175',
        fog: '#8fd1ba',
        skyTop: '#2886a3',
        skyHorizon: '#9be0ca',
      };
    case 'sunken_vault':
      return {
        sand: new THREE.Color('#2d3345'),
        grassLow: new THREE.Color('#343c52'),
        grassHigh: new THREE.Color('#222736'),
        rock: new THREE.Color('#1a1e2b'),
        waterShallow: '#144d63',
        waterDeep: '#091f2e',
        fog: '#0d111c',
        skyTop: '#080b14',
        skyHorizon: '#141a2b',
      };
    default:
      return {
        sand: new THREE.Color('#edd08b'),
        grassLow: new THREE.Color('#56a135'),
        grassHigh: new THREE.Color('#387c2a'),
        rock: new THREE.Color('#747e87'),
        waterShallow: '#26b6e6',
        waterDeep: '#0a5e9c',
        fog: '#9dd6ec',
        skyTop: '#2983d1',
        skyHorizon: '#a9def4',
      };
  }
}

export function createProceduralTexture(
  kind: 'ground' | 'bark' | 'stone' | 'wood',
  maxAnisotropy = 8
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  if (kind === 'ground') {
    ctx.fillStyle = '#d4d4d4';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 3200; i++) {
      const x = (Math.sin(i * 12.9898) * 43758.5453) % 1;
      const y = (Math.sin(i * 78.233) * 19341.123) % 1;
      const px = Math.abs(x) * size;
      const py = Math.abs(y) * size;
      const shade = i % 3 === 0 ? 228 : i % 3 === 1 ? 196 : 210;
      ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
      ctx.fillRect(px, py, 3, 3);
    }
  } else if (kind === 'bark') {
    ctx.fillStyle = '#6d4021';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 42; i++) {
      const x = (i / 42) * size;
      ctx.fillStyle = i % 2 === 0 ? '#4e2c15' : '#85512c';
      ctx.fillRect(x, 0, 4, size);
    }
    for (let i = 0; i < 240; i++) {
      const px = ((i * 73) % size);
      const py = ((i * 137) % size);
      ctx.fillStyle = 'rgba(28, 14, 4, 0.35)';
      ctx.fillRect(px, py, 3, 18);
    }
  } else if (kind === 'stone') {
    ctx.fillStyle = '#8b949e';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 900; i++) {
      const px = (i * 97) % size;
      const py = (i * 53) % size;
      const w = 6 + (i % 10);
      const h = 5 + ((i * 3) % 8);
      const v = 108 + (i % 55);
      ctx.fillStyle = `rgb(${v},${v + 4},${v + 9})`;
      ctx.fillRect(px, py, w, h);
    }
  } else {
    ctx.fillStyle = '#a86734';
    ctx.fillRect(0, 0, size, size);
    for (let p = 0; p < 8; p++) {
      const y = (p / 8) * size;
      ctx.fillStyle = p % 2 === 0 ? '#9c5d2d' : '#b8743d';
      ctx.fillRect(0, y, size, size / 8 - 2);
      ctx.fillStyle = '#4f2a0e';
      ctx.fillRect(0, y + size / 8 - 2, size, 2);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  if (kind === 'ground') {
    tex.repeat.set(38, 28);
  } else if (kind === 'wood') {
    tex.repeat.set(2, 2);
  }
  return tex;
}

export function getRegionCenterThree(region: RegionId): THREE.Vector3 {
  const e = getRegionEllipse(region);
  return new THREE.Vector3(toThreeX(e.cx), 0, toThreeZ(e.cy));
}
