# Clayzo Motion & Visual Upgrade Playbook (Remotion + R3F Edition)

> **Source Material**: Extracted from [`Clayzo/agent-skills`](https://github.com/Clayzo/agent-skills) (`skills/clayzo-animation-authoring/references/`): `art-direction.md`, `motion-fundamentals.md`, `motion-recipes.md`, `orbit-camera-25d.md`, `scene3d.md`, `custom-shaders.md`, `glass-refraction.md`, `reveals-and-masks.md`, `previewing-work.md`, and `self-review.md`.
>
> **Engine Policy**: `saas-video-engine` **stays on Remotion 4 (`4.0.543`) + React Three Fiber (`@react-three/fiber` `^9.8.2`, `three` `^0.187.0`)**. This playbook translates Clayzo's motion-craft, camera, shader, and QA principles into idiomatic, deterministic Remotion + R3F TypeScript/GLSL code.

---

## 0. Quick Reference Card

| Principle | Target Value / Rule | Remotion / R3F Equivalent |
| --- | --- | --- |
| Still first frame | Hold ≥ **2 frames** before any drift or entrance | Start `interpolate()` at `frame = 2` (never drift on frame `0`) |
| Ease-out (entrances) | `cubic-bezier(0.2, 0.45, 0.45, 1)` | `Easing.bezier(0.2, 0.45, 0.45, 1)` |
| Drain (exits) | `cubic-bezier(0.5, 0, 0.7, 0.7)` (**~30% faster** than in) | `Easing.bezier(0.5, 0, 0.7, 0.7)` |
| Pop / Snap / Settle | Pop `(0.1, 0.9, 0.3, 1)` · Settle `(0.25, 0.5, 0.45, 1)` · Snap `(0.45, 0, 0.55, 1)` | Distinct curves per track — never one ease on everything |
| Scale-aware overshoot | `1.18` plateau for ~1/3-width hero; `1.06` for ≥80%-width hero | Keep `settledWidth × plateau ≤ 0.90 × canvasWidth` |
| Light shapes on dark | **Do not opacity-fade** large cream/white fills on dark | Scale from `0` or wipe via `clipPath` (`0.001` floor, never `0` on scale transform) |
| Saturated hue changes | **Never ramp RGB** between two saturated hues (creates olive mud) | Hard cut on a hold frame or wipe behind a front/matte |
| Shader coordinates | Normalize `gl_FragCoord.xy` to canonical **1920×1080** | Pass `uResolution = (1920, 1080)` and `uRenderScale` explicitly |
| Self-review | **1 single contact sheet** (`framesheet.png`) per QA pass | `python3 scripts/build_framesheet.py <stills_dir> --out framesheet.png` |

---

## 1. Non-Linear, Organic Motion (Anti-Robot Easing, Anticipation & Follow-Through)

### Weaknesses Found in Typical Linear Code
- Constant velocity (`Easing.linear`) on entrances, cameras, and UI slides feels mechanical.
- Identical easing and duration applied across every element eliminates hierarchy.
- Symmetric in/out durations make exits linger sluggishly.
- Overshoot on *every* element reads noisy; **only the hero gets the overshoot**.

### Clayzo Timing Palette Ported to Remotion (`@30 fps`)
All durations from Clayzo's 240 tps / 60 fps recipes are snapped to **30 fps integer frames**:

```ts
// src-ready snippet (do NOT modify src/ in this research task)
import { Easing, interpolate, spring } from "remotion";

export const MOTION_EASE = {
  /** Steep ease-out for corner floods, entrances, and camera arrival */
  out: Easing.bezier(0.2, 0.45, 0.45, 1),
  /** Accelerating drain for exits (~30% shorter than entrance) */
  drain: Easing.bezier(0.5, 0, 0.7, 0.7),
  /** Snappy UI pop for dots, badges, micro-marks */
  pop: Easing.bezier(0.1, 0.9, 0.3, 1),
  /** Calm landing for titles and subtitles */
  settle: Easing.bezier(0.25, 0.5, 0.45, 1),
  /** Crisp mechanical snap / lock */
  snap: Easing.bezier(0.45, 0, 0.55, 1),
} as const;

export const FRAMES_30FPS = {
  stillLeadIn: 2,          // 0.067 s — resting frame reads on its own
  pop: 3,                  // 0.10 s
  flood: 6,                // 0.17–0.23 s
  drain: 4,                // 0.12–0.15 s (accelerates out)
  fadeAndSettle: 10,       // 0.34 s (opacity 10f, scale 1.12 -> 1.0 lands at 8f)
  heroPopPlateauSnap: [8, 4, 3] as const, // 0.28 s + 0.12 s + 0.10 s = 0.50 s
  oneBounceRise: [7, 12, 5] as const,     // 0.23 s + 0.40 s + 0.15 s = 0.78 s
  holdMin: 8,              // >= 0.25 s readable hold
} as const;
```

### Anticipation → Action → Plateau → Snap (Hero Track)
Instead of a single `interpolate(frame, [0, 20], [0, 1])`, stage **anticipation**, **peak travel**, **plateau**, and **settle**. Remember: **scale-aware overshoot** — use `1.18` only if the hero spans ~33% of frame width; cap at `1.06` when spanning ~80%+.

```ts
export function heroScaleTrack(
  frame: number,
  startFrame: number,
  maxOvershoot = 1.08, // cap at 1.06 for wide wordmarks/panels
): number {
  const f = frame - startFrame;
  if (f <= 0) return 0;

  // 1) Anticipation / Pop (0 -> 8f): fast launch to overshoot
  if (f < 8) {
    return interpolate(f, [0, 8], [0, maxOvershoot], {
      easing: MOTION_EASE.out,
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  }
  // 2) Plateau hold (8 -> 12f): tiny breath (+0.01) sells energy at the apex
  if (f < 12) {
    return interpolate(f, [8, 12], [maxOvershoot, maxOvershoot + 0.01], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  }
  // 3) Snap-settle (12 -> 15f): lock to 1.0
  return interpolate(f, [12, 15], [maxOvershoot + 0.01, 1.0], {
    easing: MOTION_EASE.snap,
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
}
```

### Follow-Through & Secondary Lag (Deterministic Spring / Distance Stagger)
- Use Remotion's deterministic `spring({ frame, fps, config: { damping, stiffness, mass } })` **only** on physical follow-through (latches, ears, badges, elastic locks) — never automatically on camera, heavy lids, and titles all at once.
- Avoid more than **one visible rebound** unless the shot is explicitly playful (`damping` high enough to settle cleanly).
- **Stagger by spatial distance from the cause**, not blindly by array index:
  - **Sequential hand-off**: Next element starts on the exact frame the previous lands.
  - **Grid wave (two rates)**: `50 ms/col` (~1.5f) + `100 ms/row` (~3f) from the corner nearest the previous beat.
  - **Centre-out**: Centre fastest; neighbours +1.5f; outer elements start nearly as early but grow at half speed.
  - **Irregular punctuation**: Order dots/accents non-clockwise (`50–70 ms` / ~2f apart) — never a robotic clockwise sweep.
  - **Exit reversal**: Reverse the arrival order with a **30% shorter stagger** and `MOTION_EASE.drain`.

### Fade-and-Settle & Band-Open Recipes
- **Titles on dark**: `opacity: 0 → 1` over `10f` **paired with** `scale: 1.12 → 1.0` over `8f` (anchored at text baseline). Thin strokes/type do not turn into grey mud.
- **Large light filled shapes on dark**: Scale from `0` or wipe using a clip rect anchored on its leading edge (`scaleX: 0.001 → 1`, never `0`, so matrix inversion never collapses).
- **State replacement (stat/card swap)**: Drain outgoing over `3–4f` (`opacity → 0`, `scale → 0.94`, `MOTION_EASE.drain`) ending on the exact incoming start frame. Never crossfade two numerals on top of each other.
- **Beat structure for a 3–6 s shot**:
  1. `0.0–0.1 s` (f0–2): Still first frame (reads as a poster on its own).
  2. `0.1–0.5 s`: Backdrop beat (≥ 8 px at 360 px preview, ≥ 0.12 luminance contrast).
  3. `0.4–0.7 s`: Hero arrival (the piece's **one** overshoot).
  4. `0.6–1.1 s`: Containers & title (`fade-and-settle`).
  5. `1.0–1.8 s`: Secondary numerals / punctuation.
  6. Hold ≥ `0.25 s`, or drain in reverse 30% faster.

---

## 2. Smooth 3D Camera Flight (Curves, Arc Dolly-Out & Parallax)

### Weaknesses Found in Typical Linear/Stitched Cameras
- Stitching two straight-line segments (`A → B` then `B → C`) creates a visible velocity kink at `B`.
- Linear distance interpolation during large zooms feels fast when far and glacially slow (or violently slamming) when close.
- Shortest-angle Euler wrapping (`170° → -170°`) causes unintended 340° spins.

### Continuous Curved Path (`CatmullRomCurve3` / Cubic Bezier) in R3F
Drive **both** camera position and look-at target along smooth curves sampled by a single **eased** progress `u ∈ [0, 1]`. Because Remotion renders frames out-of-order and in parallel, **never mutate camera state incrementally (`+=`) across frames**.

```tsx
import { useMemo } from "react";
import { useThree } from "@react-three/fiber";
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";

export const CurvedCameraRig: React.FC<{
  durationInFrames: number;
  fovDeg?: number;
}> = ({ durationInFrames, fovDeg = 32 }) => {
  const frame = useCurrentFrame();
  const { camera } = useThree();
  const { fps } = useVideoConfig();

  const { posCurve, targetCurve } = useMemo(() => {
    const pos = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(0, 0.35, 3.2),   // tight opening framing
        new THREE.Vector3(1.6, 0.9, 4.4),  // sweeping side arc (no kink)
        new THREE.Vector3(0.4, 1.25, 6.2), // elevated arc dolly-out
        new THREE.Vector3(-0.3, 0.8, 5.4), // calm hero settle
      ],
      false,
      "centripetal", // prevents overshoot loops between uneven knots
    );
    const target = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(0, 0.25, 0),
        new THREE.Vector3(0.15, 0.35, 0),
        new THREE.Vector3(0, 0.45, 0),
        new THREE.Vector3(0, 0.4, 0),
      ],
      false,
      "centripetal",
    );
    return { posCurve: pos, targetCurve: target };
  }, []);

  // Still lead-in of 2 frames before drift begins
  const activeFrame = Math.max(0, frame - 2);
  const u = interpolate(activeFrame, [0, durationInFrames - 2], [0, 1], {
    easing: Easing.bezier(0.25, 0.5, 0.45, 1),
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const pos = posCurve.getPointAt(u); // arc-length parameterized = uniform speed along curve
  const tgt = targetCurve.getPointAt(u);

  // Subtle banked roll along turn (< 5 deg for UI/product, never snap ±180°)
  const subtleRollRad = THREE.MathUtils.degToRad(
    interpolate(u, [0, 0.5, 1], [0, 2.2, 0], {
      easing: Easing.bezier(0.45, 0, 0.55, 1),
    }),
  );

  camera.position.copy(pos);
  if (camera instanceof THREE.PerspectiveCamera) {
    camera.fov = fovDeg;
    camera.updateProjectionMatrix();
  }
  camera.lookAt(tgt);
  camera.rotateZ(subtleRollRad);

  void fps; // keep fps available for beat-synced camera kicks
  return null;
};
```

> **Key Detail (`getPointAt` vs `getPoint`)**: Always use `curve.getPointAt(u)` (arc-length parameterization), not `getPoint(u)`, so equal increments of eased `u` correspond to consistent spatial travel along the arc. Use `"centripetal"` Catmull-Rom to avoid loops/cusps when control points have uneven spacing.

### Logarithmic Zoom Formula (Constant Perceived Scale Velocity)
When pulling back from a tight detail or transitioning from a 2D shader into 3D geometry, animate `log(visibleHeight)`, then convert to camera distance:

```ts
export function logZoomDistance(
  u: number,
  heightStart: number,
  heightEnd: number,
  fovDeg: number,
): number {
  const logH =
    Math.log(heightStart) + u * (Math.log(heightEnd) - Math.log(heightStart));
  const visibleHeight = Math.exp(logH);
  return visibleHeight / (2 * Math.tan((fovDeg * Math.PI) / 360));
}
```

### Continuous Banking & Orbit Rules
- **Continuous angles**: For a roll through 180°, animate `170 → 190` degrees, never `170 → -170`.
- **2.5D UI parallax limits** (from `orbit-camera-25d.md`):
  - Focal length roughly `2–6×` viewport depth scale.
  - Parallax depth `5–30%` of orbit radius.
  - Camera roll under `5°` for product/UI shots.
  - Never cross the camera plane (`z > camera.z`) or trigger mid-shot depth-order swaps.
- **Scale & parallax storytelling**: Give the eye a **near edge** (moves fast) against a **distant landmark** (barely moves) before accelerating.
- **Cuts**: Use discrete camera configurations switched on a hold key (no motion-blur smear across a cut).

---

## 3. Figure-Ground Separation (Occlusion Core, DOF Falloff & Glass)

### Layered Separation Hierarchy
Clayzo emphasizes separating the hero silhouette from busy geometric or glowing backgrounds using **depth, occlusion, contrast, and light** — not just thicker outlines.

1. **Opaque Occlusion Core (Prevent Wireframe Soup)**:
   When rendering wireframe/holographic/energy heroes (like articulated 3D structures over matrix/Delaunay backgrounds), place a slightly inset **opaque dark/body-matched core mesh** (`depthWrite: true`, `colorWrite: true`, low-luminance tint `#070708`–`#0d1117`, `polygonOffset`) inside the additive/wireframe shell. This cleanly occludes back-facing lines and background noise behind the silhouette while letting front rim lines pop.

   ```tsx
   {/* Inside Hero 3D group */}
   <mesh geometry={heroGeometry} scale={0.985} renderOrder={0}>
     <meshBasicMaterial
       color="#070708"
       depthWrite
       depthTest
       polygonOffset
       polygonOffsetFactor={1}
       polygonOffsetUnits={1}
     />
   </mesh>
   <mesh geometry={heroGeometry} renderOrder={1}>
     <meshStandardMaterial
       color="#ffffff"
       emissive="#00e5ff"
       emissiveIntensity={2.0}
       roughness={0.22}
       metalness={0.85}
       wireframe
       transparent
       opacity={0.92}
       depthWrite={false}
     />
   </mesh>
   ```

2. **Depth-of-Field (DOF) Falloff & Focus Tracking**:
   - Track the hero's **world position** (never hard-code a static `focusDistance` that drifts as the hero or camera moves).
   - Keep a `focusRange` around the hero so the entire silhouette stays crisp while background planes/particles fall off softly.
   - Reference apertures from `scene3d.md`:
     - `f/1.4`: strong cinematic separation (portraits / macro hero)
     - `f/2.8`: default readable separation at 2–3 m camera distance
     - `f/8–f/16`: orthographic / isometric / dense product UI scenes
   - On orthographic rigs, blur scales by *metres from focus*, so always pair with a wider `focusRange`.

3. **2D-Through-3D Depth Threading (Near-Slice Sandwich)**:
   To weave a Remotion 2D title cleanly *through* a 3D ring or hero:
   - Layer 1: Full 3D scene pass.
   - Layer 2: 2D Remotion typography layer.
   - Layer 3: Foreground 3D mask/slice pass keeping only geometry closer than `cutoffDistance` (`depthWrite` / `clippingPlanes` / custom depth discard shader).
   - **Rule**: Only depth-writing opaque surfaces reliably occlude — never rely on additive glows, particles, or transparent glass for masking.

4. **Lighting & Grounding**:
   - Silhouette first: rim/back light separates dark heroes from dark voids.
   - Metal needs **environment reflections** (softbox panels / HDRI), not higher directional intensity. On a flat black background with no environment panels, metallic objects render black.
   - Add subtle **ambient occlusion** or a **`shadowCatcher` floor** where objects rest so they never float.
   - Phone-readability rule: lit side of the hero should stay near **mid-grey or brighter**; for night scenes darken the sky/background, not the subject.

5. **4-Layer Glass & Refraction Rule** (from `glass-refraction.md`):
   Never render a single blurred transparent rectangle. Glass requires:
   1. **Structured backdrop behind it** (photo, grid, high-range gradient — flat colors collapse refraction into a grey slab).
   2. **Solid silhouette mask** (`alpha = 1` — translucency belongs in `tint.a`, **not** mask alpha).
   3. **Refracted pane** (`transmission`, `ior: 1.45–1.55`, `tint.a: 0.06–0.28`, `roughness: 0.04` polished / `0.18–0.35` frosted, `chromatic ≤ 0.06`).
   4. **Thin rim stroke** (`1–1.5 px` at `30–45%` white) on top so edges read as physical glass.
   - Put text **over** the glass, never blurred *under* it without re-checking contrast.

---

## 4. Shader Coordinate Normalization (`1920×1080`)

### Core Trap from `custom-shaders.md`
`gl_FragCoord.xy` is in **physical device pixels** (affected by DPR and preview scale), whereas composition units, SDF radii, and stroke widths are in **canonical `1920×1080` coordinates**. Mixing the two causes shaders to drift off artwork or change scale between Remotion Studio preview and full `1920×1080` render.

### Canonical GLSL Normalization Boilerplate for R3F `ShaderMaterial`
Always pass:
- `uResolution`: canonical output size `vec2(1920.0, 1080.0)`
- `uViewport`: actual drawing buffer size `vec2(gl.drawingBufferWidth, gl.drawingBufferHeight)` (or `size.width * gl.getPixelRatio()`)
- `uPhase`: deterministic phase driven by `frame` (`(frame / durationInFrames) * Math.PI * 2` for exact seamless loops)

```glsl
// Fragment shader boilerplate — resolution & DPR invariant at 1920x1080
precision highp float;

uniform vec2 uResolution;   // vec2(1920.0, 1080.0)
uniform vec2 uViewport;     // actual drawing buffer px (width * dpr, height * dpr)
uniform float uPhase;       // deterministic: 0 -> 2*PI across composition
uniform float uTime;        // deterministic: frame / fps

void main() {
  // 1. Scale physical fragment coord -> canonical 1920x1080 composition px
  vec2 renderScale = uViewport / uResolution;
  vec2 p = gl_FragCoord.xy / renderScale;

  // 2. Centered, aspect-corrected UV where height spans [-0.5, +0.5]
  vec2 uv = (p - 0.5 * uResolution) / uResolution.y;

  // 3. Displace SAMPLE point, not the geometry, so silhouette & rim stay locked
  vec2 warp = vec2(sin(uv.y * 8.0 + uPhase), cos(uv.x * 8.0 - uPhase)) * 0.015;
  float d = length(uv + warp);

  // 4. Premultiplied alpha hygiene (prevents RGB leak halos on transparent edges)
  float alpha = smoothstep(0.32, 0.31, d);
  vec3 col = mix(vec3(0.0, 0.898, 1.0), vec3(1.0), smoothstep(0.31, 0.0, d));

  gl_FragColor = vec4(col * alpha, alpha);
}
```

### Mandatory R3F Shader Rules
1. **No implicit clocks or unseeded randomness**: Never use `performance.now()`, `clock.getElapsedTime()`, or `Math.random()`. Always compute `uTime = frame / fps` and `uPhase = (frame / durationInFrames) * Math.PI * 2`.
2. **Avoid `dpdx`/`dpdy` on raw procedural height**: Finite-difference gradients in object/local space prevent 2×2 pixel-block grid artifacts on fine normal relief.
3. **Premultiplied alpha output**: Always emit `vec4(rgb * a, a)` on transparent layers; unpremultiply before modifying sampled `rgb`, then re-premultiply on return.
4. **Displace the sample coordinate, not the mesh**: Translating the mesh under a screen-space shader breaks edge-to-rim lock.
5. **Loop closure**: Drive periodic noise/waves with `uPhase` integer multiples (`sin(uPhase * 2.0 + ...)`), or circular 2D lookup `(cos(uPhase), sin(uPhase))`, so frame `N` leads seamlessly into frame `0`.

---

## 5. Single-Image Self-Review Workflow (`framesheet.png`)

### Why One Contact Sheet Beats Scattered Single Stills
Reviewing 6–12 full-resolution PNGs individually wastes context and makes it harder to compare timing, motion energy, and silhouette continuity side-by-side. Following Clayzo's `previewing-work.md` and `self-review.md`:
1. Render **still lead-in**, **beat transitions**, **fastest midpoint / crossing**, **cut boundaries**, and **final settle frame**.
2. Combine them into **one** `framesheet.png` using `scripts/build_framesheet.py`.
3. Visually inspect that single image with `read_file` **after every meaningful revision** (never carry approval across edits).

### Usage: `scripts/build_framesheet.py`
```bash
# Mode A: Pass a directory of rendered PNG stills
python3 scripts/build_framesheet.py out/review_geometric_bg --out out/review_geometric_bg/framesheet.png

# Mode B: Pass an explicit list of PNG files + custom grid
python3 scripts/build_framesheet.py f000.png f030.png f060.png f110.png f165.png f220.png \
  --cols 3 --rows 2 --cell-width 640 --cell-height 360 --out out/framesheet.png
```

Defaults:
- Canvas background: **`#070708`** (matches dark cinematic staging without blending pure black edge gaps).
- Thin tile border (`1 px`, `#262930`) around every cell so **edge gaps / clipping** are immediately visible.
- Aspect-ratio preserved (`Image.Resampling.LANCZOS`), no stretching.
- Auto-detected frame number badge (e.g. `f030 · f030_matrix.png`) rendered in the top-left corner of every tile.

### Visual QA Checklist (Mapped from Clayzo `self-review.md` Codes)

| Check Code | What to Look For on `framesheet.png` | Fix |
| --- | --- | --- |
| `pixels.blank` | Any empty or all-black tile | Check `Sequence` `from`/`durationInFrames`, camera clipping, WebGL context |
| `layout.edge_gap` | 1–2 px black sliver inside the tile's thin border | Extend background plane/fill past canvas bounds |
| `pixels.edge_clipping` | Hero or title unexpectedly hits canvas edge | Pull camera back, adjust `fov`, or inset safe zone |
| `pixels.alpha_rgb_leak` | Coloured halo on transparent cutouts | Return premultiplied `vec4(rgb * a, a)` from shaders |
| `motion.pop_in / out` | Element jumps straight to full opacity in 1 frame | Add `3–10f` pop/settle or mark intentional hard cut |
| `motion.shake` | Competing animations twitching position/scale | Single driver per property; remove overlapping `interpolate` calls |
| `motion.flash_hazard` | >33% of frame swings brightness ≥10% >3×/sec | Clamp to ≤3 flashes/sec (WCAG 2.3.1), reduce contrast or area |
| `motion.loop_seam` | Last tile does not match / lead into first tile | Use `uPhase: 0 → 2π` and matching first/last keyframes |
| `text.low_contrast` | Title unreadable over busy 3D background | Aim ≥4.5:1 (≥3:1 for ≥24 px); darken backdrop band or add subtle scrim |
| `figure.ground` | Hero merges into background matrix/wireframe | Add inset opaque occlusion core, rim light, or DOF separation |
| `camera.kink` | Sudden direction change between consecutive tiles | Replace stitched linear segments with `CatmullRomCurve3` (`"centripetal"`) |

---

## 6. Recommended Next Production Step (Out of Scope for This Task)
When ready to apply this playbook to `src/` in a future task:
1. Extract shared `MOTION_EASE` / `FRAMES_30FPS` helpers into a small utility module.
2. Pilot the **opaque occlusion core + `CatmullRomCurve3` curved camera rig** on an isolated experiment composition first (`SlowMo3DGeometricBgExperiment`).
3. Capture 6–8 key stills covering lead-in, transitions, peak speed, and settle, stitch them into `framesheet.png` with `scripts/build_framesheet.py`, and run the Section 5 QA checklist before rendering MP4.
