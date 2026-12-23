# STYLE BLUEPRINT — Vertical Shorts Root Source of Truth

> **Source corpus**: Frame-by-frame inspection (full native `30 fps` / `29.10 fps`, `12,431` total frames — no `1 fps` sampling) of `References/Sample 1.mp4` through `References/Sample 9.mp4` (`720x1280` vertical `9:16`), synthesized using **Watch**, **REA Video**, and **Shot Director** workflows.
>
> **Status**: Root source of truth alongside `@references` for all future renders in the `cartoon-short-kit` (`Remotion + Three.js + @react-three/postprocessing + Python audio`) engine.

---

## 0. Corpus Taxonomy & Engine Mapping

All 9 reference videos are `720x1280` vertical (`9:16`, mastered around `-14.0` to `-14.2 LUFS`, `LRA 1.0–3.8 LU`, peak `-0.5` to `-6.0 dBFS`) and split into three complementary craft pillars that our `cartoon-short-kit` (`2D characters in a 3D world`) combines:

| Sample | Duration / Frames / FPS | Shots (Med Dur) | Production Type (`rea-video`) | Primary Craft Contribution to Blueprint |
|---|---|---|---|---|
| `Sample 1.mp4` | `104.97 s` / `3149 f` / `30` | `19` (`4.17 s`) | `anim_2d` (2-on-1 cadence, `dup 0.4857`) | Beat-by-beat lighting/palette shifts, 2D character acting, hook flash, fable escalation |
| `Sample 2.mp4` | `30.90 s` / `927 f` / `30` | `1` (`30.90 s`) | `anim_2d` / illustrated loop (`dup 0.0032`) | Crimson color contrast (`#35060a`), dual-font kinetic lyric typography |
| `Sample 3.mp4` | `71.50 s` / `2145 f` / `30` | `4` (`9.21 s`) | `code_render` (`dup 0.3549`) | Isometric 3D UI blocks, glowing state transitions, animated counters & progress bars |
| `Sample 4.mp4` | `51.33 s` / `1540 f` / `30` | `15` (`0.83 s`) | `code_render` (`dup 0.2417`) | Top hook banner, rapid beat cuts, `4–8 f` flash slams, `0.40 s` silence drop + `PLOT TWIST?` hit |
| `Sample 5.mp4` | `24.70 s` / `741 f` / `30` | `2` (`12.35 s`) | `anim_2d` cel-shaded loop (`dup 0.4365`) | Dark-sky warm-window contrast (`luma 0.059`), micro-sway idle loop |
| `Sample 6.mp4` | `10.55 s` / `307 f` / `29.10` | `5` (`0.41 s`) | `anim_2d` POV reveal (`dup 0.0359`) | Cold-open text hook → `21 f` (`0.72 s`) white/magenta flash → diegetic handheld phone prop |
| `Sample 7.mp4` | `30.00 s` / `900 f` / `30` | `1` (`30.00 s`) | `anim_2d` scenic loop (`dup 0.2002`) | Layered grass/sky wind parallax, clean cel-shaded silhouette readability |
| `Sample 8.mp4` | `75.20 s` / `2256 f` / `30` | `19` (`3.43 s`) | `cg_3d` + `code_render` (`dup 0.0169`) | Low-poly faceted Three.js geometry, ground contact shadows, floating bokeh, 3D walk cycle, fast-attack/ease-out camera moves |
| `Sample 9.mp4` | `15.53 s` / `466 f` / `30` | `6` (`1.73 s`) | `anim_2d` cel-shaded (`dup 0.1591`) | Black-screen hook (`2.50 s`) → saturated crimson (`#960105`, `sat 0.733`) beat micro-cuts (`4 f`) |

---

## 1. 3D World Geometry, Cel-Shading, Ink Outlines, and 2D Character Rules

### 1.1 3D World Geometry (`Sample 8` + `Sample 3` Isometric)
- **Faceted Low-Poly / Stylized Primitives**: Hero objects and background props read at mobile scale through clean geometric silhouettes rather than high-poly micro-detail:
  - Faceted cylinders/pucks with crisp bevel chamfers (`Sample 8` AirTag: flat-shaded side facets catching rim highlights, smooth top cap with glowing concentric rings).
  - Extruded rectangular slabs for devices, suitcases, buildings, and stacked-page blocks (`Sample 3` 3D page stack; `Sample 8` airport suitcase & smartphones).
  - Articulated block/capsule limbs for 3D background/crowd figures when full 3D perspective is required (`Sample 8` `f1268..1318`: sphere head, box torso, tapered cylinder arms/legs).
- **Depth Staging (`shot-director` 3-layer rule)**: Every wide or medium frame is staged into three distinct planes:
  1. **Foreground**: Framing elements, floating dust/bokeh particles (`Sample 8`), grass blades (`Sample 7`), or diegetic hands/props (`Sample 6`).
  2. **Midground**: Primary character/prop action (`Sample 1` bridge/bank/tree, `Sample 8` AirTag/traveler).
  3. **Background**: Softened world geometry, horizon gradient, sun/moon disc with radial halo, or subtle perspective grid lines (`Sample 8` horizon floor lines).
- **Scale References**: Wide shots always anchor huge environments or abstract spaces with a known-size ruler (a tree trunk + riverbank steps in `Sample 1`, a suitcase next to a person in `Sample 8`, a hand holding a phone in `Sample 6`).

### 1.2 Cel-Shading & Surface Materials
- **Two-Tone / Banded Shading**: Surfaces separate cleanly into a crisp lit band and a distinct cool/tinted shadow band (never muddy mid-grey gradients across flat surfaces).
  - In `Sample 1`, `Sample 5`, `Sample 6`, `Sample 7`, `Sample 9`: skin, clothing, foliage, and wood use clean 2-step cel bands (base fill + 1 shadow tone + optional narrow rim highlight).
  - In `Sample 8`: flat-shaded / faceted Lambert + subtle specular edge response on low-poly bevels (`MeshLambertMaterial` / `twoTone` in `src/videos/bridge/shade.ts`), paired with **emissive accents** (cyan `#38bdf8` rings/nodes, blue `#2563eb` beacons) that pop cleanly against dark/matte surfaces without blowing out the albedo.
- **Ground Contact Shadows**: Floating or grounded 3D objects (`Sample 8` AirTag, suitcase, walking figure) and 2D characters (`Sample 1` riverbank/branch) MUST sit on a tight dark contact shadow ellipse directly beneath the soles/base so nothing reads as pasted-on.
- **No Unintended Grain / Compression Mush**: Dark backgrounds use clean gradients or subtle vector grid/bokeh (`Sample 3`, `Sample 4`, `Sample 8`) — keep film grain OFF in renders.

### 1.3 Ink Outlines
- **2D Characters & Hero Props (`Sample 1`, `Sample 5`, `Sample 6`, `Sample 9`)**:
  - Carry clean, continuous dark outlines (`#140d18`–`#241726` dark plum/charcoal, never pure `#000000` harsh digital strokes except on stark graphic cards) with slightly heavier weight on the bottom/shadow edge and exterior silhouette, and thinner weight for interior facial lines.
  - Facial features (brows, eyelids, mouth) have crisp uniform ink; **no eye specular dots or heavy cheek blush** on stylized cartoon leads (`Sample 1`), unless rendering an anime/portrait insert (`Sample 2`, `Sample 6`).
- **3D World vs. 2D Cards Separation**:
  - Never allow world screen-space depth/normal ink passes to draw a rectangular box outline around billboarded 2D character cards (`NOINK` layer in `src/videos/bridge/ink.ts`).
  - Keep 3D world ink on silhouettes, depth jumps, and sharp geometric creases (`>35°`), fading smoothly with fog in the far distance (`>150 m`) so background haze stays soft.

### 1.4 2D Character Rules
- **Canonical Proportions (`Sample 1` stylized cartoon vs. `Sample 6`/`Sample 7` scenic)**:
  - Cartoon story characters (`Sample 1`): Expressive rounded/bean head, oversized eyes/brows for instant 9:16 readability at thumbnail scale, simplified torso/limb geometry, and clear silhouette contrast against the background (warm brown/cream monkey vs. cool sky/green canopy; dark green crocodile vs. cyan water).
  - Design characters on a fixed baseline (`soles` anchored cleanly) so swaps between idle, talk, walk, and reaction poses never drift vertically.
- **Dual-Cadence Rule**:
  - **2D character acting / cel loops (`Sample 1`, `Sample 5`, `Sample 7`)** naturally read well on **twos (`15 fps`, `dup ~0.20–0.49`)** for mouth shapes, hand gestures, and wind rustle, with explicit multi-frame holds on punchlines.
  - **3D camera glides, 3D walk cycles, and UI/motion-graphics (`Sample 8`, `Sample 4`)** MUST render on **ones (`30 fps`, `dup < 0.04`)** — never drop camera motion to 15 fps.

---

## 2. Camera Moves, Shot Pacing, Easing Curves, and Depth of Field

### 2.1 Shot Pacing & Rhythmic Compression (`shot-director` Clocks)
- **9:16 Vertical Framing**:
  - Keep primary subject action in the center `30%–65%` vertical band.
  - Reserve top `10%–22%` for title / chapter hook banner (`Sample 1`, `Sample 4`, `Sample 8`) and bottom `62%–82%` for burned-in/overlay captions (never block faces or ground contact shadows).
  - **Frame 0 is the poster (`Sample 3`, `Sample 4`, `Sample 8`)**: Avoid starting on 10+ frames of dead black unless executing a deliberate cold-open text hook (`Sample 6`, `Sample 9`). In `Sample 1`, fade-in completes rapidly by `f14` (`0.47 s`).
- **Shot Duration Distribution**:
  - **Story narrative (`Sample 1`, `Sample 8`)**: Median shot length `3.43–4.17 s` (`103–125 f`), range `1.0–10.8 s` for story beats, compressing to `0.27–0.83 s` (`8–25 f`) during transitions/flashes and climax escalation.
  - **High-energy tech/hook cuts (`Sample 4`)**: Median shot length `0.83 s` (`25 f`), alternating fast `4–5 f` flash impacts with `2.5–8.5 s` explanation cards.
- **Screen Direction (180° Rule)**:
  - Lock travel direction per sequence (`Sample 1`: crocodile enters from left bank toward center tree; `Sample 8`: traveler walks cleanly across center-right plane) — never flip left/right facing between consecutive shots unless motivated by a counter-reaction cut.

### 2.2 Camera Moves & Measured Easing Curves
- **Every Move Is Sealed**: Every shot specifies exact start frame, end frame, direction, target size, and settle state. Never use aimless "AI float" or unmotivated constant handheld drift.
- **Continuous Micro-Motion on Holds**: Static story shots avoid multi-second dead pixel freezes during active narration; either character acting/wind/particles animate (`Sample 1`, `Sample 7`, `Sample 8` bokeh) or apply a subtle push-in (`0.15–0.35 %/frame`, up to `0.6 %/frame` on punch words).
- **Measured Easing Curve (`Sample 8` `f2183..2229`, `46 f` / `1.53 s`)**:
  - **Fast-Attack / Long Ease-Out (`quartic/cubic out` or `smootherstep` skewed early)** for reveals & pull-backs:
    - Measured 720p optical flow (`px/frame`): `0.81 → 1.55 → 2.42 → 3.92 → 5.90 → 7.88 → 9.27 → 11.99 → 14.16 → 15.02 (peak at frame 12/46 = 26%) → 13.64 → 10.84 → 8.42 → 6.89 → 5.34 → 3.86 → 2.40 → 1.26 → 0.72 px/f`.
    - Peak velocity cap: keep smooth glides `≤ 15–20 px/f` at `720p` (`≤ 22–30 px/f` at `1080p`) so shapes don't strobe.
- **Impact Shakes & Flash Transitions (`Sample 1`, `Sample 4`, `Sample 6`)**:
  - **Flash-Cut / Slam (`4–8 f`)**: Sudden luminance spike (`luma 0.09 → 0.34–0.44` in `Sample 4`; `0.26 → 0.98` in `Sample 6`) decaying exponentially back to scene luma over `4–8 frames` (`0.13–0.27 s`), paired with a brief `1–3 frame` directional/scale kick.
  - **Sepia/White Cross-Bridge (`Sample 1` `f229..246`, `18 f`)**: `9 f` ramp up (`luma 0.339 → 0.840`) + `9 f` ramp down (`0.840 → 0.537`) bridges hook time to story time.

### 2.3 Depth of Field (DOF)
- **Measured Regional Sharpness (`laplacian variance` top / mid / bot)**:
  - **Shallow DOF on hero/UI/close-ups (`Sample 8` `f310`, `f1290`, `Sample 4`, `Sample 6`)**: Midground subject is razor-sharp (`sharp_mid ~288–1088`), while background bokeh orbs and distant sky/grid stay soft (`sharp_top ~39–142`), separating the 3D subject from the backdrop without heavy edge halos.
  - **Deep Focus on Establishing / Scenic Wides (`Sample 1`, `Sample 7`)**: Keep midground actors and immediate environment crisp (`sharp_mid 500–735`, `sharp_bot 400–811`) while softening only distant sky/horizon (`sharp_top 46–193`).
  - **Rule of Thumb**: Apply lens blur (`cInf 10–16 px` at `1080x1920`) on close-ups, medium hero shots, and diegetic prop inserts (~`1/3` of screen time); drop to `cInf 0–5 px` on wide geography shots and data/UI screens.

---

## 3. Dynamic Lighting and Color Shifts per Beat (Never Monotone)

**Core Rule**: Never lock an entire 30–90 s short to one flat lighting preset. Every narrative beat shifts **sky/backdrop hue, key-to-fill ratio, luminance, and accent color** so the viewer feels time, danger, and emotional turns immediately.

### 3.1 Measured Per-Beat Palette Transitions (`Sample 1` 19-shot arc)
| Beat / Mood | Shot Frames | Top / Sky Hex | Median Luma | Mean Sat | Lighting Purpose |
|---|---|---|---|---|---|
| **Hook (Flashback / Tease)** | `f0–229` (`7.63 s`) | `#7b6d55` (warm sepia) | `0.339` | `0.315` | Signals "story already happened / legend" before rewinding |
| **Flash Transition** | `f229–245` (`0.53 s`) | `#a9a093 → #aab8ba` | `0.648–0.704` | `0.116–0.153` | Optical reset between hook and Act 1 |
| **Act 1: Calm Setup (Day)** | `f245–305`, `f509–694` | `#89a5a9` / `#547f54` | `0.385–0.537` | `0.362–0.394` | Open, pleasant daylight (`#547f54`–`#89a5a9` cyan/foliage) |
| **Interior / Danger Beat** | `f305–509`, `f2144–2631` | `#281f17` (dark umber) | `0.134–0.135` | `0.441–0.448` | Drops luma ~3× to focus tension on dialogue/scheme |
| **Night / Waiting Beat** | `f694–771` (`2.57 s`) | `#111327` (deep indigo) | `0.069` | `0.632` | High-saturation cool night + glowing white moon halo |
| **Golden / Warm Shift** | `f867–1251`, `f2868–3135` | `#88825a` / `#9c976b` | `0.399–0.435` | `0.439–0.442` | Warm amber/olive sunlight shift for rising action & resolution |
| **Memory / Thought Beat** | `f1493–1578` (`2.83 s`) | `#988d74` (desat sepia) | `0.400` | `0.248` | Instant desaturation (`sat 0.377 → 0.248`) signals internal thought (`?`) |
| **Peak / Climax Warmth** | `f2674–2799` (`4.17 s`) | `#c6a784` (peach-gold) | `0.493` | `0.411` | Warmest bright sky at the clever reversal |

### 3.2 High-Contrast Dark-Mode & Emotional Lighting (`Sample 2`, `3`, `4`, `6`, `8`, `9`)
- **Dark-Stage Explainer (`Sample 3`, `Sample 4`, `Sample 8`)**:
  - Base backdrop stays ultra-low luma (`#060609`–`#12171f`, `luma 0.02–0.10`), punctuated by **bright studio key beats** (`Sample 8` `f547–685`: jumps to neutral mid-grey `#6e706f`, `luma 0.354`, `sat 0.040` for a clean object-diagram shift!) and **focal emissive accents** (cyan `#38bdf8`, emerald `#39d98a`, amber `#f59e0b`, crimson `#ef4444`).
- **Emotional / Dramatic Color Contrast (`Sample 2`, `Sample 6`, `Sample 9`)**:
  - Saturated crimson (`#35060a`–`#960105`, `sat 0.659–0.733`) or deep midnight navy (`#040b25`, `sat 0.751`) paired with warm golden skin/amber highlights (`#ffd08a` / yellow window glow in `Sample 5`).

---

## 4. Character Acting, Idle Motion, and Diegetic Close-Up Props

### 4.1 Character Acting & Idle Motion
- **Never Freeze Dead During Dialogue**:
  - **2D Acting (`Sample 1`)**: Alternate expressive eye states (happy arcs `^_^`, wide alert, narrowed suspicion, half-lidded smirk), open/closed mouth shapes synced on `2s` (`2–4 f` per mouth state), head/torso bob, and environmental reaction props (falling berries into water, tail wag/ripple).
  - **3D Walk & Motion Cycles (`Sample 8` `f1268..1318`)**: Continuous `30 fps` articulated stride (`~18–20 f` per half-stride = `~0.60–0.67 s` per step, opposing arm/leg swing + subtle vertical bob) with glowing carried device pulsing at the hip.
  - **Atmospheric Idle Loops (`Sample 5`, `Sample 7`, `Sample 8`, `Sample 9`)**: When characters hold a pose, layer continuous subtle motion behind/around them — swaying grass/hair (`Sample 7`), floating soft bokeh orbs (`Sample 8`), drifting stars/fireflies (`Sample 1` night), or animated pixel matrices (`Sample 4`).
- **Iconic Reaction Overlays (`Sample 1`, `Sample 3`)**:
  - Pop diegetic speech bubbles (`Sample 1` `f114`: rounded cream bubble `"बेवकूफ़!"`) or floating `?` / `!` glyphs (`Sample 1` `f1502`, `Sample 3` `f116`) directly beside the character's head to punctuate confusion or insults `0–3 frames` before the voice hit.

### 4.2 Diegetic Close-Up Props
Instead of showing abstract narration on empty backgrounds, anchor concepts in **tactile, story-world close-up objects** that fill `40%–70%` of the frame:
- **POV Handheld Device (`Sample 6` `f154..307`)**: Forearm/hand enters from bottom-left holding a tilted smartphone whose screen displays the story's emotional focal portrait.
- **3D Hero Gadget Inspection (`Sample 8` `f0..133`, `f238..310`)**: Extreme close-up of the AirTag tumbling/tilting in 3D space while strikethrough labels (`GPS`, `CELLULAR`, `WI-FI`) pop above it — every spoken negation visually hits the prop.
- **3D Physicalized UI / Document Props (`Sample 3`, `Sample 4`)**:
  - `Sample 3` `f26..60`: A 3D-extruded multi-page PDF stack with live page counter (`0 → 500`) and cost/time badges (`12s`, `₹30`).
  - `Sample 4` `f960..1054`: A tilted course checkout card (`₹4,999` + `Enroll now`) physically stamped with a glowing green `FREE` badge at `f1024` (`34.13 s`)!

---

## 5. Hook Timing, Escalation Rhythm, and Twist Music Drop

### 5.1 Hook Timing (`0.0 s – 4.5 s`)
- **Rule of `0.0–1.5 s` Visual Lock**:
  - **Immediate Hook (`Sample 3`, `Sample 4`, `Sample 8`)**: Establish the visual anchor within frames `0–15` (`0.0–0.50 s`). `Sample 4` locks a persistent top 2-line hook banner (`ANTHROPIC KE CEO BHI` with red keyword highlight) from `f0` and animates the GitHub card within `0.5 s`. `Sample 8` rotates the 3D AirTag immediately from `f0`.
  - **Tease-Flashback Hook (`Sample 1`)**: `0.0–7.63 s` (`f0–229`) shows the climax/absurd premise in warm sepia (`#7b6d55`), triggers a `4.0 s` speech-bubble punch (`f114`), then flashes (`f229–245`, `18 f`) back to the beginning of the story.
  - **Cold-Open Text Curiosity Hook (`Sample 6`, `Sample 9`)**: `2.50–4.57 s` minimal text on black (`"this is only for you 🥺💔"`) building anticipation before a sharp flash burst into the saturated reveal.

### 5.2 Escalation Rhythm
- **Beat-Locked Structure (`72–97 BPM` or `150–164 BPM` double-time)**:
  - Escalate every `2–4 s` through visual additions, rising counters, or palette darkening:
    - `Sample 3`: Problem (`500` page stack) → Pain (`12s` / `₹30` red badges) → Question (`?` at `3.87 s`) → Solution (`R·A·G` emerald reveal at `18.43 s`, `+19.72 dB` jump).
    - `Sample 4`: Persistent top hook → rapid stat counters (`64` agents → `261` skills → `84` commands → `+ HOOKS` badge) → competitor price card (`₹4,999`) → `FREE` stamp slam (`34.13 s`) → Twist!
  - Shrink shot duration or increase visual density heading into the climax (`Sample 1` tightens to `2.57–3.20 s` during the betrayal/night beats; `Sample 8` speeds up camera pull-out at `f2183..2229` for the global search-party reveal).

### 5.3 Twist & Climax Music Drop (`Sample 4`, `Sample 6`, `Sample 8`)
Measured audio-visual twist anatomy (apply this exact timing template on major reveals/twists):
1. **Pre-Drop Impact / Stamp (`t - 0.8 s`)**: Visual slam + `4–5 f` white flash (`Sample 4` `f1022–1028`, `FREE` stamp, `luma 0.343`).
2. **Hard Cut to Near-Silence (`0.35–0.55 s` drop)**:
   - In `Sample 4` (`f1045–1056`, `34.83–35.20 s`, **`12 frames = 0.40 s`**): Bass and music drop **completely** (`rms -19.3 dB → -88.1 dB`, `bass -24.3 dB → -111.8 dB`), screen clears to dark void (`f1055`).
   - In `Sample 8` (`f1266–1273`, `42.20–42.47 s`, **`8 frames = 0.27 s`**): Bass drops to `-45.8 dB` right at the cut (`f1267`) into the stranger's iPhone reveal, then slams back in at `f1274` (`-20.4 dB`).
3. **Solo Voice / Tease Riser (`0.5–0.8 s`)**: Narrator delivers the setup line over minimal/silent bed (`Sample 4` `f1057–1081`, voice `-15 dB`, bass rising `-47 → -12 dB`), while `PLOT TWIST?` text appears with subtle RGB split.
4. **Twist Impact Slam (`0 frame` sync)**: On the downbeat (`f1082–1083` in `Sample 4`, `+36.17 dB` RMS jump from the `f1055` silence floor), fire an **8-frame decaying white flash** (`luma 0.437 → 0.073`) + bass hit (`-13.3 dB`) + new color palette.

---

## 6. Mandatory Pre-Render Checklist (For Future `cartoon-short-kit` Shorts)

Before accepting any new short in `src/videos/<name>/`:
1. **Frame 0 Poster**: Frame `0` is composed, legible, and free of black frames (unless intentional cold-open text hook).
2. **Per-Beat Palette Shift**: `story.ts` + `lights.ts` + `grade.ts` change lighting/sky/luma across at least 3 distinct emotional beats (e.g., hook tint → bright day → dark/night tension → warm golden/climax).
3. **Dual Cadence**: 3D camera moves and 3D walks run at full `30 fps`; 2D character expressions/gestures may animate on `2s` (`15 fps`) with zero unintended multi-second freezes (`short_qa.py` frozen spans `= []`).
4. **Sealed Eased Moves**: Camera glides use skewed ease-out / smootherstep (`peak ≤ 25 px/f` at `720p`); impacts use `4–8 f` decaying flash/kick; subtle `0.15–0.35 %/f` creep on dialogue holds.
5. **Diegetic Props & Acting**: At least 1–2 close-up diegetic props (handheld item, sign, document, gadget) and character blinks/reaction glyphs timed `0–3 f` before voice cues.
6. **Twist Silence Drop**: Major climax or twist uses a `0.25–0.45 s` music/bass drop before the impact slam (`+10 dB` to `+36 dB` rebound) and flash.
7. **Audio Loudness Target**: Master mix hits `-14.0 LUFS` (±0.5 LU), `LRA 1.5–4.0 LU`, peak `≤ -0.5 dBFS`.
