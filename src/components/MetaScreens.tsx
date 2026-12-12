import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Backpack,
  Compass,
  Download,
  FastForward,
  Hand,
  Heart,
  LogOut,
  Play,
  Settings,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { MainMenuBackdrop, StoryShoreBackdrop } from './IslandArtwork';

export const SplashScreen: React.FC<{ onDone: () => void }> = ({ onDone }) => {
  const [progress, setProgress] = useState(12);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          window.clearInterval(timer);
          return 100;
        }
        return Math.min(100, prev + 22);
      });
    }, 220);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (progress >= 100) {
      const doneTimer = window.setTimeout(onDone, 280);
      return () => window.clearTimeout(doneTimer);
    }
  }, [progress, onDone]);

  return (
    <main
      onClick={onDone}
      className="relative w-full h-full flex flex-col items-center justify-between safe-hud overflow-hidden cursor-pointer bg-dark-surface"
    >
      <MainMenuBackdrop />
      <div className="absolute inset-0 bg-dark-scrim/55 pointer-events-none" />

      <header className="relative z-10 w-full flex justify-end">
        <span className="font-label text-xs px-3.5 py-1.5 rounded-full bg-dark-surface/85 text-dark-on-surface border border-wood-border">
          Offline Survival Adventure
        </span>
      </header>

      <section aria-label="Game logo" className="relative z-10 flex flex-col items-center gap-4 my-auto">
        <img
          src="/assets/game/explorer_portrait.png"
          alt="Island: Lost Memories"
          className="w-24 h-24 sm:w-28 sm:h-28 rounded-3xl object-cover border-4 border-wood-border shadow-2xl"
        />
        <div className="px-8 py-4 rounded-2xl bg-light-secondary text-light-on-secondary border-4 border-wood-border border-b-8 shadow-2xl flex flex-col items-center text-center">
          <h1 className="font-headline text-5xl sm:text-6xl text-gold tracking-wide drop-shadow">
            ISLAND
          </h1>
          <p className="font-headline text-2xl sm:text-3xl text-light-on-secondary tracking-wide">
            Lost Memories
          </p>
        </div>
      </section>

      <footer className="relative z-10 w-full max-w-md flex flex-col items-center gap-2 pb-2">
        <div className="w-full flex items-center justify-between px-1">
          <span className="font-label text-xs text-dark-on-surface">
            Preparing local island world...
          </span>
          <span className="font-mono text-sm font-bold text-gold tabular-nums">{progress}%</span>
        </div>
        <div
          role="progressbar"
          aria-label="Loading game world"
          aria-valuenow={progress}
          aria-valuemin={0}
          aria-valuemax={100}
          className="w-full h-4 rounded-full bg-dark-surface-container-lowest border-2 border-wood-border overflow-hidden shadow-lg"
        >
          <div
            className="h-full bg-light-primary-container rounded-full transition-all duration-200"
            style={{ width: `${progress}%` }}
          />
        </div>
      </footer>
    </main>
  );
};

interface MainMenuProps {
  hasSave: boolean;
  savedDay: number;
  savedLevel: number;
  onContinue: () => void;
  onNewGame: () => void;
  onSettings: () => void;
  onQuitToSplash: () => void;
}

export const MainMenuScreen: React.FC<MainMenuProps> = ({
  hasSave,
  savedDay,
  savedLevel,
  onContinue,
  onNewGame,
  onSettings,
  onQuitToSplash,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  return (
    <main className="relative w-full h-full flex flex-col items-center justify-between safe-hud overflow-hidden bg-dark-surface">
      <MainMenuBackdrop />
      <div className="absolute inset-0 bg-gradient-to-b from-dark-scrim/30 via-transparent to-dark-scrim/45 pointer-events-none" />

      <header className="relative z-10 w-full flex items-center justify-between gap-2">
        {!isInstalled && (isInstallable || isIOS) ? (
          <button
            type="button"
            onClick={() => (isInstallable ? install() : setShowIOSGuide(true))}
            className="inline-flex items-center gap-1.5 px-3.5 min-h-10 rounded-full bg-light-tertiary text-light-on-tertiary border-2 border-wood-border shadow-lg active:translate-y-0.5 transition-transform"
          >
            <Download className="w-4 h-4" />
            <span className="font-label text-xs whitespace-nowrap">
              {isInstallable ? 'Install Offline App' : 'Install on iOS'}
            </span>
          </button>
        ) : (
          <span />
        )}

        <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-dark-surface/85 text-dark-on-surface border border-wood-highlight/50">
          <Smartphone className="w-4 h-4 text-dark-primary" />
          <span className="font-label text-xs whitespace-nowrap">
            Offline Single-Player · Local Save
          </span>
        </div>
      </header>

      <section className="relative z-10 flex flex-col items-center gap-4 my-auto">
        <div className="px-8 py-3.5 rounded-2xl bg-light-secondary text-light-on-secondary border-4 border-wood-border border-b-8 shadow-2xl flex flex-col items-center text-center">
          <h1 className="font-headline text-5xl sm:text-6xl text-gold tracking-wide drop-shadow leading-none">
            ISLAND
          </h1>
          <p className="font-headline text-2xl sm:text-3xl text-light-on-secondary tracking-wide leading-tight">
            Lost Memories
          </p>
        </div>

        <nav aria-label="Main menu" className="w-68 sm:w-72 flex flex-col gap-2.5">
          {hasSave && (
            <button
              type="button"
              onClick={onContinue}
              className="w-full inline-flex items-center justify-between gap-2 px-5 min-h-12 rounded-xl bg-light-primary-container text-light-on-primary border-2 border-wood-border border-b-4 shadow-lg active:translate-y-0.5 transition-transform"
            >
              <span className="inline-flex items-center gap-2">
                <Play className="w-5 h-5 fill-current" />
                <span className="font-label text-base">Continue</span>
              </span>
              <span className="font-mono text-xs px-2.5 py-0.5 rounded-full bg-dark-surface/45 text-light-on-primary tabular-nums">
                Day {savedDay} · Lv {savedLevel}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={onNewGame}
            className={`w-full inline-flex items-center justify-center gap-2 px-5 min-h-12 rounded-xl border-2 border-wood-border border-b-4 shadow-lg active:translate-y-0.5 transition-transform ${
              !hasSave
                ? 'bg-light-primary-container text-light-on-primary'
                : 'bg-light-secondary text-light-on-secondary'
            }`}
          >
            <Compass className="w-5 h-5" />
            <span className="font-label text-base">New Game</span>
          </button>

          <button
            type="button"
            onClick={onSettings}
            className="w-full inline-flex items-center justify-center gap-2 px-5 min-h-11 rounded-xl bg-light-secondary text-light-on-secondary border-2 border-wood-border border-b-4 shadow-lg active:translate-y-0.5 transition-transform"
          >
            <Settings className="w-5 h-5" />
            <span className="font-label text-base">Settings</span>
          </button>

          <button
            type="button"
            onClick={onQuitToSplash}
            className="w-full inline-flex items-center justify-center gap-2 px-5 min-h-11 rounded-xl bg-dark-surface-container-high text-dark-on-surface border-2 border-wood-border border-b-4 shadow-lg hover:bg-light-error active:translate-y-0.5 transition-transform"
          >
            <LogOut className="w-5 h-5" />
            <span className="font-label text-base">Quit</span>
          </button>
        </nav>
      </section>

      <footer className="relative z-10 w-full flex items-center justify-end">
        <span className="font-label text-xs px-2.5 py-1 rounded-md bg-dark-surface/75 text-dark-on-surface">
          Archipelago Edition · Offline Ready
        </span>
      </footer>

      {showIOSGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-light-surface-container text-light-on-surface border-4 border-wood-border p-5 shadow-2xl">
            <h2 className="font-headline text-2xl text-light-on-surface">Install on iPhone / iPad</h2>
            <p className="mt-2 font-body text-sm text-light-on-surface-variant">
              1. Tap the <strong>Share</strong> button in Safari.<br />
              2. Scroll down and tap <strong>Add to Home Screen</strong> for full offline play.
            </p>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-4 w-full min-h-11 rounded-xl bg-light-primary-container text-light-on-primary border-2 border-wood-border border-b-4 font-label text-sm"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </main>
  );
};

export const StoryIntroScreen: React.FC<{ onContinue: () => void; onSkip: () => void }> = ({
  onContinue,
  onSkip,
}) => (
  <main className="relative w-full h-full flex flex-col justify-between safe-hud overflow-hidden bg-dark-surface">
    <StoryShoreBackdrop />
    <div className="absolute inset-0 bg-gradient-to-t from-dark-scrim/75 via-dark-scrim/15 to-transparent pointer-events-none" />

    <header className="relative z-10 w-full flex items-center justify-between gap-2">
      <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-dark-surface/85 text-dark-on-surface border-2 border-wood-border">
        <Sparkles className="w-4 h-4 text-gold" />
        <span className="font-label text-xs">New Game · Chapter 1</span>
      </div>

      <button
        type="button"
        onClick={onSkip}
        className="inline-flex items-center gap-1.5 px-4 min-h-11 rounded-xl bg-dark-surface/85 text-dark-on-surface border-2 border-wood-border active:translate-y-0.5 transition-transform"
      >
        <span className="font-label text-xs">Skip to Controls</span>
        <FastForward className="w-4 h-4" />
      </button>
    </header>

    <section
      aria-label="Story introduction"
      className="relative z-10 w-full max-w-4xl mx-auto rounded-2xl bg-light-surface-container text-light-on-surface border-4 border-wood-border shadow-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-4"
    >
      <div className="flex items-start gap-3.5 flex-1">
        <img
          src="/assets/game/explorer_portrait.png"
          alt="Explorer"
          className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl object-cover border-2 border-wood-border shrink-0"
        />
        <div className="flex flex-col gap-1">
          <h1 className="font-headline text-2xl sm:text-3xl text-light-on-surface leading-tight">
            An Unfamiliar Shore
          </h1>
          <p className="font-body text-xs sm:text-sm text-light-on-surface leading-relaxed max-w-prose">
            You wake to the sound of waves on an uncharted island. Your pack is gone, your memories of the accident are blurred, and the dense forest ahead holds both danger and clues to your past.
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={onContinue}
        className="w-full sm:w-auto shrink-0 inline-flex items-center justify-center gap-2 px-6 min-h-12 rounded-xl bg-light-primary-container text-light-on-primary border-2 border-wood-border border-b-4 shadow-md active:translate-y-0.5 transition-transform"
      >
        <span className="font-label text-base">Continue</span>
        <ArrowRight className="w-5 h-5" />
      </button>
    </section>
  </main>
);

export const TutorialScreen: React.FC<{ onStartIsland: () => void }> = ({ onStartIsland }) => (
  <main className="relative w-full h-full flex flex-col justify-between safe-hud overflow-hidden bg-dark-surface">
    <img
      src="/assets/game/biome_forest.png"
      alt="Island forest"
      className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none select-none"
    />
    <div className="absolute inset-0 bg-dark-scrim/65 pointer-events-none" />

    <header className="relative z-10 w-full flex flex-wrap items-start justify-between gap-3">
      <article className="w-72 p-3.5 rounded-xl bg-light-surface-container text-light-on-surface border-2 border-gold shadow-xl flex flex-col gap-1">
        <div className="flex items-center gap-2">
          <Heart className="w-5 h-5 text-health fill-health" />
          <h2 className="font-title text-base">1. Survival Meters</h2>
        </div>
        <p className="font-body text-xs text-light-on-surface-variant">
          Keep Health, Hunger, Thirst, and Energy above zero by eating food, drinking at the pond, and resting.
        </p>
      </article>

      <div className="px-6 py-2.5 rounded-2xl bg-light-secondary text-light-on-secondary border-4 border-wood-border shadow-xl text-center">
        <h1 className="font-headline text-3xl text-gold leading-tight">How to Survive</h1>
        <p className="font-label text-xs text-light-on-secondary">Touch controls &amp; basic island HUD</p>
      </div>

      <button
        type="button"
        onClick={onStartIsland}
        className="inline-flex items-center justify-center gap-2 px-6 min-h-12 rounded-xl bg-light-primary-container text-light-on-primary border-2 border-wood-border border-b-4 shadow-xl active:translate-y-0.5 transition-transform"
      >
        <Play className="w-5 h-5 fill-current" />
        <span className="font-label text-base whitespace-nowrap">Enter First Island</span>
      </button>
    </header>

    <footer className="relative z-10 w-full grid grid-cols-1 sm:grid-cols-3 gap-3 items-stretch">
      <article className="p-3.5 rounded-xl bg-light-surface-container text-light-on-surface border-2 border-wood-border shadow-xl flex items-center gap-3">
        <div className="w-12 h-12 rounded-full bg-dark-surface/85 border-2 border-gold flex items-center justify-center shrink-0">
          <div className="w-5 h-5 rounded-full bg-light-surface" />
        </div>
        <div>
          <h2 className="font-title text-sm">2. Move, Sprint &amp; Swim</h2>
          <p className="font-body text-xs text-light-on-surface-variant">
            Use joystick or WASD/Arrows. Hold Shift (or Sprint) to run, Q to Dodge Roll, and cross shallows or build Bridges.
          </p>
        </div>
      </article>

      <article className="p-3.5 rounded-xl bg-light-surface-container text-light-on-surface border-2 border-wood-border shadow-xl flex items-center gap-3">
        <div className="w-12 h-12 rounded-xl bg-light-secondary text-light-on-secondary border-2 border-wood-border flex items-center justify-center shrink-0">
          <Backpack className="w-6 h-6" />
        </div>
        <div>
          <h2 className="font-title text-sm">3. Craft, Build &amp; Fish</h2>
          <p className="font-body text-xs text-light-on-surface-variant">
            Switch tools via hotbar, equip armor in Bag, build Shelters &amp; Bridges, and fish in coastal shoals.
          </p>
        </div>
      </article>

      <article className="p-3.5 rounded-xl bg-light-surface-container text-light-on-surface border-2 border-wood-border shadow-xl flex items-center gap-3">
        <div className="w-12 h-12 rounded-full bg-light-primary-container text-light-on-primary border-2 border-gold flex items-center justify-center shrink-0">
          <Hand className="w-6 h-6" />
        </div>
        <div>
          <h2 className="font-title text-sm">4. Explore Archipelago</h2>
          <p className="font-body text-xs text-light-on-surface-variant">
            Attune Waystones for fast travel, sail to 5 islands, descend into caverns, and fight threats with E/Space.
          </p>
        </div>
      </article>
    </footer>
  </main>
);
