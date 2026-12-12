import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RotateCw, WifiOff } from 'lucide-react';
import { CameraBasis, GameCanvas3D } from './components/GameCanvas3D';
import { HUD } from './components/HUD';
import {
  MainMenuScreen,
  SplashScreen,
  StoryIntroScreen,
  TutorialScreen,
} from './components/MetaScreens';
import {
  CraftingModal,
  DefeatRecoveryScreen,
  FarmingModal,
  InventoryModal,
  MapModal,
  MilestoneToast,
  MissionsModal,
  PauseSettingsModal,
  ShelterRestModal,
  SkillsModal,
  VoyageModal,
} from './components/Modals';
import {
  ITEMS,
  RECIPES,
  REGION_META,
  STRUCTURES,
  WAYSTONES,
  createNewGameState,
  getRegionBounds,
  resolveGraphicsQuality,
} from './data/gameData';
import { useOnlineStatus } from './hooks/usePWAInstall';
import {
  FloatingText,
  GameSettings,
  GameState,
  IslandEvent,
  ItemId,
  MilestoneBanner,
  OverlayId,
  Particle,
  Projectile,
  RegionId,
  ScreenId,
  ShockwaveRing,
  SkillLevels,
  StructureType,
  WeatherType,
  WorldEnemy,
} from './types/game';
import { soundEngine } from './utils/audio';
import {
  buildDiscoveryMilestone,
  canPlaceStructure,
  checkPlayerCollision,
  evaluateAchievements,
  findNearestInteraction,
  getDiscoveredZoneAt,
  getEffectiveDarkness,
  getNearbyLavaVent,
  grantXp,
  isBeachAt,
  isInSwampPool,
  isSwimmingAt,
  isWaterAt,
} from './utils/gameSimulation';
import {
  hasLocalSave,
  loadGameState,
  loadSettings,
  saveGameState,
  saveSettings,
} from './utils/storage';

export default function App() {
  const isOnline = useOnlineStatus();
  const [screen, setScreen] = useState<ScreenId>('splash');
  const [overlay, setOverlay] = useState<OverlayId>(null);
  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [gameState, setGameState] = useState<GameState>(() => loadGameState() || createNewGameState());
  const [saveExists, setSaveExists] = useState<boolean>(() => hasLocalSave());
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  const [buildModeStructure, setBuildModeStructure] = useState<StructureType | null>(null);
  const [buildPreviewPos, setBuildPreviewPos] = useState({ x: 1890, y: 1370 });
  const [sprintToggled, setSprintToggled] = useState(false);

  const [milestone, setMilestone] = useState<MilestoneBanner | null>(null);
  const [autosaveNotice, setAutosaveNotice] = useState<string | null>(null);
  const [lostSummary, setLostSummary] = useState<string>('');

  const [particles, setParticles] = useState<Particle[]>([]);
  const [floatingTexts, setFloatingTexts] = useState<FloatingText[]>([]);
  const [shockwaves, setShockwaves] = useState<ShockwaveRing[]>([]);
  const [projectiles, setProjectiles] = useState<Projectile[]>([]);
  const [shakeIntensity, setShakeIntensity] = useState<number>(0);
  const [comboState, setComboState] = useState<{ count: number; timer: number }>({ count: 0, timer: 0 });
  const [powerCooldown, setPowerCooldown] = useState<number>(0);
  const [activeEvent, setActiveEvent] = useState<IslandEvent | null>(null);

  // Portrait helper banner (dismissible)
  const [isPortraitMobile, setIsPortraitMobile] = useState(false);
  const [dismissPortraitTip, setDismissPortraitTip] = useState(false);

  const resolvedQuality = useMemo(
    () => resolveGraphicsQuality(settings.graphicsQuality),
    [settings.graphicsQuality]
  );

  // Input & simulation refs
  const joystickRef = useRef({ x: 0, y: 0 });
  const keysRef = useRef<Record<string, boolean>>({});
  const sprintToggleRef = useRef(false);
  sprintToggleRef.current = sprintToggled;
  const stateRef = useRef(gameState);
  stateRef.current = gameState;
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const comboRef = useRef(comboState);
  comboRef.current = comboState;
  const powerCooldownRef = useRef(powerCooldown);
  powerCooldownRef.current = powerCooldown;
  const activeEventRef = useRef<IslandEvent | null>(activeEvent);
  activeEventRef.current = activeEvent;
  const projectilesRef = useRef<Projectile[]>(projectiles);
  projectilesRef.current = projectiles;
  const cameraYawRef = useRef<number>(0);
  const cameraPitchRef = useRef<number>(-0.1);
  const cameraBasisRef = useRef<CameraBasis>({
    forwardX: 0,
    forwardY: -1,
    rightX: 1,
    rightY: 0,
  });
  const towerCooldownRef = useRef<Record<string, number>>({});
  const nextEventInRef = useRef<number>(28);
  const lastNoiseRef = useRef<{ x: number; y: number; radius: number; time: number } | null>(null);
  const lastHorrorCueRef = useRef({ heartbeat: 0, ambientCue: 0, lavaTick: 0, footstep: 0, swimSplash: 0 });
  const vaultEntryRegionRef = useRef<RegionId>('main');
  const lastDodgeAtRef = useRef<number>(0);

  // Sync audio volumes
  useEffect(() => {
    soundEngine.setVolumes(settings.musicVolume, settings.sfxVolume);
  }, [settings.musicVolume, settings.sfxVolume]);

  // Check mobile portrait orientation for preview-only helper
  useEffect(() => {
    const checkOrient = () => {
      setIsPortraitMobile(window.innerHeight > window.innerWidth && window.innerWidth < 680);
    };
    checkOrient();
    window.addEventListener('resize', checkOrient);
    return () => window.removeEventListener('resize', checkOrient);
  }, []);

  const triggerShake = useCallback((amount: number) => {
    if (settingsRef.current.screenShake === false) return;
    setShakeIntensity((prev) => Math.min(16, Math.max(prev, amount)));
  }, []);

  const spawnShockwave = useCallback((x: number, y: number, color = '#F5B82E', maxRadius = 110) => {
    const ring: ShockwaveRing = {
      id: `sw_${Date.now()}_${Math.random()}`,
      x,
      y,
      radius: 14,
      maxRadius,
      color,
      life: 1,
    };
    setShockwaves((prev) => [...prev.slice(-10), ring]);
  }, []);

  const spawnBurst = useCallback(
    (x: number, y: number, color: string, count = 8) => {
      const cap =
        resolvedQuality === 'low'
          ? 25
          : resolvedQuality === 'medium'
          ? 45
          : resolvedQuality === 'high'
          ? 75
          : 110;
      const actualCount = resolvedQuality === 'low' ? Math.max(3, Math.ceil(count * 0.5)) : count;
      const burst: Particle[] = Array.from({ length: actualCount }, () => {
        const ang = Math.random() * Math.PI * 2;
        const spd = 40 + Math.random() * 90;
        return {
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          color,
          size: 2.5 + Math.random() * 2.5,
          life: 0.55 + Math.random() * 0.25,
        };
      });
      setParticles((prev) => [...prev.slice(-cap), ...burst]);
    },
    [resolvedQuality]
  );

  const spawnFloat = useCallback(
    (x: number, y: number, text: string, color = '#FFFFFF', important = false) => {
      if (settingsRef.current.showFloatingNumbers === false && !important) return;
      const ft: FloatingText = {
        id: `${Date.now()}_${Math.random()}`,
        x,
        y: y - 24,
        text,
        color,
        life: 1.0,
      };
      setFloatingTexts((prev) => [...prev.slice(-16), ft]);
    },
    []
  );

  const persistSave = useCallback((nextState: GameState, silent = false) => {
    const stamped = saveGameState(nextState);
    setGameState(stamped);
    setSaveExists(true);
    setHasUnsavedChanges(false);
    if (!silent) {
      setAutosaveNotice('Saved locally');
      window.setTimeout(() => setAutosaveNotice(null), 2200);
    }
    return stamped;
  }, []);

  const applyAchievementsCheck = useCallback((candidate: GameState): GameState => {
    const achRes = evaluateAchievements(candidate);
    if (achRes.newlyUnlocked) {
      soundEngine.play('achievement');
      setMilestone({
        title: `Achievement: ${achRes.newlyUnlocked.title}`,
        subtitle: `${achRes.newlyUnlocked.description} (+${achRes.newlyUnlocked.xpReward} XP)`,
        kind: 'achievement',
      });
    }
    return achRes.state;
  }, []);

  // Dodge / Jump Roll Handler
  const handleJump = useCallback(() => {
    soundEngine.unlockAndStartAmbient();
    const gs = stateRef.current;
    if ((gs.player.jumpCooldown || 0) > 0 || gs.meters.energy < 8) return;
    soundEngine.play('dodge');
    lastDodgeAtRef.current = performance.now();
    spawnBurst(gs.player.x, gs.player.y + 8, gs.player.isSwimming ? '#80DEEA' : '#D7CCC8', 7);
    setGameState((prev) => ({
      ...prev,
      meters: { ...prev.meters, energy: Math.max(0, prev.meters.energy - 8) },
      player: {
        ...prev.player,
        jumpTimer: 0.42,
        jumpCooldown: 1.05,
      },
    }));
  }, [spawnBurst]);

  const actionHandlersRef = useRef<{
    interact: () => void;
    attack: () => void;
    powerStrike: () => void;
    jump: () => void;
    selectHotbar: (idx: number) => void;
    quickConsume: () => void;
    openOverlay: (next: OverlayId) => void;
  }>({
    interact: () => {},
    attack: () => {},
    powerStrike: () => {},
    jump: () => {},
    selectHotbar: () => {},
    quickConsume: () => {},
    openOverlay: () => {},
  });

  // Keyboard movement + action shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const targetEl = e.target as HTMLElement | null;
      if (targetEl && (targetEl.tagName === 'INPUT' || targetEl.tagName === 'TEXTAREA' || targetEl.tagName === 'SELECT')) {
        return;
      }
      const lower = e.key.toLowerCase();
      keysRef.current[lower] = true;
      if (screen !== 'gameplay') return;
      if (e.key === 'Escape') {
        if (buildModeStructure) {
          setBuildModeStructure(null);
        } else if (overlay) {
          setOverlay(null);
        } else {
          setOverlay('pause_settings');
        }
        return;
      }
      // Toggle common panels with single-letter hotkeys
      const toggleMap: Record<string, OverlayId> = {
        i: 'inventory',
        c: 'crafting',
        m: 'map',
        j: 'missions',
      };
      if (toggleMap[lower]) {
        if (overlay === toggleMap[lower]) {
          setOverlay(null);
        } else if (!overlay && !buildModeStructure) {
          actionHandlersRef.current.openOverlay(toggleMap[lower]);
        }
        return;
      }
      if (!overlay && !buildModeStructure) {
        if (e.key >= '1' && e.key <= '6') {
          actionHandlersRef.current.selectHotbar(Number(e.key) - 1);
        } else if (lower === 'e') {
          actionHandlersRef.current.interact();
        } else if (lower === 'q') {
          actionHandlersRef.current.jump();
        } else if (lower === 'r') {
          actionHandlersRef.current.powerStrike();
        } else if (lower === 'b') {
          actionHandlersRef.current.openOverlay('building');
        } else if (lower === 'f') {
          actionHandlersRef.current.quickConsume();
        } else if (lower === 'v') {
          setSettings((prev) => {
            const cur = prev.cameraMode || 'third_person';
            const nextMode =
              cur === 'third_person'
                ? ('first_person' as const)
                : cur === 'first_person'
                ? ('isometric' as const)
                : ('third_person' as const);
            const next = {
              ...prev,
              cameraMode: nextMode,
            };
            saveSettings(next);
            return next;
          });
        } else if (e.key === '[') {
          cameraYawRef.current += Math.PI / 8;
        } else if (e.key === ']') {
          cameraYawRef.current -= Math.PI / 8;
        } else if (e.key === ' ') {
          e.preventDefault();
          actionHandlersRef.current.attack();
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.key.toLowerCase()] = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [screen, overlay, buildModeStructure]);

  // Periodic local autosave during gameplay
  useEffect(() => {
    if (screen !== 'gameplay') return;
    const id = window.setInterval(() => {
      const stamped = saveGameState(stateRef.current);
      setGameState(stamped);
      setSaveExists(true);
      setHasUnsavedChanges(false);
      setAutosaveNotice('Autosaved locally');
      window.setTimeout(() => setAutosaveNotice(null), 2000);
    }, 25000);
    return () => window.clearInterval(id);
  }, [screen]);

  // Core 60fps simulation loop
  useEffect(() => {
    if (screen !== 'gameplay' || overlay !== null) return;

    let animId = 0;
    let last = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const nowSec = now / 1000;

      // Update transient particles, floating texts, shockwaves, camera shake & cooldowns
      setParticles((prev) =>
        prev
          .map((p) => ({ ...p, x: p.x + p.vx * dt, y: p.y + p.vy * dt, life: p.life - dt * 1.4 }))
          .filter((p) => p.life > 0)
      );
      setFloatingTexts((prev) =>
        prev
          .map((f) => ({ ...f, y: f.y - 26 * dt, life: f.life - dt * 0.9 }))
          .filter((f) => f.life > 0)
      );
      setShockwaves((prev) =>
        prev
          .map((ring) => ({
            ...ring,
            radius: ring.radius + (ring.maxRadius - ring.radius) * Math.min(1, dt * 8.5),
            life: ring.life - dt * 2.1,
          }))
          .filter((ring) => ring.life > 0)
      );
      setShakeIntensity((prev) => (prev > 0.05 ? Math.max(0, prev - dt * 24) : 0));
      setPowerCooldown((prev) => (prev > 0 ? Math.max(0, prev - dt) : 0));
      setComboState((prev) => {
        if (prev.count <= 0) return prev;
        const nextTimer = prev.timer - dt;
        return nextTimer <= 0 ? { count: 0, timer: 0 } : { ...prev, timer: nextTimer };
      });

      // Live Archipelago Events (Meteor Cache, Supply Crate, Reef Frenzy & Stormfang Warband Raid)
      const nowMs = Date.now();
      if (activeEventRef.current && nowMs > activeEventRef.current.expiresAt) {
        setActiveEvent(null);
      }
      nextEventInRef.current -= dt;
      let spawnedEventNode: {
        kind: 'meteor' | 'crate' | 'frenzy';
        x: number;
        y: number;
        region: RegionId;
      } | null = null;
      let spawnedRaidEnemies: WorldEnemy[] | null = null;
      if (!activeEventRef.current && nextEventInRef.current <= 0) {
        const raidMode = settingsRef.current.raidIntensity || 'fierce';
        nextEventInRef.current =
          raidMode === 'relentless'
            ? 30 + Math.random() * 14
            : raidMode === 'fierce'
            ? 48 + Math.random() * 18
            : 68 + Math.random() * 24;
        const gs = stateRef.current;
        const reg = gs.activeRegion || 'main';
        const regBounds = getRegionBounds(reg);
        const raidChance = raidMode === 'relentless' ? 0.52 : raidMode === 'fierce' ? 0.38 : 0.24;
        const roll = Math.random();

        if (reg !== 'sunken_vault' && roll < raidChance) {
          let evX = gs.player.x + 240;
          let evY = gs.player.y - 120;
          for (let attempt = 0; attempt < 18; attempt++) {
            const ang = Math.random() * Math.PI * 2;
            const dist = 250 + Math.random() * 110;
            const cx = Math.max(220, Math.min(regBounds.width - 220, gs.player.x + Math.cos(ang) * dist));
            const cy = Math.max(220, Math.min(regBounds.height - 220, gs.player.y + Math.sin(ang) * dist));
            if (!isWaterAt(cx, cy, reg) && !checkPlayerCollision(cx, cy, gs, 20, false)) {
              evX = Math.round(cx);
              evY = Math.round(cy);
              break;
            }
          }
          const diffScale =
            settingsRef.current.difficulty === 'nightmare'
              ? 1.45
              : settingsRef.current.difficulty === 'hard'
              ? 1.2
              : 1.0;
          spawnedRaidEnemies = [
            {
              id: `raid_en_${nowMs}_1`,
              species: 'bandit_scout',
              name: 'Stormfang Raider',
              region: reg,
              x: evX - 24,
              y: evY,
              homeX: evX,
              homeY: evY,
              hp: Math.round(92 * diffScale),
              maxHp: Math.round(92 * diffScale),
              damage: Math.round(16 * diffScale),
              speed: 132,
              aggro: true,
              attackCooldown: 0.4,
              hitFlash: 0,
              respawnTimer: 0,
              aiState: 'chase',
              alertTimer: 22,
            },
            {
              id: `raid_en_${nowMs}_2`,
              species: 'bandit_brute',
              name: 'Citadel Enforcer',
              region: reg,
              x: evX + 26,
              y: evY + 18,
              homeX: evX,
              homeY: evY,
              hp: Math.round(150 * diffScale),
              maxHp: Math.round(150 * diffScale),
              damage: Math.round(23 * diffScale),
              speed: 98,
              aggro: true,
              attackCooldown: 0.5,
              hitFlash: 0,
              respawnTimer: 0,
              aiState: 'chase',
              alertTimer: 22,
            },
          ];
          const ev: IslandEvent = {
            id: `ev_${nowMs}`,
            title: 'Stormfang Warband Raid!',
            subtitle: 'Armed Stormfang raiders spotted nearby! Defeat them for Obsidian & Stew.',
            kind: 'raid',
            x: evX,
            y: evY,
            expiresAt: nowMs + 55000,
          };
          setActiveEvent(ev);
          soundEngine.play('horn');
          spawnShockwave(evX, evY, '#FF5252', 165);
          spawnBurst(evX, evY, '#FF5252', 18);
          triggerShake(6.5);
        } else if (reg === 'main' && roll < raidChance + 0.24) {
          const ev: IslandEvent = {
            id: `ev_${nowMs}`,
            title: 'Golden Reef Frenzy!',
            subtitle: '2x Reef Fish & bonus Jade Shards at shoreline fishing spots (45s).',
            kind: 'frenzy',
            x: 2710,
            y: 1790,
            expiresAt: nowMs + 45000,
          };
          setActiveEvent(ev);
          soundEngine.play('milestone');
          spawnShockwave(gs.player.x, gs.player.y, '#4DD0E1', 120);
        } else {
          let evX = gs.player.x + 210;
          let evY = gs.player.y - 120;
          for (let attempt = 0; attempt < 16; attempt++) {
            const ang = Math.random() * Math.PI * 2;
            const dist = 210 + Math.random() * 140;
            const cx = Math.max(220, Math.min(regBounds.width - 220, gs.player.x + Math.cos(ang) * dist));
            const cy = Math.max(220, Math.min(regBounds.height - 220, gs.player.y + Math.sin(ang) * dist));
            if (!isWaterAt(cx, cy, reg) && !checkPlayerCollision(cx, cy, gs, 20, false)) {
              evX = Math.round(cx);
              evY = Math.round(cy);
              break;
            }
          }
          const kind = Math.random() < 0.55 ? 'meteor' : 'crate';
          spawnedEventNode = { kind, x: evX, y: evY, region: reg };
          const ev: IslandEvent = {
            id: `ev_${nowMs}`,
            title: kind === 'meteor' ? 'Starfall Meteor Landed!' : 'Drifting Supply Crate!',
            subtitle:
              kind === 'meteor'
                ? 'Glowing meteor cache spotted nearby with Obsidian & Metal Ore.'
                : 'Claim the washed-ashore supply crate nearby before tide pulls it out!',
            kind,
            x: evX,
            y: evY,
            expiresAt: nowMs + 60000,
          };
          setActiveEvent(ev);
          soundEngine.play('milestone');
          spawnShockwave(evX, evY, kind === 'meteor' ? '#F5B82E' : '#88D982', 145);
          spawnBurst(evX, evY, kind === 'meteor' ? '#F5B82E' : '#88D982', 18);
          triggerShake(5.5);
        }
      }

      // Automated Sentry Arrow Tower firing & 3D Projectile hit resolution (purely outside setGameState)
      const gsSnap = stateRef.current;
      const regSnap = gsSnap.activeRegion || 'main';
      const dayInfoSnap = getEffectiveDarkness(
        gsSnap.timeOfDay,
        regSnap,
        gsSnap.weather || 'clear'
      );
      const spawnedArrows: Projectile[] = [];
      if (regSnap === 'main') {
        for (const st of gsSnap.structures) {
          if (st.type !== 'arrow_tower') continue;
          const cd = Math.max(0, (towerCooldownRef.current[st.id] || 0) - dt);
          towerCooldownRef.current[st.id] = cd;
          if (cd <= 0) {
            const targetEn = gsSnap.enemies.find(
              (en) =>
                (en.region || 'main') === 'main' &&
                en.hp > 0 &&
                en.respawnTimer <= 0 &&
                (!en.nightOnly || dayInfoSnap.isNight) &&
                Math.hypot(en.x - st.x, en.y - st.y) <= 340
            );
            if (targetEn) {
              towerCooldownRef.current[st.id] = 1.65;
              const d = Math.max(1, Math.hypot(targetEn.x - st.x, targetEn.y - st.y));
              spawnedArrows.push({
                id: `arr_${now}_${st.id}`,
                x: st.x,
                y: st.y,
                vx: ((targetEn.x - st.x) / d) * 520,
                vy: ((targetEn.y - st.y) / d) * 520,
                damage: 24,
                fromPlayer: true,
                color: '#f5b82e',
                life: 0.95,
                kind: 'arrow',
              });
              soundEngine.play('bow');
            }
          }
        }
      }

      const movedProjectiles = [...projectilesRef.current, ...spawnedArrows]
        .map((p) => ({
          ...p,
          x: p.x + p.vx * dt,
          y: p.y + p.vy * dt,
          life: p.life - dt,
        }))
        .filter((p) => p.life > 0);

      const hitProjIds = new Set<string>();
      const enemyDamageById = new Map<string, number>();
      if (movedProjectiles.length > 0) {
        for (const en of gsSnap.enemies) {
          if ((en.region || 'main') !== regSnap || en.hp <= 0 || en.respawnTimer > 0) continue;
          if (en.nightOnly && !dayInfoSnap.isNight) continue;
          for (const p of movedProjectiles) {
            if (!p.fromPlayer || hitProjIds.has(p.id)) continue;
            if (Math.hypot(p.x - en.x, p.y - en.y) <= 28) {
              hitProjIds.add(p.id);
              enemyDamageById.set(en.id, (enemyDamageById.get(en.id) || 0) + p.damage);
              spawnBurst(en.x, en.y, p.color, 8);
              spawnFloat(en.x, en.y, `-${p.damage}`, '#fde047');
            }
          }
        }
      }
      const remainingProjectiles = movedProjectiles.filter((p) => !hitProjIds.has(p.id));
      if (
        remainingProjectiles.length !== projectilesRef.current.length ||
        remainingProjectiles.length > 0 ||
        spawnedArrows.length > 0
      ) {
        setProjectiles(remainingProjectiles);
      }

      setGameState((prev) => {
        const region = prev.activeRegion || 'main';
        const bounds = getRegionBounds(region);
        const diffVal = settingsRef.current.difficulty;
        const diffMult =
          diffVal === 'easy'
            ? 0.65
            : diffVal === 'hard'
            ? 1.45
            : diffVal === 'nightmare'
            ? 1.85
            : 1.0;

        // Movement input (joystick + keyboard) aligned with live 3D camera yaw
        const rawMx =
          joystickRef.current.x +
          (keysRef.current['d'] || keysRef.current['arrowright'] ? 1 : 0) -
          (keysRef.current['a'] || keysRef.current['arrowleft'] ? 1 : 0);
        const rawMy =
          joystickRef.current.y +
          (keysRef.current['s'] || keysRef.current['arrowdown'] ? 1 : 0) -
          (keysRef.current['w'] || keysRef.current['arrowup'] ? 1 : 0);
        const basis = cameraBasisRef.current;
        const mx = rawMx * basis.rightX + -rawMy * basis.forwardX;
        const my = rawMx * basis.rightY + -rawMy * basis.forwardY;

        const mag = Math.hypot(mx, my);
        let px = prev.player.x;
        let py = prev.player.y;
        let facingX = prev.player.facingX;
        let facingY = prev.player.facingY;
        let walkPhase = prev.player.walkPhase;
        const jumpTimer = Math.max(0, (prev.player.jumpTimer || 0) - dt);
        const jumpCooldown = Math.max(0, (prev.player.jumpCooldown || 0) - dt);
        const inBog = isInSwampPool(px, py, prev);
        const swimmingNow = isSwimmingAt(px, py, prev);
        const wantsSprint = !!(
          keysRef.current['shift'] ||
          sprintToggleRef.current ||
          settingsRef.current.autoSprint
        );
        const isSprinting = wantsSprint && !inBog && !swimmingNow && prev.meters.energy > 6 && mag > 0.2;

        if (mag > 0.12 || jumpTimer > 0.12) {
          const nx = mag > 0.12 ? mx / Math.max(1, mag) : facingX;
          const ny = mag > 0.12 ? my / Math.max(1, mag) : facingY;
          const baseSpd = inBog ? 105 : swimmingNow ? 128 : isSprinting ? 252 : 178;
          const speed = jumpTimer > 0.12 ? 290 : baseSpd * Math.min(1, Math.max(0.45, mag));
          const candX = Math.max(90, Math.min(bounds.width - 90, px + nx * speed * dt));
          const candY = Math.max(90, Math.min(bounds.height - 90, py + ny * speed * dt));
          if (!checkPlayerCollision(candX, py, prev)) px = candX;
          if (!checkPlayerCollision(px, candY, prev)) py = candY;
          if (mag > 0.12) {
            facingX = nx;
            facingY = ny;
          }
          walkPhase += dt * (inBog ? 7 : isSprinting ? 15 : swimmingNow ? 8.5 : 11);

          // Terrain-aware footsteps & water ripples
          if (jumpTimer <= 0.05) {
            if (swimmingNow) {
              if (nowSec - lastHorrorCueRef.current.swimSplash > 0.42) {
                lastHorrorCueRef.current.swimSplash = nowSec;
                soundEngine.playFootstep('water');
              }
            } else {
              const stepInterval = isSprinting ? 0.24 : 0.35;
              if (nowSec - lastHorrorCueRef.current.footstep > stepInterval) {
                lastHorrorCueRef.current.footstep = nowSec;
                const surf =
                  region === 'sunken_vault' || region === 'ashpeak_isle'
                    ? 'stone'
                    : isBeachAt(px, py, region)
                    ? 'sand'
                    : 'grass';
                soundEngine.playFootstep(surf);
              }
            }
          }
        }

        if (settingsRef.current.cameraMode === 'first_person') {
          facingX = basis.forwardX;
          facingY = basis.forwardY;
        }

        // Zone discovery
        const zone = getDiscoveredZoneAt(px, py, region);
        let discoveredZones = prev.discoveredZones;
        if (zone && !discoveredZones.includes(zone)) {
          discoveredZones = [...discoveredZones, zone];
        }

        // Day/night advance (~140s full day)
        let timeOfDay = prev.timeOfDay + dt / 140;
        let day = prev.day;
        if (timeOfDay >= 1) {
          timeOfDay -= 1;
          day += 1;
        }

        // Dynamic Weather cycle (6 rich weather types)
        let weather: WeatherType = prev.weather || 'clear';
        let weatherTimer = (prev.weatherTimer ?? 48) - dt;
        if (weatherTimer <= 0) {
          weatherTimer = 42 + Math.random() * 35;
          if (region === 'sunken_vault') {
            weather = 'clear';
          } else if (region === 'ashpeak_isle') {
            const roll = Math.random();
            weather = roll < 0.5 ? 'ashfall' : roll < 0.78 ? 'storm' : roll < 0.9 ? 'cloudy' : 'clear';
          } else if (region === 'shadow_hollow' || region === 'mist_reef') {
            const roll = Math.random();
            weather = roll < 0.45 ? 'mist' : roll < 0.7 ? 'rain' : roll < 0.88 ? 'storm' : 'clear';
          } else if (region === 'emerald_jungle') {
            const roll = Math.random();
            weather = roll < 0.45 ? 'clear' : roll < 0.72 ? 'rain' : roll < 0.88 ? 'cloudy' : 'storm';
          } else {
            const roll = Math.random();
            weather =
              roll < 0.38
                ? 'clear'
                : roll < 0.56
                ? 'cloudy'
                : roll < 0.74
                ? 'rain'
                : roll < 0.88
                ? 'mist'
                : 'storm';
          }
          if (weather === 'storm') {
            soundEngine.play('thunder');
            triggerShake(5.5);
          }
        }

        const dayInfo = getEffectiveDarkness(timeOfDay, region, weather);

        // Environmental ambient loop sync
        if (region === 'sunken_vault') {
          soundEngine.setEnvironmentLoop('underground');
        } else if (weather === 'storm') {
          soundEngine.setEnvironmentLoop('storm');
        } else if (weather === 'rain') {
          soundEngine.setEnvironmentLoop('rain');
        } else if (isBeachAt(px, py, region) || swimmingNow) {
          soundEngine.setEnvironmentLoop('shore');
        } else {
          soundEngine.setEnvironmentLoop('forest');
        }

        // Survival meters + Armor weather protection
        const equippedArmorDef = prev.player.equippedArmor ? ITEMS[prev.player.equippedArmor] : null;
        const weatherProtected = !!equippedArmorDef?.weatherProtect;
        let hunger = Math.max(0, prev.meters.hunger - (isSprinting ? 0.46 : 0.35) * diffMult * dt);
        let thirst = Math.max(0, prev.meters.thirst - (weather === 'ashfall' ? 0.56 : 0.46) * diffMult * dt);
        let energy = prev.meters.energy;
        let health = prev.meters.health;

        const nearWarmth =
          (region === 'main' &&
            prev.structures.some(
              (s) =>
                (s.type === 'campfire' || s.type === 'house' || s.type === 'torch_post') &&
                Math.hypot(s.x - px, s.y - py) < 115
            )) ||
          prev.nodes.some(
            (n) => (n.region || 'main') === region && n.type === 'lantern_shrine' && Math.hypot(n.x - px, n.y - py) < 115
          );
        const stormChill = weather === 'storm' && !nearWarmth && !weatherProtected ? 0.45 * diffMult : 0;

        if (nearWarmth) {
          energy = Math.min(100, energy + 2.4 * dt);
          if ((prev.tensionLevel || 0) < 0.35 && hunger > 15 && thirst > 15) {
            health = Math.min(100, health + 0.55 * dt);
          }
        } else if (isSprinting) {
          energy = Math.max(0, energy - 3.6 * dt);
        } else if (swimmingNow) {
          energy = Math.max(0, energy - 0.85 * diffMult * dt);
        } else if (mag > 0.2) {
          energy = Math.max(0, energy - (0.28 * diffMult + stormChill) * dt);
        } else {
          energy = Math.min(100, energy + Math.max(0.1, 0.65 - stormChill * 0.5) * dt);
        }

        if (hunger <= 0 || thirst <= 0) {
          health = Math.max(0, health - 2.2 * diffMult * dt);
        } else if (hunger > 65 && thirst > 65 && energy > 25) {
          health = Math.min(100, health + 0.5 * dt);
        }

        let hurtFlash = Math.max(0, prev.player.hurtFlash - dt * 3);
        if (getNearbyLavaVent(px, py, prev) && nowSec - lastHorrorCueRef.current.lavaTick > 1.2) {
          lastHorrorCueRef.current.lavaTick = nowSec;
          health = Math.max(0, health - (weatherProtected ? 4 : 7));
          hurtFlash = 1;
          soundEngine.play('hit');
          triggerShake(4.5);
        }

        // Rain hydrates crops naturally!
        const rainBoost = weather === 'rain' || weather === 'storm' ? 1.5 : 1;

        // Crop plot growth & node respawn
        const plots = prev.plots.map((pl) => {
          if (pl.state === 'needs_water' && (weather === 'rain' || weather === 'storm')) {
            return { ...pl, state: 'growing' as const, progress: Math.max(12, pl.progress) };
          }
          if (pl.state !== 'growing') return pl;
          const nextProg = pl.progress + dt * 4.5 * rainBoost;
          if (nextProg >= 100) {
            return { ...pl, state: 'ready' as const, progress: 100 };
          }
          return { ...pl, progress: nextProg };
        });

        let nodes = prev.nodes.map((n) => {
          const shake = Math.max(0, n.hitShake - dt * 5);
          if (n.hp <= 0 && n.respawnTimer > 0) {
            const rt = n.respawnTimer - dt;
            if (rt <= 0) {
              return { ...n, hp: n.maxHp, respawnTimer: 0, hitShake: 0 };
            }
            return { ...n, respawnTimer: rt, hitShake: shake };
          }
          return shake !== n.hitShake ? { ...n, hitShake: shake } : n;
        });
        if (spawnedEventNode && (spawnedEventNode.kind === 'meteor' || spawnedEventNode.kind === 'crate')) {
          const eventId = `event_node_${nowMs}`;
          if (!nodes.some((n) => n.id === eventId)) {
            nodes = [
              ...nodes.filter((n) => !n.id.startsWith('event_node_') || n.hp > 0),
              {
                id: eventId,
                type: spawnedEventNode.kind === 'meteor' ? ('ancient_chest' as const) : ('supply_crate' as const),
                region: spawnedEventNode.region,
                x: spawnedEventNode.x,
                y: spawnedEventNode.y,
                radius: 22,
                hp: 100,
                maxHp: 100,
                respawnTimer: 0,
                label: spawnedEventNode.kind === 'meteor' ? 'Starfall Meteor Cache' : 'Washed-Ashore Crate',
                hitShake: 0,
              },
            ];
          }
        }

        // Animal gentle roaming & produce
        const animals = prev.animals.map((a) => {
          let produceTimer = a.produceTimer;
          let produceReady = a.produceReady;
          if (a.tamed && !produceReady) {
            produceTimer -= dt;
            if (produceTimer <= 0) {
              produceReady = true;
              produceTimer = 28;
            }
          }

          if ((a.region || 'main') !== region) {
            return produceTimer !== a.produceTimer || produceReady !== a.produceReady
              ? { ...a, produceTimer, produceReady }
              : a;
          }

          let moveTimer = a.moveTimer - dt;
          let vx = a.vx;
          let vy = a.vy;
          if (moveTimer <= 0) {
            moveTimer = 1.6 + Math.random() * 2.4;
            if (Math.random() < 0.45) {
              vx = 0;
              vy = 0;
            } else {
              const ang = Math.random() * Math.PI * 2;
              vx = Math.cos(ang) * 28;
              vy = Math.sin(ang) * 28;
            }
          }
          const anchorX = a.tamed ? 1960 : a.x;
          const anchorY = a.tamed ? 1440 : a.y;
          let nx = a.x + vx * dt;
          let ny = a.y + vy * dt;
          if (a.tamed && Math.hypot(nx - anchorX, ny - anchorY) > 155) {
            nx = a.x;
            ny = a.y;
            vx = -vx;
            vy = -vy;
          }
          if (checkPlayerCollision(nx, ny, prev, 12, false)) {
            nx = a.x;
            ny = a.y;
            vx = 0;
            vy = 0;
          }
          return { ...a, x: nx, y: ny, vx, vy, moveTimer, produceTimer, produceReady };
        });

        // Multi-State Intelligent Bandit & Enemy AI (patrol -> investigate -> chase -> windup strike + squad calls)
        const armorMitigation = equippedArmorDef ? 1 - (equippedArmorDef.defenseBonus || 0) : 1;
        const progMult = 1 + Math.min(0.4, (day - 1) * 0.04 + (prev.player.level - 1) * 0.03);
        const recentNoise =
          lastNoiseRef.current && nowSec - lastNoiseRef.current.time < 2.6 ? lastNoiseRef.current : null;

        const chaserPositions = prev.enemies
          .filter(
            (e) =>
              (e.region || 'main') === region &&
              e.hp > 0 &&
              e.respawnTimer <= 0 &&
              (e.aggro || e.aiState === 'chase' || e.aiState === 'windup')
          )
          .map((e) => ({ x: e.x, y: e.y }));

        let closestThreatDist = Infinity;

        const enemySourceList = spawnedRaidEnemies
          ? [
              ...prev.enemies.filter((e) => !e.id.startsWith('raid_en_') || e.hp > 0),
              ...spawnedRaidEnemies,
            ]
          : prev.enemies.filter((e) => !e.id.startsWith('raid_en_') || e.hp > 0);

        const enemies = enemySourceList.map((en) => {
          if (en.hp <= 0 || en.respawnTimer > 0) {
            const rt = en.respawnTimer - dt;
            if (rt <= 0) {
              return {
                ...en,
                x: en.homeX,
                y: en.homeY,
                hp: en.maxHp,
                respawnTimer: 0,
                aggro: false,
                windupTimer: 0,
                aiState: en.patrolPoints ? ('patrol' as const) : ('guard' as const),
              };
            }
            return { ...en, respawnTimer: rt };
          }
          if ((en.region || 'main') !== region) {
            return en.aggro ? { ...en, aggro: false, windupTimer: 0, aiState: 'guard' as const } : en;
          }
          if (en.nightOnly && !dayInfo.isNight) {
            return { ...en, aggro: false, windupTimer: 0, aiState: 'guard' as const };
          }

          const distToPlayer = Math.hypot(px - en.x, py - en.y);
          if (distToPlayer > 950 && !en.id.startsWith('raid_en_')) {
            return en.aggro ? { ...en, aggro: false, windupTimer: 0, aiState: 'patrol' as const } : en;
          }

          const isBandit = en.species.startsWith('bandit');
          const baseDetect =
            en.id.startsWith('raid_en_')
              ? 460
              : en.species === 'bandit_scout' || en.species === 'jungle_panther'
              ? 245
              : isBandit
              ? 215
              : 190;
          const detectRange = baseDetect * (dayInfo.isNight ? 1.3 : 1.0);
          const squadAlerted =
            isBandit && chaserPositions.some((c) => Math.hypot(c.x - en.x, c.y - en.y) < 255);

          let aiState = en.aiState || (en.patrolPoints?.length ? 'patrol' : 'guard');
          let targetX = en.targetX;
          let targetY = en.targetY;
          let alertTimer = Math.max(0, (en.alertTimer ?? 0) - dt);
          let patrolIndex = en.patrolIndex ?? 0;
          let windupTimer = en.windupTimer || 0;

          if (aiState !== 'windup') {
            const directSpot = distToPlayer < detectRange && distToPlayer > 10;
            if (directSpot || squadAlerted) {
              if (aiState !== 'chase' && !en.aggro) {
                soundEngine.play(
                  isBandit ? 'horn' : en.species === 'wolf' || en.species === 'jungle_panther' ? 'howl' : 'whisper'
                );
              }
              aiState = 'chase';
              alertTimer = en.id.startsWith('raid_en_') ? 18 : 4.5;
            } else if (aiState === 'chase' && distToPlayer > detectRange * 1.65 && alertTimer <= 0) {
              aiState = en.patrolPoints?.length ? 'patrol' : 'return';
            } else if (
              aiState !== 'chase' &&
              recentNoise &&
              Math.hypot(recentNoise.x - en.x, recentNoise.y - en.y) <= recentNoise.radius
            ) {
              aiState = 'investigate';
              targetX = recentNoise.x;
              targetY = recentNoise.y;
              alertTimer = 5.0;
            } else if (aiState === 'investigate' && alertTimer <= 0) {
              aiState = en.patrolPoints?.length ? 'patrol' : 'return';
            }
          }

          const aggro = aiState === 'chase' || aiState === 'windup';
          if (aggro || aiState === 'investigate') {
            closestThreatDist = Math.min(closestThreatDist, distToPlayer);
          }

          let ex = en.x;
          let ey = en.y;
          let cooldown = Math.max(0, en.attackCooldown - dt);
          const hitFlash = Math.max(0, en.hitFlash - dt * 5);

          if (aiState === 'windup') {
            windupTimer -= dt;
            if (windupTimer <= 0) {
              windupTimer = 0;
              aiState = 'chase';
              const isWarlord = en.id === 'stormfang_warlord_boss';
              cooldown = isWarlord ? 0.95 : en.species === 'stone_golem' ? 1.5 : 1.15;
              const hitRange = isWarlord ? 72 : en.species === 'stone_golem' ? 54 : 44;
              // Dodge invulnerability during jump arc!
              if (distToPlayer <= hitRange && jumpTimer <= 0.1) {
                const dmg = Math.round(en.damage * diffMult * progMult * armorMitigation);
                health = Math.max(0, health - dmg);
                hurtFlash = 1;
                soundEngine.play('hit');
                triggerShake(Math.min(12, (isWarlord ? 6 : 3.5) + dmg * 0.2));
              }
            }
          } else if (aiState === 'chase' && distToPlayer > 8) {
            const spd = en.speed * (dayInfo.isNight ? 1.14 : 1.0);
            const ux = (px - en.x) / distToPlayer;
            const uy = (py - en.y) / distToPlayer;
            const candEx = ex + ux * spd * dt;
            const candEy = ey + uy * spd * dt;
            if (!checkPlayerCollision(candEx, ey, prev, 14, false)) ex = candEx;
            if (!checkPlayerCollision(ex, candEy, prev, 14, false)) ey = candEy;

            if (distToPlayer < 40 && cooldown <= 0) {
              aiState = 'windup';
              windupTimer = en.species === 'stone_golem' || en.species === 'bandit_brute' ? 0.52 : 0.34;
            }
          } else if (aiState === 'investigate' && targetX !== undefined && targetY !== undefined) {
            const dNoise = Math.hypot(targetX - ex, targetY - ey);
            if (dNoise > 18) {
              const spd = en.speed * 0.72;
              const candEx = ex + ((targetX - ex) / dNoise) * spd * dt;
              const candEy = ey + ((targetY - ey) / dNoise) * spd * dt;
              if (!checkPlayerCollision(candEx, ey, prev, 14, false)) ex = candEx;
              if (!checkPlayerCollision(ex, candEy, prev, 14, false)) ey = candEy;
            }
          } else if (aiState === 'patrol' && en.patrolPoints && en.patrolPoints.length > 0) {
            const wp = en.patrolPoints[patrolIndex % en.patrolPoints.length];
            const dWp = Math.hypot(wp[0] - ex, wp[1] - ey);
            if (dWp < 18) {
              patrolIndex = (patrolIndex + 1) % en.patrolPoints.length;
            } else {
              const spd = en.speed * 0.52;
              const candEx = ex + ((wp[0] - ex) / dWp) * spd * dt;
              const candEy = ey + ((wp[1] - ey) / dWp) * spd * dt;
              if (!checkPlayerCollision(candEx, ey, prev, 14, false)) ex = candEx;
              if (!checkPlayerCollision(ex, candEy, prev, 14, false)) ey = candEy;
            }
          } else if (Math.hypot(en.homeX - ex, en.homeY - ey) > 16) {
            const dh = Math.hypot(en.homeX - ex, en.homeY - ey);
            ex += ((en.homeX - ex) / dh) * 45 * dt;
            ey += ((en.homeY - ey) / dh) * 45 * dt;
          }

          return {
            ...en,
            x: ex,
            y: ey,
            aggro,
            attackCooldown: cooldown,
            windupTimer,
            hitFlash,
            aiState,
            patrolIndex,
            targetX,
            targetY,
            alertTimer,
          };
        });

        let projDefeatedCount = 0;
        let projXpBonus = 0;
        const projLoot: Partial<Record<ItemId, number>> = {};
        const enemiesAfterProj =
          enemyDamageById.size === 0
            ? enemies
            : enemies.map((en) => {
                const dmg = enemyDamageById.get(en.id);
                if (!dmg || en.hp <= 0) return en;
                const nextHp = en.hp - dmg;
                if (nextHp <= 0) {
                  projDefeatedCount += 1;
                  const isWarlord = en.id === 'stormfang_warlord_boss';
                  projXpBonus += isWarlord ? 95 : en.isLeader ? 55 : 22;
                  projLoot.plants = (projLoot.plants || 0) + 1;
                  if (en.species.startsWith('bandit') || en.species === 'goblin') {
                    projLoot.metal = (projLoot.metal || 0) + 1;
                  }
                  if (en.id.startsWith('raid_en_')) {
                    projLoot.obsidian = (projLoot.obsidian || 0) + 1;
                    projLoot.stew = (projLoot.stew || 0) + 1;
                  }
                  if (en.isLeader) {
                    projLoot.jade_shard = (projLoot.jade_shard || 0) + (isWarlord ? 2 : 1);
                    projLoot.obsidian = (projLoot.obsidian || 0) + (isWarlord ? 3 : 2);
                    if (isWarlord) projLoot.stew = (projLoot.stew || 0) + 2;
                  }
                  return {
                    ...en,
                    hp: 0,
                    respawnTimer: en.id.startsWith('raid_en_') ? 99999 : 75,
                    aggro: false,
                    windupTimer: 0,
                    aiState: 'guard' as const,
                    hitFlash: 1,
                  };
                }
                return {
                  ...en,
                  hp: nextHp,
                  aggro: true,
                  aiState: 'chase' as const,
                  alertTimer: 6,
                  hitFlash: 1,
                };
              });

        // Atmospheric horror mood, tension & ambient cues
        const threatTension =
          closestThreatDist < 360 ? Math.max(0, 1 - closestThreatDist / 360) : 0;
        const nightTension = dayInfo.isNight ? 0.22 : 0;
        const tensionLevel = Math.min(1, Math.max(threatTension, nightTension));

        soundEngine.setAmbientMood(
          region === 'sunken_vault'
            ? 'underground'
            : dayInfo.isNight || tensionLevel > 0.35 || region === 'shadow_hollow'
            ? 'tense'
            : 'calm'
        );

        if ((tensionLevel > 0.55 || health < 30) && nowSec - lastHorrorCueRef.current.heartbeat > 2.4) {
          lastHorrorCueRef.current.heartbeat = nowSec;
          soundEngine.play('heartbeat');
        }
        if (
          (dayInfo.isNight || region === 'shadow_hollow' || region === 'sunken_vault') &&
          nowSec - lastHorrorCueRef.current.ambientCue > 22
        ) {
          lastHorrorCueRef.current.ambientCue = nowSec;
          soundEngine.play(region === 'sunken_vault' ? 'whisper' : Math.random() < 0.5 ? 'howl' : 'whisper');
        }

        const swingTimer = Math.max(0, prev.player.swingTimer - dt * 3.5);
        const scoutTimer = Math.max(0, (prev.scoutTimer || 0) - dt);

        const projInv = { ...prev.inventory };
        (Object.keys(projLoot) as ItemId[]).forEach((itemId) => {
          projInv[itemId] = (projInv[itemId] || 0) + (projLoot[itemId] || 0);
        });

        let nextCandidate: GameState = {
          ...prev,
          day,
          timeOfDay,
          weather,
          weatherTimer,
          tensionLevel,
          scoutTimer,
          discoveredZones,
          inventory: projInv,
          meters: { health, hunger, thirst, energy },
          player: {
            ...prev.player,
            x: px,
            y: py,
            facingX,
            facingY,
            walkPhase,
            swingTimer,
            hurtFlash,
            jumpTimer,
            jumpCooldown,
            isSprinting,
            isSwimming: swimmingNow,
          },
          plots,
          nodes,
          animals,
          enemies: enemiesAfterProj,
          stats: {
            ...prev.stats,
            enemiesDefeated: prev.stats.enemiesDefeated + projDefeatedCount,
          },
        };
        if (projXpBonus > 0) {
          nextCandidate = grantXp(nextCandidate, projXpBonus).state;
        }

        return nextCandidate;
      });

      animId = requestAnimationFrame(step);
    };

    animId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(animId);
  }, [screen, overlay, settings.difficulty]);

  // Evaluate achievements smoothly whenever key progression counters change
  useEffect(() => {
    if (screen !== 'gameplay') return;
    const achRes = evaluateAchievements(gameState);
    if (achRes.newlyUnlocked) {
      soundEngine.play('achievement');
      setMilestone({
        title: `Achievement: ${achRes.newlyUnlocked.title}`,
        subtitle: `${achRes.newlyUnlocked.description} (+${achRes.newlyUnlocked.xpReward} XP)`,
        kind: 'achievement',
      });
      setGameState(achRes.state);
    }
  }, [
    screen,
    gameState.discoveredZones.length,
    gameState.discoveredWaystones?.length,
    gameState.clues,
    gameState.structures.length,
    gameState.stats.cropsHarvested,
    gameState.stats.fishCaught,
    gameState.stats.animalsTamed,
    gameState.stats.enemiesDefeated,
  ]);

  // Check defeat condition (Storage Barn lowers resource loss from 30% to 10%)
  useEffect(() => {
    if (screen === 'gameplay' && gameState.meters.health <= 0) {
      const hasStorage = gameState.structures.some((s) => s.type === 'storage');
      const lossRatio = hasStorage ? 0.1 : 0.3;
      const inv = { ...gameState.inventory };
      const lostLines: string[] = [];
      (['wood', 'stone', 'metal', 'berries'] as ItemId[]).forEach((id) => {
        const have = inv[id] || 0;
        const drop = Math.floor(have * lossRatio);
        if (drop > 0) {
          inv[id] = have - drop;
          lostLines.push(`${drop} ${ITEMS[id].name}`);
        }
      });
      setLostSummary(
        lostLines.length > 0
          ? hasStorage
            ? `Storage Barn protected most supplies (10% dropped): ${lostLines.join(', ')}.`
            : `Dropped ${lostLines.join(', ')} while retreating to base.`
          : 'You kept your gear intact while retreating to shelter.'
      );
      setGameState((prev) => ({ ...prev, inventory: inv }));
      setOverlay(null);
      setBuildModeStructure(null);
      setScreen('defeat_recovery');
    }
  }, [screen, gameState.meters.health, gameState.inventory, gameState.structures]);

  const nearestTarget = useMemo(() => findNearestInteraction(gameState), [gameState]);

  // Handle Context-Sensitive Interact
  const handleInteract = useCallback(() => {
    soundEngine.unlockAndStartAmbient();
    const gs = stateRef.current;
    const target = findNearestInteraction(gs);
    if (!target) {
      soundEngine.play('tap');
      return;
    }
    setHasUnsavedChanges(true);

    if (target.kind === 'node') {
      if (target.id === 'stream_water') {
        soundEngine.play('drink');
        spawnBurst(target.x, target.y, '#64B5F6', 10);
        spawnFloat(gs.player.x, gs.player.y, '+35 Thirst', '#64B5F6');
        setGameState((prev) => ({
          ...prev,
          meters: { ...prev.meters, thirst: Math.min(100, prev.meters.thirst + 35) },
        }));
        return;
      }

      const node = gs.nodes.find((n) => n.id === target.id);
      if (!node) return;

      if (node.type === 'fresh_pond' || node.type === 'waterfall') {
        soundEngine.play('drink');
        spawnBurst(node.x, node.y, '#64B5F6', 12);
        const thirstGain = node.type === 'waterfall' ? 45 : 40;
        const energyGain = node.type === 'waterfall' ? 15 : 0;
        spawnFloat(
          gs.player.x,
          gs.player.y,
          energyGain > 0 ? `+${thirstGain} Thirst · +${energyGain} Energy` : `+${thirstGain} Thirst`,
          '#64B5F6'
        );
        setGameState((prev) => ({
          ...prev,
          meters: {
            ...prev.meters,
            thirst: Math.min(100, prev.meters.thirst + thirstGain),
            energy: Math.min(100, prev.meters.energy + energyGain),
          },
        }));
        return;
      }

      if (node.type === 'fishing_spot') {
        const isFrenzy =
          activeEventRef.current?.kind === 'frenzy' && Date.now() < activeEventRef.current.expiresAt;
        const fishCount = isFrenzy ? 2 : 1;
        const bonusShard = isFrenzy && Math.random() < 0.45 ? 1 : 0;
        soundEngine.play('fish');
        spawnBurst(node.x, node.y, isFrenzy ? '#F5B82E' : '#29B6F6', isFrenzy ? 16 : 12);
        if (isFrenzy) spawnShockwave(node.x, node.y, '#4DD0E1', 90);
        spawnFloat(
          node.x,
          node.y,
          bonusShard > 0
            ? `+${fishCount} Reef Fish · +1 Jade Shard!`
            : isFrenzy
            ? `+${fishCount} Reef Fish (Golden Frenzy!)`
            : '+1 Reef Fish',
          isFrenzy ? '#F5B82E' : '#4DD0E1'
        );
        setGameState((prev) => {
          const inv = {
            ...prev.inventory,
            tropical_fish: (prev.inventory.tropical_fish || 0) + fishCount,
            ...(bonusShard > 0 ? { jade_shard: (prev.inventory.jade_shard || 0) + bonusShard } : {}),
          };
          const res = grantXp(
            {
              ...prev,
              inventory: inv,
              meters: { ...prev.meters, energy: Math.max(0, prev.meters.energy - 3) },
              stats: { ...prev.stats, fishCaught: (prev.stats.fishCaught || 0) + fishCount },
            },
            isFrenzy ? 28 : 18
          );
          if (res.leveledUpTo) {
            setMilestone({
              title: `Level ${res.leveledUpTo} Reached!`,
              subtitle: 'You earned +1 Skill Point. Tap your portrait to upgrade skills.',
              kind: 'level',
            });
          }
          return applyAchievementsCheck(res.state);
        });
        return;
      }

      if (node.type === 'waystone') {
        const discovered = gs.discoveredWaystones || [];
        if (!discovered.includes(node.id)) {
          soundEngine.play('waystone');
          spawnBurst(node.x, node.y, '#38BDF8', 16);
          setGameState((prev) => {
            const nextWaystones = [...(prev.discoveredWaystones || []), node.id];
            const res = grantXp(
              {
                ...prev,
                discoveredWaystones: nextWaystones,
                stats: {
                  ...prev.stats,
                  waystonesActivated: (prev.stats.waystonesActivated || 0) + 1,
                },
              },
              45
            );
            return persistSave(applyAchievementsCheck(res.state), true);
          });
          setMilestone({
            title: `${node.label || 'Ancient Waystone'} Attuned!`,
            subtitle: 'Fast travel unlocked! Open the Map or touch any Waystone to teleport.',
            kind: 'waystone',
          });
        } else {
          soundEngine.play('tap');
          setOverlay('map');
        }
        return;
      }

      if (node.type === 'treasure_buried') {
        soundEngine.play('milestone');
        spawnBurst(node.x, node.y, '#10B981', 15);
        spawnFloat(node.x, node.y, '+1 Jade Shard · +2 Metal Ore · +Seed', '#6EE7B7');
        setGameState((prev) => {
          const inv = {
            ...prev.inventory,
            jade_shard: (prev.inventory.jade_shard || 0) + 1,
            metal: (prev.inventory.metal || 0) + 2,
            carrot_seed: (prev.inventory.carrot_seed || 0) + 1,
          };
          const nodes = prev.nodes.map((n) =>
            n.id === node.id ? { ...n, hp: 0, respawnTimer: 180 } : n
          );
          const res = grantXp(
            {
              ...prev,
              inventory: inv,
              nodes,
              stats: { ...prev.stats, chestsLooted: (prev.stats.chestsLooted || 0) + 1 },
            },
            32
          );
          return applyAchievementsCheck(res.state);
        });
        return;
      }

      if (node.type === 'tide_pool') {
        soundEngine.play('drink');
        spawnBurst(node.x, node.y, '#4DD0E1', 10);
        spawnFloat(gs.player.x, gs.player.y, '+18 Thirst · +1 Herbs', '#4DD0E1');
        setGameState((prev) => {
          const inv = { ...prev.inventory, plants: (prev.inventory.plants || 0) + 1 };
          const nodes = prev.nodes.map((n) =>
            n.id === node.id ? { ...n, hp: 0, respawnTimer: 45, hitShake: 1 } : n
          );
          const res = grantXp(
            {
              ...prev,
              inventory: inv,
              nodes,
              meters: { ...prev.meters, thirst: Math.min(100, prev.meters.thirst + 18) },
            },
            8
          );
          return res.state;
        });
        return;
      }

      if (node.type === 'supply_crate') {
        soundEngine.play('pickup');
        spawnBurst(node.x, node.y, '#F5B82E', 14);
        spawnShockwave(node.x, node.y, '#88D982', 95);
        spawnFloat(node.x, node.y, '+3 Wood · +2 Ore · +2 Berries · +Seed', '#F5B82E');
        if (node.id.startsWith('event_node_') && activeEventRef.current?.kind === 'crate') {
          setActiveEvent(null);
        }
        setGameState((prev) => {
          const inv = {
            ...prev.inventory,
            wood: (prev.inventory.wood || 0) + 3,
            metal: (prev.inventory.metal || 0) + 2,
            berries: (prev.inventory.berries || 0) + 2,
            carrot_seed: (prev.inventory.carrot_seed || 0) + 1,
          };
          const nodes = prev.nodes.map((n) =>
            n.id === node.id ? { ...n, hp: 0, respawnTimer: 0 } : n
          );
          const res = grantXp({ ...prev, inventory: inv, nodes }, 20);
          if (res.leveledUpTo) {
            setMilestone({
              title: `Level ${res.leveledUpTo} Reached!`,
              subtitle: 'You earned +1 Skill Point. Tap your portrait to upgrade skills.',
              kind: 'level',
            });
          }
          return res.state;
        });
        return;
      }

      if (node.type === 'cavern_entrance') {
        const currentReg = gs.activeRegion || 'main';
        vaultEntryRegionRef.current = currentReg;
        soundEngine.play('whisper');
        setGameState((prev) => {
          const zones = !prev.discoveredZones.includes('Sunken Vault Caverns')
            ? [...prev.discoveredZones, 'Sunken Vault Caverns']
            : prev.discoveredZones;
          const res = grantXp(
            {
              ...prev,
              activeRegion: 'sunken_vault',
              sunkenVaultUnlocked: true,
              discoveredZones: zones,
              player: { ...prev.player, x: 450, y: 720, facingX: 1, facingY: 0 },
            },
            prev.sunkenVaultUnlocked ? 5 : 40
          );
          return persistSave(applyAchievementsCheck(res.state), true);
        });
        spawnFloat(450, 720, 'Entered Sunken Vault', '#4DD0E1');
        return;
      }

      if (node.type === 'cavern_exit') {
        const exitReg = vaultEntryRegionRef.current === 'ashpeak_isle' ? 'ashpeak_isle' : 'main';
        const rx = exitReg === 'ashpeak_isle' ? 1465 : 1845;
        const ry = exitReg === 'ashpeak_isle' ? 920 : 845;
        soundEngine.play('pickup');
        setGameState((prev) =>
          persistSave(
            {
              ...prev,
              activeRegion: exitReg,
              player: { ...prev.player, x: rx, y: ry, facingX: 0, facingY: 1 },
            },
            true
          )
        );
        spawnFloat(rx, ry, 'Returned to Surface', '#F5B82E');
        return;
      }

      if (node.type === 'lantern_shrine') {
        soundEngine.play('eat');
        spawnBurst(node.x, node.y, '#FFB300', 12);
        spawnFloat(node.x, node.y, '+24 Energy · +12 HP · Warmth', '#FFE082');
        setGameState((prev) => ({
          ...prev,
          tensionLevel: 0,
          meters: {
            ...prev.meters,
            energy: Math.min(100, prev.meters.energy + 24),
            health: Math.min(100, prev.meters.health + 12),
          },
        }));
        return;
      }

      if (node.type === 'ancient_chest') {
        soundEngine.play('milestone');
        spawnBurst(node.x, node.y, '#F5B82E', 16);
        spawnShockwave(node.x, node.y, '#F5B82E', 110);
        const isMeteor = node.id.startsWith('event_node_');
        if (isMeteor && activeEventRef.current?.kind === 'meteor') {
          setActiveEvent(null);
        }
        spawnFloat(
          node.x,
          node.y,
          isMeteor ? '+2 Obsidian · +3 Ore · +1 Jade Shard!' : '+2 Obsidian · +3 Metal · +Bandage',
          '#F5B82E'
        );
        setGameState((prev) => {
          const inv = {
            ...prev.inventory,
            obsidian: (prev.inventory.obsidian || 0) + 2,
            metal: (prev.inventory.metal || 0) + 3,
            bandage: (prev.inventory.bandage || 0) + 1,
            ...(isMeteor ? { jade_shard: (prev.inventory.jade_shard || 0) + 1 } : {}),
          };
          const nodes = prev.nodes.map((n) =>
            n.id === node.id ? { ...n, hp: 0, respawnTimer: isMeteor ? 0 : 160 } : n
          );
          const res = grantXp(
            {
              ...prev,
              inventory: inv,
              nodes,
              stats: { ...prev.stats, chestsLooted: (prev.stats.chestsLooted || 0) + 1 },
            },
            isMeteor ? 50 : 35
          );
          return applyAchievementsCheck(res.state);
        });
        return;
      }

      if (node.type === 'abandoned_camp') {
        soundEngine.play('pickup');
        spawnBurst(node.x, node.y, '#BC8F5F', 10);
        spawnFloat(node.x, node.y, '+3 Wood · +2 Herbs · +Bandage', '#FFE082');
        setGameState((prev) => {
          const inv = {
            ...prev.inventory,
            wood: (prev.inventory.wood || 0) + 3,
            plants: (prev.inventory.plants || 0) + 2,
            bandage: (prev.inventory.bandage || 0) + 1,
          };
          const nodes = prev.nodes.map((n) =>
            n.id === node.id ? { ...n, hp: 0, respawnTimer: 120 } : n
          );
          const res = grantXp({ ...prev, inventory: inv, nodes }, 24);
          return res.state;
        });
        return;
      }

      if (node.type === 'swamp_pool') {
        soundEngine.play('drink');
        spawnBurst(node.x, node.y, '#81C784', 8);
        spawnFloat(node.x, node.y, '+2 Wild Herbs · +12 Energy', '#81C784');
        setGameState((prev) => {
          const inv = { ...prev.inventory, plants: (prev.inventory.plants || 0) + 2 };
          const nodes = prev.nodes.map((n) =>
            n.id === node.id ? { ...n, hp: 0, respawnTimer: 60 } : n
          );
          const res = grantXp(
            {
              ...prev,
              inventory: inv,
              nodes,
              meters: { ...prev.meters, energy: Math.min(100, prev.meters.energy + 12) },
            },
            10
          );
          return res.state;
        });
        return;
      }

      if (node.type === 'lava_vent') {
        soundEngine.play('mine');
        spawnBurst(node.x, node.y, '#FF7043', 12);
        spawnFloat(node.x, node.y, '+1 Obsidian · +1 Metal Ore', '#FF8A65');
        setGameState((prev) => {
          const inv = {
            ...prev.inventory,
            obsidian: (prev.inventory.obsidian || 0) + 1,
            metal: (prev.inventory.metal || 0) + 1,
          };
          const nodes = prev.nodes.map((n) =>
            n.id === node.id ? { ...n, hp: 0, respawnTimer: 75 } : n
          );
          const res = grantXp({ ...prev, inventory: inv, nodes }, 20);
          return res.state;
        });
        return;
      }

      if (node.type === 'shore_dock') {
        if ((gs.inventory.boat_kit || 0) > 0 && !gs.boatBuilt) {
          soundEngine.play('milestone');
          setGameState((prev) => {
            const inv = { ...prev.inventory, boat_kit: Math.max(0, (prev.inventory.boat_kit || 0) - 1) };
            const res = grantXp(
              {
                ...prev,
                inventory: inv,
                boatBuilt: true,
                mistReefUnlocked: true,
                shadowHollowUnlocked: true,
                ashpeakUnlocked: true,
                emeraldJungleUnlocked: true,
              },
              80
            );
            return persistSave(applyAchievementsCheck(res.state), true);
          });
          setMilestone({
            title: 'Archipelago Voyages Unlocked!',
            subtitle: 'Mist Reef, Shadow Hollow, Ashpeak Isle, and Emerald Canopy are charted.',
            kind: 'island',
          });
        }
        setOverlay('voyage');
        return;
      }

      if (node.type === 'mist_obelisk') {
        const clueObj = gs.clues.find((c) => c.id === node.clueId);
        if (clueObj && !clueObj.discovered) {
          soundEngine.play('milestone');
          spawnBurst(node.x, node.y, '#4DD0E1', 16);
          setGameState((prev) => {
            const clues = prev.clues.map((c) => (c.id === node.clueId ? { ...c, discovered: true } : c));
            const res = grantXp({ ...prev, clues }, 60);
            return applyAchievementsCheck(res.state);
          });
          setMilestone(buildDiscoveryMilestone(clueObj.title));
        } else {
          soundEngine.play('tap');
          spawnFloat(node.x, node.y - 16, 'Obelisk Inscribed', '#4DD0E1');
        }
        return;
      }

      if (node.type === 'ruin_relic') {
        soundEngine.play('milestone');
        spawnBurst(node.x, node.y, '#F5B82E', 14);
        if (node.clueId) {
          const clueObj = gs.clues.find((c) => c.id === node.clueId);
          setGameState((prev) => {
            const clues = prev.clues.map((c) => (c.id === node.clueId ? { ...c, discovered: true } : c));
            const nodes = prev.nodes.map((n) => (n.id === node.id ? { ...n, hp: 0, respawnTimer: 0 } : n));
            const res = grantXp({ ...prev, clues, nodes }, 40);
            return applyAchievementsCheck(res.state);
          });
          if (clueObj) setMilestone(buildDiscoveryMilestone(clueObj.title));
        } else if (node.bookId) {
          const bookObj = gs.books.find((b) => b.id === node.bookId);
          setGameState((prev) => {
            const books = prev.books.map((b) => (b.id === node.bookId ? { ...b, discovered: true } : b));
            const nodes = prev.nodes.map((n) => (n.id === node.id ? { ...n, hp: 0, respawnTimer: 0 } : n));
            const nextSkills = bookObj
              ? { ...prev.skills, [bookObj.skillKey]: Math.min(5, prev.skills[bookObj.skillKey] + 1) }
              : prev.skills;
            const res = grantXp({ ...prev, books, nodes, skills: nextSkills }, 45);
            return res.state;
          });
          if (bookObj) {
            setMilestone({
              title: `Found: ${bookObj.title}`,
              subtitle: bookObj.bonusText,
              kind: 'book',
            });
          }
        }
        return;
      }

      // Resource node gathering
      const tool = ITEMS[gs.player.equippedTool];
      const gatherBonus = 1 + (gs.skills.gathering - 1) * 0.25;
      const isTree =
        node.type === 'oak_tree' ||
        node.type === 'pine_tree' ||
        node.type === 'palm_tree' ||
        node.type === 'driftwood';
      const isRock =
        node.type === 'stone_rock' ||
        node.type === 'metal_vein' ||
        node.type === 'reef_crystal' ||
        node.type === 'obsidian_vein';
      const power = isTree
        ? (tool.toolPower?.chop || 14) * gatherBonus
        : isRock
        ? (tool.toolPower?.mine || 10) * gatherBonus
        : 20;

      if (isTree || isRock) {
        lastNoiseRef.current = { x: node.x, y: node.y, radius: 310, time: performance.now() / 1000 };
      }

      soundEngine.play(isTree ? 'chop' : isRock ? 'mine' : 'pickup');
      spawnBurst(
        node.x,
        node.y,
        node.type === 'obsidian_vein'
          ? '#7C4DFF'
          : node.type === 'reef_crystal'
          ? '#4DD0E1'
          : isTree
          ? '#A05A2C'
          : isRock
          ? '#B0BEC5'
          : '#66BB6A',
        7
      );

      const newHp = node.hp - power;
      const felled = newHp <= 0;
      let yieldId: ItemId = 'wood';
      let yieldQty = isTree ? (felled ? 4 : 1) : isRock ? (felled ? 3 : 1) : 2;
      let bonusId: ItemId | null = null;
      let bonusQty = 0;

      if (node.type === 'palm_tree') {
        yieldId = 'wood';
        yieldQty = felled ? 3 : 1;
        if (felled) {
          bonusId = 'coconut';
          bonusQty = 2;
        }
      }
      if (node.type === 'driftwood') {
        yieldId = 'wood';
        yieldQty = felled ? 3 : 1;
        if (felled) {
          bonusId = 'plants';
          bonusQty = 1;
        }
      }
      if (node.type === 'stone_rock') yieldId = 'stone';
      if (node.type === 'metal_vein') yieldId = 'metal';
      if (node.type === 'obsidian_vein') {
        yieldId = 'obsidian';
        yieldQty = felled ? 2 : 1;
        if (felled) {
          bonusId = 'stone';
          bonusQty = 2;
        }
      }
      if (node.type === 'reef_crystal') {
        yieldId = 'metal';
        yieldQty = felled ? 3 : 1;
        if (felled) {
          bonusId = 'jade_shard';
          bonusQty = 1;
        }
      }
      if (node.type === 'berry_bush') {
        yieldId = 'berries';
        yieldQty = 3;
      }
      if (node.type === 'herb_patch') {
        yieldId = 'plants';
        yieldQty = 2;
      }

      const floatMsg = bonusId
        ? `+${yieldQty} ${ITEMS[yieldId].name} · +${bonusQty} ${ITEMS[bonusId].name}`
        : `+${yieldQty} ${ITEMS[yieldId].name}`;
      spawnFloat(node.x, node.y, floatMsg, '#F5B82E');

      setGameState((prev) => {
        const inv = { ...prev.inventory, [yieldId]: (prev.inventory[yieldId] || 0) + yieldQty };
        if (bonusId && bonusQty > 0) {
          inv[bonusId] = (inv[bonusId] || 0) + bonusQty;
        }
        const nodes = prev.nodes.map((n) =>
          n.id === node.id
            ? {
                ...n,
                hp: Math.max(0, newHp),
                respawnTimer: felled ? (node.type === 'driftwood' ? 75 : 55) : 0,
                hitShake: 1,
              }
            : n
        );
        const xpGain =
          node.type === 'obsidian_vein' && felled
            ? 28
            : node.type === 'reef_crystal' && felled
            ? 24
            : felled
            ? 14
            : 4;
        const res = grantXp(
          {
            ...prev,
            inventory: inv,
            nodes,
            meters: { ...prev.meters, energy: Math.max(0, prev.meters.energy - 1.5) },
            player: {
              ...prev.player,
              swingTimer: 1,
              actionKind: isTree ? 'chop' : isRock ? 'mine' : 'interact',
            },
          },
          xpGain
        );
        if (res.leveledUpTo) {
          setMilestone({
            title: `Level ${res.leveledUpTo} Reached!`,
            subtitle: 'You earned +1 Skill Point. Tap your portrait to upgrade skills.',
            kind: 'level',
          });
        }
        return res.state;
      });
    } else if (target.kind === 'animal') {
      const animal = gs.animals.find((a) => a.id === target.id);
      if (!animal) return;
      if (!animal.tamed) {
        const treatId: ItemId | null =
          (gs.inventory.carrots || 0) > 0
            ? 'carrots'
            : (gs.inventory.berries || 0) > 0
            ? 'berries'
            : (gs.inventory.plants || 0) > 0
            ? 'plants'
            : null;
        if (!treatId) {
          spawnFloat(animal.x, animal.y, 'Need Berries or Herbs!', '#FFB4AB');
          return;
        }
        soundEngine.play('milestone');
        spawnBurst(animal.x, animal.y, '#FF8A80', 10);
        spawnFloat(animal.x, animal.y, 'Tamed!', '#88D982');
        setGameState((prev) => {
          const inv = { ...prev.inventory, [treatId]: prev.inventory[treatId] - 1 };
          const animals = prev.animals.map((a) =>
            a.id === animal.id
              ? { ...a, tamed: true, region: 'main' as const, x: 1960, y: 1440, happy: true, hunger: 100 }
              : a
          );
          const res = grantXp(
            {
              ...prev,
              inventory: inv,
              animals,
              stats: { ...prev.stats, animalsTamed: prev.stats.animalsTamed + 1 },
            },
            30
          );
          return applyAchievementsCheck(res.state);
        });
      } else {
        setOverlay('farming');
      }
    } else if (target.kind === 'structure') {
      const st = gs.structures.find((s) => s.id === target.id);
      if (!st) return;
      if (st.type === 'house') {
        soundEngine.play('tap');
        setOverlay('shelter');
      } else if (st.type === 'campfire' || st.type === 'torch_post') {
        soundEngine.play('eat');
        const eGain = st.type === 'campfire' ? 35 : 18;
        spawnFloat(gs.player.x, gs.player.y, `Warmed! +${eGain} Energy`, '#88D982');
        setGameState((prev) => ({
          ...prev,
          meters: {
            ...prev.meters,
            energy: Math.min(100, prev.meters.energy + eGain),
          },
        }));
      } else if (st.type === 'well') {
        soundEngine.play('drink');
        spawnBurst(st.x, st.y, '#64B5F6', 10);
        spawnFloat(gs.player.x, gs.player.y, '+45 Thirst · +15 Energy', '#64B5F6');
        setGameState((prev) => ({
          ...prev,
          meters: {
            ...prev.meters,
            thirst: Math.min(100, prev.meters.thirst + 45),
            energy: Math.min(100, prev.meters.energy + 15),
          },
        }));
      } else if (st.type === 'bridge') {
        soundEngine.play('tap');
        spawnFloat(st.x, st.y - 14, 'Sturdy Timber Deck', '#E3AA6B');
      } else if (st.type === 'workshop') {
        setOverlay('crafting');
      } else if (st.type === 'storage') {
        setOverlay('inventory');
      } else if (st.type === 'farm') {
        setOverlay('farming');
      } else if (st.type === 'watchtower') {
        soundEngine.play('milestone');
        spawnBurst(st.x, st.y, '#F5B82E', 12);
        spawnFloat(st.x, st.y - 20, 'Scouting Perimeter (30s)!', '#F5B82E');
        setGameState((prev) => ({
          ...prev,
          scoutTimer: 30,
        }));
      } else if (st.type === 'wall' || st.type === 'arrow_tower') {
        const label = st.type === 'arrow_tower' ? 'Arrow Tower' : 'Timber Wall';
        if (st.hp < st.maxHp && (gs.inventory.wood || 0) >= 2) {
          soundEngine.play('build');
          spawnFloat(st.x, st.y - 16, `${label} Repaired!`, '#88D982');
          setGameState((prev) => ({
            ...prev,
            inventory: { ...prev.inventory, wood: prev.inventory.wood - 2 },
            structures: prev.structures.map((item) =>
              item.id === st.id ? { ...item, hp: item.maxHp } : item
            ),
          }));
        } else {
          soundEngine.play('tap');
          spawnFloat(
            st.x,
            st.y - 16,
            st.type === 'arrow_tower' ? 'Sentry Tower Active' : 'Timber Wall Strong',
            '#88D982'
          );
        }
      }
    }
  }, [applyAchievementsCheck, persistSave, spawnBurst, spawnFloat]);

  // Handle Combat Attack (with Combo Streaks, Dodge-Counter & Skill-Scaled Critical Strikes + Boss Loot)
  const handleAttack = useCallback(() => {
    soundEngine.unlockAndStartAmbient();
    const gs = stateRef.current;
    const region = gs.activeRegion || 'main';
    const tool = ITEMS[gs.player.equippedTool];
    const baseDmg = tool.toolPower?.attack || 14;
    const combatMult = 1 + (gs.skills.combat - 1) * 0.25;
    const baseTotal = baseDmg * combatMult;
    const nowMs = performance.now();

    // Ranged Hunter Longbow Arrow Volley
    if (tool.toolPower?.ranged) {
      soundEngine.play('bow');
      setHasUnsavedChanges(true);
      lastNoiseRef.current = { x: gs.player.x, y: gs.player.y, radius: 280, time: nowMs / 1000 };
      const { isNight } = getEffectiveDarkness(gs.timeOfDay, region, gs.weather || 'clear');
      const camMode = settingsRef.current.cameraMode || 'third_person';
      const camFwdX = cameraBasisRef.current.forwardX;
      const camFwdY = cameraBasisRef.current.forwardY;
      let nearestEnDist = 420;
      let aimX = camMode === 'isometric' ? gs.player.facingX : camFwdX;
      let aimY = camMode === 'isometric' ? gs.player.facingY : camFwdY;
      if (settingsRef.current.crosshairAssist !== false) {
        for (const en of gs.enemies) {
          if ((en.region || 'main') !== region || en.hp <= 0 || en.respawnTimer > 0) continue;
          if (en.nightOnly && !isNight) continue;
          const d = Math.hypot(en.x - gs.player.x, en.y - gs.player.y);
          if (d < nearestEnDist && d > 4) {
            const ex = (en.x - gs.player.x) / d;
            const ey = (en.y - gs.player.y) / d;
            if (camMode !== 'isometric') {
              const coneDot = ex * camFwdX + ey * camFwdY;
              if (coneDot < 0.72) continue;
            }
            nearestEnDist = d;
            aimX = ex;
            aimY = ey;
          }
        }
      }
      const critChance = 0.16 + (gs.skills.combat - 1) * 0.05;
      const isCrit = Math.random() < critChance;
      const arrowDmg = Math.round(baseTotal * (isCrit ? 1.55 : 1));
      const arrow: Projectile = {
        id: `pl_arr_${Date.now()}_${Math.random()}`,
        x: gs.player.x + aimX * 18,
        y: gs.player.y + aimY * 18,
        vx: aimX * 560,
        vy: aimY * 560,
        damage: arrowDmg,
        fromPlayer: true,
        color: isCrit ? '#f5b82e' : '#38bdf8',
        life: 1.05,
        kind: 'arrow',
      };
      setProjectiles((prev) => [...prev.slice(-24), arrow]);
      setGameState((prev) => ({
        ...prev,
        meters: { ...prev.meters, energy: Math.max(0, prev.meters.energy - 1.5) },
        player: {
          ...prev.player,
          facingX: aimX,
          facingY: aimY,
          swingTimer: 0.75,
          actionKind: 'attack',
        },
      }));
      return;
    }

    soundEngine.play('slash');
    setHasUnsavedChanges(true);
    lastNoiseRef.current = { x: gs.player.x, y: gs.player.y, radius: 340, time: nowMs / 1000 };

    const { isNight } = getEffectiveDarkness(gs.timeOfDay, region, gs.weather || 'clear');
    const hitEnemies = gs.enemies.filter(
      (en) =>
        (en.region || 'main') === region &&
        en.hp > 0 &&
        en.respawnTimer <= 0 &&
        (!en.nightOnly || isNight) &&
        Math.hypot(en.x - gs.player.x, en.y - gs.player.y) <= 88
    );

    if (hitEnemies.length === 0) {
      setGameState((prev) => ({
        ...prev,
        player: { ...prev.player, swingTimer: 1, actionKind: 'attack' },
      }));
      return;
    }

    const nextCombo = comboRef.current.timer > 0 ? Math.min(8, comboRef.current.count + 1) : 1;
    setComboState({ count: nextCombo, timer: 4.0 });
    const comboMult = 1 + Math.max(0, nextCombo - 1) * 0.08;

    const sinceDodgeSec = (nowMs - lastDodgeAtRef.current) / 1000;
    const isCounter = sinceDodgeSec > 0 && sinceDodgeSec <= 1.25;
    if (isCounter) lastDodgeAtRef.current = 0;

    const critChance = 0.12 + (gs.skills.combat - 1) * 0.045;
    const isCrit = isCounter || Math.random() < critChance;
    const dmg = Math.round((isCrit ? baseTotal * 1.55 : baseTotal) * comboMult);

    triggerShake(isCrit ? 6.5 : 3.2);
    if (isCrit) {
      spawnShockwave(gs.player.x + gs.player.facingX * 28, gs.player.y + gs.player.facingY * 28, '#F5B82E', 92);
    }
    if (nextCombo >= 3) {
      spawnFloat(gs.player.x, gs.player.y - 26, `${nextCombo}x COMBO!`, '#F5B82E');
    }

    let defeatedCount = 0;
    let defeatedBossName: string | null = null;
    const lootDrops: Partial<Record<ItemId, number>> = {};

    const updatedEnemies = gs.enemies.map((en) => {
      if (!hitEnemies.some((h) => h.id === en.id)) return en;
      const nextHp = en.hp - dmg;
      spawnBurst(
        en.x,
        en.y,
        isCrit ? '#F5B82E' : en.species === 'stone_golem' ? '#10B981' : '#FF5252',
        isCrit ? 13 : 9
      );
      spawnFloat(
        en.x,
        en.y,
        isCounter ? `COUNTER -${dmg}!` : isCrit ? `CRIT -${dmg}!` : `-${dmg}`,
        isCrit ? '#F5B82E' : '#FFB4AB'
      );
      if (nextHp <= 0) {
        defeatedCount += 1;
        lootDrops.plants = (lootDrops.plants || 0) + 1;
        if (en.species === 'goblin' || en.species === 'shadow_beast' || en.species.startsWith('bandit')) {
          lootDrops.metal = (lootDrops.metal || 0) + 1;
        }
        if (en.species === 'stone_golem') {
          lootDrops.jade_shard = (lootDrops.jade_shard || 0) + 1;
          lootDrops.stone = (lootDrops.stone || 0) + 2;
        }
        if (en.species === 'jungle_panther') {
          lootDrops.wool = (lootDrops.wool || 0) + 1;
        }
        if (en.species === 'bandit_brute' || en.isLeader) {
          lootDrops.bandage = (lootDrops.bandage || 0) + 1;
        }
        if (en.id.startsWith('raid_en_')) {
          lootDrops.obsidian = (lootDrops.obsidian || 0) + 1;
          lootDrops.stew = (lootDrops.stew || 0) + 1;
        }
        if (en.isLeader) {
          const isWarlord = en.id === 'stormfang_warlord_boss';
          defeatedBossName = en.name;
          lootDrops.jade_shard = (lootDrops.jade_shard || 0) + (isWarlord ? 2 : 1);
          lootDrops.obsidian = (lootDrops.obsidian || 0) + (isWarlord ? 3 : 2);
          lootDrops.stew = (lootDrops.stew || 0) + (isWarlord ? 2 : 1);
          spawnBurst(en.x, en.y, '#F5B82E', isWarlord ? 28 : 22);
          spawnShockwave(en.x, en.y, isWarlord ? '#EF4444' : '#F5B82E', isWarlord ? 185 : 150);
          triggerShake(isWarlord ? 13 : 11);
          spawnFloat(
            en.x,
            en.y - 26,
            isWarlord ? 'WARLORD VANQUISHED! +3 Obsidian' : 'Boss Treasure Dropped!',
            '#F5B82E',
            true
          );
        }
        if (en.species === 'bandit' || en.species === 'bandit_scout') {
          lootDrops.berries = (lootDrops.berries || 0) + 1;
        }
        return {
          ...en,
          hp: 0,
          respawnTimer: en.id.startsWith('raid_en_') ? 99999 : 75,
          aggro: false,
          windupTimer: 0,
          aiState: 'guard' as const,
          hitFlash: 1,
        };
      }
      // Knockback & aggro alert
      const d = Math.max(1, Math.hypot(en.x - gs.player.x, en.y - gs.player.y));
      return {
        ...en,
        hp: nextHp,
        x: en.x + ((en.x - gs.player.x) / d) * 20,
        y: en.y + ((en.y - gs.player.y) / d) * 20,
        aggro: true,
        windupTimer: 0,
        aiState: 'chase' as const,
        alertTimer: 6,
        hitFlash: 1,
      };
    });

    if (defeatedBossName) {
      soundEngine.play('milestone');
    }

    setGameState((prev) => {
      const inv = { ...prev.inventory };
      (Object.keys(lootDrops) as ItemId[]).forEach((id) => {
        inv[id] = (inv[id] || 0) + (lootDrops[id] || 0);
      });
      const res = grantXp(
        {
          ...prev,
          inventory: inv,
          enemies: updatedEnemies,
          stats: { ...prev.stats, enemiesDefeated: prev.stats.enemiesDefeated + defeatedCount },
          meters: { ...prev.meters, energy: Math.max(0, prev.meters.energy - 2) },
          player: { ...prev.player, swingTimer: 1, actionKind: 'attack' },
        },
        defeatedCount * 24 + (defeatedBossName ? 35 : 5)
      );
      if (res.leveledUpTo) {
        setMilestone({
          title: `Level ${res.leveledUpTo} Reached!`,
          subtitle: 'You earned +1 Skill Point from combat experience.',
          kind: 'level',
        });
      }
      return applyAchievementsCheck(res.state);
    });
  }, [applyAchievementsCheck, spawnBurst, spawnFloat, spawnShockwave, triggerShake]);

  // Whirlwind 360° Power Strike (R key or Spin HUD button)
  const handlePowerStrike = useCallback(() => {
    soundEngine.unlockAndStartAmbient();
    const gs = stateRef.current;
    if (powerCooldownRef.current > 0) return;
    if (gs.meters.energy < 18) {
      spawnFloat(gs.player.x, gs.player.y, 'Need 18 Energy!', '#FFB4AB');
      soundEngine.play('tap');
      return;
    }

    const region = gs.activeRegion || 'main';
    setPowerCooldown(5.0);
    setHasUnsavedChanges(true);
    soundEngine.play('slash');
    triggerShake(9.5);
    spawnShockwave(gs.player.x, gs.player.y, '#F5B82E', 142);
    spawnShockwave(gs.player.x, gs.player.y, '#FF5252', 95);
    spawnBurst(gs.player.x, gs.player.y, '#F5B82E', 20);
    lastNoiseRef.current = { x: gs.player.x, y: gs.player.y, radius: 420, time: performance.now() / 1000 };

    const tool = ITEMS[gs.player.equippedTool];
    const baseDmg = tool.toolPower?.attack || 14;
    const combatMult = 1 + (gs.skills.combat - 1) * 0.25;
    const nextCombo = comboRef.current.timer > 0 ? Math.min(8, comboRef.current.count + 2) : 2;
    setComboState({ count: nextCombo, timer: 4.5 });
    const dmg = Math.round(baseDmg * combatMult * 1.85 * (1 + (nextCombo - 1) * 0.08));

    const { isNight } = getEffectiveDarkness(gs.timeOfDay, region, gs.weather || 'clear');
    const hitEnemies = gs.enemies.filter(
      (en) =>
        (en.region || 'main') === region &&
        en.hp > 0 &&
        en.respawnTimer <= 0 &&
        (!en.nightOnly || isNight) &&
        Math.hypot(en.x - gs.player.x, en.y - gs.player.y) <= 135
    );

    let defeatedCount = 0;
    let defeatedBossName: string | null = null;
    const lootDrops: Partial<Record<ItemId, number>> = {};

    const updatedEnemies = gs.enemies.map((en) => {
      if (!hitEnemies.some((h) => h.id === en.id)) return en;
      const nextHp = en.hp - dmg;
      spawnBurst(en.x, en.y, '#F5B82E', 14);
      spawnFloat(en.x, en.y, `SPIN -${dmg}!`, '#F5B82E');
      if (nextHp <= 0) {
        defeatedCount += 1;
        lootDrops.plants = (lootDrops.plants || 0) + 1;
        if (en.species === 'goblin' || en.species === 'shadow_beast' || en.species.startsWith('bandit')) {
          lootDrops.metal = (lootDrops.metal || 0) + 1;
        }
        if (en.species === 'stone_golem') {
          lootDrops.jade_shard = (lootDrops.jade_shard || 0) + 1;
          lootDrops.stone = (lootDrops.stone || 0) + 2;
        }
        if (en.species === 'jungle_panther') {
          lootDrops.wool = (lootDrops.wool || 0) + 1;
        }
        if (en.species === 'bandit_brute' || en.isLeader) {
          lootDrops.bandage = (lootDrops.bandage || 0) + 1;
        }
        if (en.id.startsWith('raid_en_')) {
          lootDrops.obsidian = (lootDrops.obsidian || 0) + 1;
          lootDrops.stew = (lootDrops.stew || 0) + 1;
        }
        if (en.isLeader) {
          const isWarlord = en.id === 'stormfang_warlord_boss';
          defeatedBossName = en.name;
          lootDrops.jade_shard = (lootDrops.jade_shard || 0) + (isWarlord ? 2 : 1);
          lootDrops.obsidian = (lootDrops.obsidian || 0) + (isWarlord ? 3 : 2);
          lootDrops.stew = (lootDrops.stew || 0) + (isWarlord ? 2 : 1);
          spawnBurst(en.x, en.y, '#F5B82E', isWarlord ? 28 : 22);
          spawnShockwave(en.x, en.y, isWarlord ? '#EF4444' : '#F5B82E', isWarlord ? 185 : 150);
          triggerShake(isWarlord ? 13 : 11);
          spawnFloat(
            en.x,
            en.y - 26,
            isWarlord ? 'WARLORD VANQUISHED! +3 Obsidian' : 'Boss Treasure Dropped!',
            '#F5B82E',
            true
          );
        }
        return {
          ...en,
          hp: 0,
          respawnTimer: en.id.startsWith('raid_en_') ? 99999 : 75,
          aggro: false,
          windupTimer: 0,
          aiState: 'guard' as const,
          hitFlash: 1,
        };
      }
      const d = Math.max(1, Math.hypot(en.x - gs.player.x, en.y - gs.player.y));
      return {
        ...en,
        hp: nextHp,
        x: en.x + ((en.x - gs.player.x) / d) * 42,
        y: en.y + ((en.y - gs.player.y) / d) * 42,
        aggro: true,
        windupTimer: 0,
        aiState: 'chase' as const,
        alertTimer: 6,
        hitFlash: 1,
      };
    });

    if (hitEnemies.length > 0 || defeatedBossName) {
      soundEngine.play('milestone');
    }

    setGameState((prev) => {
      const inv = { ...prev.inventory };
      (Object.keys(lootDrops) as ItemId[]).forEach((id) => {
        inv[id] = (inv[id] || 0) + (lootDrops[id] || 0);
      });
      const res = grantXp(
        {
          ...prev,
          inventory: inv,
          enemies: updatedEnemies,
          stats: { ...prev.stats, enemiesDefeated: prev.stats.enemiesDefeated + defeatedCount },
          meters: { ...prev.meters, energy: Math.max(0, prev.meters.energy - 18) },
          player: { ...prev.player, swingTimer: 1, actionKind: 'attack' },
        },
        defeatedCount * 28 + (hitEnemies.length > 0 ? 12 : 2) + (defeatedBossName ? 35 : 0)
      );
      if (res.leveledUpTo) {
        setMilestone({
          title: `Level ${res.leveledUpTo} Reached!`,
          subtitle: 'You earned +1 Skill Point from combat mastery.',
          kind: 'level',
        });
      }
      return applyAchievementsCheck(res.state);
    });
  }, [applyAchievementsCheck, spawnBurst, spawnFloat, spawnShockwave, triggerShake]);

  const handleSelectHotbar = (index: number) => {
    const itemId = gameState.player.hotbar[index];
    if (!itemId) {
      setGameState((prev) => ({ ...prev, player: { ...prev.player, activeHotbarIndex: index } }));
      return;
    }
    const def = ITEMS[itemId];
    if (def.equipSlot === 'tool') {
      soundEngine.play('tap');
      setGameState((prev) => ({
        ...prev,
        player: { ...prev.player, activeHotbarIndex: index, equippedTool: itemId },
      }));
    } else if (def.edible && (gameState.inventory[itemId] || 0) > 0) {
      handleUseOrEat(itemId);
    } else {
      setGameState((prev) => ({ ...prev, player: { ...prev.player, activeHotbarIndex: index } }));
    }
  };

  const handleUseOrEat = (id: ItemId) => {
    const def = ITEMS[id];
    if (!def.edible || (gameState.inventory[id] || 0) <= 0) return;
    soundEngine.play(id === 'bandage' ? 'pickup' : 'eat');
    setHasUnsavedChanges(true);
    spawnFloat(
      gameState.player.x,
      gameState.player.y,
      id === 'bandage' ? 'Applied Bandage (+42 HP)' : `Ate ${def.name}`,
      '#88D982'
    );
    setGameState((prev) => ({
      ...prev,
      inventory: { ...prev.inventory, [id]: prev.inventory[id] - 1 },
      meters: {
        health: Math.min(100, prev.meters.health + (def.edible?.health || 0)),
        hunger: Math.min(100, prev.meters.hunger + (def.edible?.hunger || 0)),
        thirst: Math.min(100, prev.meters.thirst + (def.edible?.thirst || 0)),
        energy: Math.min(100, prev.meters.energy + (def.edible?.energy || 0)),
      },
    }));
  };

  const handleQuickConsume = () => {
    const inv = gameState.inventory;
    const priority: ItemId[] =
      gameState.meters.health < 55
        ? ['bandage', 'stew', 'grilled_fish', 'coconut', 'berries', 'carrots']
        : ['stew', 'grilled_fish', 'coconut', 'berries', 'carrots', 'bandage'];
    const pick = priority.find((id) => (inv[id] || 0) > 0);
    if (!pick) {
      spawnFloat(gameState.player.x, gameState.player.y, 'No food or bandages!', '#FFB4AB');
      soundEngine.play('tap');
      return;
    }
    handleUseOrEat(pick);
  };

  const handleEquip = (id: ItemId) => {
    const def = ITEMS[id];
    if (!def.equipSlot) return;
    soundEngine.play('tap');
    setHasUnsavedChanges(true);
    setGameState((prev) => ({
      ...prev,
      player: {
        ...prev.player,
        equippedTool: def.equipSlot === 'tool' ? id : prev.player.equippedTool,
        equippedArmor: def.equipSlot === 'armor' ? id : prev.player.equippedArmor,
      },
    }));
  };

  const handlePinToHotbar = (id: ItemId) => {
    soundEngine.play('tap');
    setGameState((prev) => {
      if (prev.player.hotbar.includes(id)) return prev;
      const nextHotbar = [...prev.player.hotbar];
      const replaceIdx = nextHotbar.findIndex((x) => x === null);
      nextHotbar[replaceIdx >= 0 ? replaceIdx : nextHotbar.length - 1] = id;
      return { ...prev, player: { ...prev.player, hotbar: nextHotbar } };
    });
  };

  const handleCraft = (recipeId: string) => {
    const r = RECIPES.find((x) => x.id === recipeId);
    if (!r) return;
    soundEngine.play('craft');
    setHasUnsavedChanges(true);
    setGameState((prev) => {
      const inv = { ...prev.inventory };
      for (const ing of r.ingredients) {
        if ((inv[ing.itemId] || 0) < ing.qty) return prev;
      }
      for (const ing of r.ingredients) {
        inv[ing.itemId] -= ing.qty;
      }
      inv[r.outputId] = (inv[r.outputId] || 0) + r.outputQty;
      const craftBonus = Math.round(r.xpReward * (1 + (prev.skills.crafting - 1) * 0.15));
      const res = grantXp(
        {
          ...prev,
          inventory: inv,
          stats: { ...prev.stats, itemsCrafted: prev.stats.itemsCrafted + 1 },
        },
        craftBonus
      );
      if (res.leveledUpTo) {
        setMilestone({
          title: `Level ${res.leveledUpTo} Reached!`,
          subtitle: 'You earned +1 Skill Point from crafting.',
          kind: 'level',
        });
      }
      return res.state;
    });
  };

  const handleOpenOverlay = (nextOverlay: OverlayId) => {
    soundEngine.unlockAndStartAmbient();
    soundEngine.play('tap');
    if (nextOverlay === 'building') {
      setOverlay(null);
      setBuildModeStructure('workshop');
      setBuildPreviewPos({
        x: gameState.player.x + gameState.player.facingX * 85,
        y: gameState.player.y + gameState.player.facingY * 85,
      });
      return;
    }
    setOverlay(nextOverlay);
  };

  const handleConfirmBuild = () => {
    if (!buildModeStructure) return;
    const def = STRUCTURES[buildModeStructure];
    const check = canPlaceStructure(buildModeStructure, buildPreviewPos.x, buildPreviewPos.y, gameState);
    if (!check.valid) return;

    soundEngine.play('build');
    setHasUnsavedChanges(true);
    spawnBurst(buildPreviewPos.x, buildPreviewPos.y, '#F5B82E', 12);

    setGameState((prev) => {
      const inv = { ...prev.inventory };
      for (const c of def.costs) {
        inv[c.itemId] -= c.qty;
      }
      const nextStructures = [
        ...prev.structures,
        {
          id: `st_${Date.now()}`,
          type: buildModeStructure,
          x: buildPreviewPos.x,
          y: buildPreviewPos.y,
          hp: 150,
          maxHp: 150,
        },
      ];
      const nextPlots =
        buildModeStructure === 'farm'
          ? [
              ...prev.plots,
              {
                id: `plot_${Date.now()}`,
                name: `Plot ${prev.plots.length + 1}`,
                cropId: null,
                state: 'empty' as const,
                progress: 0,
              },
            ]
          : prev.plots;

      const res = grantXp(
        {
          ...prev,
          inventory: inv,
          structures: nextStructures,
          plots: nextPlots,
          stats: { ...prev.stats, structuresBuilt: nextStructures.length },
        },
        def.xpReward
      );
      return persistSave(applyAchievementsCheck(res.state), true);
    });
    setBuildModeStructure(null);
  };

  const handlePlantPlot = (plotId: string, crop: 'carrots' | 'berries' | 'wheat') => {
    const seedKey: ItemId =
      crop === 'carrots' ? 'carrot_seed' : crop === 'berries' ? 'berry_seed' : 'wheat_seed';
    if ((gameState.inventory[seedKey] || 0) <= 0) return;
    soundEngine.play('pickup');
    setHasUnsavedChanges(true);
    setGameState((prev) => ({
      ...prev,
      inventory: { ...prev.inventory, [seedKey]: prev.inventory[seedKey] - 1 },
      plots: prev.plots.map((pl) =>
        pl.id === plotId ? { ...pl, cropId: crop, state: 'needs_water', progress: 5 } : pl
      ),
    }));
  };

  const handleWaterPlot = (plotId: string) => {
    soundEngine.play('drink');
    setHasUnsavedChanges(true);
    setGameState((prev) => ({
      ...prev,
      plots: prev.plots.map((pl) =>
        pl.id === plotId ? { ...pl, state: 'growing', progress: Math.max(15, pl.progress) } : pl
      ),
    }));
  };

  const handleHarvestPlot = (plotId: string) => {
    const plot = gameState.plots.find((p) => p.id === plotId);
    if (!plot || !plot.cropId || plot.state !== 'ready') return;
    const cropId = plot.cropId;
    const seedId: ItemId =
      cropId === 'carrots' ? 'carrot_seed' : cropId === 'berries' ? 'berry_seed' : 'wheat_seed';
    const qty = 2 + Math.floor((gameState.skills.farming - 1) * 0.6);

    soundEngine.play('pickup');
    setHasUnsavedChanges(true);
    setGameState((prev) => {
      const inv = {
        ...prev.inventory,
        [cropId]: (prev.inventory[cropId] || 0) + qty,
        [seedId]: (prev.inventory[seedId] || 0) + 1,
      };
      const plots = prev.plots.map((pl) =>
        pl.id === plotId ? { ...pl, cropId: null, state: 'empty' as const, progress: 0 } : pl
      );
      const res = grantXp(
        {
          ...prev,
          inventory: inv,
          plots,
          stats: { ...prev.stats, cropsHarvested: prev.stats.cropsHarvested + 1 },
        },
        22
      );
      return applyAchievementsCheck(res.state);
    });
  };

  const handleFeedAnimal = (animalId: string) => {
    const feedId: ItemId | null =
      (gameState.inventory.carrots || 0) > 0
        ? 'carrots'
        : (gameState.inventory.wheat || 0) > 0
        ? 'wheat'
        : (gameState.inventory.berries || 0) > 0
        ? 'berries'
        : null;
    if (!feedId) return;
    soundEngine.play('eat');
    setHasUnsavedChanges(true);
    setGameState((prev) => ({
      ...prev,
      inventory: { ...prev.inventory, [feedId]: prev.inventory[feedId] - 1 },
      animals: prev.animals.map((a) =>
        a.id === animalId ? { ...a, hunger: 100, happy: true, produceReady: true } : a
      ),
    }));
  };

  const handleCollectAnimal = (animalId: string) => {
    const animal = gameState.animals.find((a) => a.id === animalId);
    if (!animal || !animal.produceReady) return;
    const rewardId: ItemId = animal.species === 'sheep' ? 'wool' : animal.species === 'hen' ? 'egg' : 'carrots';
    soundEngine.play('pickup');
    setHasUnsavedChanges(true);
    setGameState((prev) => ({
      ...prev,
      inventory: { ...prev.inventory, [rewardId]: (prev.inventory[rewardId] || 0) + 2 },
      animals: prev.animals.map((a) =>
        a.id === animalId ? { ...a, produceReady: false, produceTimer: 28 } : a
      ),
    }));
  };

  const handleUpgradeSkill = (key: keyof SkillLevels) => {
    if (gameState.player.skillPoints <= 0 || gameState.skills[key] >= 5) return;
    soundEngine.play('milestone');
    setHasUnsavedChanges(true);
    setGameState((prev) => ({
      ...prev,
      player: { ...prev.player, skillPoints: prev.player.skillPoints - 1 },
      skills: { ...prev.skills, [key]: prev.skills[key] + 1 },
    }));
  };

  actionHandlersRef.current = {
    interact: handleInteract,
    attack: handleAttack,
    powerStrike: handlePowerStrike,
    jump: handleJump,
    selectHotbar: handleSelectHotbar,
    quickConsume: handleQuickConsume,
    openOverlay: handleOpenOverlay,
  };

  const handleVoyage = (destination: RegionId) => {
    soundEngine.unlockAndStartAmbient();
    soundEngine.play('milestone');
    const meta = REGION_META[destination];
    setGameState((prev) => {
      const zoneName = getDiscoveredZoneAt(meta.spawnX, meta.spawnY, destination);
      const zones =
        zoneName && !prev.discoveredZones.includes(zoneName)
          ? [...prev.discoveredZones, zoneName]
          : prev.discoveredZones;
      const next: GameState = {
        ...prev,
        activeRegion: destination,
        discoveredZones: zones,
        player: {
          ...prev.player,
          x: meta.spawnX,
          y: meta.spawnY,
          facingX: destination === 'main' ? 0 : 1,
          facingY: destination === 'main' ? -1 : 0,
        },
      };
      return persistSave(applyAchievementsCheck(next), true);
    });
    setOverlay(null);
    spawnFloat(meta.spawnX, meta.spawnY, `Arrived at ${meta.name}!`, '#F5B82E', true);
  };

  const handleFastTravel = (waystoneId: string) => {
    const ws = WAYSTONES.find((w) => w.id === waystoneId);
    if (!ws) return;
    soundEngine.unlockAndStartAmbient();
    soundEngine.play('waystone');
    setGameState((prev) => {
      const zoneName = getDiscoveredZoneAt(ws.x, ws.y, ws.region);
      const zones =
        zoneName && !prev.discoveredZones.includes(zoneName)
          ? [...prev.discoveredZones, zoneName]
          : prev.discoveredZones;
      const next: GameState = {
        ...prev,
        activeRegion: ws.region,
        discoveredZones: zones,
        player: {
          ...prev.player,
          x: ws.x,
          y: ws.y + 42,
          facingX: 0,
          facingY: 1,
        },
      };
      return persistSave(next, true);
    });
    setOverlay(null);
    spawnBurst(ws.x, ws.y + 42, '#38BDF8', 14);
    spawnShockwave(ws.x, ws.y + 42, '#38BDF8', 110);
    spawnFloat(ws.x, ws.y + 42, `Arrived at ${ws.name}`, '#38BDF8', true);
  };

  const handleShelterRest = (mode: 'quick' | 'dawn') => {
    soundEngine.unlockAndStartAmbient();
    if (mode === 'quick') {
      soundEngine.play('eat');
      spawnFloat(gameState.player.x, gameState.player.y, 'Rested! +45 Energy · +35 HP', '#88D982');
      setGameState((prev) => ({
        ...prev,
        meters: {
          ...prev.meters,
          energy: Math.min(100, prev.meters.energy + 45),
          health: Math.min(100, prev.meters.health + 35),
        },
      }));
    } else {
      soundEngine.play('milestone');
      spawnFloat(gameState.player.x, gameState.player.y, 'Slept Until Dawn!', '#F5B82E');
      setGameState((prev) => {
        const nextDay = prev.timeOfDay > 0.14 ? prev.day + 1 : prev.day;
        return persistSave(
          {
            ...prev,
            day: nextDay,
            timeOfDay: 0.05,
            meters: {
              health: 100,
              energy: 100,
              hunger: Math.max(20, prev.meters.hunger - 12),
              thirst: Math.max(20, prev.meters.thirst - 14),
            },
          },
          true
        );
      });
    }
    setOverlay(null);
  };

  const handleLaunchBoat = () => {
    soundEngine.play('milestone');
    setGameState((prev) => {
      const hasKit = (prev.inventory.boat_kit || 0) > 0;
      const inv = hasKit ? { ...prev.inventory, boat_kit: prev.inventory.boat_kit - 1 } : prev.inventory;
      return persistSave(
        {
          ...prev,
          inventory: inv,
          boatBuilt: true,
          mistReefUnlocked: true,
          shadowHollowUnlocked: true,
          ashpeakUnlocked: true,
          emeraldJungleUnlocked: true,
        },
        true
      );
    });
    setMilestone({
      title: 'Archipelago Voyages Unlocked!',
      subtitle: 'Mist Reef, Shadow Hollow, Ashpeak Isle, and Emerald Canopy are ready at your dock.',
      kind: 'island',
    });
  };

  const handleRecoverAtBase = () => {
    soundEngine.play('tap');
    const house = gameState.structures.find((s) => s.type === 'house');
    const nextState: GameState = {
      ...gameState,
      activeRegion: 'main',
      meters: { health: 80, hunger: 65, thirst: 65, energy: 90 },
      player: {
        ...gameState.player,
        x: house ? house.x : 1890,
        y: house ? house.y + 68 : 1440,
        hurtFlash: 0,
      },
    };
    persistSave(nextState, true);
    setScreen('gameplay');
  };

  const handleStartNewGame = () => {
    soundEngine.unlockAndStartAmbient();
    soundEngine.play('tap');
    const fresh = createNewGameState();
    setGameState(fresh);
    setHasUnsavedChanges(false);
    setScreen('story_intro');
  };

  const handleContinueGame = () => {
    soundEngine.unlockAndStartAmbient();
    soundEngine.play('tap');
    const loaded = loadGameState();
    if (loaded) setGameState(loaded);
    setScreen('gameplay');
  };

  const handleUpdateSettings = (next: GameSettings) => {
    setSettings(next);
    saveSettings(next);
  };

  return (
    <div className="relative w-full h-full bg-dark-surface overflow-hidden">
      {/* Offline Banner */}
      {!isOnline && (
        <div className="fixed bottom-2 left-1/2 -translate-x-1/2 z-50 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-dark-surface/90 text-gold border border-wood-border shadow pointer-events-none">
          <WifiOff className="w-3.5 h-3.5" />
          <span className="font-label text-[11px]">Offline Mode · Local Save Active</span>
        </div>
      )}

      {/* Portrait Mobile Preview Helper (Only if device is narrow portrait) */}
      {isPortraitMobile && !dismissPortraitTip && screen === 'gameplay' && (
        <div className="fixed top-2 left-1/2 -translate-x-1/2 z-50 w-[92%] max-w-sm rounded-xl bg-dark-surface/95 text-dark-on-surface border-2 border-gold p-2.5 shadow-xl flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <RotateCw className="w-4 h-4 text-gold shrink-0" />
            <span className="font-label text-xs">Rotate phone to landscape for best thumb reach</span>
          </div>
          <button
            type="button"
            onClick={() => setDismissPortraitTip(true)}
            className="px-2 py-1 rounded bg-light-primary-container text-light-on-primary font-label text-xs shrink-0"
          >
            OK
          </button>
        </div>
      )}

      {screen === 'splash' && <SplashScreen onDone={() => setScreen('main_menu')} />}

      {screen === 'main_menu' && (
        <>
          <MainMenuScreen
            hasSave={saveExists}
            savedDay={gameState.day}
            savedLevel={gameState.player.level}
            onContinue={handleContinueGame}
            onNewGame={handleStartNewGame}
            onSettings={() => setOverlay('pause_settings')}
            onQuitToSplash={() => setScreen('splash')}
          />
          {overlay === 'pause_settings' && (
            <PauseSettingsModal
              inActiveGame={false}
              lastSavedAt={gameState.lastSavedAt}
              hasUnsavedChanges={false}
              settings={settings}
              onUpdateSettings={handleUpdateSettings}
              onManualSave={() => {}}
              onClose={() => setOverlay(null)}
              onReturnToMainMenu={() => setOverlay(null)}
            />
          )}
        </>
      )}

      {screen === 'story_intro' && (
        <StoryIntroScreen
          onContinue={() => setScreen('tutorial')}
          onSkip={() => setScreen('tutorial')}
        />
      )}

      {screen === 'tutorial' && (
        <TutorialScreen
          onStartIsland={() => {
            persistSave(gameState, true);
            setScreen('gameplay');
          }}
        />
      )}

      {screen === 'gameplay' && (
        <main className="relative w-full h-full overflow-hidden">
          <GameCanvas3D
            gameState={gameState}
            buildModeStructure={buildModeStructure}
            buildPreviewPos={buildPreviewPos}
            onMoveBuildPreview={setBuildPreviewPos}
            nearestTarget={nearestTarget}
            particles={particles}
            floatingTexts={floatingTexts}
            shockwaves={shockwaves}
            projectiles={projectiles}
            shakeIntensity={shakeIntensity}
            settings={settings}
            graphicsQuality={resolvedQuality}
            cameraYawRef={cameraYawRef}
            cameraPitchRef={cameraPitchRef}
            cameraBasisRef={cameraBasisRef}
            onCanvasTapWorld={(worldX, worldY) => {
              soundEngine.unlockAndStartAmbient();
              const region = gameState.activeRegion || 'main';
              const { isNight } = getEffectiveDarkness(gameState.timeOfDay, region, gameState.weather || 'clear');
              const tappedEnemy = gameState.enemies.find(
                (en) =>
                  (en.region || 'main') === region &&
                  en.hp > 0 &&
                  en.respawnTimer <= 0 &&
                  (!en.nightOnly || isNight) &&
                  Math.hypot(en.x - worldX, en.y - worldY) < 42 &&
                  Math.hypot(en.x - gameState.player.x, en.y - gameState.player.y) <= 95
              );
              if (tappedEnemy) {
                handleAttack();
                return;
              }
              if (nearestTarget && Math.hypot(nearestTarget.x - worldX, nearestTarget.y - worldY) < 95) {
                handleInteract();
              } else if (nearestTarget && Math.hypot(gameState.player.x - worldX, gameState.player.y - worldY) < 75) {
                handleInteract();
              }
            }}
          />

          <HUD
            gameState={gameState}
            settings={settings}
            nearestTarget={nearestTarget}
            autosaveNotice={autosaveNotice}
            buildModeStructure={buildModeStructure}
            buildPreviewPos={buildPreviewPos}
            isSprinting={sprintToggled || !!settings.autoSprint}
            comboCount={comboState.count}
            powerCooldown={powerCooldown}
            activeEvent={activeEvent}
            onToggleSprint={(val) => setSprintToggled((prev) => (val !== undefined ? val : !prev))}
            onJump={handleJump}
            onPowerStrike={handlePowerStrike}
            onJoystickMove={(vec) => {
              joystickRef.current = vec;
            }}
            onSelectHotbar={handleSelectHotbar}
            onOpenOverlay={handleOpenOverlay}
            onInteract={handleInteract}
            onAttack={handleAttack}
            onSelectBuildStructure={(st) => setBuildModeStructure(st)}
            onConfirmBuild={handleConfirmBuild}
            onCancelBuild={() => setBuildModeStructure(null)}
            onToggleDayNightPreview={() => {
              soundEngine.play('tap');
              setGameState((prev) => ({
                ...prev,
                timeOfDay: prev.timeOfDay > 0.65 ? 0.25 : 0.78,
              }));
            }}
            onToggleCameraMode={() => {
              soundEngine.play('tap');
              const cur = settings.cameraMode || 'third_person';
              const nextMode =
                cur === 'third_person'
                  ? 'first_person'
                  : cur === 'first_person'
                  ? 'isometric'
                  : 'third_person';
              handleUpdateSettings({
                ...settings,
                cameraMode: nextMode,
              });
            }}
            onRotateCamera={(delta) => {
              cameraYawRef.current += delta;
            }}
          />

          {overlay === 'inventory' && (
            <InventoryModal
              gameState={gameState}
              onClose={() => setOverlay(null)}
              onOpenCrafting={() => setOverlay('crafting')}
              onUseOrEat={handleUseOrEat}
              onEquip={handleEquip}
              onPinToHotbar={handlePinToHotbar}
            />
          )}

          {overlay === 'crafting' && (
            <CraftingModal
              gameState={gameState}
              onClose={() => setOverlay(null)}
              onOpenInventory={() => setOverlay('inventory')}
              onCraft={handleCraft}
            />
          )}

          {overlay === 'farming' && (
            <FarmingModal
              gameState={gameState}
              onClose={() => setOverlay(null)}
              onPlantPlot={handlePlantPlot}
              onWaterPlot={handleWaterPlot}
              onHarvestPlot={handleHarvestPlot}
              onFeedAnimal={handleFeedAnimal}
              onCollectAnimal={handleCollectAnimal}
            />
          )}

          {overlay === 'map' && (
            <MapModal
              gameState={gameState}
              onClose={() => setOverlay(null)}
              onLaunchBoat={handleLaunchBoat}
              onVoyage={handleVoyage}
              onFastTravel={handleFastTravel}
            />
          )}

          {overlay === 'skills' && (
            <SkillsModal
              gameState={gameState}
              onClose={() => setOverlay(null)}
              onUpgradeSkill={handleUpgradeSkill}
            />
          )}

          {overlay === 'missions' && (
            <MissionsModal gameState={gameState} onClose={() => setOverlay(null)} />
          )}

          {overlay === 'shelter' && (
            <ShelterRestModal
              gameState={gameState}
              onClose={() => setOverlay(null)}
              onRest={handleShelterRest}
            />
          )}

          {overlay === 'voyage' && (
            <VoyageModal
              gameState={gameState}
              onClose={() => setOverlay(null)}
              onLaunchBoat={handleLaunchBoat}
              onVoyage={handleVoyage}
            />
          )}

          {overlay === 'pause_settings' && (
            <PauseSettingsModal
              inActiveGame={true}
              lastSavedAt={gameState.lastSavedAt}
              hasUnsavedChanges={hasUnsavedChanges}
              settings={settings}
              onUpdateSettings={handleUpdateSettings}
              onManualSave={() => persistSave(gameState, false)}
              onClose={() => setOverlay(null)}
              onReturnToMainMenu={() => {
                setOverlay(null);
                setBuildModeStructure(null);
                setScreen('main_menu');
              }}
            />
          )}

          {milestone && <MilestoneToast banner={milestone} onDismiss={() => setMilestone(null)} />}
        </main>
      )}

      {screen === 'defeat_recovery' && (
        <DefeatRecoveryScreen lostSummary={lostSummary} onRecover={handleRecoverAtBase} />
      )}
    </div>
  );
}
