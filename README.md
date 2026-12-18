# Stickman Video Creator (3D Animated Shorts)

Self-contained repository for creating vertical `9:16` (`1080 × 1920`, `30 FPS`) multi-scene 3D animated stickman short films with **Three.js**, **Styx characters**, **postprocessing**, and **GPU WebGL rendering**.

## Project Structure

- `.claude/skills/claude-3d-animated-shorts/` — Production workflow skill (`SKILL.md`) and the complete 3D rendering `engine/` (`styx/`, `production/render-production.cjs`, `render.cjs`).
- `productions/` — Your episodes! Includes a complete 5-scene sample film:
  - `productions/film-power-nap-trap/scene/index.html`
  - `productions/film-power-nap-trap/scene/cast.json` (KOKO + Marco + Prof. Reyes)
  - `productions/film-power-nap-trap/scene/plan.json`
  - `productions/film-power-nap-trap/scene/scene.mjs`
  - `productions/film-power-nap-trap/renders/final.mp4`

## Quick Commands

### 1. Validate an episode plan
```powershell
npm run validate -- "C:\Users\viray\Stickman Productions\film-power-nap-trap\scene\plan.json"
```

### 2. Render full 1080×1920 30 FPS MP4 with audio
```powershell
npm run render -- "C:\Users\viray\Stickman Productions\film-power-nap-trap\scene\plan.json" "C:\Users\viray\Stickman Productions\film-power-nap-trap\renders\final.mp4" --audio "C:\Users\viray\Stickman Productions\film-power-nap-trap\mix.wav"
```

### 3. Create a new episode workspace
```powershell
npm run new-episode -- my-new-episode
```
