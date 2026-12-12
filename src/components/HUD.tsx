import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowUp,
  Backpack,
  BookOpen,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Cloud,
  CloudLightning,
  CloudRain,
  Compass,
  Droplets,
  Flame,
  Hammer,
  Hand,
  Heart,
  Map as MapIcon,
  Moon,
  Pause,
  Radar,
  RotateCcw,
  RotateCw,
  Save,
  Sparkles,
  Sprout,
  Sun,
  Swords,
  Utensils,
  Waves,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import { getRegionBounds, ITEMS, REGION_META, STRUCTURES, WAYSTONES } from '../data/gameData';
import {
  GameSettings,
  GameState,
  InteractionTarget,
  IslandEvent,
  OverlayId,
  StructureType,
} from '../types/game';
import {
  canPlaceStructure,
  CASCADE_STREAM_POINTS,
  getEffectiveDarkness,
  getIslandCoastlinePoints,
  getSecondaryMainIslandCoastlinePoints,
  MAIN_SEA_BRIDGE,
  MAIN_STREAM_POINTS,
} from '../utils/gameSimulation';
import { ItemIcon, StructureIcon } from './GameIcons';

interface HUDProps {
  gameState: GameState;
  settings: GameSettings;
  nearestTarget: InteractionTarget | null;
  autosaveNotice: string | null;
  buildModeStructure: StructureType | null;
  buildPreviewPos: { x: number; y: number };
  isSprinting: boolean;
  comboCount?: number;
  powerCooldown?: number;
  activeEvent?: IslandEvent | null;
  onToggleSprint: (val?: boolean) => void;
  onJump: () => void;
  onPowerStrike?: () => void;
  onJoystickMove: (vec: { x: number; y: number }) => void;
  onSelectHotbar: (index: number) => void;
  onOpenOverlay: (overlay: OverlayId) => void;
  onInteract: () => void;
  onAttack: () => void;
  onSelectBuildStructure: (type: StructureType) => void;
  onConfirmBuild: () => void;
  onCancelBuild: () => void;
  onToggleDayNightPreview?: () => void;
  onToggleCameraMode?: () => void;
  onRotateCamera?: (deltaYaw: number) => void;
}

export const HUD: React.FC<HUDProps> = ({
  gameState,
  settings,
  nearestTarget,
  autosaveNotice,
  buildModeStructure,
  buildPreviewPos,
  isSprinting,
  comboCount = 0,
  powerCooldown = 0,
  activeEvent = null,
  onToggleSprint,
  onJump,
  onPowerStrike,
  onJoystickMove,
  onSelectHotbar,
  onOpenOverlay,
  onInteract,
  onAttack,
  onSelectBuildStructure,
  onConfirmBuild,
  onCancelBuild,
  onToggleDayNightPreview,
  onToggleCameraMode,
  onRotateCamera,
}) => {
  const { meters, player, inventory, day, timeOfDay, activeRegion, scoutTimer, clues } = gameState;
  const region = activeRegion || 'main';
  const weather = gameState.weather || 'clear';
  const dayInfo = getEffectiveDarkness(timeOfDay, region, weather);
  const foodTotal =
    (inventory.berries || 0) +
    (inventory.carrots || 0) +
    (inventory.stew || 0) +
    (inventory.egg || 0) +
    (inventory.coconut || 0) +
    (inventory.tropical_fish || 0) +
    (inventory.grilled_fish || 0);
  const hasUndiscoveredClues = clues.some((c) => !c.discovered);
  const regionLabel = REGION_META[region].name;
  const tensionLevel = gameState.tensionLevel || 0;
  const jumpCooldown = player.jumpCooldown || 0;
  const showMinimap = settings.showMinimap !== false;

  const minimapData = useMemo(() => {
    const bounds = getRegionBounds(region);
    const steps = region === 'main' ? 42 : 34;
    const mapPts = (pts: { x: number; y: number }[]) =>
      pts
        .map((p) => `${((p.x / bounds.width) * 100).toFixed(1)},${((p.y / bounds.height) * 70).toFixed(1)}`)
        .join(' ');
    const coastPts = mapPts(getIslandCoastlinePoints(region, steps, 0));
    const grassPts = mapPts(
      getIslandCoastlinePoints(region, steps, region === 'sunken_vault' ? -15 : -62)
    );
    const secondaryCoastPts =
      region === 'main' ? mapPts(getSecondaryMainIslandCoastlinePoints(32, 0)) : '';
    const secondaryGrassPts =
      region === 'main' ? mapPts(getSecondaryMainIslandCoastlinePoints(32, -55)) : '';
    return { bounds, coastPts, grassPts, secondaryCoastPts, secondaryGrassPts };
  }, [region]);

  // Virtual Joystick state
  const joyBaseRef = useRef<HTMLDivElement | null>(null);
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const activePointerRef = useRef<number | null>(null);

  const updateJoystick = (clientX: number, clientY: number) => {
    const el = joyBaseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, maxR);
    const angle = Math.atan2(dy, dx);
    const kx = dist > 2 ? Math.cos(angle) * clamped : 0;
    const ky = dist > 2 ? Math.sin(angle) * clamped : 0;
    setKnobOffset({ x: kx, y: ky });
    onJoystickMove({
      x: maxR > 0 ? kx / maxR : 0,
      y: maxR > 0 ? ky / maxR : 0,
    });
  };

  const resetJoystick = () => {
    activePointerRef.current = null;
    setKnobOffset({ x: 0, y: 0 });
    onJoystickMove({ x: 0, y: 0 });
  };

  if (buildModeStructure) {
    const check = canPlaceStructure(buildModeStructure, buildPreviewPos.x, buildPreviewPos.y, gameState);
    const structureList: StructureType[] = [
      'house',
      'storage',
      'farm',
      'workshop',
      'wall',
      'watchtower',
      'arrow_tower',
      'campfire',
      'well',
      'torch_post',
      'bridge',
    ];

    return (
      <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between safe-hud">
        <header className="pointer-events-auto flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-hud-scrim/90 border-2 border-wood-border shadow-lg">
            <Hammer className="w-5 h-5 text-gold shrink-0" />
            <div>
              <h2 className="font-headline text-xl leading-tight text-on-hud-scrim">Build Mode</h2>
              <p className="text-xs text-dark-primary">
                Tap world ground or move to position • {check.reason}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onCancelBuild}
            className="inline-flex items-center gap-1.5 px-4 min-h-11 rounded-xl bg-light-error text-light-on-error border-2 border-wood-border border-b-4 shadow-lg active:translate-y-0.5 active:border-b-2 transition-transform duration-75"
          >
            <X className="w-4 h-4" />
            <span className="font-label text-sm whitespace-nowrap">Cancel</span>
          </button>
        </header>

        <footer className="pointer-events-auto flex flex-wrap items-end justify-between gap-3">
          <nav
            aria-label="Base structures"
            className="flex items-center gap-1.5 p-2 rounded-2xl bg-light-surface-container text-light-on-surface border-4 border-wood-border shadow-2xl overflow-x-auto max-w-full"
          >
            {structureList.map((stType) => {
              const def = STRUCTURES[stType];
              const selected = buildModeStructure === stType;
              const canAfford = def.costs.every((c) => (inventory[c.itemId] || 0) >= c.qty);
              return (
                <button
                  key={stType}
                  type="button"
                  onClick={() => onSelectBuildStructure(stType)}
                  className={`min-w-[74px] px-2 py-1.5 rounded-xl border-2 flex flex-col items-center gap-0.5 transition-transform active:translate-y-0.5 ${
                    selected
                      ? 'bg-light-primary-container text-light-on-primary border-gold shadow'
                      : canAfford
                      ? 'bg-light-surface-container-low text-light-on-surface border-wood-border'
                      : 'bg-light-surface-dim text-light-on-surface-variant border-light-outline-variant opacity-75'
                  }`}
                >
                  <StructureIcon type={stType} className="w-7 h-7" />
                  <span className="font-label text-[11px] whitespace-nowrap">{def.name.split(' ')[0]}</span>
                  <span className="font-mono text-[10px] tabular-nums opacity-90">
                    {def.costs.map((c) => `${c.qty}${c.itemId[0].toUpperCase()}`).join(' ')}
                  </span>
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            disabled={!check.valid}
            onClick={onConfirmBuild}
            className={`inline-flex items-center justify-center gap-2 px-5 min-h-12 rounded-xl border-2 border-wood-border border-b-4 shadow-xl transition-transform ${
              check.valid
                ? 'bg-light-primary-container text-light-on-primary active:translate-y-0.5 active:border-b-2'
                : 'bg-dark-surface-container-high text-dark-on-surface-variant opacity-60 cursor-not-allowed'
            }`}
          >
            <CheckCircle2 className="w-5 h-5" />
            <span className="font-label text-sm whitespace-nowrap">Confirm Placement</span>
          </button>
        </footer>
      </div>
    );
  }

  const meterTrackClass = settings.highContrastMeters
    ? 'bg-black border-2 border-white'
    : 'bg-dark-surface-container-lowest border border-wood-border';

  const controlSize = settings.controlSize || (settings.largeControls ? 'large' : 'standard');
  const joySize =
    controlSize === 'compact'
      ? 'w-26 h-26 sm:w-32 sm:h-32'
      : controlSize === 'large'
      ? 'w-34 h-34 sm:w-40 sm:h-40'
      : 'w-30 h-30 sm:w-36 sm:h-36';
  const interactSize =
    controlSize === 'compact'
      ? 'w-14 h-14 sm:w-16 sm:h-16'
      : controlSize === 'large'
      ? 'w-18 h-18 sm:w-20 sm:h-20'
      : 'w-16 h-16 sm:w-18 sm:h-18';
  const secondaryActionSize =
    controlSize === 'compact'
      ? 'w-11 h-11 sm:w-12 sm:h-12'
      : controlSize === 'large'
      ? 'w-13 h-13 sm:w-15 sm:h-15'
      : 'w-12 h-12 sm:w-14 sm:h-14';
  const miniActionSize =
    controlSize === 'large' ? 'w-11 h-11 sm:w-12 sm:h-12' : 'w-11 h-11 sm:w-11 sm:h-11';

  const eventCompass = useMemo(() => {
    if (!activeEvent) return null;
    const dx = activeEvent.x - player.x;
    const dy = activeEvent.y - player.y;
    const dist = Math.round(Math.hypot(dx, dy) / 10);
    const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
    const dirs = ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'];
    const idx = Math.round((((angle % 360) + 360) % 360) / 45) % 8;
    return { dist, dir: dirs[idx] };
  }, [activeEvent, player.x, player.y]);

  const renderWeatherIcon = () => {
    if (region === 'sunken_vault') return null;
    if (weather === 'storm') return <CloudLightning className="w-3.5 h-3.5 text-gold shrink-0" />;
    if (weather === 'rain') return <CloudRain className="w-3.5 h-3.5 text-thirst shrink-0" />;
    if (weather === 'mist' || weather === 'cloudy') {
      return <Cloud className="w-3.5 h-3.5 text-dark-on-surface-variant shrink-0" />;
    }
    if (weather === 'ashfall') return <Flame className="w-3.5 h-3.5 text-health shrink-0" />;
    return null;
  };

  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between safe-hud">
      {/* Subtle top-and-bottom edge scrims for guaranteed HUD legibility */}
      <div
        className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-hud-scrim/55 to-transparent pointer-events-none -z-10"
        aria-hidden="true"
      />
      <div
        className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-hud-scrim/55 to-transparent pointer-events-none -z-10"
        aria-hidden="true"
      />

      {/* Tactical Center Crosshair for 3rd-Person Action & 1st-Person FPS */}
      {settings.showCrosshair !== false && (settings.cameraMode || 'third_person') !== 'isometric' && (
        <div
          className="pointer-events-none fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10 w-6 h-6 flex items-center justify-center opacity-80"
          aria-hidden="true"
        >
          <span className="w-1 h-1 rounded-full bg-gold shadow-[0_0_2px_rgba(0,0,0,0.9)]" />
          <span className="absolute top-0.5 w-0.5 h-1.5 bg-white/85 rounded-full shadow-[0_0_2px_rgba(0,0,0,0.9)]" />
          <span className="absolute bottom-0.5 w-0.5 h-1.5 bg-white/85 rounded-full shadow-[0_0_2px_rgba(0,0,0,0.9)]" />
          <span className="absolute left-0.5 h-0.5 w-1.5 bg-white/85 rounded-full shadow-[0_0_2px_rgba(0,0,0,0.9)]" />
          <span className="absolute right-0.5 h-0.5 w-1.5 bg-white/85 rounded-full shadow-[0_0_2px_rgba(0,0,0,0.9)]" />
        </div>
      )}

      {/* TOP HUD ROW */}
      <header className="flex items-start justify-between gap-2 sm:gap-3">
        {/* TOP-LEFT: Explorer Portrait, Gold Level Pill & 2x2 Survival Meters */}
        <section
          aria-label="Explorer status and survival meters"
          className="pointer-events-auto flex items-center gap-2 sm:gap-2.5 bg-hud-scrim/85 border-2 border-wood-border rounded-lg p-1.5 sm:p-2 shadow-md shrink-0"
        >
          <button
            type="button"
            onClick={() => onOpenOverlay('skills')}
            aria-label="Open Skills and Progression"
            title="Skills & Progression"
            className="relative shrink-0 rounded-full focus-visible:outline-2 focus-visible:outline-gold active:scale-95 transition-transform"
          >
            <div className="w-12 h-12 sm:w-15 sm:h-15 rounded-full overflow-hidden border-2 border-gold bg-light-secondary">
              <img
                src="/assets/game/explorer_portrait.png"
                alt="Explorer"
                className="w-full h-full object-cover"
              />
            </div>
            <span className="absolute -bottom-1 -right-1 inline-flex items-center justify-center min-w-6 h-6 px-1 rounded-full bg-gold text-on-gold border-2 border-wood-border font-mono text-xs font-bold tabular-nums shadow-sm">
              {player.level}
            </span>
            {player.skillPoints > 0 && (
              <span
                aria-label="Skill point available"
                className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-light-primary-container border-2 border-wood-border"
              />
            )}
          </button>

          {/* 2x2 Compact Survival Meters */}
          <div className="grid grid-cols-2 gap-x-2.5 sm:gap-x-3.5 gap-y-1 min-w-[158px] sm:min-w-[216px]">
            {[
              { label: 'Health', val: meters.health, color: 'bg-health', icon: <Heart className="w-3.5 h-3.5 text-health fill-health" /> },
              { label: 'Hunger', val: meters.hunger, color: 'bg-hunger', icon: <Utensils className="w-3.5 h-3.5 text-hunger" /> },
              { label: 'Thirst', val: meters.thirst, color: 'bg-thirst', icon: <Droplets className="w-3.5 h-3.5 text-thirst fill-thirst" /> },
              { label: 'Energy', val: meters.energy, color: 'bg-energy', icon: <Zap className="w-3.5 h-3.5 text-energy fill-energy" /> },
            ].map((m) => (
              <div key={m.label} className="flex items-center gap-1">
                <span className="shrink-0">{m.icon}</span>
                <div
                  className={`w-12 sm:w-19 h-2.5 sm:h-3 rounded-full overflow-hidden ${meterTrackClass}`}
                  role="progressbar"
                  aria-label={m.label}
                  aria-valuenow={Math.round(m.val)}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div
                    className={`h-full ${m.color} rounded-full transition-all duration-200 ${
                      m.val < 22 ? 'animate-pulse' : ''
                    }`}
                    style={{ width: `${Math.max(0, Math.min(100, m.val))}%` }}
                  />
                </div>
                <span className="font-mono text-[11px] text-on-hud-scrim font-bold w-6 text-right tabular-nums">
                  {Math.round(m.val)}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* TOP-CENTER: Compact Resource Counters + Day/Phase/Weather/Region + Status Alerts */}
        <section
          aria-label="Carried resources and island time"
          className="pointer-events-auto flex flex-wrap items-center justify-center gap-1.5"
        >
          <div className="flex items-center gap-1 sm:gap-1.5 bg-hud-scrim/85 border-2 border-wood-border rounded-full px-2.5 py-1 shadow-md">
            <div className="flex items-center gap-1" title="Wood">
              <ItemIcon id="wood" className="w-4 h-4 sm:w-5 sm:h-5" />
              <span className="font-mono text-xs sm:text-sm text-on-hud-scrim font-bold tabular-nums">
                {inventory.wood || 0}
              </span>
            </div>
            <span className="w-px h-3.5 bg-wood-highlight/40" />
            <div className="flex items-center gap-1" title="Stone">
              <ItemIcon id="stone" className="w-4 h-4 sm:w-5 sm:h-5" />
              <span className="font-mono text-xs sm:text-sm text-on-hud-scrim font-bold tabular-nums">
                {inventory.stone || 0}
              </span>
            </div>
            <span className="w-px h-3.5 bg-wood-highlight/40" />
            <div className="flex items-center gap-1" title="Food">
              <ItemIcon id="berries" className="w-4 h-4 sm:w-5 sm:h-5" />
              <span className="font-mono text-xs sm:text-sm text-on-hud-scrim font-bold tabular-nums">
                {foodTotal}
              </span>
            </div>
            <span className="hidden lg:inline-block w-px h-3.5 bg-wood-highlight/40" />
            <div className="hidden lg:flex items-center gap-1" title="Metal Ore">
              <ItemIcon id="metal" className="w-4 h-4 sm:w-5 sm:h-5" />
              <span className="font-mono text-xs sm:text-sm text-on-hud-scrim font-bold tabular-nums">
                {inventory.metal || 0}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleDayNightPreview}
            title="Time of Day & Region (tap to switch Day/Night preview)"
            className="inline-flex items-center gap-1.5 bg-hud-scrim/85 border-2 border-wood-border rounded-full px-2.5 sm:px-3 py-1 shadow-md hover:border-gold active:translate-y-0.5 transition-transform duration-75"
          >
            {dayInfo.isNight ? (
              <Moon className="w-4 h-4 text-dark-tertiary shrink-0" />
            ) : (
              <Sun className="w-4 h-4 text-gold shrink-0" />
            )}
            {renderWeatherIcon()}
            <span className="font-label text-[11px] sm:text-xs text-on-hud-scrim whitespace-nowrap">
              Day {day} · {dayInfo.phaseName} · {regionLabel}
            </span>
          </button>

          {player.isSwimming && (
            <div className="inline-flex items-center gap-1 bg-thirst/90 border-2 border-wood-border rounded-full px-2.5 py-1 shadow-md">
              <Waves className="w-3.5 h-3.5 text-white shrink-0" />
              <span className="font-label text-[11px] text-white whitespace-nowrap">Swimming</span>
            </div>
          )}

          {tensionLevel > 0.35 && (
            <div className="inline-flex items-center gap-1 bg-health/90 border-2 border-wood-border rounded-full px-2.5 py-1 shadow-md animate-pulse">
              <AlertTriangle className="w-3.5 h-3.5 text-white shrink-0" />
              <span className="font-label text-[11px] text-white whitespace-nowrap">
                Danger Nearby
              </span>
            </div>
          )}

          {scoutTimer > 0 && (
            <div className="inline-flex items-center gap-1 bg-hud-scrim/90 border-2 border-gold rounded-full px-2.5 py-1 shadow-md">
              <Radar className="w-3.5 h-3.5 text-gold" />
              <span className="font-mono text-[11px] font-bold text-gold tabular-nums">
                Scout {Math.ceil(scoutTimer)}s
              </span>
            </div>
          )}
        </section>

        {/* TOP-RIGHT: Quick Navigation + Optional Live Minimap */}
        <div className="pointer-events-auto flex flex-col items-end gap-1.5 shrink-0">
          <nav aria-label="Game menus" className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onOpenOverlay('farming')}
              aria-label="Farming and Animal Care"
              title="Farming & Animals"
              className="w-10 h-10 sm:w-12 sm:h-12 flex items-center justify-center rounded bg-light-secondary text-light-on-secondary border-2 border-wood-border border-b-4 hover:bg-wood-highlight active:translate-y-0.5 active:border-b-2 transition-transform duration-75 shadow-md"
            >
              <Sprout className="w-5 h-5 text-dark-primary" />
            </button>
            <button
              type="button"
              onClick={() => onOpenOverlay('building')}
              aria-label="Build Mode"
              title="Build Structures"
              className="w-10 h-10 sm:w-12 sm:h-12 flex items-center justify-center rounded bg-light-secondary text-light-on-secondary border-2 border-wood-border border-b-4 hover:bg-wood-highlight active:translate-y-0.5 active:border-b-2 transition-transform duration-75 shadow-md"
            >
              <Hammer className="w-5 h-5 text-gold" />
            </button>
            <button
              type="button"
              onClick={() => onOpenOverlay('map')}
              aria-label="Open World Map"
              title="World Map"
              className="w-10 h-10 sm:w-12 sm:h-12 flex items-center justify-center rounded bg-light-secondary text-light-on-secondary border-2 border-wood-border border-b-4 hover:bg-wood-highlight active:translate-y-0.5 active:border-b-2 transition-transform duration-75 shadow-md"
            >
              <MapIcon className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => onOpenOverlay('missions')}
              aria-label="Open Story Journal"
              title="Story Journal, Clues & Achievements"
              className="relative w-10 h-10 sm:w-12 sm:h-12 flex items-center justify-center rounded bg-light-secondary text-light-on-secondary border-2 border-wood-border border-b-4 hover:bg-wood-highlight active:translate-y-0.5 active:border-b-2 transition-transform duration-75 shadow-md"
            >
              <BookOpen className="w-5 h-5" />
              {hasUndiscoveredClues && (
                <span
                  aria-hidden="true"
                  className="absolute -top-1 -right-1 inline-block w-3.5 h-3.5 rounded-full bg-gold border-2 border-wood-border"
                />
              )}
            </button>
            <button
              type="button"
              onClick={() => onOpenOverlay('pause_settings')}
              aria-label="Pause Game and Settings"
              title="Pause & Settings"
              className="w-10 h-10 sm:w-12 sm:h-12 flex items-center justify-center rounded bg-light-secondary text-light-on-secondary border-2 border-wood-border border-b-4 hover:bg-wood-highlight active:translate-y-0.5 active:border-b-2 transition-transform duration-75 shadow-md"
            >
              <Pause className="w-5 h-5" />
            </button>
          </nav>

          {showMinimap && (
            <button
              type="button"
              onClick={() => onOpenOverlay('map')}
              aria-label="Live Region Minimap (tap to open full map)"
              title="Tap to open full Archipelago Map"
              className="hidden sm:block w-28 h-20 rounded-lg bg-[#084C7F]/90 border-2 border-wood-border shadow-lg overflow-hidden hover:border-gold active:scale-95 transition-transform"
            >
              <svg viewBox="0 0 100 70" className="w-full h-full">
                <rect
                  width="100"
                  height="70"
                  fill={
                    region === 'sunken_vault'
                      ? '#101422'
                      : region === 'ashpeak_isle'
                      ? '#242930'
                      : region === 'shadow_hollow'
                      ? '#133131'
                      : '#0B5E9C'
                  }
                />
                <polygon
                  points={minimapData.coastPts}
                  fill={
                    region === 'sunken_vault'
                      ? '#2A3042'
                      : region === 'ashpeak_isle'
                      ? '#5D5650'
                      : region === 'shadow_hollow'
                      ? '#8E7D60'
                      : '#EED08B'
                  }
                />
                <polygon
                  points={minimapData.grassPts}
                  fill={
                    region === 'sunken_vault'
                      ? '#3A4159'
                      : region === 'ashpeak_isle'
                      ? '#383330'
                      : region === 'shadow_hollow'
                      ? '#3D5C3A'
                      : region === 'emerald_jungle'
                      ? '#2E7D32'
                      : '#589D32'
                  }
                />
                {region === 'main' && (
                  <>
                    <polygon points={minimapData.secondaryCoastPts} fill="#D8BD7F" />
                    <polygon points={minimapData.secondaryGrassPts} fill="#366E3E" />
                    <line
                      x1={(MAIN_SEA_BRIDGE.xMin / minimapData.bounds.width) * 100}
                      y1={(MAIN_SEA_BRIDGE.yCenter / minimapData.bounds.height) * 70}
                      x2={(MAIN_SEA_BRIDGE.xMax / minimapData.bounds.width) * 100}
                      y2={(MAIN_SEA_BRIDGE.yCenter / minimapData.bounds.height) * 70}
                      stroke="#E3AA6B"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                    />
                    <polyline
                      fill="none"
                      stroke="#29B6F6"
                      strokeWidth="1.6"
                      points={MAIN_STREAM_POINTS.map(
                        ([wx, wy]) =>
                          `${((wx / minimapData.bounds.width) * 100).toFixed(1)},${((wy / minimapData.bounds.height) * 70).toFixed(1)}`
                      ).join(' ')}
                    />
                    <polyline
                      fill="none"
                      stroke="#29B6F6"
                      strokeWidth="1.4"
                      points={CASCADE_STREAM_POINTS.map(
                        ([wx, wy]) =>
                          `${((wx / minimapData.bounds.width) * 100).toFixed(1)},${((wy / minimapData.bounds.height) * 70).toFixed(1)}`
                      ).join(' ')}
                    />
                    {gameState.structures.map((st) => (
                      <rect
                        key={st.id}
                        x={(st.x / minimapData.bounds.width) * 100 - 1.1}
                        y={(st.y / minimapData.bounds.height) * 70 - 1.1}
                        width="2.2"
                        height="2.2"
                        fill={st.type === 'campfire' ? '#FF7043' : '#FFD54F'}
                      />
                    ))}
                  </>
                )}
                {WAYSTONES.filter((w) => w.region === region).map((ws) => {
                  const active = (gameState.discoveredWaystones || []).includes(ws.id);
                  return (
                    <circle
                      key={ws.id}
                      cx={(ws.x / minimapData.bounds.width) * 100}
                      cy={(ws.y / minimapData.bounds.height) * 70}
                      r="1.9"
                      fill={active ? '#4DD0E1' : '#90A4AE'}
                      stroke="#0F172A"
                      strokeWidth="0.6"
                    />
                  );
                })}
                <circle
                  cx={(player.x / minimapData.bounds.width) * 100}
                  cy={(player.y / minimapData.bounds.height) * 70}
                  r="3"
                  fill="#F5B82E"
                  stroke="#1B1108"
                  strokeWidth="1"
                />
              </svg>
            </button>
          )}

          {/* Compact 3D Camera Perspective & Orbit Controls */}
          <div className="flex items-center gap-1">
            {onRotateCamera && (
              <button
                type="button"
                onClick={() => onRotateCamera(Math.PI / 4)}
                aria-label="Orbit 3D camera left"
                title="Rotate Camera Left ([)"
                className="w-8 h-8 rounded bg-hud-scrim/85 text-on-hud-scrim border border-wood-border flex items-center justify-center hover:border-gold active:scale-95 shadow"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            )}
            {onToggleCameraMode && (
              <button
                type="button"
                onClick={onToggleCameraMode}
                aria-label="Switch 3D Camera Perspective"
                title="Switch Camera: 3rd / FPS / Iso (V)"
                className="px-2 h-8 rounded bg-hud-scrim/85 text-gold border border-wood-border inline-flex items-center gap-1 font-label text-[10px] hover:border-gold active:scale-95 shadow"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>
                  {settings.cameraMode === 'first_person'
                    ? 'FPS'
                    : settings.cameraMode === 'isometric'
                    ? 'Iso'
                    : '3rd'}
                </span>
              </button>
            )}
            {onRotateCamera && (
              <button
                type="button"
                onClick={() => onRotateCamera(-Math.PI / 4)}
                aria-label="Orbit 3D camera right"
                title="Rotate Camera Right (])"
                className="w-8 h-8 rounded bg-hud-scrim/85 text-on-hud-scrim border border-wood-border flex items-center justify-center hover:border-gold active:scale-95 shadow"
              >
                <RotateCw className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* FLOATING PROXIMITY PROMPT, COMBO STREAK, LIVE EVENT & AUTOSAVE BADGE */}
      <div className="flex flex-col items-center justify-center gap-1.5 relative px-2">
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          {comboCount >= 2 && (
            <div className="inline-flex items-center gap-1.5 bg-gold text-on-gold border-2 border-wood-border rounded-full px-3 py-0.5 shadow-lg">
              <Flame className="w-3.5 h-3.5 fill-current shrink-0" />
              <span className="font-mono text-xs font-extrabold tabular-nums whitespace-nowrap">
                {comboCount}x COMBO · +{(comboCount - 1) * 8}% DMG
              </span>
            </div>
          )}

          {activeEvent && eventCompass && (
            <div
              className={`inline-flex items-center gap-1.5 bg-hud-scrim/90 border-2 ${
                activeEvent.kind === 'raid' ? 'border-health' : 'border-gold'
              } rounded-full px-3 py-0.5 shadow-lg`}
            >
              {activeEvent.kind === 'raid' ? (
                <Swords className="w-3.5 h-3.5 text-health shrink-0" />
              ) : (
                <Sparkles className="w-3.5 h-3.5 text-gold shrink-0" />
              )}
              <span className="font-label text-xs text-on-hud-scrim whitespace-nowrap">
                {activeEvent.title} ·{' '}
                <span
                  className={`font-mono font-bold tabular-nums ${
                    activeEvent.kind === 'raid' ? 'text-health' : 'text-gold'
                  }`}
                >
                  {activeEvent.kind === 'frenzy' ? 'Reef Docks' : `${eventCompass.dist}m ${eventCompass.dir}`}
                </span>
              </span>
            </div>
          )}
        </div>

        {nearestTarget && (
          <div className="inline-flex items-center gap-1.5 bg-hud-scrim/85 border-2 border-gold rounded-full px-3.5 py-1 shadow-md">
            <Compass className="w-4 h-4 text-gold shrink-0" />
            <span className="font-label text-xs sm:text-sm text-on-hud-scrim whitespace-nowrap">
              {nearestTarget.label} · {nearestTarget.actionLabel}
            </span>
          </div>
        )}

        {autosaveNotice && (
          <div className="absolute right-1 top-0 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-hud-scrim/90 text-dark-primary border border-wood-border shadow">
            <Save className="w-3.5 h-3.5" />
            <span className="font-label text-xs whitespace-nowrap">{autosaveNotice}</span>
          </div>
        )}
      </div>

      {/* BOTTOM CONTROLS ROW */}
      <footer className="flex items-end justify-between gap-2 sm:gap-4">
        {/* BOTTOM-LEFT: Touch Virtual Joystick */}
        <div
          ref={joyBaseRef}
          aria-label="Virtual movement joystick"
          role="application"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            activePointerRef.current = e.pointerId;
            updateJoystick(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (activePointerRef.current === e.pointerId) {
              updateJoystick(e.clientX, e.clientY);
            }
          }}
          onPointerUp={(e) => {
            if (activePointerRef.current === e.pointerId) {
              resetJoystick();
            }
          }}
          onPointerCancel={resetJoystick}
          className={`pointer-events-auto relative ${joySize} rounded-full bg-hud-scrim/50 border-2 border-wood-highlight/75 flex items-center justify-center shadow-lg touch-none select-none shrink-0`}
        >
          <ChevronUp className="w-4 h-4 absolute top-1.5 text-on-hud-scrim/70 pointer-events-none" />
          <ChevronDown className="w-4 h-4 absolute bottom-1.5 text-on-hud-scrim/70 pointer-events-none" />
          <ChevronLeft className="w-4 h-4 absolute left-1.5 text-on-hud-scrim/70 pointer-events-none" />
          <ChevronRight className="w-4 h-4 absolute right-1.5 text-on-hud-scrim/70 pointer-events-none" />
          <div
            style={{ transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)` }}
            className="w-13 h-13 sm:w-16 sm:h-16 rounded-full bg-light-surface-container/95 border-4 border-wood-border shadow-md flex items-center justify-center pointer-events-none"
          >
            <div className="w-5 h-5 rounded-full bg-wood-highlight/40" />
          </div>
        </div>

        {/* BOTTOM-CENTER: 6-Slot Numbered Hotbar + Backpack + Craft */}
        <nav
          aria-label="Quick access hotbar"
          className="pointer-events-auto flex items-center gap-1 sm:gap-1.5 bg-hud-scrim/85 border-2 border-wood-border rounded-lg p-1.5 shadow-md overflow-x-auto max-w-[46vw] sm:max-w-none"
        >
          {player.hotbar.slice(0, 6).map((itemId, idx) => {
            const active = player.activeHotbarIndex === idx;
            const count = itemId ? inventory[itemId] || 0 : 0;
            const itemDef = itemId ? ITEMS[itemId] : null;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => onSelectHotbar(idx)}
                aria-label={itemDef ? `${itemDef.name}${active ? ' (Selected)' : ''}` : `Empty slot ${idx + 1}`}
                aria-pressed={active}
                className={`relative w-11 h-11 sm:w-13 sm:h-13 rounded border-2 flex items-center justify-center shrink-0 active:translate-y-0.5 transition-transform duration-75 ${
                  active
                    ? 'bg-light-secondary-container border-gold ring-2 ring-gold'
                    : 'bg-dark-surface-container-high border-wood-border hover:border-wood-highlight'
                }`}
              >
                <span
                  className={`absolute top-0.5 left-1 font-mono text-[10px] font-bold leading-none ${
                    active ? 'text-wood-border' : 'text-on-hud-scrim/70'
                  }`}
                >
                  {idx + 1}
                </span>

                {itemId && count > 0 ? (
                  <>
                    <ItemIcon id={itemId} className="w-7 h-7 sm:w-8 sm:h-8" />
                    {itemDef && !itemDef.equipSlot && (
                      <span className="absolute bottom-0.5 right-1 font-mono text-[11px] font-bold text-gold leading-none tabular-nums drop-shadow-[0_1px_1px_rgba(0,0,0,0.9)]">
                        {count}
                      </span>
                    )}
                  </>
                ) : (
                  <span className="w-2 h-2 rounded-full bg-wood-highlight/25" />
                )}
              </button>
            );
          })}

          <div className="w-px h-8 bg-wood-highlight/40 mx-0.5 shrink-0" />

          <button
            type="button"
            onClick={() => onOpenOverlay('inventory')}
            aria-label="Open Full Inventory"
            title="Inventory Backpack"
            className="w-11 h-11 sm:w-13 sm:h-13 rounded bg-light-secondary text-light-on-secondary border-2 border-wood-border border-b-4 flex items-center justify-center shrink-0 hover:bg-wood-highlight active:translate-y-0.5 active:border-b-2 transition-transform duration-75"
          >
            <Backpack className="w-5 h-5 sm:w-6 sm:h-6" />
          </button>

          <button
            type="button"
            onClick={() => onOpenOverlay('crafting')}
            aria-label="Open Crafting"
            title="Crafting"
            className="w-11 h-11 sm:w-13 sm:h-13 rounded bg-light-primary-container text-light-on-primary border-2 border-wood-border border-b-4 flex items-center justify-center shrink-0 hover:bg-light-primary active:translate-y-0.5 active:border-b-2 transition-transform duration-75"
          >
            <Flame className="w-5 h-5 sm:w-6 sm:h-6 text-gold" />
          </button>
        </nav>

        {/* BOTTOM-RIGHT: Sprint / Dodge / Build / Attack / Interact */}
        <section aria-label="Action buttons" className="pointer-events-auto flex flex-col items-end gap-1.5 shrink-0">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onToggleSprint()}
              aria-label="Toggle Sprint"
              aria-pressed={isSprinting}
              title="Sprint (Shift)"
              className={`${miniActionSize} rounded-full border-2 border-b-4 shadow-md flex flex-col items-center justify-center active:translate-y-0.5 active:border-b-2 transition-transform duration-75 ${
                isSprinting
                  ? 'bg-gold text-on-gold border-wood-border ring-2 ring-white/70'
                  : 'bg-hud-scrim/85 text-on-hud-scrim border-wood-border'
              }`}
            >
              <Wind className="w-4 h-4" />
              <span className="font-label text-[9px] leading-none">Sprint</span>
            </button>

            <button
              type="button"
              onClick={onJump}
              disabled={jumpCooldown > 0}
              aria-label="Jump or Dodge Roll"
              title="Jump / Dodge Roll (Q)"
              className={`${miniActionSize} rounded-full border-2 border-b-4 shadow-md flex flex-col items-center justify-center active:translate-y-0.5 active:border-b-2 transition-transform duration-75 ${
                jumpCooldown > 0
                  ? 'bg-dark-surface-container-high text-dark-on-surface-variant border-wood-border opacity-70'
                  : 'bg-light-tertiary text-light-on-tertiary border-wood-border'
              }`}
            >
              <ArrowUp className="w-4 h-4" />
              <span className="font-label text-[9px] leading-none">
                {jumpCooldown > 0 ? `${jumpCooldown.toFixed(1)}s` : 'Dodge'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onOpenOverlay('building')}
              aria-label="Quick Build Mode"
              title="Build Structures"
              className={`hidden sm:flex ${miniActionSize} rounded-full bg-light-secondary text-light-on-secondary border-2 border-wood-border border-b-4 shadow-md flex-col items-center justify-center hover:bg-wood-highlight active:translate-y-0.5 active:border-b-2 transition-transform duration-75`}
            >
              <Hammer className="w-4 h-4" />
              <span className="font-label text-[9px] leading-none">Build</span>
            </button>
          </div>

          <div className="flex items-end gap-1.5 sm:gap-2.5">
            {onPowerStrike && (
              <button
                type="button"
                onClick={onPowerStrike}
                disabled={powerCooldown > 0}
                aria-label="Whirlwind Power Strike"
                title="Whirlwind Spin Attack (R)"
                className={`${secondaryActionSize} rounded-full border-2 border-b-4 shadow-md flex flex-col items-center justify-center gap-0.5 active:translate-y-0.5 active:border-b-2 transition-transform duration-75 ${
                  powerCooldown > 0
                    ? 'bg-dark-surface-container-high text-dark-on-surface-variant border-wood-border opacity-70'
                    : meters.energy >= 18
                    ? 'bg-gold text-on-gold border-wood-border ring-2 ring-white/60'
                    : 'bg-hud-scrim/85 text-on-hud-scrim border-wood-border opacity-80'
                }`}
              >
                <Sparkles className="w-4 h-4 sm:w-5 sm:h-5" />
                <span className="font-label text-[10px] leading-none tabular-nums">
                  {powerCooldown > 0 ? `${powerCooldown.toFixed(1)}s` : 'Spin'}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={onAttack}
              aria-label="Attack"
              className={`${secondaryActionSize} rounded-full bg-health text-white border-2 border-wood-border border-b-4 shadow-md flex flex-col items-center justify-center gap-0.5 active:translate-y-0.5 active:border-b-2 transition-transform duration-75`}
            >
              <Swords className="w-5 h-5 sm:w-6 sm:h-6" />
              <span className="font-label text-[10px] sm:text-[11px] leading-none">Attack</span>
            </button>

            <button
              type="button"
              onClick={onInteract}
              aria-label={nearestTarget ? `${nearestTarget.label} ${nearestTarget.actionLabel}` : 'Interact'}
              className={`${interactSize} rounded-full border-2 border-b-4 shadow-lg flex flex-col items-center justify-center gap-0.5 active:translate-y-0.5 active:border-b-2 transition-transform duration-75 ${
                nearestTarget
                  ? 'bg-light-primary hover:bg-light-primary-container text-light-on-primary border-wood-border ring-2 ring-gold/60'
                  : 'bg-dark-surface-container-high text-dark-on-surface-variant border-wood-border opacity-85'
              }`}
            >
              <Hand className="w-6 h-6 sm:w-7 sm:h-7" />
              <span className="font-label text-[11px] sm:text-xs leading-none">
                {nearestTarget ? nearestTarget.actionLabel : 'Interact'}
              </span>
            </button>
          </div>
        </section>
      </footer>
    </div>
  );
};
