---
name: "Island: Lost Memories — Survival Game UI"
description: "Tactile, illustrated 2D survival-and-crafting mobile game design system with warm carved-wood surfaces, lush forest-green actions, ocean-blue accents, and crisp legible HUD hierarchy."
---

## Overview

**Island: Lost Memories** is an offline-first, single-player 2D top-down survival and crafting game for Android phones in landscape orientation. The UI must feel like a polished, tactile mobile adventure game—never a generic web dashboard or flat SaaS interface.

- **Brand Personality:** Warm, adventurous, grounded, and approachable. Carved wooden panels, bevelled illustrated buttons, and crisp high-contrast meters sit lightly over a lush, sunlit island world (and shift smoothly into deep twilight/night tones when dusk falls).
- **Design Style:** **Tactile / Illustrated Game UI** — beveled wood and stone containers, subtle 2px–3px darker bottom edges on interactive buttons to convey physical press depth, clear dark-outlined or high-contrast numerals for readability over grass/water/sand, and generous touch targets (minimum 44px–48px) anchored safely inside landscape phone cutouts.

## Colors

The palette draws directly from the island world: lush **Forest Green** (`primary`) for positive/play/craft actions, **Warm Carved Wood** (`secondary` and warm neutral surfaces) for panels, frames, and inventory slots, and **Ocean Blue** (`tertiary`) for water, thirst, and island discovery.

- **Primary (Forest Green):** Play, Craft, Confirm, and active selection states.
- **Secondary (Warm Wood):** Carved wood UI frames, settings buttons, and item slots.
- **Tertiary (Ocean Blue):** Thirst meter, water actions, and island map/boat progression.
- **Game Status Tokens:** Dedicated semantic hues for Health (`health`), Hunger (`hunger`), Thirst (`thirst`), Energy (`energy`), and Gold/XP (`gold`).

```yaml
colors:
  gold: "#F5B82E"
  on-gold: "#241910"
  health: "#E53935"
  on-health: "#101010"
  hunger: "#43A047"
  on-hunger: "#272727"
  thirst: "#1E88E5"
  on-thirst: "#1E1E1E"
  energy: "#FB8C00"
  on-energy: "#241910"
  wood-border: "#4C2700"
  wood-highlight: "#BD8552"
  hud-scrim: "#241910"
  on-hud-scrim: "#FFF8F5"
  light:
    primary: "#0D631B"
    on-primary: "#FFFFFF"
    primary-container: "#2E7D32"
    on-primary-container: "#CBFFC2"
    secondary: "#835425"
    on-secondary: "#FFFFFF"
    secondary-container: "#FFBF87"
    on-secondary-container: "#7A4B1E"
    tertiary: "#00569F"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#006ECA"
    on-tertiary-container: "#EBF1FF"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    background: "#FFF8F5"
    on-background: "#241910"
    surface: "#FFF8F5"
    surface-dim: "#ECD6C6"
    surface-bright: "#FFF8F5"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#FFF1E8"
    surface-container: "#FFEADB"
    surface-container-high: "#FAE4D4"
    surface-container-highest: "#F4DECE"
    on-surface: "#241910"
    surface-variant: "#DBE6D5"
    on-surface-variant: "#40493D"
    outline: "#707A6C"
    outline-variant: "#BFCABA"
    inverse-surface: "#3B2E23"
    inverse-on-surface: "#FFEEE2"
    inverse-primary: "#88D982"
    shadow: "#000000"
    scrim: "#000000"
  dark:
    primary: "#88D982"
    on-primary: "#003909"
    primary-container: "#2E7D32"
    on-primary-container: "#CBFFC2"
    secondary: "#F9BA82"
    on-secondary: "#4C2700"
    secondary-container: "#683D0F"
    on-secondary-container: "#E6A872"
    tertiary: "#A5C8FF"
    on-tertiary: "#00315F"
    tertiary-container: "#006ECA"
    on-tertiary-container: "#EBF1FF"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    background: "#1B1108"
    on-background: "#F4DECE"
    surface: "#1B1108"
    surface-dim: "#1B1108"
    surface-bright: "#44372C"
    surface-container-lowest: "#160C05"
    surface-container-low: "#241910"
    surface-container: "#291D13"
    surface-container-high: "#34281D"
    surface-container-highest: "#3F3227"
    on-surface: "#F4DECE"
    surface-variant: "#40493D"
    on-surface-variant: "#BFCABA"
    outline: "#8A9485"
    outline-variant: "#40493D"
    inverse-surface: "#F4DECE"
    inverse-on-surface: "#3B2E23"
    inverse-primary: "#1B6D24"
    shadow: "#000000"
    scrim: "#000000"
```

## Typography

**Boogaloo** gives titles, game logos, and primary action buttons a bold, adventurous cartoon silhouette. **Capriola** provides clean, rounded legibility for survival labels, recipe descriptions, and settings. **Sometype Mono** handles numeric resource counters, XP figures, and local save timestamps with `tabular-nums` clarity.

```yaml
typography:
  display-lg:
    fontFamily: "Boogaloo"
    fontSize: 48px
    fontWeight: 400
    lineHeight: 52px
    letterSpacing: 0.5px
  display-lg-mobile:
    fontFamily: "Boogaloo"
    fontSize: 32px
    fontWeight: 400
    lineHeight: 36px
    letterSpacing: 0.25px
  headline-lg:
    fontFamily: "Boogaloo"
    fontSize: 32px
    fontWeight: 400
    lineHeight: 38px
    letterSpacing: 0.25px
  headline-md:
    fontFamily: "Boogaloo"
    fontSize: 24px
    fontWeight: 400
    lineHeight: 30px
    letterSpacing: 0.15px
  title-md:
    fontFamily: "Capriola"
    fontSize: 18px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Capriola"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 21px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Capriola"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0.2px
  label-sm:
    fontFamily: "Capriola"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
    letterSpacing: 0.25px
  mono-md:
    fontFamily: "Sometype Mono"
    fontSize: 14px
    fontWeight: 700
    lineHeight: 18px
    letterSpacing: 0px
```

## Layout & Spacing

Designed for a **1600 × 900 (16:9)** landscape logical reference canvas that adapts fluidly to **18:9, 19.5:9, and 20:9** Android phones without stretching characters or clipping HUD elements.

- **Safe-Area Framing:** Keep all interactive HUD, touch joystick, action buttons, and modal close buttons inset from screen edges (minimum `24px` horizontal, `20px` vertical) to clear rounded corners, camera cutouts, and Android gesture bars.
- **HUD Zones (Gameplay):**
  - Top-Left: Protagonist portrait, level badge, and 4 compact survival meters (Health, Hunger, Thirst, Energy).
  - Top-Center: Compact resource counters (Wood, Stone, Food/Gold) + Day/Night time-of-day pill.
  - Top-Right: Pause/Settings button and quick Map/Journal/Skills access.
  - Bottom-Left: Virtual movement joystick (`160px–190px` touch zone).
  - Bottom-Center: Quick inventory hotbar (6–7 slots + backpack button).
  - Bottom-Right: Context-sensitive Interact button, Tool/Action button, and Combat/Attack button.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  hud-inset: 24px
  panel-padding: 20px
```

## Elevation & Depth

Hierarchy is conveyed through **tactile bevels and crisp dark outlines** rather than blurry web shadows:
- **HUD Floating Pills:** Translucent dark-bark (`hud-scrim` at 80%–85% opacity) pills with subtle `1.5px` warm highlight borders so meters and counters remain crisp over bright grass, sand, or water.
- **Carved Wood Panels (Modals & Menus):** Layered warm wood containers with a `3px` dark-bark outer border (`wood-border`) and a subtle inner top highlight.
- **Tactile Game Buttons:** Solid fill with a `3px`–`4px` darker bottom lip (`border-b-4`) that depresses on `:active` (`translate-y-0.5`), giving unmistakable physical feedback on touchscreens.

## Shapes

Friendly, chunky rounded corners echo the 2D cartoon illustration style.

```yaml
rounded:
  sm: 6px
  DEFAULT: 12px
  md: 16px
  lg: 20px
  xl: 28px
  full: 9999px
```

## Motion & Micro-interaction

Touch feedback must feel immediate and responsive for mobile gameplay. Button presses snap within `80ms`, modal panels pop in smoothly over `200ms` with slight deceleration, and survival meter fills transition smoothly over `250ms`. Avoid continuous decorative pulsing except for low-health/urgent survival warnings.

```yaml
motion:
  button-press:
    duration: 80ms
    delay: 0ms
    timingFunction: ease-out
  panel-enter:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  meter-fill:
    duration: 250ms
    delay: 0ms
    timingFunction: ease-in-out
```

## Voice & Content Strategy

- **Tone of Voice:** Clear, evocative, and concise—like a friendly survival journal. Keep HUD labels to 1–2 words; keep story/clue text atmospheric but brief (2–3 sentences max per screen).
- **Capitalisation:** Title Case for screen headers, item names, and primary action buttons (`New Game`, `Craft Spear`, `Save Locally`); Sentence case for descriptions, tutorial callouts, and status messages.
- **Terminology:** Use consistent domain terms: *Wood*, *Stone*, *Metal*, *Plants*, *Food*, *Health*, *Hunger*, *Thirst*, *Energy*. Never imply online accounts, cloud sync, or multiplayer. Clearly label illustrative recipe/stat values as examples where appropriate.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Modal** → `@components/modal.html` — `modal-standard`, `modal-alert`, `modal-drawer`
- **Tabs** → `@components/tabs.html` — `tabs-horizontal`, `tabs-with-icon`
