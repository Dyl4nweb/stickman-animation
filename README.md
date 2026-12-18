# Stickman Video Creator (3D Animated Shorts)

Self-contained repository for creating vertical `9:16` (`1080 × 1920`, `30 FPS`) multi-scene 3D animated stickman short films with **Three.js**, **Styx characters**, **postprocessing**, **Shorts-safe borderless top subtitles (`20%`)**, and **GPU WebGL rendering**.

---

## Step-by-Step Guide (How to Make Your Own 3D Short)

### Step 1: Clone & Install Dependencies
```powershell
git clone https://github.com/Dyl4nweb/stickman-animation.git
cd stickman-animation
cd .claude\skills\claude-3d-animated-shorts\engine
npm install
cd ..\..\..\..
```

### Step 2: Copy-Paste This Prompt to Your AI Agent
Open this repo in your AI coding agent (Antigravity / Claude Code / Cursor) and paste the prompt below—just fill in `[TOPIC]` and `[LENGTH]`:

```markdown
Read `.claude/skills/claude-3d-animated-shorts/SKILL.md` and follow its production workflow to create a **multi-scene 3D animated short film** in `C:\Users\<YOUR_USER>\Stickman Productions\<EPISODE_FOLDER>` (and mirror the files into `productions/<EPISODE_FOLDER>`).

## VIDEO DETAILS
- **Topic:** [INSERT TOPIC HERE, e.g., Paano Gumagana ang Wi-Fi / Bakit Nagla-lag ang Phone]
- **Language:** Natural Taglish (or English)
- **Target Length:** [e.g., 35–45 seconds]
- **Format:** Vertical 9:16, `1080 × 1920`, `30 FPS`
- **Opening Hook:** "Hey guys! Welcome back sa Tech with Koko!"
- **Ending CTA:** Always end with **"Hit the subscribe button!"**

## MAIN CHARACTER — KOKO (CONSISTENT LOOK)
Use `base: "youngman"` in `scene/cast.json`:
- Classic white stickman face
- Curly black hair (`"hair": "#1b191e"`, `"hairStyle": "curly"`)
- Black eyeglasses (`"glasses": true`), no hat (`"hat": null`), no mustache (`"mustache": false`)
- Gray shirt (`"outfit": "vest"`, `"main": "#7a828e"`, `"second": "#7a828e"`, `"accent": "#222730"`)
- Black pants (`"pants": "#1b1f26"`) and dark shoes (`"shoe": "#181a20"`)
- Add 1–2 supporting characters (e.g., Marco, Prof. Reyes) when the story calls for dialogue.

## VISUALS, SUBTITLES & AUDIO
- Build **4 to 5 distinct realistic 3D film locations** using `/styx/environment.mjs` and `/styx/cinematic.mjs` (`putProp` for real Kenney/KayKit 3D GLB/GLTF furniture & props, `createPbrTextures()` for hardwood/concrete/asphalt/plaster/brick, `createSunShafts()`, and `cam.setDOF()` for shallow bokeh Depth of Field).
- Use **RicksClips-style dynamic camera moves** via `createCameraDirector(camera, post)` (`heroPushIn` with handheld breathing, `snapZoom`, `whipPan`, `dollyZoom` Vertigo + Dutch tilt, and `orbit`).
- Use **real physical acting & hand-anchored 3D props** (`walkAlong()` with `realWalk`/`realRun` stride-synced to ground distance, `act: 'coding'` / `'holdLaptop'` with `createHeldLaptop()`, and `act: 'holdPhone'` with `createHeldPhone()` via `equipProp()`).
- Use **borderless bold outlined subtitles** (no background box/container) positioned at **`20%` from the top (`height * 0.20`)** so they stay clear of YouTube Shorts / TikTok / Reels top UI and character faces.
- Validate with `npm run validate`, render `renders/final.mp4` with `npm run render`, and inspect `final.mp4.qa.json` (`ok: true`, `0` errors, `0` freezes) and `final.mp4.shots.jpg`.
- Give me:
  1. Clickable local path to `final.mp4`
  2. Clean copy-pasteable voiceover script
  3. Catchy Taglish & English titles + hashtags
```

### Step 3: Record & Blend Your Voiceover (Optional)
Once the preview video is rendered, record your voiceover using the generated script, upload the `.wav` / `.mp3` to your AI agent, and say:
> **"Blend this audio at 1.0x natural speed, re-time `plan.json`, `scene.mjs`, and `sfx.wav` to my spoken beats, mix narration (`volume=1.18`) + ducked SFX (`volume=0.26`), and re-render `final.mp4`."**

---

## Project Structure

- `.claude/skills/claude-3d-animated-shorts/` — Production workflow skill (`SKILL.md`), template (`engine/styx/template/scene.mjs`), and the complete 3D rendering `engine/`.
- `productions/` — Included ready-to-reference 3D short films:
  - `productions/film-power-nap-trap/`
  - `productions/film-how-gps-works/`
  - `productions/film-how-cloud-works/`
  - `productions/film-why-restart-works/`
  - `productions/film-why-airplane-mode/`

## Quick CLI Commands

### Validate an episode plan
```powershell
npm run validate -- "C:\Users\<YOUR_USER>\Stickman Productions\<EPISODE>\scene\plan.json"
```

### Render full 1080×1920 30 FPS MP4 with audio
```powershell
npm run render -- "C:\Users\<YOUR_USER>\Stickman Productions\<EPISODE>\scene\plan.json" "C:\Users\<YOUR_USER>\Stickman Productions\<EPISODE>\renders\final.mp4" --audio "C:\Users\<YOUR_USER>\Stickman Productions\<EPISODE>\mix.wav"
```

### Create a new episode workspace
```powershell
npm run new-episode -- my-new-episode
```
