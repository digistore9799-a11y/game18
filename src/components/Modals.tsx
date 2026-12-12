import React, { useRef, useState } from 'react';
import {
  Anchor,
  Backpack,
  BookOpen,
  CheckCircle2,
  Compass,
  Download,
  Droplets,
  Flame,
  Gamepad2,
  Hammer,
  HeartCrack,
  HelpCircle,
  Home,
  Lock,
  LogOut,
  Map as MapIcon,
  MinusCircle,
  Moon,
  Navigation,
  Play,
  Radar,
  RotateCcw,
  Save,
  Settings,
  Shield,
  ShieldCheck,
  Sliders,
  Sparkles,
  Sprout,
  Sun,
  Swords,
  Trophy,
  Volume2,
  X,
} from 'lucide-react';
import {
  ACHIEVEMENTS,
  ASHPEAK_WORLD_HEIGHT,
  ASHPEAK_WORLD_WIDTH,
  DEFAULT_SETTINGS,
  EMERALD_WORLD_HEIGHT,
  EMERALD_WORLD_WIDTH,
  ITEMS,
  MIST_WORLD_HEIGHT,
  MIST_WORLD_WIDTH,
  RECIPES,
  REGION_META,
  SHADOW_WORLD_HEIGHT,
  SHADOW_WORLD_WIDTH,
  VAULT_WORLD_HEIGHT,
  VAULT_WORLD_WIDTH,
  WAYSTONES,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  detectDeviceGraphicsTier,
} from '../data/gameData';
import { usePWAInstall } from '../hooks/usePWAInstall';
import {
  ControlSize,
  Difficulty,
  GameSettings,
  GameState,
  GraphicsQuality,
  GrassDetail,
  ItemCategory,
  ItemId,
  MilestoneBanner,
  OverlayId,
  RaidIntensityMode,
  RegionId,
  SkillLevels,
  ViewDistanceMode,
  WindStrengthMode,
} from '../types/game';
import {
  CASCADE_STREAM_POINTS,
  getAchievementProgress,
  getIslandCoastlinePoints,
  getSecondaryMainIslandCoastlinePoints,
  MAIN_SEA_BRIDGE,
  MAIN_STREAM_POINTS,
} from '../utils/gameSimulation';
import { AnimalIcon, ItemIcon } from './GameIcons';

const ModalShell: React.FC<{
  label: string;
  maxWidth?: string;
  children: React.ReactNode;
}> = ({ label, maxWidth = 'max-w-5xl', children }) => (
  <div
    role="dialog"
    aria-label={label}
    className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 safe-hud"
  >
    <section
      className={`w-full ${maxWidth} max-h-[92vh] rounded-2xl bg-light-surface-container text-light-on-surface border-4 border-wood-border shadow-2xl p-3.5 sm:p-5 flex flex-col gap-3 overflow-y-auto game-scroll`}
    >
      {children}
    </section>
  </div>
);

/* 1. INVENTORY MODAL */
export const InventoryModal: React.FC<{
  gameState: GameState;
  onClose: () => void;
  onOpenCrafting: () => void;
  onUseOrEat: (id: ItemId) => void;
  onEquip: (id: ItemId) => void;
  onPinToHotbar: (id: ItemId) => void;
}> = ({ gameState, onClose, onOpenCrafting, onUseOrEat, onEquip, onPinToHotbar }) => {
  const [tab, setTab] = useState<'all' | ItemCategory>('all');
  const ownedIds = (Object.keys(gameState.inventory) as ItemId[]).filter(
    (id) => (gameState.inventory[id] || 0) > 0
  );
  const filtered = ownedIds.filter((id) => tab === 'all' || ITEMS[id].category === tab);
  const [selectedId, setSelectedId] = useState<ItemId>(filtered[0] || 'wood');
  const activeItem = ITEMS[selectedId] || ITEMS.wood;
  const activeQty = gameState.inventory[activeItem.id] || 0;
  const isEquipped =
    gameState.player.equippedTool === activeItem.id ||
    gameState.player.equippedArmor === activeItem.id;
  const isPinned = gameState.player.hotbar.includes(activeItem.id);

  return (
    <ModalShell label="Inventory">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-light-outline-variant pb-2.5">
        <div className="flex items-center gap-2.5">
          <Backpack className="w-7 h-7 text-light-secondary" />
          <div>
            <h1 className="font-headline text-2xl sm:text-3xl leading-none">Inventory</h1>
            <p className="font-label text-xs text-light-on-surface-variant">
              Stored locally on device · {ownedIds.length} item types carried
              {gameState.structures.some((s) => s.type === 'storage')
                ? ' · Storage Barn reduces collapse loss to 10%'
                : ''}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenCrafting}
            className="inline-flex items-center gap-1.5 px-3.5 min-h-11 rounded-xl bg-light-secondary text-light-on-secondary border-2 border-wood-border border-b-4 font-label text-sm active:translate-y-0.5"
          >
            <Hammer className="w-4 h-4" />
            <span>Crafting</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-3.5 min-h-11 rounded-xl bg-light-primary-container text-light-on-primary border-2 border-wood-border border-b-4 font-label text-sm active:translate-y-0.5"
          >
            <X className="w-4 h-4" />
            <span>Back to Game</span>
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
        <div className="md:col-span-8 flex flex-col gap-3">
          <div
            role="tablist"
            aria-label="Inventory categories"
            className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-xl bg-light-surface-dim border-2 border-wood-border"
          >
            {(
              [
                ['all', 'All'],
                ['resources', 'Resources'],
                ['food', 'Food'],
                ['tools', 'Tools'],
                ['equipment', 'Gear'],
                ['seeds', 'Seeds'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                role="tab"
                aria-selected={tab === key}
                onClick={() => setTab(key)}
                className={`px-3 min-h-10 rounded-lg font-label text-xs sm:text-sm transition-colors ${
                  tab === key
                    ? 'bg-light-primary-container text-light-on-primary border border-wood-border'
                    : 'text-light-on-surface hover:bg-light-surface-container-high'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
            {filtered.map((id) => {
              const def = ITEMS[id];
              const qty = gameState.inventory[id] || 0;
              const selected = activeItem.id === id;
              const eq =
                gameState.player.equippedTool === id || gameState.player.equippedArmor === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setSelectedId(id)}
                  className={`relative p-2.5 rounded-xl border-2 flex flex-col items-center justify-center gap-1 min-h-22 transition-transform active:scale-95 ${
                    selected
                      ? 'bg-light-primary-container/15 border-light-primary'
                      : 'bg-light-surface-container-low border-wood-border hover:bg-light-surface-container-high'
                  }`}
                >
                  <ItemIcon id={id} className="w-9 h-9" />
                  <span className="font-label text-[11px] text-center leading-tight line-clamp-1">
                    {def.name}
                  </span>
                  <span className="absolute top-1.5 right-1.5 px-1.5 rounded-full bg-gold text-on-gold border border-wood-border font-mono text-[11px] font-bold tabular-nums">
                    {eq ? 'Eq' : qty}
                  </span>
                </button>
              );
            })}
            {filtered.length === 0 && (
              <div className="col-span-full p-6 rounded-xl bg-light-surface-dim/50 border-2 border-dashed border-light-outline-variant text-center font-body text-sm text-light-on-surface-variant">
                No items in this category yet. Gather or craft items on the island!
              </div>
            )}
          </div>
        </div>

        <aside className="md:col-span-4 p-4 rounded-xl bg-light-surface-container-low border-2 border-wood-border shadow flex flex-col gap-3">
          <header className="flex items-center gap-3 border-b border-light-outline-variant pb-2.5">
            <div className="w-14 h-14 rounded-xl bg-light-surface-container-high border-2 border-wood-border flex items-center justify-center shrink-0">
              <ItemIcon id={activeItem.id} className="w-10 h-10" />
            </div>
            <div>
              <h2 className="font-headline text-xl leading-tight">{activeItem.name}</h2>
              <span className="font-label text-xs text-light-on-surface-variant capitalize">
                {activeItem.category} · Qty: {activeQty}
              </span>
            </div>
          </header>

          <p className="font-body text-xs sm:text-sm text-light-on-surface">{activeItem.description}</p>
          <div className="p-2.5 rounded-lg bg-light-surface-dim border border-light-outline-variant font-label text-xs text-light-on-surface-variant">
            {activeItem.usageNote}
          </div>

          <div className="p-2.5 rounded-lg bg-light-surface-container border border-wood-border flex flex-col gap-1 text-xs">
            <div className="flex items-center justify-between font-label">
              <span className="inline-flex items-center gap-1 text-light-on-surface-variant">
                <Swords className="w-3.5 h-3.5 text-health" />
                Equipped Tool
              </span>
              <span className="text-light-on-surface">{ITEMS[gameState.player.equippedTool].name}</span>
            </div>
            <div className="flex items-center justify-between font-label">
              <span className="inline-flex items-center gap-1 text-light-on-surface-variant">
                <Shield className="w-3.5 h-3.5 text-light-tertiary" />
                Armor &amp; Defense
              </span>
              <span className="text-light-on-surface">
                {gameState.player.equippedArmor
                  ? `${ITEMS[gameState.player.equippedArmor].name} (${Math.round(
                      (ITEMS[gameState.player.equippedArmor].defenseBonus || 0) * 100
                    )}%${ITEMS[gameState.player.equippedArmor].weatherProtect ? ' · Weather Guard' : ''})`
                  : 'None (0%)'}
              </span>
            </div>
          </div>

          <footer className="flex flex-col gap-2 pt-1">
            {activeItem.edible && activeQty > 0 && (
              <button
                type="button"
                onClick={() => onUseOrEat(activeItem.id)}
                className="w-full min-h-11 rounded-xl bg-light-primary-container text-light-on-primary border-2 border-wood-border border-b-4 font-label text-sm active:translate-y-0.5"
              >
                {activeItem.id === 'bandage' ? 'Apply Bandage (+42 HP)' : `Eat ${activeItem.name}`}
              </button>
            )}
            {activeItem.equipSlot && activeQty > 0 && (
              <button
                type="button"
                disabled={isEquipped}
                onClick={() => onEquip(activeItem.id)}
                className={`w-full min-h-11 rounded-xl border-2 border-wood-border border-b-4 font-label text-sm ${
                  isEquipped
                    ? 'bg-light-surface-dim text-light-on-surface-variant cursor-default'
                    : 'bg-light-primary-container text-light-on-primary active:translate-y-0.5'
                }`}
              >
                {isEquipped ? 'Currently Equipped' : `Equip ${activeItem.name}`}
              </button>
            )}
            <button
              type="button"
              onClick={() => onPinToHotbar(activeItem.id)}
              className="w-full min-h-11 rounded-xl bg-light-secondary text-light-on-secondary border-2 border-wood-border border-b-4 font-label text-sm active:translate-y-0.5"
            >
              {isPinned ? 'Pinned on Hotbar' : 'Pin to Hotbar'}
            </button>
          </footer>
        </aside>
      </div>
    </ModalShell>
  );
};

/* 2. CRAFTING MODAL */
export const CraftingModal: React.FC<{
  gameState: GameState;
  onClose: () => void;
  onOpenInventory: () => void;
  onCraft: (recipeId: string) => void;
}> = ({ gameState, onClose, onOpenInventory, onCraft }) => {
  const [cat, setCat] = useState<'all' | 'tools' | 'camp_gear' | 'food'>('all');
  const [selectedId, setSelectedId] = useState<string>(RECIPES[0].id);
  const hasWorkshop = gameState.structures.some((s) => s.type === 'workshop');

  const filtered = RECIPES.filter((r) => cat === 'all' || r.category === cat);
  const activeRecipe = RECIPES.find((r) => r.id === selectedId) || filtered[0] || RECIPES[0];
  const outputDef = ITEMS[activeRecipe.outputId];

  const canCraftRecipe = (r: typeof activeRecipe) => {
    if (r.requiresWorkshop && !hasWorkshop) return false;
    return r.ingredients.every((ing) => (gameState.inventory[ing.itemId] || 0) >= ing.qty);
  };

  const activeReady = canCraftRecipe(activeRecipe);

  return (
    <ModalShell label="Crafting">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-light-outline-variant pb-2.5">
        <div className="flex items-center gap-2.5">
          <Hammer className="w-7 h-7 text-light-primary" />
          <div>
            <h1 className="font-headline text-2xl sm:text-3xl leading-none">Crafting</h1>
            <p className="font-label text-xs text-light-on-surface-variant">
              {hasWorkshop
                ? 'Workshop built · Advanced recipes unlocked'
                : 'Craft tools & gear · Build a Workshop for advanced items'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenInventory}
            className="inline-flex items-center gap-1.5 px-3.5 min-h-11 rounded-xl bg-light-secondary text-light-on-secondary border-2 border-wood-border border-b-4 font-label text-sm active:translate-y-0.5"
          >
            <Backpack className="w-4 h-4" />
            <span>Inventory</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-3.5 min-h-11 rounded-xl bg-light-primary-container text-light-on-primary border-2 border-wood-border border-b-4 font-label text-sm active:translate-y-0.5"
          >
            <X className="w-4 h-4" />
            <span>Back to Game</span>
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
        <div className="md:col-span-7 flex flex-col gap-2">
          <div className="flex flex-wrap gap-1.5 p-1.5 rounded-xl bg-light-surface-dim border-2 border-wood-border">
            {(
              [
                ['all', 'All Recipes'],
                ['tools', 'Tools'],
                ['camp_gear', 'Camp & Boat'],
                ['food', 'Food'],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setCat(k)}
                className={`px-3 min-h-9 rounded-lg font-label text-xs sm:text-sm ${
                  cat === k
                    ? 'bg-light-primary-container text-light-on-primary border border-wood-border'
                    : 'text-light-on-surface hover:bg-light-surface-container-high'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-2 max-h-[54vh] overflow-y-auto game-scroll pr-1">
            {filtered.map((r) => {
              const out = ITEMS[r.outputId];
              const ready = canCraftRecipe(r);
              const selected = activeRecipe.id === r.id;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setSelectedId(r.id)}
                  className={`w-full p-3 rounded-xl border-2 flex items-center justify-between gap-2 text-left transition-transform active:scale-[0.99] ${
                    selected
                      ? 'bg-light-primary-container/15 border-light-primary'
                      : ready
                      ? 'bg-light-surface-container-low border-wood-border'
                      : 'bg-light-surface-dim border-light-outline-variant opacity-80'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <ItemIcon id={r.outputId} className="w-9 h-9 shrink-0" />
                    <div>
                      <h2 className="font-title text-sm sm:text-base leading-tight">
                        {out.name} {r.outputQty > 1 ? `×${r.outputQty}` : ''}
                      </h2>
                      <p className="font-label text-xs text-light-on-surface-variant">
                        {r.ingredients.map((i) => `${ITEMS[i.itemId].name} ×${i.qty}`).join(' · ')}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 font-label text-xs px-2.5 py-1 rounded-full ${
                      ready
                        ? 'bg-light-primary-container text-light-on-primary'
                        : r.requiresWorkshop && !hasWorkshop
                        ? 'bg-light-error-container text-light-on-error-container'
                        : 'bg-light-surface-container text-light-on-surface-variant'
                    }`}
                  >
                    {ready ? 'Ready' : r.requiresWorkshop && !hasWorkshop ? 'Need Workshop' : 'Missing'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <aside className="md:col-span-5 p-4 rounded-xl bg-light-surface-container-low border-2 border-wood-border shadow flex flex-col gap-3">
          <header className="flex items-center gap-3 border-b border-light-outline-variant pb-2.5">
            <div className="w-14 h-14 rounded-xl bg-light-surface-container-high border-2 border-wood-border flex items-center justify-center shrink-0">
              <ItemIcon id={activeRecipe.outputId} className="w-10 h-10" />
            </div>
            <div>
              <h2 className="font-headline text-xl leading-tight">{outputDef.name}</h2>
              <span className="font-label text-xs text-light-on-surface-variant">
                +{activeRecipe.xpReward} Crafting XP
              </span>
            </div>
          </header>

          <p className="font-body text-xs sm:text-sm text-light-on-surface">{activeRecipe.description}</p>

          <div className="flex flex-col gap-1.5">
            <span className="font-label text-xs text-light-on-surface-variant">Required Materials</span>
            {activeRecipe.ingredients.map((ing) => {
              const have = gameState.inventory[ing.itemId] || 0;
              const enough = have >= ing.qty;
              return (
                <div
                  key={ing.itemId}
                  className="flex items-center justify-between px-3 py-2 rounded-lg bg-light-surface-container border border-wood-border"
                >
                  <span className="font-body text-xs sm:text-sm">{ITEMS[ing.itemId].name}</span>
                  <span
                    className={`font-mono text-sm font-bold tabular-nums ${
                      enough ? 'text-light-primary' : 'text-light-error'
                    }`}
                  >
                    {have} / {ing.qty}
                  </span>
                </div>
              );
            })}
            {activeRecipe.requiresWorkshop && !hasWorkshop && (
              <div className="p-2 rounded-lg bg-light-error-container text-light-on-error-container font-label text-xs">
                Requires a built Workshop structure at your base.
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={!activeReady}
            onClick={() => onCraft(activeRecipe.id)}
            className={`w-full inline-flex items-center justify-center gap-2 min-h-12 rounded-xl border-2 border-wood-border border-b-4 font-label text-sm transition-transform ${
              activeReady
                ? 'bg-light-primary-container text-light-on-primary active:translate-y-0.5'
                : 'bg-light-surface-dim text-light-on-surface-variant opacity-60 cursor-not-allowed'
            }`}
          >
            <Hammer className="w-4 h-4" />
            <span>Craft {outputDef.name}</span>
          </button>
        </aside>
      </div>
    </ModalShell>
  );
};

/* 3. FARMING & ANIMAL CARE MODAL */
export const FarmingModal: React.FC<{
  gameState: GameState;
  onClose: () => void;
  onPlantPlot: (plotId: string, crop: 'carrots' | 'berries' | 'wheat') => void;
  onWaterPlot: (plotId: string) => void;
  onHarvestPlot: (plotId: string) => void;
  onFeedAnimal: (animalId: string) => void;
  onCollectAnimal: (animalId: string) => void;
}> = ({
  gameState,
  onClose,
  onPlantPlot,
  onWaterPlot,
  onHarvestPlot,
  onFeedAnimal,
  onCollectAnimal,
}) => {
  const [selectedSeed, setSelectedSeed] = useState<'carrots' | 'berries' | 'wheat'>('carrots');
  const seedCounts = {
    carrots: gameState.inventory.carrot_seed || 0,
    berries: gameState.inventory.berry_seed || 0,
    wheat: gameState.inventory.wheat_seed || 0,
  };
  const tamedAnimals = gameState.animals.filter((a) => a.tamed);

  return (
    <ModalShell label="Farming and Animal Care">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-light-outline-variant pb-2.5">
        <div className="flex items-center gap-2.5">
          <Sprout className="w-7 h-7 text-hunger" />
          <div>
            <h1 className="font-headline text-2xl sm:text-3xl leading-none">Farming &amp; Animal Care</h1>
            <p className="font-label text-xs text-light-on-surface-variant">
              Plant crops, water plots, and care for tamed base animals
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-1.5 px-3.5 min-h-11 rounded-xl bg-light-primary-container text-light-on-primary border-2 border-wood-border border-b-4 font-label text-sm active:translate-y-0.5"
        >
          <X className="w-4 h-4" />
          <span>Back to Game</span>
        </button>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
        <div className="md:col-span-7 flex flex-col gap-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-headline text-xl">Base Crop Plots</h2>
            <div className="flex items-center gap-1.5">
              {(
                [
                  ['carrots', 'Carrots'],
                  ['berries', 'Berries'],
                  ['wheat', 'Wheat'],
                ] as const
              ).map(([crop, label]) => (
                <button
                  key={crop}
                  type="button"
                  onClick={() => setSelectedSeed(crop)}
                  className={`px-2.5 py-1 rounded-lg border text-xs font-label ${
                    selectedSeed === crop
                      ? 'bg-light-primary-container text-light-on-primary border-wood-border'
                      : 'bg-light-surface-container-low border-wood-border'
                  }`}
                >
                  {label} ({seedCounts[crop]})
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {gameState.plots.map((plot) => {
              const cropName =
                plot.cropId === 'carrots'
                  ? 'Carrots'
                  : plot.cropId === 'berries'
                  ? 'Berries'
                  : plot.cropId === 'wheat'
                  ? 'Wheat'
                  : 'Empty';

              return (
                <article
                  key={plot.id}
                  className={`p-3 rounded-xl border-2 flex flex-col gap-2 ${
                    plot.state === 'ready'
                      ? 'bg-light-surface-container-low border-light-primary'
                      : plot.state === 'needs_water'
                      ? 'bg-light-surface-container-low border-light-tertiary'
                      : plot.state === 'empty'
                      ? 'bg-light-surface-dim/60 border-dashed border-wood-border'
                      : 'bg-light-surface-container-low border-wood-border'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-title text-sm sm:text-base">
                      {plot.name} · {cropName}
                    </span>
                    <span
                      className={`font-label text-[11px] px-2 py-0.5 rounded-full ${
                        plot.state === 'ready'
                          ? 'bg-light-primary-container text-light-on-primary'
                          : plot.state === 'needs_water'
                          ? 'bg-light-tertiary text-light-on-tertiary'
                          : 'bg-light-surface-dim text-light-on-surface'
                      }`}
                    >
                      {plot.state === 'ready'
                        ? 'Ready'
                        : plot.state === 'needs_water'
                        ? 'Needs Water'
                        : plot.state === 'growing'
                        ? `${Math.round(plot.progress)}%`
                        : 'Empty'}
                    </span>
                  </div>

                  {plot.state === 'ready' && (
                    <button
                      type="button"
                      onClick={() => onHarvestPlot(plot.id)}
                      className="w-full min-h-10 rounded-xl bg-light-primary-container text-light-on-primary border-2 border-wood-border border-b-4 font-label text-sm active:translate-y-0.5"
                    >
                      Harvest {cropName}
                    </button>
                  )}

                  {plot.state === 'needs_water' && (
                    <button
                      type="button"
                      onClick={() => onWaterPlot(plot.id)}
                      className="w-full min-h-10 inline-flex items-center justify-center gap-1.5 rounded-xl bg-light-tertiary text-light-on-tertiary border-2 border-wood-border border-b-4 font-label text-sm active:translate-y-0.5"
                    >
                      <Droplets className="w-4 h-4" />
                      <span>Water Plot</span>
                    </button>
                  )}

                  {plot.state === 'growing' && (
                    <div className="w-full h-3 rounded-full bg-light-surface-dim border border-wood-border overflow-hidden">
                      <div
                        className="h-full bg-hunger transition-all"
                        style={{ width: `${plot.progress}%` }}
                      />
                    </div>
                  )}

                  {plot.state === 'empty' && (
                    <button
                      type="button"
                      disabled={seedCounts[selectedSeed] <= 0}
                      onClick={() => onPlantPlot(plot.id, selectedSeed)}
                      className={`w-full min-h-10 rounded-xl border-2 border-wood-border border-b-4 font-label text-sm ${
                        seedCounts[selectedSeed] > 0
                          ? 'bg-light-secondary text-light-on-secondary active:translate-y-0.5'
                          : 'bg-light-surface-dim text-light-on-surface-variant opacity-60 cursor-not-allowed'
                      }`}
                    >
                      {seedCounts[selectedSeed] > 0
                        ? `Plant ${selectedSeed}`
                        : `No ${selectedSeed} seeds`}
                    </button>
                  )}
                </article>
              );
            })}
          </div>
        </div>

        <aside className="md:col-span-5 flex flex-col gap-2.5">
          <h2 className="font-headline text-xl">Tamed Animals at Base</h2>
          <div className="p-3.5 rounded-xl bg-light-surface-container-low border-2 border-wood-border flex flex-col gap-3">
            {tamedAnimals.map((animal) => (
              <div
                key={animal.id}
                className="flex items-center justify-between gap-2 pb-2.5 border-b last:border-b-0 last:pb-0 border-light-outline-variant"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-12 h-12 rounded-xl bg-light-surface-container border-2 border-wood-border flex items-center justify-center shrink-0">
                    <AnimalIcon species={animal.species} className="w-10 h-10" />
                  </div>
                  <div>
                    <h3 className="font-title text-sm sm:text-base">{animal.name}</h3>
                    <p className="font-label text-xs text-light-primary">
                      Tamed · {animal.produceReady ? 'Gift Ready!' : animal.happy ? 'Happy' : 'Hungry'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  {animal.produceReady && (
                    <button
                      type="button"
                      onClick={() => onCollectAnimal(animal.id)}
                      className="px-3 min-h-10 rounded-xl bg-gold text-on-gold border-2 border-wood-border border-b-4 font-label text-xs active:translate-y-0.5"
                    >
                      Collect
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onFeedAnimal(animal.id)}
                    className="px-3 min-h-10 rounded-xl bg-light-primary-container text-light-on-primary border-2 border-wood-border border-b-4 font-label text-xs active:translate-y-0.5"
                  >
                    Feed
                  </button>
                </div>
              </div>
            ))}
            <p className="font-label text-xs text-light-on-surface-variant">
              Tip: Approach wild Sheep or Rabbits on the island with Berries, Carrots, or Herbs to tame them!
            </p>
          </div>
        </aside>
      </div>
    </ModalShell>
  );
};

/* 4. MAP & ISLAND DISCOVERY MODAL */
export const MapModal: React.FC<{
  gameState: GameState;
  onClose: () => void;
  onLaunchBoat: () => void;
  onVoyage: (destination: RegionId) => void;
  onFastTravel: (waystoneId: string) => void;
}> = ({ gameState, onClose, onLaunchBoat, onVoyage, onFastTravel }) => {
  const hasBoatKit = (gameState.inventory.boat_kit || 0) > 0;
  const activeRegion: RegionId = gameState.activeRegion || 'main';
  const isScouting = gameState.scoutTimer > 0;
  const boatsReady = gameState.mistReefUnlocked;
  const discoveredWaystones = gameState.discoveredWaystones || [];

  const projectMain = (wx: number, wy: number) => ({
    x: 224 + (wx / WORLD_WIDTH) * 320,
    y: 44 + (wy / WORLD_HEIGHT) * 165,
  });

  const projectEmerald = (wx: number, wy: number) => ({
    x: 24 + (wx / EMERALD_WORLD_WIDTH) * 195,
    y: 36 + (wy / EMERALD_WORLD_HEIGHT) * 144,
  });

  const projectMist = (wx: number, wy: number) => ({
    x: 560 + (wx / MIST_WORLD_WIDTH) * 200,
    y: 38 + (wy / MIST_WORLD_HEIGHT) * 140,
  });

  const projectShadow = (wx: number, wy: number) => ({
    x: 24 + (wx / SHADOW_WORLD_WIDTH) * 205,
    y: 256 + (wy / SHADOW_WORLD_HEIGHT) * 172,
  });

  const projectAshpeak = (wx: number, wy: number) => ({
    x: 545 + (wx / ASHPEAK_WORLD_WIDTH) * 215,
    y: 252 + (wy / ASHPEAK_WORLD_HEIGHT) * 172,
  });

  const projectVault = (wx: number, wy: number) => ({
    x: 308 + (wx / VAULT_WORLD_WIDTH) * 190,
    y: 318 + (wy / VAULT_WORLD_HEIGHT) * 130,
  });

  const projectByRegion = (reg: RegionId, wx: number, wy: number) => {
    switch (reg) {
      case 'mist_reef':
        return projectMist(wx, wy);
      case 'shadow_hollow':
        return projectShadow(wx, wy);
      case 'ashpeak_isle':
        return projectAshpeak(wx, wy);
      case 'emerald_jungle':
        return projectEmerald(wx, wy);
      case 'sunken_vault':
        return projectVault(wx, wy);
      default:
        return projectMain(wx, wy);
    }
  };

  const toPolygonPoints = (
    pts: { x: number; y: number }[],
    projector: (wx: number, wy: number) => { x: number; y: number }
  ) =>
    pts
      .map((p) => {
        const mapped = projector(p.x, p.y);
        return `${mapped.x.toFixed(1)},${mapped.y.toFixed(1)}`;
      })
      .join(' ');

  const mainShallowPts = toPolygonPoints(getIslandCoastlinePoints('main', 56, 48), projectMain);
  const mainSandPts = toPolygonPoints(getIslandCoastlinePoints('main', 56, 0), projectMain);
  const mainGrassPts = toPolygonPoints(getIslandCoastlinePoints('main', 56, -75), projectMain);
  const stormShallowPts = toPolygonPoints(
    getSecondaryMainIslandCoastlinePoints(48, 44),
    projectMain
  );
  const stormSandPts = toPolygonPoints(getSecondaryMainIslandCoastlinePoints(48, 0), projectMain);
  const stormGrassPts = toPolygonPoints(
    getSecondaryMainIslandCoastlinePoints(48, -68),
    projectMain
  );

  const emeraldShallowPts = toPolygonPoints(getIslandCoastlinePoints('emerald_jungle', 44, 42), projectEmerald);
  const emeraldSandPts = toPolygonPoints(getIslandCoastlinePoints('emerald_jungle', 44, 0), projectEmerald);
  const emeraldGrassPts = toPolygonPoints(getIslandCoastlinePoints('emerald_jungle', 44, -62), projectEmerald);

  const mistShallowPts = toPolygonPoints(getIslandCoastlinePoints('mist_reef', 44, 42), projectMist);
  const mistSandPts = toPolygonPoints(getIslandCoastlinePoints('mist_reef', 44, 0), projectMist);
  const mistGrassPts = toPolygonPoints(getIslandCoastlinePoints('mist_reef', 44, -60), projectMist);

  const shadowShallowPts = toPolygonPoints(getIslandCoastlinePoints('shadow_hollow', 48, 44), projectShadow);
  const shadowSandPts = toPolygonPoints(getIslandCoastlinePoints('shadow_hollow', 48, 0), projectShadow);
  const shadowGrassPts = toPolygonPoints(getIslandCoastlinePoints('shadow_hollow', 48, -65), projectShadow);

  const ashShallowPts = toPolygonPoints(getIslandCoastlinePoints('ashpeak_isle', 48, 42), projectAshpeak);
  const ashSandPts = toPolygonPoints(getIslandCoastlinePoints('ashpeak_isle', 48, 0), projectAshpeak);
  const ashGrassPts = toPolygonPoints(getIslandCoastlinePoints('ashpeak_isle', 48, -65), projectAshpeak);

  const vaultPts = toPolygonPoints(getIslandCoastlinePoints('sunken_vault', 44, 0), projectVault);

  const streamPath = MAIN_STREAM_POINTS.map(([wx, wy], idx) => {
    const p = projectMain(wx, wy);
    return `${idx === 0 ? 'M' : 'L'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
  }).join(' ');

  const cascadePath = CASCADE_STREAM_POINTS.map(([wx, wy], idx) => {
    const p = projectMain(wx, wy);
    return `${idx === 0 ? 'M' : 'L'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
  }).join(' ');

  const ruinsPin = projectMain(1950, 810);
  const pondPin = projectMain(2160, 1360);
  const lakeNePin = projectMain(2820, 840);
  const dockPin = projectMain(1920, 2240);
  const emeraldDockPin = projectEmerald(390, 960);
  const emeraldTemplePin = projectEmerald(1580, 680);
  const mistDockPin = projectMist(425, 750);
  const mistObeliskPin = projectMist(1210, 510);
  const shadowDockPin = projectShadow(430, 1090);
  const ashDockPin = projectAshpeak(430, 1010);

  const playerPin = projectByRegion(activeRegion, gameState.player.x, gameState.player.y);

  const scoutNodes = isScouting
    ? gameState.nodes.filter(
        (n) =>
          (n.region || 'main') === activeRegion &&
          n.hp > 0 &&
          (Boolean(n.clueId || n.bookId) ||
            n.type === 'ruin_relic' ||
            n.type === 'metal_vein' ||
            n.type === 'obsidian_vein' ||
            n.type === 'ancient_chest' ||
            n.type === 'treasure_buried' ||
            n.type === 'reef_crystal' ||
            n.type === 'mist_obelisk')
      )
    : [];

  const surfaceIslands: { id: RegionId; buttonColor: string }[] = [
    { id: 'main', buttonColor: 'bg-light-primary-container text-light-on-primary' },
    { id: 'mist_reef', buttonColor: 'bg-light-tertiary text-light-on-tertiary' },
    { id: 'shadow_hollow', buttonColor: 'bg-light-secondary text-light-on-secondary' },
    { id: 'ashpeak_isle', buttonColor: 'bg-light-error text-light-on-error' },
    { id: 'emerald_jungle', buttonColor: 'bg-light-primary text-light-on-primary' },
  ];

  return (
    <ModalShell label="Map and Archipelago Discovery">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-light-outline-variant pb-2.5">
        <div className="flex items-center gap-2.5">
          <MapIcon className="w-7 h-7 text-light-tertiary" />
          <div>
            <h1 className="font-headline text-2xl sm:text-3xl leading-none">Archipelago &amp; Cavern Map</h1>
            <p className="font-label text-xs text-light-on-surface-variant">
              Charted {gameState.discoveredZones.length} Zones · Waystones {discoveredWaystones.length}/{WAYSTONES.length} · Active:{' '}
              {REGION_META[activeRegion].name}
              {isScouting ? ` · Scout (${Math.ceil(gameState.scoutTimer)}s)` : ''}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-1.5 px-3.5 min-h-11 rounded-xl bg-light-primary-container text-light-on-primary border-2 border-wood-border border-b-4 font-label text-sm active:translate-y-0.5"
        >
          <X className="w-4 h-4" />
          <span>Back to Game</span>
        </button>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
        <div className="md:col-span-8 relative rounded-xl border-2 border-wood-border overflow-hidden bg-light-tertiary-container flex items-center justify-center">
          <svg viewBox="0 0 800 480" className="w-full h-full" aria-label="Archipelago map">
            <defs>
              <clipPath id="playerPortraitClip">
                <circle cx={playerPin.x} cy={playerPin.y} r="14" />
              </clipPath>
            </defs>
            <rect width="800" height="480" fill="#0B5E9C" />

            {/* Starter Island + Great Sea Bridge + Stormfang Citadel Isle (Top-Center) */}
            <polygon points={mainShallowPts} fill="#2BB5E8" />
            <polygon points={stormShallowPts} fill="#2297C9" />
            <polygon points={mainSandPts} fill="#F2CF7E" />
            <polygon points={mainGrassPts} fill="#5CA232" />
            <polygon points={stormSandPts} fill="#D8BD7F" />
            <polygon points={stormGrassPts} fill="#366E3E" />
            <line
              x1={projectMain(MAIN_SEA_BRIDGE.xMin, MAIN_SEA_BRIDGE.yCenter).x}
              y1={projectMain(MAIN_SEA_BRIDGE.xMin, MAIN_SEA_BRIDGE.yCenter).y}
              x2={projectMain(MAIN_SEA_BRIDGE.xMax, MAIN_SEA_BRIDGE.yCenter).x}
              y2={projectMain(MAIN_SEA_BRIDGE.xMax, MAIN_SEA_BRIDGE.yCenter).y}
              stroke="#C97E3B"
              strokeWidth="4.5"
              strokeLinecap="round"
            />
            <line
              x1={projectMain(MAIN_SEA_BRIDGE.xMin, MAIN_SEA_BRIDGE.yCenter).x}
              y1={projectMain(MAIN_SEA_BRIDGE.xMin, MAIN_SEA_BRIDGE.yCenter).y}
              x2={projectMain(MAIN_SEA_BRIDGE.xMax, MAIN_SEA_BRIDGE.yCenter).x}
              y2={projectMain(MAIN_SEA_BRIDGE.xMax, MAIN_SEA_BRIDGE.yCenter).y}
              stroke="#FFE082"
              strokeWidth="1.4"
              strokeDasharray="3 3"
            />
            <path d={streamPath} stroke="#1E88E5" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <path d={cascadePath} stroke="#29B6F6" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <ellipse cx={pondPin.x} cy={pondPin.y} rx="9" ry="6" fill="#1E88E5" stroke="#FFFFFF" strokeWidth="1" />
            <ellipse cx={lakeNePin.x} cy={lakeNePin.y} rx="8" ry="6" fill="#29B6F6" stroke="#FFFFFF" strokeWidth="1" />
            <rect x={ruinsPin.x - 13} y={ruinsPin.y - 7} width="26" height="14" rx="3" fill="#90A4AE" stroke="#37474F" strokeWidth="1.4" />
            <text x={ruinsPin.x} y={ruinsPin.y - 10} textAnchor="middle" fill="#FFFFFF" fontSize="9" fontWeight="bold">
              Northern Ruins
            </text>
            <rect x={dockPin.x - 8} y={dockPin.y - 5} width="16" height="10" rx="3" fill="#A05A2C" stroke="#4C2700" strokeWidth="1.4" />
            <text x="318" y="24" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="bold">
              Starter Island
            </text>
            <text x="482" y="24" textAnchor="middle" fill="#FFCCBC" fontSize="10.5" fontWeight="bold">
              Stormfang Citadel
            </text>
            <text x="420" y="138" textAnchor="middle" fill="#FFE082" fontSize="8.5" fontWeight="bold">
              Sea Bridge
            </text>

            {/* Placed Player Structures */}
            {gameState.structures.map((st) => {
              const p = projectMain(st.x, st.y);
              const color =
                st.type === 'campfire' || st.type === 'torch_post'
                  ? '#FF7043'
                  : st.type === 'house'
                  ? '#FFB74D'
                  : st.type === 'watchtower'
                  ? '#F5B82E'
                  : st.type === 'well' || st.type === 'bridge'
                  ? '#4DD0E1'
                  : '#D7CCC8';
              return (
                <circle
                  key={st.id}
                  cx={p.x}
                  cy={p.y}
                  r={st.type === 'house' || st.type === 'watchtower' ? 4 : 2.8}
                  fill={color}
                  stroke="#3E2723"
                  strokeWidth="1.1"
                />
              );
            })}

            {/* Emerald Canopy (Top-Left) */}
            <g opacity={boatsReady ? 1 : 0.7}>
              <polygon points={emeraldShallowPts} fill="#1CA9C9" />
              <polygon points={emeraldSandPts} fill="#EED08B" />
              <polygon points={emeraldGrassPts} fill="#257D3B" />
              <rect x={emeraldDockPin.x - 6} y={emeraldDockPin.y - 5} width="12" height="10" rx="2" fill="#A05A2C" stroke="#4C2700" strokeWidth="1.2" />
              <circle cx={emeraldTemplePin.x} cy={emeraldTemplePin.y} r="4.5" fill="#69F0AE" stroke="#1B5E20" strokeWidth="1.2" />
              <text x="122" y="24" textAnchor="middle" fill="#E8F5E9" fontSize="10.5" fontWeight="bold">
                Emerald Canopy {boatsReady ? '' : '(Locked)'}
              </text>
            </g>

            {/* Mist Reef (Top-Right) */}
            <g opacity={boatsReady ? 1 : 0.7}>
              <polygon points={mistShallowPts} fill="#2BB5E8" />
              <polygon points={mistSandPts} fill="#F2CF7E" />
              <polygon points={mistGrassPts} fill="#388E3C" />
              <rect x={mistDockPin.x - 6} y={mistDockPin.y - 5} width="12" height="10" rx="2" fill="#A05A2C" stroke="#4C2700" strokeWidth="1.2" />
              <circle cx={mistObeliskPin.x} cy={mistObeliskPin.y} r="4.5" fill="#4DD0E1" stroke="#FFFFFF" strokeWidth="1.2" />
              <text x="660" y="24" textAnchor="middle" fill="#FFFFFF" fontSize="10.5" fontWeight="bold">
                Mist Reef {boatsReady ? '' : '(Locked)'}
              </text>
            </g>

            {/* Shadow Hollow (Bottom-Left) */}
            <g opacity={boatsReady ? 1 : 0.7}>
              <polygon points={shadowShallowPts} fill="#1E5252" />
              <polygon points={shadowSandPts} fill="#8E7D60" />
              <polygon points={shadowGrassPts} fill="#3D5C3A" />
              <rect x={shadowDockPin.x - 6} y={shadowDockPin.y - 5} width="12" height="10" rx="2" fill="#A05A2C" stroke="#4C2700" strokeWidth="1.2" />
              <text x="126" y="245" textAnchor="middle" fill="#E0F2F1" fontSize="10.5" fontWeight="bold">
                Shadow Hollow {boatsReady ? '' : '(Locked)'}
              </text>
            </g>

            {/* Ashpeak Isle (Bottom-Right) */}
            <g opacity={boatsReady ? 1 : 0.7}>
              <polygon points={ashShallowPts} fill="#37474F" />
              <polygon points={ashSandPts} fill="#524C48" />
              <polygon points={ashGrassPts} fill="#332F2D" />
              <circle cx={projectAshpeak(1560, 810).x} cy={projectAshpeak(1560, 810).y} r="9" fill="#FF5722" fillOpacity="0.8" />
              <rect x={ashDockPin.x - 6} y={ashDockPin.y - 5} width="12" height="10" rx="2" fill="#A05A2C" stroke="#4C2700" strokeWidth="1.2" />
              <text x="652" y="242" textAnchor="middle" fill="#FFCCBC" fontSize="10.5" fontWeight="bold">
                Ashpeak Isle {boatsReady ? '' : '(Locked)'}
              </text>
            </g>

            {/* Sunken Vault Underground Inset (Bottom-Center) */}
            <g opacity={gameState.sunkenVaultUnlocked || activeRegion === 'sunken_vault' ? 1 : 0.72}>
              <rect x="292" y="302" width="222" height="162" rx="12" fill="#11141E" stroke="#4DD0E1" strokeWidth="1.8" strokeDasharray="4 4" />
              <polygon points={vaultPts} fill="#363C4E" stroke="#1B1E28" strokeWidth="2" />
              <text x="403" y="456" textAnchor="middle" fill="#80DEEA" fontSize="10" fontWeight="bold">
                Sunken Vault (Underground)
              </text>
            </g>

            {/* Sailing Routes */}
            <g stroke="#F5B82E" strokeWidth="2" strokeDasharray="6 6" fill="none" opacity="0.85">
              <path d={`M${dockPin.x - 8} ${dockPin.y} Q230 190 ${emeraldDockPin.x + 8} ${emeraldDockPin.y}`} />
              <path d={`M${dockPin.x + 8} ${dockPin.y} Q520 180 ${mistDockPin.x} ${mistDockPin.y}`} />
              <path d={`M${dockPin.x - 8} ${dockPin.y} Q265 280 ${shadowDockPin.x + 8} ${shadowDockPin.y}`} />
              <path d={`M${dockPin.x + 8} ${dockPin.y} Q515 275 ${ashDockPin.x - 8} ${ashDockPin.y}`} />
            </g>

            {/* Ancient Waystone Markers */}
            {WAYSTONES.map((ws) => {
              const p = projectByRegion(ws.region, ws.x, ws.y);
              const attuned = discoveredWaystones.includes(ws.id);
              return (
                <g key={ws.id}>
                  <polygon
                    points={`${p.x},${p.y - 5} ${p.x + 4},${p.y} ${p.x},${p.y + 5} ${p.x - 4},${p.y}`}
                    fill={attuned ? '#4DD0E1' : '#90A4AE'}
                    stroke="#0F172A"
                    strokeWidth="1.1"
                  />
                </g>
              );
            })}

            {/* Watchtower Scouted Clues & Rare Nodes */}
            {scoutNodes.map((n) => {
              const p = projectByRegion(activeRegion, n.x, n.y);
              const isClue =
                Boolean(n.clueId || n.bookId) ||
                n.type === 'mist_obelisk' ||
                n.type === 'ancient_chest' ||
                n.type === 'treasure_buried';
              return (
                <g key={n.id}>
                  <circle cx={p.x} cy={p.y} r="8" fill="none" stroke={isClue ? '#F5B82E' : '#4DD0E1'} strokeWidth="2" />
                  <circle cx={p.x} cy={p.y} r="3" fill={isClue ? '#F5B82E' : '#4DD0E1'} />
                </g>
              );
            })}

            {/* Live Player Pin */}
            <g>
              <circle cx={playerPin.x} cy={playerPin.y} r="17" fill="#F5B82E" stroke="#3E2723" strokeWidth="2.5" />
              <image
                href="/assets/game/explorer_portrait.png"
                x={playerPin.x - 14}
                y={playerPin.y - 14}
                width="28"
                height="28"
                clipPath="url(#playerPortraitClip)"
                preserveAspectRatio="xMidYMid slice"
              />
              <rect x={playerPin.x - 18} y={playerPin.y + 18} width="36" height="14" rx="5" fill="#1B1108" stroke="#F5B82E" strokeWidth="1" />
              <text x={playerPin.x} y={playerPin.y + 28} textAnchor="middle" fill="#F5B82E" fontSize="9.5" fontWeight="bold">
                YOU
              </text>
            </g>
          </svg>
        </div>

        <aside className="md:col-span-4 flex flex-col gap-2 max-h-[60vh] overflow-y-auto game-scroll pr-1">
          {!boatsReady && (
            <article className="p-3 rounded-xl bg-light-surface-container-low border-2 border-gold flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <h2 className="font-title text-sm">Outrigger Boat Unlock</h2>
                <Anchor className="w-4 h-4 text-light-tertiary" />
              </div>
              <p className="font-body text-xs text-light-on-surface-variant">
                {hasBoatKit || gameState.boatBuilt
                  ? 'Launch your Outrigger Boat to unlock Mist Reef, Shadow Hollow, Ashpeak Isle, and Emerald Canopy!'
                  : 'Craft an Outrigger Boat Kit at your Workshop to sail across the archipelago.'}
              </p>
              {(hasBoatKit || gameState.boatBuilt) && (
                <button
                  type="button"
                  onClick={onLaunchBoat}
                  className="w-full min-h-10 inline-flex items-center justify-center gap-1.5 rounded-xl bg-light-primary-container text-light-on-primary border-2 border-wood-border border-b-4 font-label text-xs active:translate-y-0.5"
                >
                  <Anchor className="w-4 h-4" />
                  <span>Launch Boat &amp; Chart Islands</span>
                </button>
              )}
            </article>
          )}

          {/* Ancient Waystones Fast Travel */}
          <article className="p-2.5 rounded-xl bg-light-surface-container-low border-2 border-light-tertiary flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <h2 className="font-title text-sm inline-flex items-center gap-1.5">
                <Navigation className="w-4 h-4 text-light-tertiary" />
                <span>Waystone Fast Travel</span>
              </h2>
              <span className="font-mono text-[11px] font-bold text-light-tertiary">
                {discoveredWaystones.length}/{WAYSTONES.length}
              </span>
            </div>
            {discoveredWaystones.length === 0 ? (
              <p className="font-body text-[11px] text-light-on-surface-variant">
                Approach glowing stone Waystones around the islands and press Attune to unlock instant fast travel.
              </p>
            ) : (
              <div className="flex flex-col gap-1">
                {WAYSTONES.filter((ws) => discoveredWaystones.includes(ws.id)).map((ws) => (
                  <button
                    key={ws.id}
                    type="button"
                    onClick={() => onFastTravel(ws.id)}
                    className="w-full px-2.5 min-h-9 rounded-lg bg-light-tertiary text-light-on-tertiary border border-wood-border font-label text-[11px] flex items-center justify-between active:translate-y-0.5"
                  >
                    <span className="truncate">{ws.name}</span>
                    <span className="shrink-0 opacity-90">Travel</span>
                  </button>
                ))}
              </div>
            )}
          </article>

          {surfaceIslands.map(({ id, buttonColor }) => {
            const meta = REGION_META[id];
            const isHere = activeRegion === id;
            const unlocked = id === 'main' || boatsReady;
            return (
              <article
                key={id}
                className={`p-2.5 rounded-xl border-2 ${
                  isHere
                    ? 'bg-light-surface-container-low border-light-primary'
                    : unlocked
                    ? 'bg-light-surface-container-low border-wood-border'
                    : 'bg-light-surface-dim border-wood-border opacity-85'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-title text-sm">{meta.name}</h2>
                  <span className="font-label text-[10px] px-2 py-0.5 rounded-full bg-light-surface-dim border border-wood-border">
                    {isHere ? 'Here Now' : meta.danger}
                  </span>
                </div>
                <p className="mt-0.5 font-body text-[11px] text-light-on-surface-variant">
                  {meta.environmentNote}
                </p>
                {unlocked && !isHere && (
                  <button
                    type="button"
                    onClick={() => onVoyage(id)}
                    className={`mt-2 w-full min-h-9 inline-flex items-center justify-center gap-1.5 rounded-lg ${buttonColor} border-2 border-wood-border border-b-4 font-label text-xs active:translate-y-0.5`}
                  >
                    <Compass className="w-3.5 h-3.5" />
                    <span>Sail to {meta.name}</span>
                  </button>
                )}
              </article>
            );
          })}

          <article className="p-2.5 rounded-xl bg-light-surface-dim border-2 border-wood-border">
            <div className="flex items-center justify-between">
              <h2 className="font-title text-sm">{REGION_META.sunken_vault.name}</h2>
              <span className="font-label text-[10px] px-2 py-0.5 rounded-full bg-light-surface-container border border-wood-border">
                {activeRegion === 'sunken_vault' ? 'Here Now' : 'Cavern'}
              </span>
            </div>
            <p className="mt-0.5 font-body text-[11px] text-light-on-surface-variant">
              Reached on foot via the Cavern Entrance at Starter Island&apos;s Northern Stone Ruins or Ashpeak Isle. Bring a Torch or Lantern!
            </p>
          </article>

          <article className="p-2.5 rounded-xl bg-light-surface-dim border-2 border-wood-border">
            <div className="flex items-center justify-between">
              <h2 className="font-title text-sm">Watchtower Scouting</h2>
              <Radar className={`w-4 h-4 ${isScouting ? 'text-gold' : 'text-light-on-surface-variant'}`} />
            </div>
            <p className="mt-0.5 font-body text-[11px] text-light-on-surface-variant">
              {isScouting
                ? `Active (${Math.ceil(gameState.scoutTimer)}s): Gold rings mark Story Clues, Chests & Treasures; Cyan dots mark rare veins.`
                : 'Interact with a Watchtower at base to reveal Story Clues and rare veins on your map & compass.'}
            </p>
          </article>
        </aside>
      </div>
    </ModalShell>
  );
};

/* 5. SKILLS & PROGRESSION MODAL */
export const SkillsModal: React.FC<{
  gameState: GameState;
  onClose: () => void;
  onUpgradeSkill: (key: keyof SkillLevels) => void;
}> = ({ gameState, onClose, onUpgradeSkill }) => {
  const { player, skills, books } = gameState;
  const xpPct = Math.min(100, Math.round((player.xp / player.xpToNext) * 100));

  const skillMeta: { key: keyof SkillLevels; title: string; desc: string }[] = [
    { key: 'gathering', title: 'Gathering', desc: 'Faster wood chopping and stone mining.' },
    { key: 'crafting', title: 'Crafting', desc: 'Sturdier builds & bonus crafting XP.' },
    { key: 'farming', title: 'Farming & Care', desc: 'Higher crop yield and happy animals.' },
    { key: 'combat', title: 'Combat', desc: 'Stronger axe & spear strikes against threats.' },
  ];

  return (
    <ModalShell label="Skills and Progression">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-light-outline-variant pb-2.5">
        <div className="flex items-center gap-3">
          <img
            src="/assets/game/explorer_portrait.png"
            alt="Explorer"
            className="w-12 h-12 rounded-full object-cover border-2 border-wood-border"
          />
          <div>
            <h1 className="font-headline text-2xl sm:text-3xl leading-none">Skills &amp; Progression</h1>
            <p className="font-label text-xs text-light-on-surface-variant">
              Available Skill Points: <strong className="text-light-primary">{player.skillPoints}</strong>
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-1.5 px-3.5 min-h-11 rounded-xl bg-light-primary-container text-light-on-primary border-2 border-wood-border border-b-4 font-label text-sm active:translate-y-0.5"
        >
          <X className="w-4 h-4" />
          <span>Back to Game</span>
        </button>
      </header>

      <div className="p-3 rounded-xl bg-light-surface-container-low border-2 border-wood-border flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="px-3 py-1 rounded-full bg-gold text-on-gold border-2 border-wood-border font-mono text-sm font-bold tabular-nums">
            LVL {player.level}
          </span>
          <span className="font-title text-sm sm:text-base">Island Survivor</span>
        </div>
        <div className="flex-1 min-w-[160px] h-4 rounded-full bg-light-surface-dim border-2 border-wood-border overflow-hidden">
          <div className="h-full bg-light-primary-container transition-all" style={{ width: `${xpPct}%` }} />
        </div>
        <span className="font-mono text-xs sm:text-sm font-bold tabular-nums">
          {player.xp} / {player.xpToNext} XP
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
        <div className="md:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {skillMeta.map((s) => {
            const tier = skills[s.key];
            const canUpgrade = player.skillPoints > 0 && tier < 5;
            return (
              <article
                key={s.key}
                className="p-3 rounded-xl bg-light-surface-container-low border-2 border-wood-border flex flex-col gap-2"
              >
                <div className="flex items-center justify-between">
                  <h2 className="font-title text-base">{s.title}</h2>
                  <span className="font-label text-xs px-2.5 py-0.5 rounded-full bg-light-primary-container text-light-on-primary">
                    Tier {tier}
                  </span>
                </div>
                <p className="font-body text-xs text-light-on-surface-variant">{s.desc}</p>
                <button
                  type="button"
                  disabled={!canUpgrade}
                  onClick={() => onUpgradeSkill(s.key)}
                  className={`w-full min-h-10 rounded-xl border-2 border-b-4 font-label text-xs ${
                    canUpgrade
                      ? 'bg-light-primary-container text-light-on-primary border-wood-border active:translate-y-0.5'
                      : 'bg-light-surface-dim text-light-on-surface-variant border-light-outline-variant cursor-not-allowed'
                  }`}
                >
                  {tier >= 5 ? 'Max Tier' : canUpgrade ? 'Upgrade Skill (1 SP)' : 'Need Skill Point'}
                </button>
              </article>
            );
          })}
        </div>

        <aside className="md:col-span-5 p-3.5 rounded-xl bg-light-surface-container-low border-2 border-wood-border flex flex-col gap-2.5">
          <div className="flex items-center gap-2 border-b border-light-outline-variant pb-2">
            <BookOpen className="w-5 h-5 text-light-secondary" />
            <h2 className="font-headline text-xl">Books &amp; Learning Items</h2>
          </div>
          {books.map((b) => (
            <div
              key={b.id}
              className={`p-2.5 rounded-lg border flex items-center justify-between gap-2 ${
                b.discovered
                  ? 'bg-light-surface-container border-wood-border'
                  : 'bg-light-surface-dim border-light-outline-variant'
              }`}
            >
              <div>
                <h3 className="font-title text-sm">{b.title}</h3>
                <p className="font-label text-xs text-light-on-surface-variant">
                  {b.discovered ? `Discovered · ${b.bonusText}` : `Undiscovered · ${b.locationHint}`}
                </p>
              </div>
              {b.discovered ? (
                <CheckCircle2 className="w-5 h-5 text-light-primary shrink-0" />
              ) : (
                <Lock className="w-4 h-4 text-light-on-surface-variant shrink-0" />
              )}
            </div>
          ))}
        </aside>
      </div>

      <section className="p-3.5 rounded-xl bg-light-surface-container-low border-2 border-wood-border flex flex-col gap-2.5">
        <div className="flex items-center justify-between border-b border-light-outline-variant pb-1.5">
          <h2 className="font-headline text-xl">Expedition Ledger</h2>
          <span className="font-label text-xs text-light-on-surface-variant">
            Day {gameState.day} · {gameState.discoveredZones.length} Zones Charted
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {[
            { label: 'Crops Harvested', value: gameState.stats.cropsHarvested },
            { label: 'Reef Fish Caught', value: gameState.stats.fishCaught || 0 },
            { label: 'Animals Tamed', value: gameState.stats.animalsTamed },
            { label: 'Threats Defeated', value: gameState.stats.enemiesDefeated },
            { label: 'Chests & Treasures', value: gameState.stats.chestsLooted || 0 },
            { label: 'Waystones Attuned', value: gameState.discoveredWaystones?.length || 0 },
            { label: 'Items Crafted', value: gameState.stats.itemsCrafted },
            { label: 'Base Structures', value: gameState.structures.length },
          ].map((entry) => (
            <div
              key={entry.label}
              className="p-2.5 rounded-lg bg-light-surface-container border border-light-outline-variant flex items-center justify-between gap-2"
            >
              <span className="font-label text-xs text-light-on-surface-variant">{entry.label}</span>
              <span className="font-mono text-sm font-bold tabular-nums text-light-primary">
                {entry.value}
              </span>
            </div>
          ))}
        </div>
      </section>
    </ModalShell>
  );
};

/* 6. MISSIONS, STORY CLUES & ACHIEVEMENTS MODAL */
export const MissionsModal: React.FC<{
  gameState: GameState;
  onClose: () => void;
}> = ({ gameState, onClose }) => {
  const [viewTab, setViewTab] = useState<'journal' | 'achievements'>('journal');
  const hasShelterOrFire =
    gameState.structures.some((s) => s.type === 'house') &&
    gameState.structures.some((s) => s.type === 'campfire');

  const discoveredClueCount = gameState.clues.filter((c) => c.discovered).length;
  const unlockedAchs = gameState.achievementsUnlocked || [];
  const tasks = [
    {
      title: 'Build a Shelter & Campfire',
      desc: 'Establish a safe base with a Shelter House and Campfire.',
      done: hasShelterOrFire,
      badge: hasShelterOrFire ? 'Done' : 'In Progress',
    },
    {
      title: 'Harvest Your First Crop',
      desc: 'Plant, water, and harvest food at your base farm plot.',
      done: gameState.stats.cropsHarvested > 0,
      badge: gameState.stats.cropsHarvested > 0 ? 'Done' : 'In Progress',
    },
    {
      title: 'Tame Wild Island Animals',
      desc: 'Offer berries, carrots, or herbs to a wild sheep or rabbit.',
      done: gameState.stats.animalsTamed >= 2,
      badge: `${gameState.stats.animalsTamed}/2`,
    },
    {
      title: 'Sail to Mist Reef',
      desc: 'Craft an Outrigger Boat Kit, launch at the Southern Dock, and voyage to Mist Reef.',
      done: gameState.discoveredZones.includes('Mist Reef Outpost'),
      badge: gameState.discoveredZones.includes('Mist Reef Outpost')
        ? 'Charted'
        : gameState.mistReefUnlocked
        ? 'Ready to Sail'
        : 'Long-Term',
    },
    {
      title: 'Explore Shadow Hollow',
      desc: 'Sail to Shadow Hollow and investigate the Abandoned Hollow Town.',
      done: gameState.discoveredZones.includes('Abandoned Hollow Town') || gameState.discoveredZones.includes('Shadow Hollow Woods'),
      badge: gameState.shadowHollowUnlocked || gameState.mistReefUnlocked ? 'Voyage Ready' : 'Boat Needed',
    },
    {
      title: 'Brave Ashpeak Caldera',
      desc: 'Mine Obsidian Veins and survive the Ashpeak volcanic cliffs.',
      done: gameState.discoveredZones.includes('Ashpeak Caldera') || gameState.discoveredZones.includes('Cinder Landing'),
      badge: gameState.ashpeakUnlocked || gameState.mistReefUnlocked ? 'Voyage Ready' : 'Boat Needed',
    },
    {
      title: 'Chart Emerald Canopy',
      desc: 'Sail to Emerald Canopy, harvest jungle treasures, and inspect the Jade Temple Obelisk.',
      done: gameState.discoveredZones.includes('Jade Temple Ruins') || gameState.discoveredZones.includes('Emerald Canopy'),
      badge: gameState.emeraldJungleUnlocked || gameState.mistReefUnlocked ? 'Voyage Ready' : 'Boat Needed',
    },
    {
      title: 'Descend into Sunken Vault',
      desc: 'Find the cavern entrance at Northern Stone Ruins or Ashpeak Isle.',
      done: gameState.discoveredZones.includes('Sunken Vault Caverns') || Boolean(gameState.sunkenVaultUnlocked),
      badge: 'Secret Cavern',
    },
    {
      title: 'Recover Lost Memories',
      desc: 'Inspect ruins, temples, abandoned camps, and ancient shrines to piece together your past.',
      done: discoveredClueCount >= gameState.clues.length,
      badge: `${discoveredClueCount}/${gameState.clues.length}`,
    },
  ];

  return (
    <ModalShell label="Journal and Story Clues">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-light-outline-variant pb-2.5">
        <div className="flex items-center gap-2.5">
          <BookOpen className="w-7 h-7 text-light-secondary" />
          <div>
            <h1 className="font-headline text-2xl sm:text-3xl leading-none">Journal, Clues &amp; Feats</h1>
            <p className="font-label text-xs text-light-on-surface-variant">
              Clues {discoveredClueCount}/{gameState.clues.length} · Achievements {unlockedAchs.length}/{ACHIEVEMENTS.length} · Zones {gameState.discoveredZones.length}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-light-surface-dim border-2 border-wood-border">
            <button
              type="button"
              onClick={() => setViewTab('journal')}
              className={`px-3 min-h-9 rounded-lg font-label text-xs ${
                viewTab === 'journal'
                  ? 'bg-light-primary-container text-light-on-primary border border-wood-border'
                  : 'text-light-on-surface'
              }`}
            >
              Clues &amp; Tasks
            </button>
            <button
              type="button"
              onClick={() => setViewTab('achievements')}
              className={`px-3 min-h-9 rounded-lg font-label text-xs inline-flex items-center gap-1 ${
                viewTab === 'achievements'
                  ? 'bg-gold text-on-gold border border-wood-border'
                  : 'text-light-on-surface'
              }`}
            >
              <Trophy className="w-3.5 h-3.5" />
              <span>Achievements ({unlockedAchs.length}/{ACHIEVEMENTS.length})</span>
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-3.5 min-h-11 rounded-xl bg-light-primary-container text-light-on-primary border-2 border-wood-border border-b-4 font-label text-sm active:translate-y-0.5"
          >
            <X className="w-4 h-4" />
            <span>Back to Game</span>
          </button>
        </div>
      </header>

      {viewTab === 'journal' ? (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
          <div className="md:col-span-6 flex flex-col gap-2.5">
            <h2 className="font-headline text-xl">Story Clues</h2>
            {gameState.clues.map((clue) =>
              clue.discovered ? (
                <article
                  key={clue.id}
                  className="p-3 rounded-xl bg-light-surface-container-low border-2 border-wood-border flex flex-col gap-1"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="font-title text-sm sm:text-base">{clue.title}</h3>
                    <span className="font-label text-xs px-2 py-0.5 rounded-full bg-light-primary-container text-light-on-primary">
                      Clue #{clue.number}
                    </span>
                  </div>
                  <p className="font-body text-xs text-light-on-surface-variant">{clue.summary}</p>
                </article>
              ) : (
                <article
                  key={clue.id}
                  className="p-3 rounded-xl bg-light-surface-dim border-2 border-dashed border-light-outline-variant flex items-center justify-between gap-2"
                >
                  <div>
                    <h3 className="font-title text-sm text-light-on-surface-variant">Unknown Memory Fragment</h3>
                    <p className="font-label text-xs text-light-on-surface-variant">{clue.locationHint}</p>
                  </div>
                  <HelpCircle className="w-5 h-5 text-light-on-surface-variant shrink-0" />
                </article>
              )
            )}
          </div>

          <div className="md:col-span-6 flex flex-col gap-2.5">
            <h2 className="font-headline text-xl">Exploration Tasks</h2>
            {tasks.map((task) => (
              <article
                key={task.title}
                className="p-3 rounded-xl bg-light-surface-container-low border-2 border-wood-border flex items-center justify-between gap-2"
              >
                <div>
                  <h3 className="font-title text-sm sm:text-base">{task.title}</h3>
                  <p className="font-body text-xs text-light-on-surface-variant">{task.desc}</p>
                </div>
                {task.done ? (
                  <CheckCircle2 className="w-6 h-6 text-light-primary shrink-0" />
                ) : (
                  <span className="shrink-0 font-label text-xs px-2.5 py-1 rounded-full bg-gold text-on-gold border border-wood-border">
                    {task.badge}
                  </span>
                )}
              </article>
            ))}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {ACHIEVEMENTS.map((ach) => {
            const done = unlockedAchs.includes(ach.id);
            const prog = Math.min(ach.target, getAchievementProgress(ach, gameState));
            const pct = Math.round((prog / ach.target) * 100);
            return (
              <article
                key={ach.id}
                className={`p-3.5 rounded-xl border-2 flex flex-col gap-2 ${
                  done
                    ? 'bg-light-surface-container-low border-gold'
                    : 'bg-light-surface-dim border-wood-border'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <Trophy className={`w-4 h-4 shrink-0 ${done ? 'text-gold' : 'text-light-on-surface-variant'}`} />
                      <h2 className="font-title text-sm sm:text-base">{ach.title}</h2>
                    </div>
                    <p className="mt-0.5 font-body text-xs text-light-on-surface-variant">{ach.description}</p>
                  </div>
                  <span
                    className={`shrink-0 font-mono text-[11px] font-bold px-2 py-0.5 rounded-full border ${
                      done
                        ? 'bg-gold text-on-gold border-wood-border'
                        : 'bg-light-surface-container text-light-on-surface border-light-outline-variant'
                    }`}
                  >
                    {done ? 'Unlocked' : `+${ach.xpReward} XP`}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex-1 h-2.5 rounded-full bg-light-surface-container border border-wood-border overflow-hidden">
                    <div
                      className={`h-full transition-all ${done ? 'bg-gold' : 'bg-light-primary-container'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="font-mono text-xs font-bold tabular-nums">
                    {prog} / {ach.target}
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </ModalShell>
  );
};

/* 6B. SHELTER HOUSE REST MODAL */
export const ShelterRestModal: React.FC<{
  gameState: GameState;
  onClose: () => void;
  onRest: (mode: 'quick' | 'dawn') => void;
}> = ({ gameState, onClose, onRest }) => (
  <ModalShell label="Shelter House Rest" maxWidth="max-w-lg">
    <header className="flex items-center justify-between gap-2 border-b-2 border-light-outline-variant pb-2.5">
      <div className="flex items-center gap-2.5">
        <Home className="w-7 h-7 text-light-secondary" />
        <div>
          <h1 className="font-headline text-2xl leading-none">Shelter House</h1>
          <p className="font-label text-xs text-light-on-surface-variant">
            Day {gameState.day} · Health {Math.round(gameState.meters.health)}% · Energy {Math.round(gameState.meters.energy)}%
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={onClose}
        className="inline-flex items-center gap-1.5 px-3 min-h-11 rounded-xl bg-light-surface-dim text-light-on-surface border-2 border-wood-border font-label text-xs"
      >
        <X className="w-4 h-4" />
        <span>Close</span>
      </button>
    </header>

    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <article className="p-3.5 rounded-xl bg-light-surface-container-low border-2 border-wood-border flex flex-col justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-light-primary">
            <Flame className="w-5 h-5" />
            <h2 className="font-title text-base">Quick Catch-Up Rest</h2>
          </div>
          <p className="mt-1 font-body text-xs text-light-on-surface-variant">
            Take a brief breather inside your shelter to restore +45 Energy and +35 Health without advancing the clock.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onRest('quick')}
          className="w-full min-h-11 rounded-xl bg-light-primary-container text-light-on-primary border-2 border-wood-border border-b-4 font-label text-sm active:translate-y-0.5"
        >
          Quick Rest
        </button>
      </article>

      <article className="p-3.5 rounded-xl bg-light-surface-container-low border-2 border-wood-border flex flex-col justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-light-tertiary">
            {gameState.timeOfDay > 0.6 ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            <h2 className="font-title text-base">Sleep Until Dawn</h2>
          </div>
          <p className="mt-1 font-body text-xs text-light-on-surface-variant">
            Rest safely through the night to restore 100% Health &amp; Energy, save locally, and wake at Dawn (-12 Hunger, -14 Thirst).
          </p>
        </div>
        <button
          type="button"
          onClick={() => onRest('dawn')}
          className="w-full min-h-11 rounded-xl bg-gold text-on-gold border-2 border-wood-border border-b-4 font-label text-sm active:translate-y-0.5"
        >
          Sleep Until Dawn
        </button>
      </article>
    </div>
  </ModalShell>
);

/* 6C. SHORE DOCK & VOYAGE MODAL */
export const VoyageModal: React.FC<{
  gameState: GameState;
  onClose: () => void;
  onLaunchBoat: () => void;
  onVoyage: (destination: RegionId) => void;
}> = ({ gameState, onClose, onLaunchBoat, onVoyage }) => {
  const activeRegion: RegionId = gameState.activeRegion || 'main';
  const hasBoatKit = (gameState.inventory.boat_kit || 0) > 0;
  const sailRegions: { id: RegionId; cta: string; btnClass: string }[] = [
    { id: 'main', cta: 'Sail Home', btnClass: 'bg-light-primary-container text-light-on-primary' },
    { id: 'mist_reef', cta: 'Sail to Mist Reef', btnClass: 'bg-light-tertiary text-light-on-tertiary' },
    { id: 'shadow_hollow', cta: 'Sail to Shadow Hollow', btnClass: 'bg-light-secondary text-light-on-secondary' },
    { id: 'ashpeak_isle', cta: 'Sail to Ashpeak Isle', btnClass: 'bg-light-error text-light-on-error' },
    { id: 'emerald_jungle', cta: 'Sail to Emerald Canopy', btnClass: 'bg-light-primary text-light-on-primary' },
  ];

  return (
    <ModalShell label="Harbor and Outrigger Voyage" maxWidth="max-w-xl">
      <header className="flex items-center justify-between gap-2 border-b-2 border-light-outline-variant pb-2.5">
        <div className="flex items-center gap-2.5">
          <Anchor className="w-7 h-7 text-light-tertiary" />
          <div>
            <h1 className="font-headline text-2xl leading-none">Archipelago Harbor</h1>
            <p className="font-label text-xs text-light-on-surface-variant">
              Currently moored at {REGION_META[activeRegion].name}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-1.5 px-3 min-h-11 rounded-xl bg-light-surface-dim text-light-on-surface border-2 border-wood-border font-label text-xs"
        >
          <X className="w-4 h-4" />
          <span>Close</span>
        </button>
      </header>

      {!gameState.mistReefUnlocked ? (
        <div className="p-4 rounded-xl bg-light-surface-container-low border-2 border-wood-border flex flex-col gap-3">
          <h2 className="font-title text-base">Prepare Outrigger Boat</h2>
          <p className="font-body text-xs sm:text-sm text-light-on-surface-variant">
            {hasBoatKit || gameState.boatBuilt
              ? 'Your Outrigger Boat Kit is ready! Launch it into the cove to chart Mist Reef, Shadow Hollow, Ashpeak Isle, and Emerald Canopy.'
              : 'Craft an Outrigger Boat Kit at your Workshop (Wood ×12, Herbs ×4, Stone ×4) and return here to sail across the archipelago.'}
          </p>
          {hasBoatKit || gameState.boatBuilt ? (
            <button
              type="button"
              onClick={onLaunchBoat}
              className="w-full min-h-12 inline-flex items-center justify-center gap-2 rounded-xl bg-light-primary-container text-light-on-primary border-2 border-wood-border border-b-4 font-label text-sm active:translate-y-0.5"
            >
              <Anchor className="w-4 h-4" />
              <span>Launch Boat &amp; Unlock Islands</span>
            </button>
          ) : (
            <div className="p-2.5 rounded-lg bg-light-surface-dim border border-light-outline-variant font-label text-xs text-light-on-surface-variant">
              Boat Kit in Backpack: {gameState.inventory.boat_kit || 0} / 1
            </div>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-2.5 max-h-[58vh] overflow-y-auto game-scroll pr-1">
          {sailRegions.map(({ id, cta, btnClass }) => {
            const meta = REGION_META[id];
            const isHere = activeRegion === id;
            return (
              <article
                key={id}
                className="p-3 rounded-xl bg-light-surface-container-low border-2 border-wood-border flex items-center justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-title text-base">{meta.name}</h2>
                    <span className="font-label text-[10px] px-2 py-0.5 rounded-full bg-light-surface-dim border border-wood-border">
                      {meta.danger}
                    </span>
                  </div>
                  <p className="font-body text-xs text-light-on-surface-variant">
                    {meta.environmentNote}
                  </p>
                </div>
                {isHere ? (
                  <span className="shrink-0 px-3 py-1.5 rounded-full bg-light-surface-dim border border-wood-border font-label text-xs">
                    Docked Here
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => onVoyage(id)}
                    className={`shrink-0 px-3.5 min-h-11 rounded-xl ${btnClass} border-2 border-wood-border border-b-4 font-label text-xs active:translate-y-0.5`}
                  >
                    {cta}
                  </button>
                )}
              </article>
            );
          })}
        </div>
      )}
    </ModalShell>
  );
};

/* 7. PAUSE & SETTINGS MODAL */
export const PauseSettingsModal: React.FC<{
  inActiveGame: boolean;
  lastSavedAt: string | null;
  hasUnsavedChanges: boolean;
  settings: GameSettings;
  onUpdateSettings: (next: GameSettings) => void;
  onManualSave: () => void;
  onClose: () => void;
  onReturnToMainMenu: () => void;
}> = ({
  inActiveGame,
  lastSavedAt,
  hasUnsavedChanges,
  settings,
  onUpdateSettings,
  onManualSave,
  onClose,
  onReturnToMainMenu,
}) => {
  const [saveToast, setSaveToast] = useState<string | null>(null);
  const [settingsTab, setSettingsTab] = useState<'graphics' | 'gameplay' | 'audio'>('graphics');
  const confirmDialogRef = useRef<HTMLDialogElement | null>(null);
  const { isInstallable, isInstalled, install } = usePWAInstall();

  const activeControlSize: ControlSize =
    settings.controlSize || (settings.largeControls ? 'large' : 'standard');
  const activeGrassDetail: GrassDetail = settings.grassDetail || 'extreme';
  const activeViewDistance: ViewDistanceMode = settings.viewDistance || 'far';
  const activeWind: WindStrengthMode = settings.windStrength || 'breezy';
  const activeRaidIntensity: RaidIntensityMode = settings.raidIntensity || 'fierce';
  const activeFov = settings.cameraFov ?? 66;
  const activeSens = settings.lookSensitivity ?? 1.0;
  const activeZoom = settings.cameraZoom || 1.0;

  const handleSave = () => {
    onManualSave();
    setSaveToast('Saved locally to device storage!');
  };

  const handleRequestLeave = () => {
    if (hasUnsavedChanges && confirmDialogRef.current) {
      confirmDialogRef.current.showModal();
    } else {
      onReturnToMainMenu();
    }
  };

  return (
    <ModalShell label="Paused and Settings" maxWidth="max-w-4xl">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-light-outline-variant pb-2.5">
        <div className="flex items-center gap-2.5">
          <Settings className="w-7 h-7 text-light-secondary" />
          <div>
            <h1 className="font-headline text-2xl sm:text-3xl leading-none">
              {inActiveGame ? 'Paused & Settings Studio' : 'Settings Studio'}
            </h1>
            <p className="font-label text-xs text-light-on-surface-variant">
              Ultra shaders, dense animated grass & live controls · Offline local save
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-1.5 px-4 min-h-11 rounded-xl bg-light-primary-container text-light-on-primary border-2 border-wood-border border-b-4 font-label text-sm active:translate-y-0.5"
        >
          <Play className="w-4 h-4 fill-current" />
          <span>{inActiveGame ? 'Resume Game' : 'Back'}</span>
        </button>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
        {inActiveGame && (
          <div className="md:col-span-4 flex flex-col gap-3">
            <div className="p-3.5 rounded-xl bg-light-surface-container-low border-2 border-wood-border flex flex-col gap-2">
              <h2 className="font-headline text-xl">Local Save</h2>
              <p className="font-body text-xs text-light-on-surface-variant">
                {saveToast ||
                  (lastSavedAt
                    ? `Last saved locally at ${lastSavedAt}.`
                    : 'Progress is saved only on this device.')}
              </p>
              <button
                type="button"
                onClick={handleSave}
                className="w-full min-h-11 inline-flex items-center justify-center gap-2 rounded-xl bg-light-primary-container text-light-on-primary border-2 border-wood-border border-b-4 font-label text-sm active:translate-y-0.5"
              >
                <Save className="w-4 h-4" />
                <span>Save Progress Locally</span>
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-light-surface-container-low border-2 border-wood-border flex flex-col gap-2">
              <h2 className="font-headline text-xl">Exit Session</h2>
              <p className="font-body text-xs text-light-on-surface-variant">
                Return to the title screen. Unsaved changes prompt confirmation.
              </p>
              <button
                type="button"
                onClick={handleRequestLeave}
                className="w-full min-h-11 inline-flex items-center justify-center gap-2 rounded-xl bg-light-error text-light-on-error border-2 border-wood-border border-b-4 font-label text-sm active:translate-y-0.5"
              >
                <LogOut className="w-4 h-4" />
                <span>Return to Main Menu</span>
              </button>
            </div>
          </div>
        )}

        <div
          className={`${
            inActiveGame ? 'md:col-span-8' : 'md:col-span-12'
          } p-3.5 rounded-xl bg-light-surface-container-low border-2 border-wood-border flex flex-col gap-3`}
        >
          {/* Settings Studio Tabs */}
          <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-light-surface-dim border border-wood-border">
            {[
              { id: 'graphics' as const, label: 'Graphics & Grass', icon: <Sliders className="w-4 h-4" /> },
              { id: 'gameplay' as const, label: 'Gameplay & Touch', icon: <Gamepad2 className="w-4 h-4" /> },
              { id: 'audio' as const, label: 'Audio & HUD', icon: <Volume2 className="w-4 h-4" /> },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSettingsTab(tab.id)}
                className={`min-h-10 px-2 rounded-lg font-label text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 transition-colors ${
                  settingsTab === tab.id
                    ? 'bg-light-primary-container text-light-on-primary border-2 border-wood-border shadow-sm'
                    : 'text-light-on-surface hover:bg-light-surface-container'
                }`}
              >
                {tab.icon}
                <span className="truncate">{tab.label}</span>
              </button>
            ))}
          </div>

          {settingsTab === 'graphics' && (
            <div className="flex flex-col gap-3">
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-title text-sm">Graphics Quality Preset</span>
                  <span className="font-label text-[11px] text-light-on-surface-variant capitalize">
                    Device Tier: {detectDeviceGraphicsTier()}
                  </span>
                </div>
                <div className="grid grid-cols-5 gap-1.5">
                  {(['auto', 'low', 'medium', 'high', 'ultra'] as GraphicsQuality[]).map((gq) => (
                    <button
                      key={gq}
                      type="button"
                      onClick={() => onUpdateSettings({ ...settings, graphicsQuality: gq })}
                      className={`min-h-10 rounded-lg border-2 border-wood-border font-label text-xs capitalize ${
                        (settings.graphicsQuality || 'ultra') === gq
                          ? 'bg-light-primary-container text-light-on-primary'
                          : 'bg-light-surface-container text-light-on-surface'
                      }`}
                    >
                      {gq}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-1.5 border-t border-light-outline-variant pt-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-title text-sm">3D Grass Quality &amp; Ground Flora</span>
                  <span className="font-label text-[11px] text-light-primary">5-Blade Botanical Tufts + Reeds</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(
                    [
                      { id: 'standard', label: 'Standard' },
                      { id: 'dense', label: 'Dense Meadow' },
                      { id: 'ultra', label: 'Ultra Lush' },
                      { id: 'extreme', label: 'Extreme AAA' },
                    ] as { id: GrassDetail; label: string }[]
                  ).map((gd) => (
                    <button
                      key={gd.id}
                      type="button"
                      onClick={() => onUpdateSettings({ ...settings, grassDetail: gd.id })}
                      className={`min-h-10 rounded-xl border-2 border-wood-border font-label text-xs ${
                        activeGrassDetail === gd.id
                          ? 'bg-light-primary-container text-light-on-primary'
                          : 'bg-light-surface-container text-light-on-surface'
                      }`}
                    >
                      {gd.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 border-t border-light-outline-variant pt-2.5">
                <div className="flex flex-col gap-1.5">
                  <span className="font-title text-sm">View &amp; Horizon Distance</span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'standard', label: 'Standard' },
                        { id: 'far', label: 'Far' },
                        { id: 'crystal', label: 'Crystal' },
                      ] as { id: ViewDistanceMode; label: string }[]
                    ).map((vd) => (
                      <button
                        key={vd.id}
                        type="button"
                        onClick={() => onUpdateSettings({ ...settings, viewDistance: vd.id })}
                        className={`min-h-9 rounded-lg border-2 border-wood-border font-label text-xs ${
                          activeViewDistance === vd.id
                            ? 'bg-light-primary-container text-light-on-primary'
                            : 'bg-light-surface-container text-light-on-surface'
                        }`}
                      >
                        {vd.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <span className="font-title text-sm">Wind &amp; Grass Sway</span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'calm', label: 'Calm' },
                        { id: 'breezy', label: 'Breezy' },
                        { id: 'gale', label: 'Gale' },
                      ] as { id: WindStrengthMode; label: string }[]
                    ).map((wm) => (
                      <button
                        key={wm.id}
                        type="button"
                        onClick={() => onUpdateSettings({ ...settings, windStrength: wm.id })}
                        className={`min-h-9 rounded-lg border-2 border-wood-border font-label text-xs ${
                          activeWind === wm.id
                            ? 'bg-light-primary-container text-light-on-primary'
                            : 'bg-light-surface-container text-light-on-surface'
                        }`}
                      >
                        {wm.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-1.5 border-t border-light-outline-variant pt-2.5">
                <span className="font-title text-sm">Camera Zoom</span>
                <div className="grid grid-cols-4 gap-2">
                  {[
                    { val: 0.85, label: '0.85x Wide' },
                    { val: 1.0, label: '1.0x Normal' },
                    { val: 1.15, label: '1.15x Close' },
                    { val: 1.3, label: '1.3x Focus' },
                  ].map((z) => (
                    <button
                      key={z.val}
                      type="button"
                      onClick={() => onUpdateSettings({ ...settings, cameraZoom: z.val })}
                      className={`min-h-10 rounded-xl border-2 border-wood-border font-label text-xs ${
                        Math.abs(activeZoom - z.val) < 0.03
                          ? 'bg-light-primary-container text-light-on-primary'
                          : 'bg-light-surface-container text-light-on-surface'
                      }`}
                    >
                      {z.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-1.5 border-t border-light-outline-variant pt-2.5">
                <label className="flex items-center justify-between gap-3">
                  <span className="font-title text-sm tabular-nums">
                    Camera Field of View ({activeFov}°)
                  </span>
                  <input
                    type="range"
                    min={54}
                    max={86}
                    step={2}
                    value={activeFov}
                    onChange={(e) =>
                      onUpdateSettings({ ...settings, cameraFov: Number(e.target.value) })
                    }
                    className="w-44 accent-light-primary"
                  />
                </label>
              </div>

              <div className="flex flex-col gap-1.5 border-t border-light-outline-variant pt-2.5">
                <span className="font-title text-sm">3D Camera Perspective</span>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'third_person', label: '3rd-Person Action' },
                      { id: 'first_person', label: '1st-Person FPS' },
                      { id: 'isometric', label: 'Isometric 3D' },
                    ] as const
                  ).map((mode) => (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => onUpdateSettings({ ...settings, cameraMode: mode.id })}
                      className={`min-h-10 rounded-xl border-2 border-wood-border font-label text-xs px-1 ${
                        (settings.cameraMode || 'third_person') === mode.id
                          ? 'bg-light-primary-container text-light-on-primary'
                          : 'bg-light-surface-container text-light-on-surface'
                      }`}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 border-t border-light-outline-variant pt-2.5">
                {[
                  { key: 'dynamicShadows' as const, label: 'Dynamic Shadows & Sunbeams', val: settings.dynamicShadows !== false },
                  { key: 'waterEffects' as const, label: 'Water Caustics & Foam', val: settings.waterEffects !== false },
                  { key: 'bloomGlow' as const, label: 'Fire & Crystal Additive Bloom', val: settings.bloomGlow !== false },
                  { key: 'weatherParticles' as const, label: 'Rain, Mist & Ash Particles', val: settings.weatherParticles !== false },
                  { key: 'ambientWildlife' as const, label: 'Drifting Leaves & Wildlife', val: settings.ambientWildlife !== false },
                  { key: 'screenShake' as const, label: 'Combat & Thunder Screen Shake', val: settings.screenShake !== false },
                ].map((opt) => (
                  <label
                    key={opt.key}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-light-surface-container border border-wood-border cursor-pointer"
                  >
                    <span className="font-body text-xs">{opt.label}</span>
                    <input
                      type="checkbox"
                      checked={opt.val}
                      onChange={(e) => onUpdateSettings({ ...settings, [opt.key]: e.target.checked })}
                      className="w-5 h-5 accent-light-primary shrink-0"
                    />
                  </label>
                ))}
              </div>
            </div>
          )}

          {settingsTab === 'gameplay' && (
            <div className="flex flex-col gap-3">
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-title text-sm">Survival &amp; Combat Difficulty</span>
                  <span className="font-label text-[11px] text-light-error">
                    Nightmare = 1.85x Enemy &amp; Survival Drain
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(['easy', 'normal', 'hard', 'nightmare'] as Difficulty[]).map((diff) => (
                    <button
                      key={diff}
                      type="button"
                      onClick={() => onUpdateSettings({ ...settings, difficulty: diff })}
                      className={`min-h-10 rounded-xl border-2 border-wood-border font-label text-xs sm:text-sm capitalize ${
                        settings.difficulty === diff
                          ? diff === 'nightmare'
                            ? 'bg-light-error text-light-on-error'
                            : 'bg-light-primary-container text-light-on-primary'
                          : 'bg-light-surface-container text-light-on-surface'
                      }`}
                    >
                      {diff}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-1.5 border-t border-light-outline-variant pt-2.5">
                <span className="font-title text-sm">Warband Raid &amp; Event Frequency</span>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'classic', label: 'Classic (70s)' },
                      { id: 'fierce', label: 'Fierce (50s)' },
                      { id: 'relentless', label: 'Relentless (32s)' },
                    ] as { id: RaidIntensityMode; label: string }[]
                  ).map((ri) => (
                    <button
                      key={ri.id}
                      type="button"
                      onClick={() => onUpdateSettings({ ...settings, raidIntensity: ri.id })}
                      className={`min-h-10 rounded-xl border-2 border-wood-border font-label text-xs ${
                        activeRaidIntensity === ri.id
                          ? 'bg-light-primary-container text-light-on-primary'
                          : 'bg-light-surface-container text-light-on-surface'
                      }`}
                    >
                      {ri.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-1.5 border-t border-light-outline-variant pt-2.5">
                <span className="font-title text-sm">Touch Control Size</span>
                <div className="grid grid-cols-3 gap-2">
                  {(['compact', 'standard', 'large'] as ControlSize[]).map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() =>
                        onUpdateSettings({
                          ...settings,
                          controlSize: sz,
                          largeControls: sz === 'large',
                        })
                      }
                      className={`min-h-10 rounded-xl border-2 border-wood-border font-label text-xs capitalize ${
                        activeControlSize === sz
                          ? 'bg-light-primary-container text-light-on-primary'
                          : 'bg-light-surface-container text-light-on-surface'
                      }`}
                    >
                      {sz}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-2 border-t border-light-outline-variant pt-2.5">
                <label className="flex items-center justify-between gap-3">
                  <span className="font-title text-sm tabular-nums">
                    Camera Look Sensitivity ({activeSens.toFixed(2)}x)
                  </span>
                  <input
                    type="range"
                    min={0.5}
                    max={2.0}
                    step={0.1}
                    value={activeSens}
                    onChange={(e) =>
                      onUpdateSettings({ ...settings, lookSensitivity: Number(e.target.value) })
                    }
                    className="w-44 accent-light-primary"
                  />
                </label>

                <label className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl bg-light-surface-container border border-wood-border cursor-pointer">
                  <div>
                    <span className="font-label text-xs sm:text-sm block">Invert Camera Look Y-Axis</span>
                    <span className="font-body text-[11px] text-light-on-surface-variant">
                      Flight-style vertical drag inversion when looking up or down
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={!!settings.invertLookY}
                    onChange={(e) => onUpdateSettings({ ...settings, invertLookY: e.target.checked })}
                    className="w-5 h-5 accent-light-primary shrink-0"
                  />
                </label>

                <label className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl bg-light-surface-container border border-wood-border cursor-pointer">
                  <div>
                    <span className="font-label text-xs sm:text-sm block">Auto-Sprint When Moving</span>
                    <span className="font-body text-[11px] text-light-on-surface-variant">
                      Automatically sprint across clearings without holding Sprint
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={!!settings.autoSprint}
                    onChange={(e) => onUpdateSettings({ ...settings, autoSprint: e.target.checked })}
                    className="w-5 h-5 accent-light-primary shrink-0"
                  />
                </label>

                <label className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl bg-light-surface-container border border-wood-border cursor-pointer">
                  <div>
                    <span className="font-label text-xs sm:text-sm block">Bow Target Magnetism</span>
                    <span className="font-body text-[11px] text-light-on-surface-variant">
                      Locks arrows toward enemies inside your forward aim cone
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.crosshairAssist !== false}
                    onChange={(e) =>
                      onUpdateSettings({ ...settings, crosshairAssist: e.target.checked })
                    }
                    className="w-5 h-5 accent-light-primary shrink-0"
                  />
                </label>

                <label className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl bg-light-surface-container border border-wood-border cursor-pointer">
                  <div>
                    <span className="font-label text-xs sm:text-sm block">High-Contrast Survival Meters</span>
                    <span className="font-body text-[11px] text-light-on-surface-variant">
                      Crisp white outlines around Health, Hunger, Thirst & Energy bars
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.highContrastMeters}
                    onChange={(e) =>
                      onUpdateSettings({ ...settings, highContrastMeters: e.target.checked })
                    }
                    className="w-5 h-5 accent-light-primary shrink-0"
                  />
                </label>
              </div>
            </div>
          )}

          {settingsTab === 'audio' && (
            <div className="flex flex-col gap-3">
              <div className="flex flex-col gap-2.5">
                <label className="flex items-center justify-between gap-3">
                  <span className="font-body text-xs sm:text-sm tabular-nums">
                    Music & Ambience ({settings.musicVolume}%)
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={settings.musicVolume}
                    onChange={(e) =>
                      onUpdateSettings({ ...settings, musicVolume: Number(e.target.value) })
                    }
                    className="w-44 accent-light-primary"
                  />
                </label>
                <label className="flex items-center justify-between gap-3">
                  <span className="font-body text-xs sm:text-sm tabular-nums">
                    Sound Effects ({settings.sfxVolume}%)
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={settings.sfxVolume}
                    onChange={(e) =>
                      onUpdateSettings({ ...settings, sfxVolume: Number(e.target.value) })
                    }
                    className="w-44 accent-light-primary"
                  />
                </label>
              </div>

              <div className="flex flex-col gap-2 border-t border-light-outline-variant pt-2.5">
                <label className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl bg-light-surface-container border border-wood-border cursor-pointer">
                  <span className="font-label text-xs sm:text-sm">Show Live Minimap on HUD</span>
                  <input
                    type="checkbox"
                    checked={settings.showMinimap !== false}
                    onChange={(e) =>
                      onUpdateSettings({ ...settings, showMinimap: e.target.checked })
                    }
                    className="w-5 h-5 accent-light-primary"
                  />
                </label>

                <label className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl bg-light-surface-container border border-wood-border cursor-pointer">
                  <span className="font-label text-xs sm:text-sm">Show Tactical Center Crosshair</span>
                  <input
                    type="checkbox"
                    checked={settings.showCrosshair !== false}
                    onChange={(e) =>
                      onUpdateSettings({ ...settings, showCrosshair: e.target.checked })
                    }
                    className="w-5 h-5 accent-light-primary"
                  />
                </label>

                <label className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl bg-light-surface-container border border-wood-border cursor-pointer">
                  <span className="font-label text-xs sm:text-sm">Show Floating Damage & Loot Numbers</span>
                  <input
                    type="checkbox"
                    checked={settings.showFloatingNumbers !== false}
                    onChange={(e) =>
                      onUpdateSettings({ ...settings, showFloatingNumbers: e.target.checked })
                    }
                    className="w-5 h-5 accent-light-primary"
                  />
                </label>
              </div>

              <div className="border-t border-light-outline-variant pt-2.5 flex justify-end">
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ ...DEFAULT_SETTINGS })}
                  className="inline-flex items-center gap-1.5 px-3.5 min-h-10 rounded-xl bg-light-surface-container text-light-on-surface border-2 border-wood-border font-label text-xs hover:bg-light-surface-dim"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Defaults (Extreme AAA)</span>
                </button>
              </div>
            </div>
          )}

          {!isInstalled && isInstallable && (
            <button
              type="button"
              onClick={install}
              className="mt-1 w-full min-h-11 inline-flex items-center justify-center gap-2 rounded-xl bg-light-tertiary text-light-on-tertiary border-2 border-wood-border border-b-4 font-label text-sm"
            >
              <Download className="w-4 h-4" />
              <span>Install App for Offline Play</span>
            </button>
          )}
        </div>
      </div>

      <dialog
        ref={confirmDialogRef}
        className="w-full max-w-md p-5 rounded-2xl bg-light-surface-container text-light-on-surface border-4 border-wood-border shadow-2xl m-auto"
      >
        <div className="flex flex-col gap-3">
          <h2 className="font-headline text-2xl text-light-error">Return to Main Menu?</h2>
          <p className="font-body text-sm text-light-on-surface">
            Any progress made since your last local save will be lost.
          </p>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => confirmDialogRef.current?.close()}
              className="px-4 min-h-11 rounded-xl bg-light-secondary text-light-on-secondary border-2 border-wood-border border-b-4 font-label text-sm"
            >
              Stay
            </button>
            <button
              type="button"
              onClick={() => {
                confirmDialogRef.current?.close();
                onReturnToMainMenu();
              }}
              className="px-4 min-h-11 rounded-xl bg-light-error text-light-on-error border-2 border-wood-border border-b-4 font-label text-sm"
            >
              Leave
            </button>
          </div>
        </div>
      </dialog>
    </ModalShell>
  );
};

/* 8. DEFEAT & RECOVERY SCREEN */
export const DefeatRecoveryScreen: React.FC<{
  lostSummary: string;
  onRecover: () => void;
}> = ({ lostSummary, onRecover }) => (
  <main className="relative w-full h-full flex items-center justify-center safe-hud overflow-hidden bg-dark-surface">
    <img
      src="/assets/game/biome_night.png"
      alt="Night forest"
      className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none"
    />
    <div className="absolute inset-0 bg-dark-scrim/80 pointer-events-none" />

    <section
      aria-label="Defeat and Recovery"
      className="relative z-10 w-full max-w-xl rounded-2xl bg-light-surface-container text-light-on-surface border-4 border-wood-border shadow-2xl p-5 flex flex-col gap-4 text-center"
    >
      <header className="flex flex-col items-center gap-2 border-b-2 border-light-outline-variant pb-3">
        <div className="w-14 h-14 rounded-full bg-light-error-container text-light-on-error-container border-2 border-wood-border flex items-center justify-center">
          <HeartCrack className="w-7 h-7" />
        </div>
        <h1 className="font-headline text-3xl text-light-error">You Collapsed</h1>
        <p className="font-body text-xs sm:text-sm text-light-on-surface-variant">
          Exhaustion or island threats overwhelmed you, and you retreated back to your base shelter.
        </p>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
        <div className="p-3 rounded-xl bg-light-error-container border-2 border-wood-border flex flex-col gap-1">
          <div className="flex items-center gap-1.5 text-light-on-error-container">
            <MinusCircle className="w-4 h-4" />
            <h2 className="font-title text-sm">Carried Items Lost</h2>
          </div>
          <p className="font-body text-xs text-light-on-error-container">
            {lostSummary || 'A small portion of loose carried resources were dropped.'}
          </p>
        </div>

        <div className="p-3 rounded-xl bg-light-surface-variant border-2 border-wood-border flex flex-col gap-1">
          <div className="flex items-center gap-1.5 text-light-primary">
            <ShieldCheck className="w-4 h-4" />
            <h2 className="font-title text-sm">Base &amp; Progress Safe</h2>
          </div>
          <p className="font-body text-xs text-light-on-surface">
            Your built structures, tools, skills, and discovered story clues remain completely intact.
          </p>
        </div>
      </div>

      <footer className="flex justify-center pt-1">
        <button
          type="button"
          onClick={onRecover}
          className="inline-flex items-center justify-center gap-2 px-7 min-h-12 rounded-xl bg-light-primary-container text-light-on-primary border-2 border-wood-border border-b-4 shadow-lg font-label text-base active:translate-y-0.5"
        >
          <Home className="w-5 h-5" />
          <span>Recover at Base</span>
        </button>
      </footer>
    </section>
  </main>
);

/* 9. MILESTONE / UNLOCK BANNER */
export const MilestoneToast: React.FC<{
  banner: MilestoneBanner;
  onDismiss: () => void;
}> = ({ banner, onDismiss }) => (
  <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 w-[92%] max-w-md pointer-events-auto">
    <div className="rounded-2xl bg-light-surface-container text-light-on-surface border-4 border-gold shadow-2xl p-3.5 flex items-center justify-between gap-3">
      <div className="flex items-center gap-2.5">
        <div className="w-10 h-10 rounded-xl bg-gold text-on-gold border-2 border-wood-border flex items-center justify-center shrink-0">
          {banner.kind === 'island' ? (
            <Anchor className="w-5 h-5" />
          ) : banner.kind === 'clue' ? (
            <Compass className="w-5 h-5" />
          ) : banner.kind === 'achievement' ? (
            <Trophy className="w-5 h-5" />
          ) : banner.kind === 'waystone' ? (
            <Navigation className="w-5 h-5" />
          ) : (
            <Sparkles className="w-5 h-5" />
          )}
        </div>
        <div>
          <h3 className="font-headline text-lg leading-tight">{banner.title}</h3>
          <p className="font-body text-xs text-light-on-surface-variant">{banner.subtitle}</p>
        </div>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        className="px-3 min-h-9 rounded-lg bg-light-primary-container text-light-on-primary font-label text-xs shrink-0"
      >
        OK
      </button>
    </div>
  </div>
);

export type { OverlayId };
