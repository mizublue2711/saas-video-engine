---
doc_type: "video_storyboard"
project_id: "showreel-2026"
project_name: "Showreel 2026 — IN THE PALM OF A HAND (Plan A Rapid)"
year: 2026
status: "DRAFT_READY_FOR_REVIEW"
engine_stack:
  - "Remotion 4.x + TypeScript"
  - "React Three Fiber / Three.js (3D Stages & Refractive Glass)"
  - "fframes (Rust Deterministic Vector HUD)"
  - "Figma Weave / AI Video Plates (30fps CFR Normalized)"
master_composition: "Showreel2026Master" # [PENDING_IMPLEMENTATION] — chưa tạo trong task này
resolution: "1920x1080"
fps: 30
duration_frames: 1787
duration_sec: 59.568
audio_ssot: "public/assets/showreel_2026/staged_clips/audio_analysis_report.json"
audio_track: "public/audio/sfx/In the palm of a hand.mp3"
bpm: 144.23
tags:
  - "showreel-2026"
  - "plan-a-rapid"
  - "in-the-palm-of-a-hand"
  - "dual-engine"
  - "remotion"
  - "fframes"
  - "threejs"
  - "30fps-cfr"
---

# Showreel 2026 — IN THE PALM OF A HAND (`showreel-2026`)

> **SSOT & Guardrails (LOCKED):**
> - **Audio SSOT:** `public/assets/showreel_2026/staged_clips/audio_analysis_report.json` — Track `public/audio/sfx/In the palm of a hand.mp3` (`189.6s`, `48kHz`, stereo, `192kbps`, `144.23 BPM`, `bar = 1.664s`). Plan A gồm 3 đoạn cắt (`cut_count: 2`, `crossfade: 40ms equal_power`, `fade_out: 2.8s exponential` từ `56.768s` / `f1703`).
> - **Cấm tuyệt đối:** KHÔNG dùng `src/data/audio_beat_map.json` (thuộc dự án Puffy commercial cũ).
> - **Trạng thái nguồn `Showcase3DReel`:** Composition `Showcase3DReel` / `Showcase3DReelScene` **không tồn tại** trong `saas-video-engine/src/`. Baseline Nhịp 2 (`f447–f547`) sử dụng `AveUiDissectionLayer` (đã verify trong `src/scenes/showreel_2026/ui_layers/AveUiDissectionLayer.tsx`) và gắn slot `[NEEDS_EXTERNAL_SOURCE: Showcase3DReel]` để thay thế ngay khi bản render trích xuất được đưa vào repo.
> - **Zero Fabrication:** Mọi đường dẫn file, codec, resolution, fps, frame count dưới đây được đọc trực tiếp từ `ffprobe` và mã nguồn trên đĩa ngày `2026-12-25`.

---

## 1. Tóm tắt ý tưởng & Thông điệp

- **Thể loại:** Showreel tổng kết năm 2026 (Dual-Engine Video-as-Code: Remotion + R3F Three.js + fframes Rust Vector HUD + AI Video Plates đã chuẩn hóa `30fps CFR`).
- **Sợi dây kể chuyện xuyên suốt:** ***IN THE PALM OF A HAND*** — Hành trình từ đôi tay thủ công nặn đất sét & cú bấm màn trập đầu tiên → hệ thống tự động hóa 2D/Video và những câu chuyện đời sống → chiều sâu cơ khí vi mô, vật liệu & đô thị 3D → toàn bộ thế giới số hội tụ, thu gọn thành một showroom sống ngay trong lòng bàn tay (`MacBookPro3DStage` + `PhoneDevice3DStage` trên `BlackRockStage` chạy `artificialcraft.space`).
- **Cấu trúc 4 Nhịp (`1787 frames` / `59.568s @ 30fps`, `1920x1080`):**
  1. **Nhịp 1 (`f0–f399` | `399f` | `0.000s–13.300s` — Audio Seg 1 `hook_and_intro_build`):** *The Hand & The Trigger* — Đôi tay đất sét Aniara (`v3_S02b`, `v3_S03`, `v3_S03b`) → bàn tay cơ khí (`vid_S05b1`, `vid_S05b2`, `vid_S05c`) → lớp vector HUD (`ff_01`, `ff_02`) → cú click `TRIGGER ENGINE` (Puffy) → mở ra `artificialcraft.space`.
  2. **Nhịp 2 (`f399–f825` | `426f` | `13.300s–27.500s` — Audio Seg 2 đầu):** *From Canvas to Human Stories* — Auto-Banner (`AbeBannerDissectionLayer`) & Auto-Video (`AveUiDissectionLayer` / slot `[NEEDS_EXTERNAL_SOURCE: Showcase3DReel]`) → 3 sắc thái kể chuyện (Chai × Meritz, Anipang 3, Crabit) → khoảng thở tĩnh lặng đắt giá từ `new-normal-vegan/` (`pass_b_clean` + `isolated` H.264 + `NnvEditorialBreathLayer`, **TẮT toàn bộ rung beat**).
  3. **Nhịp 3 (`f825–f1293` | `468f` | `27.500s–43.100s` — Audio Seg 2 cuối):** *Inside the Machine* — Thang độ phức tạp 3D tăng dần từ vi mô đến đô thị (`Gearbox` → `Interferometer` → `Trent 970` → `Tokamak` → `Holographic Core` → `Packaging Foundry` → `SCB-6119` → `Puffy Act 03 Coils` → `MAP 3D` → `Vibepath`), kẹp lớp telemetry `ff_03_machine_telemetry.mp4`.
  4. **Nhịp 4 (`f1293–f1787` | `494f` | `43.100s–59.568s` — Audio Seg 3 `resolution_and_outro`):** *In the Palm of a Hand (Live Reality)* — Lực hút hội tụ (Puffy Magnetic Snap-Back + Aniara `S09` đã trim `4.733s` + `ff_04_convergence_wireframe.mp4`) → lộ diện `MacBookPro3DStage` + `PhoneDevice3DStage` trên `BlackRockStage` chạy `artificialcraft.space` + `DigitalMagnifier3D` → CTA chốt & exponential fade-out `2.8s` từ `f1703`.
- **CTA cuối (`f1613–f1787`):** `artificialcraft.space` — `LIVE WEBGL SHOWROOM` (click pulse tại đỉnh sub-bass `f1613`, fade-out âm & hình êm từ `f1703` → `f1787`).

---

## 2. Timeline phân cảnh chi tiết (`1787 frames @ 30fps`, 0 gaps)

> **Kiểm toán toán học `<Series>`:**
> - Nhịp 1: `52+51+49+49+49+50+49+50 = 399f` (`f0–f399`)
> - Nhịp 2: `48+50+50+50+49+50+49+50+30 = 426f` (`f399–f825`)
> - Nhịp 3: `45+45+45+45+45+48+45+49+50+51 = 468f` (`f825–f1293`)
> - Nhịp 4: `47+124+50+50+49+90+84 = 494f` (`f1293–f1787`)
> - **Tổng cộng:** `399 + 426 + 468 + 494 = 1787 frames` (`59.567s` vs Plan A `59.568s`, **0 khoảng trống, 0 chồng lấn**).

| Hồi / Shot | Khung hình (`f0–f...` & `durationInFrames`) | Mốc nhạc khớp (Downbeat / Transient Hit từ `audio_analysis_report.json`) | Engine & Nguồn phôi chính xác (file path / Remotion scene / fframes clip) | Nội dung hình ảnh, Text & Motion Tokens | Transition into the next shot (Bắt buộc "No cut is a plain cut") |
| --- | --- | --- | --- | --- | --- |
| **Nhịp 1 / 1.1** — Clay Hands Opening | `f0–f52` (`52f`) | Seg 1 Downbeat `f3` (`0.085s`) → `f52` (`1.749s`) | **Remotion + fframes + AI Plate:** `public/assets/showreel_2026/staged_clips/aniara_v3_s02b_30fps.mp4` (`1920x1080`, `30fps`, `151f`) + overlay `public/assets/showreel_2026/fframes_clips/ff_01_vector_hud.mp4` (`1920x1080`, `30fps`, `90f`, `mixBlendMode: 'screen'`) | Đôi tay đất sét nặn máy ảnh cổ điển (B&W `grayscale(1.0) contrast(1.04)`). Lớp vector HUD cyan `#00E5FF` vẽ lưới hairline 40px & title mở đầu *"IN THE PALM OF A HAND"* (JetBrains Mono). `scale: 1.0→1.06`. | **Iris Hairline Snap:** vòng crosshair của `ff_01` co lại 12f cuối thành khung ống ngắm, đẩy blur-zoom `1.06→1.18` (`blur 0→6px`) khớp sang `1.2`. |
| **Nhịp 1 / 1.2** — Argil Aims Shutter | `f52–f103` (`51f`) | Downbeat `f52` (`1.749s`) → `f103` (`3.424s`) | **Remotion + fframes + AI Plate:** `public/assets/showreel_2026/staged_clips/aniara_v3_s03_30fps.mp4` (`1280x720`, `30fps`, `151f`) + `public/assets/showreel_2026/fframes_clips/ff_02_shutter_liveview.mp4` (`local f0–f51`, `1920x1080`, `30fps`, `120f`) | Cậu bé Argil ngắm máy ảnh đất sét, ngón tay đặt lên nút màn trập. `ff_02` hiện viewfinder brackets & caption word-by-word *"THE HAND & THE TRIGGER"*. | **Shutter Trigger Flash (`screen`):** `ShutterFlash` trắng `#FFFFFF` `3f` đúng đỉnh bấm máy (`ff_02` trigger `1.50s` = `local f45` / `global f97`), kéo luma bloom vào `1.3`. |
| **Nhịp 1 / 1.3** — Live-View POV & Iris | `f103–f152` (`49f`) | Downbeat `f103` (`3.424s`) → `f152` (`5.056s`) | **Remotion + fframes + AI Plate:** `public/assets/showreel_2026/staged_clips/aniara_v3_s03b_30fps.mp4` (`1920x1080`, `30fps`, `153f`) + `public/assets/showreel_2026/fframes_clips/ff_02_shutter_liveview.mp4` (`local f51–f100`) | Góc nhìn Live-View POV soi bọ ngựa đất sét sắc nét `1080p` dưới 16 tia radial `#00E5FF` và lá màn trập cơ khí của `ff_02`. | **Match-Cut Radial Wipe:** 16 tia radial `ff_02` quét xuyên tâm sang vòng khớp kim loại bàn tay thợ máy ở `1.4` (`scale 1.0→1.12`, `easing cubic-out`). |
| **Nhịp 1 / 1.4** — Forging Mechanical Hand | `f152–f201` (`49f`) | Downbeat `f152` (`5.056s`) → `f201` (`6.688s`) | **Remotion + AI Plates:** `public/assets/showreel_2026/staged_clips/aniara_vid_s05b1_30fps.mp4` (`local f0–f24`, `1280x720`, `30fps`) → `aniara_vid_s05b2_30fps.mp4` (`local f24–f49`, `1280x720`, `30fps`) | Chuyển hóa từ đất sét sang cơ khí: thợ máy một tay Shale đúc bàn tay máy (`s05b1`) rồi hoàn thiện khớp ngón (`s05b2`). Micro-punch `1.04` tại mốc nối giữa shot (`f176`). | **Scanline Hard-Cut + Cyan Edge Sweep:** đường quét dọc `ScanlineWipe` `#00E5FF` trượt trái→phải `8f` cuối, lộ bàn tay giả hoàn chỉnh ở `1.5`. |
| **Nhịp 1 / 1.5** — Slip Prosthetic Hand | `f201–f250` (`49f`) | Downbeat `f201` (`6.688s`) → `f250` (`8.341s`) | **Remotion + AI Plate:** `public/assets/showreel_2026/staged_clips/aniara_vid_s05c_30fps.mp4` (`1280x720`, `30fps`, `151f`, fallback cho `model3d_roboticshandnode.mp4 [MISSING]`) | Cận cảnh bàn tay giả cơ khí Slip cử động chính xác. Callout Mono nhỏ `[ HAND_RIG // LOCKED ]`, `grayscale(1.0) contrast(1.04)`. | **Luminance Invert Flash + Zoom-Out Pull:** lật nhanh từ B&W đất sét sang sắc màu neon/cyan của Puffy Trigger Engine (`LumaBurnTransition` `6f`, `opacity 0→0.9→0`). |
| **Nhịp 1 / 1.6** — Trigger Engine Impact | `f250–f300` (`50f`) | Downbeat `f250` (`8.341s`) → `f300` (`9.995s`) | **Remotion + Master Clip:** `public/assets/showreel_2026/staged_clips/PuffyMasterCommercial.mp4` (`local f120–f170`, `1920x1080`, `30fps`, `muted`) | Cú bóp cò `TRIGGER ENGINE` (Act 01 Gun One-Shot) với flash cyan tại `local f145` (`global f275`). Typography slam *"TRIGGER ENGINE"*. | **Chromatic Shockwave Push-Through:** vòng sóng xung kích cyan từ mũi cò mở rộng `scale 0.2→3.2` xé màn hình đẩy thẳng vào trình duyệt `1.7`. |
| **Nhịp 1 / 1.7** — Portal Open (`artificialcraft.space`) | `f300–f349` (`49f`) | Downbeat `f300` (`9.995s`) → `f349` (`11.637s`) | **Remotion + Web Capture:** `public/assets/showreel_2026/staged_clips/ac_landing_tour.mp4` (`1920x1080`, `30fps`, `420f`, `muted`) | Thế giới `artificialcraft.space` mở ra sau cú click. Top URL hairline pill `artificialcraft.space // SYSTEM ONLINE`. Dolly-in nhẹ `1.0→1.08`. | **Spotlight Diagonal Sweep:** dải sáng `-22°` (`SpotlightSweep`) quét ngang mặt kính trình duyệt cắt mượt sang flipbook tốc độ cao ở `1.8`. |
| **Nhịp 1 / 1.8** — Showcase Flipbook Accelerate | `f349–f399` (`50f`) | Downbeat `f349` (`11.637s`) → `f399` (`13.291s`, **hết Seg 1**) | **Remotion + Web Capture:** `public/assets/showreel_2026/staged_clips/ac_showcase_playground_flipbook.mp4` (`1920x1080`, `30fps`, `353f`, `muted`) | Lật nhanh danh mục showcase tăng tốc dần (`playbackRate` giả lập bằng cắt nhịp 12f cuối), chuẩn bị dồn lực vào cao trào Seg 2. | **40ms Audio Equal-Power Crossfade + 3D Y-Whip Flip:** xoay `rotateY 0→-88°` (`perspective: 1000px`, `rotateX: 8°`) nối liền nắp folder 3D `AbeBannerDissectionLayer` ở `2.1`. |
| **Nhịp 2 / 2.1** — Auto-Banner Keepsake Dissection | `f399–f447` (`48f`) | Seg 2 Downbeat `f398` (`13.251s`) / **Transient `f429` (`0.761`, `bass_body`)** → `f447` (`14.915s`) | **Remotion UI Scene:** `AbeBannerDissectionLayer` (`src/scenes/showreel_2026/ui_layers/AbeBannerDissectionLayer.tsx`, `1920x1080`, `30fps`, `150f`; dùng `local f8–f38` rồi jump-cut sang `local f78–f96` tại transient `f429`) | Nắp folder keepsake 3D mở bung (`spring({ damping: 26 })`), các thẻ tỷ lệ `16:9`/`9:16`/`1:1` tách trục Z. Đúng transient `f429` thẻ `9:16` lật 180° lộ mặt sau `AD SPECS // PASSED`. | **Exploded Z-Layer Slide-Left:** toàn bộ cụm card giữ `rotateX(12°)` trượt gia tốc sang trái kèm `blur(6px)` dọn sân khấu cho bàn NLE `2.2`. |
| **Nhịp 2 / 2.2** — Auto-Video Engine (Shot 1: 5-Track NLE) | `f447–f497` (`50f`) | Downbeat `f447` (`14.915s`) → `f497` (`16.569s`, Transient `0.764`) | **Remotion UI Scene (Baseline):** `AveUiDissectionLayer` Shot 1 (`src/scenes/showreel_2026/ui_layers/AveUiDissectionLayer.tsx`, `local f0–f50`, `1920x1080`, `30fps`) · **Slot:** `[NEEDS_EXTERNAL_SOURCE: Showcase3DReel — 3D Orbital Lobby / NLE 7-Stage]` | Góc máy isometric glide (`rotateX 28→17°`) lướt trên bàn NLE 5 track (`V3/V2/V1/A1/A2`, clip `CINEMA CYLINDER LOBBY`). Thanh SMPTE HUD tĩnh đáy khung. | **Match-Axis Camera Pan Right:** playhead cyan `#00E5FF` chạy chạm mép phải kéo camera pan ngang sang sơ đồ Bezier `2.3` đúng transient `f497`. |
| **Nhịp 2 / 2.3** — Auto-Video Engine (Shot 2: 5-Node DAG) | `f497–f547` (`50f`) | Transients `f510` (`0.867`) & **`f528` (`0.915` PEAK `bass_body`)** → `f547` (`18.222s`) | **Remotion UI Scene (Baseline):** `AveUiDissectionLayer` Shot 2 (`local f90–f140`, `1920x1080`, `30fps`) · **Slot:** `[NEEDS_EXTERNAL_SOURCE: Showcase3DReel — 5-Node DAG]` | Tracking pan qua 5 node nổi 3D (`dify → n8n → gemini → vibecode → remotion`). Xung ánh sáng cyan kích nổ node `VIBECODE` (`ANOMALY`) ở `f510` và khóa `REMOTION` (`200 OK`) đúng đỉnh **`f528`**. | **Node-to-Phone Zoom Portal:** phóng to node `REMOTION` (`scale 1.0→1.45`) mở khung `PhoneDevice3DStage` dọc `9:16` ở `2.4` đúng transient `f547`. |
| **Nhịp 2 / 2.4** — Human Story 1: Chai × Meritz Partners | `f547–f597` (`50f`) | Transient `f547` (`0.847`, `bass_body`) → Downbeat `f597` (`19.886s`) | **Remotion 3D Frame + Normalized Clip:** `public/assets/showreel_2026/staged_clips/chai_meritz_partners_30fps.mp4` (`1080x1920`, `30fps`, `900f`, `muted`, `local f150–f200` — CUT 02 `"150냥"`) bọc `PhoneDevice3DStage` | Dân làng Joseon xôn xao + badge pop `"150냥"` nảy lò xo. Không kéo giãn 9:16; nền blur ambient `blur(8px) brightness(0.42)`. Label nhỏ: `01 // K-DRAMA PERFORMANCE AD`. | **3D Phone Carousel Snap-Swap:** `PhoneDevice3DStage` xoay `rotateY 0→-90°` đổi ngay sang mặt máy chứa Anipang 3 ở `2.5` (giữ `rotateX: 6°`). |
| **Nhịp 2 / 2.5** — Human Story 2: Anipang 3 | `f597–f646` (`49f`) | Downbeat `f597` (`19.886s`) → `f646` (`21.539s`) | **Remotion 3D Frame + Clip:** `public/assets/showreel_2026/staged_clips/anipang3_water_ad_30s.mp4` (`1080x1920`, `30fps`, `900f`, `muted`, `local f660–f709` — S04 FAIL Slam) bọc `PhoneDevice3DStage` | Khoảnh khắc hết O₂, 7 block thú rơi tự do & dấu đỏ `FAIL` dập xuống rung chấn trong khung Safe Zone `9:16`. Label nhỏ: `02 // MOBILE GAME AD (9:16)`. | **Red Stamp Shockwave → Split Expansion:** viền đỏ `FAIL` giãn nở ngang thành bố cục `16:9` mở thẳng vào cảnh split-screen fintech Crabit `2.6`. |
| **Nhịp 2 / 2.6** — Human Story 3: Crabit Korea | `f646–f696` (`50f`) | Downbeat `f646` (`21.539s`) → `f696` (`23.193s`) | **Remotion + Normalized Clip:** `public/assets/showreel_2026/staged_clips/crabit_korea_commercial_30fps.mp4` (`1920x1080`, `30fps`, `1118f`, `muted`, `local f981–f1031` — Seq 6 Debit Card Flip & Coin Burst) | Thẻ `CrabitDebitCard` lật 3D `-75°→0°`, mascot chạy ngang kèm mưa xu & bộ đếm `50,000 KRW`. Label nhỏ: `03 // K-FINTECH 3D COMMERCIAL`. | **Warm-Down Breath Dissolve (`16f`):** giảm saturation & ánh sáng neon (`brightness 1.0→0.45`), crossfade chậm rãi sang xanh rêu tĩnh lặng của New Normal Vegan ở `2.7` (**ngắt rung beat**). |
| **Nhịp 2 / 2.7** — NNV Quiet Breath Intro | `f696–f745` (`49f`) | Downbeat `f696` (`23.193s`) → `f745` (`24.846s`) | **Remotion + NNV Assets:** `public/assets/showreel_2026/new-normal-vegan/pass_b_clean/01_intro_spring.mp4` *(flag `[NEEDS_30FPS_CFR_TRANSCODE]` từ `60fps`)* + `public/assets/showreel_2026/new-normal-vegan/isolated/spring_loop_360_dark_30fps.mp4` (`960x1708`, `30fps`, `159f`, H.264, `screen`-blend). **TẮT rung beat.** | Lá rừng tối & logo kính `N` chuyển sang tô udon lơ lửng tĩnh lặng. Chuyển động tuyến tính chậm, ZERO shake, ZERO pulse. Tag mảnh: `NEW NORMAL VEGAN // QUIET BREATH`. | **Gentle Cross-Dissolve (`14f`):** tan chậm từ tô udon mùa xuân sang thác nước vách đá `NnvEditorialBreathLayer` ở `2.8` (giữ tĩnh lặng). |
| **Nhịp 2 / 2.8** — NNV Waterfall Stillness | `f745–f795` (`50f`) | Downbeat `f745` (`24.846s`) → **Transient `f795` (`0.879`, `bass_body`)** | **Remotion UI Scene + NNV Asset:** `NnvEditorialBreathLayer` (`src/scenes/showreel_2026/ui_layers/NnvEditorialBreathLayer.tsx`, `1920x1080`, `30fps`) + thay/ghép plate `pass_b_clean/02_summer.mp4` *(`[NEEDS_30FPS_CFR_TRANSCODE]` từ `60fps`)* trong `GlassSlate` tĩnh. **TẮT rung beat.** | Khung tạp chí 2 cột: trái là `VeganGlassLogo3D` + typography Space Grotesk & Newsreader Italic *"Between machines and noise, craft breathes softly in stillness."*; phải là `GlassSlate` tĩnh (`rotateX: 4°, rotateY: -9°`). | **Moonlight Soft Dip (`10f`):** ánh sáng xanh dịu lùi dần về màn đêm trăng rằm `2.9` đúng nhịp nghỉ transient `f795`. |
| **Nhịp 2 / 2.9** — NNV Full Moon Threshold | `f795–f825` (`30f`) | Transient `f795` (`26.499s`) → `f825` (`27.500s`) | **Remotion + NNV Asset:** `public/assets/showreel_2026/staged_clips/transcoded_nnv_full_moon_night.mp4` (`1920x1080`, `30fps`, `300f`, `muted`) *(tùy chọn thay bằng `pass_b_clean/03_autumn.mp4` sau khi transcode 30fps)* | Đêm trăng rằm & đom đóm trên đồng cỏ tĩnh mịch — ngưỡng cảm xúc cuối cùng trước khi lao vào thế giới máy móc Nhịp 3. | **Hard Geometric Iris Snap:** khung tròn mặt trăng biến hình 1:1 thành vòng bánh răng vi sai sáng cyan `#00E5FF` mở đầu `3.1` (`ff_03` khởi động!). |
| **Nhịp 3 / 3.1** — Kinematic Differential Gearbox | `f825–f870` (`45f`) | Seg 2 climax (`f825`, gần Downbeat `f845`) + `ff_03` Milestone `01` | **Remotion + fframes + 3D Clip:** `public/assets/showreel_2026/staged_clips/model3d_kinematic_differential_gearbox.mp4` (`1920x1080`, `30fps`, `113f`, `muted`) + overlay `public/assets/showreel_2026/fframes_clips/ff_03_machine_telemetry.mp4` (`local f0–f25` stretched/mapped `GEARBOX`) | Khởi động thang quy mô 3D: cụm vi sai cơ khí ăn khớp (`RATIO 4.12:1 | MESH OK`). Nhãn telemetry hairline bám đáy `ff_03`. | **Velocity Whip-Pan + Axis Match:** trục quay bánh răng vọt sang phải `blur(6px)` khớp trục tia laser ngang của giao thoa kế ở `3.2`. |
| **Nhịp 3 / 3.2** — Optical Bench Interferometer | `f870–f915` (`45f`) | Downbeat `f895` (`29.817s`) + `ff_03` Milestone `02` | **Remotion + fframes + 3D Clip:** `public/assets/showreel_2026/staged_clips/model3d_optical_bench_interferometer.mp4` (`1920x1080`, `30fps`, `113f`, `muted`) + `ff_03` (`INTERFERO // 632.8NM`) | Bàn quang học giao thoa kế (`PHASE LOCK | dL <= 0.05um`). Chuyển tiếp từ cơ khí rắn sang độ chính xác photon. | **Laser Beam Wipe:** tia sáng `632.8nm` quét chéo góc `15°` cắt mở lõi tuabin phản lực ở `3.3`. |
| **Nhịp 3 / 3.3** — Rolls-Royce Trent 970 Cutaway | `f915–f960` (`45f`) | **Transient `f944` (`0.771`, `bass_body`)** + `ff_03` Milestone `03` | **Remotion + fframes + 3D Clip:** `public/assets/showreel_2026/staged_clips/model3d_rolls_royce_trent_970.mp4` (`1920x1080`, `30fps`, `114f`, `muted`) + `ff_03` (`TRENT 970`) | Cánh quạt động cơ phản lực cutaway quay tốc độ cao. Đúng transient `f944` nhá rim-light cyan & rung micro `2px`. | **Core Depth Tunnel Zoom:** camera lao xuyên qua tâm trục động cơ (`scale 1.0→1.35`, `blur 0→5px`) đáp thẳng vào vành lò phản ứng `3.4`. |
| **Nhịp 3 / 3.4** — Tokamak Reactor Core | `f960–f1005` (`45f`) | Downbeat `f994` (`33.123s`) + `ff_03` Milestone `04` | **Remotion + fframes + 3D Clip:** `public/assets/showreel_2026/staged_clips/model3d_tokamak_reactor_core.mp4` (`1920x1080`, `30fps`, `114f`, `muted`) + `ff_03` (`TOKAMAK`) | Lõi lò phản ứng nhiệt hạch Tokamak phát sáng năng lượng — đỉnh cao cơ khí & năng lượng nặng trong Nhịp 3. | **Energy Arc Dissolve (`6f`):** vòng plasma tỏa sáng `screen`-blend biến thành cầu dữ liệu ánh sáng `3.5`. |
| **Nhịp 3 / 3.5** — Holographic Data Core | `f1005–f1050` (`45f`) | Downbeat `f1043` (`34.777s`) | **Remotion + 3D Clip:** `public/assets/showreel_2026/staged_clips/model3d_holographiccore.mp4` (`1920x1080`, `30fps`, `113f`, `muted`) | Lõi holographic — cầu nối thị giác chuyển từ kỹ thuật phần cứng vi mô sang kiến trúc dữ liệu & sản phẩm vật lý. | **Wireframe Unfold Wipe:** các vòng tròn hologram trải phẳng thành đường bế nếp gấp dieline bao bì ở `3.6`. |
| **Nhịp 3 / 3.6** — Parametric Packaging Foundry | `f1050–f1098` (`48f`) | Downbeat `f1093` (`36.441s`) | **Remotion + 3D Clip:** `public/assets/showreel_2026/staged_clips/transcoded_ac_packaging_foundry_loop.mp4` (`1920x880`, `30fps`, `537f`, `muted`, bọc `GlassSlate` tránh cắt letterbox) | Quá trình gấp/dựng bao bì tham số 3D thời gian thực từ thông số kích thước. | **3D Isometric Hinge Turn:** mẫu hộp quay `rotateY 0→-65°` (`rotateX: 10°`) chuyển mượt sang góc hero `SCB-6119` ở `3.7`. |
| **Nhịp 3 / 3.7** — SCB-6119 3D Carton | `f1098–f1143` (`45f`) | Downbeat `f1143` (`38.094s`) + `ff_03` Milestone `05` | **Remotion + fframes + 3D Clip:** `public/assets/showreel_2026/staged_clips/transcoded_apf_scb6119_3d.mp4` (`2736x1254`, `30fps`, `269f`, `muted`, bọc `GlassSlate`) + `ff_03` (`SCB-6119`) | Trình diễn mẫu hộp công nghiệp `SCB-6119` với ánh sáng studio rõ nét. | **Explode Slice Cut:** đường cắt ngang cyan xẻ mặt hộp làm bùng nổ 10 lớp cấu trúc nệm ở `3.8` đúng downbeat `f1143`. |
| **Nhịp 3 / 3.8** — Puffy Act 03 10-Layer Anatomy | `f1143–f1192` (`49f`) | Downbeat `f1143` (`38.094s`) → `f1192` (`39.747s`) + `ff_03` Milestone `06` | **Remotion + fframes + Master Clip:** `public/assets/showreel_2026/staged_clips/PuffyMasterCommercial.mp4` (`local f1300–f1349`, `1920x1080`, `30fps`, `muted`) + `ff_03` (`L1..L10`) | Giải phẫu lò xo túi `L7/L8`, bộ đếm `DigitRoll` (`10x`, `99.4%`). Tỉ mỉ ở quy mô vật liệu sản phẩm. | **Vertical Crane Pull-Out:** camera kéo thẳng đứng từ macro lò xo vọt lên góc bay đô thị `MAP 3D` ở `3.9` đúng downbeat `f1192`. |
| **Nhịp 3 / 3.9** — Urban Scale: MAP 3D Flyover | `f1192–f1242` (`50f`) | Downbeat `f1192` (`39.747s`) → `f1242` (`41.401s`) | **Remotion + Normalized Clip:** `public/assets/showreel_2026/staged_clips/map_3d_flyover_30fps.mp4` (`1920x1080`, `30fps`, `3479f`, `muted`) | Flyover khối kiến trúc/bản đồ 3D quy mô đô thị — đỉnh của thang độ phức tạp từ vi mô lên toàn cảnh thành phố. | **Nightfall Color Shift + Wipe:** dải bóng đêm trượt chéo chuyển khối thành phố ban ngày sang bản đồ ẩm thực đêm Sài Gòn `3.10`. |
| **Nhịp 3 / 3.10** — City Night Map: Vibepath Saigon | `f1242–f1293` (`51f`) | Downbeat `f1242` (`41.401s`) → `f1292/1293` (`43.054s`, **hết Seg 2**) + `ff_03` Milestone `07` | **Remotion + fframes + Clip:** `public/assets/showreel_2026/staged_clips/transcoded_vibepath_saigon_landing.mp4` (`2780x1382`, `30fps`, `422f`, `muted`, `objectFit: 'cover'`) + `ff_03` (`VIBEPATH`) | Bản đồ đêm Sài Gòn phát sáng node — khép lại thang Nhịp 3 (vi mô → vật liệu → đô thị). | **40ms Equal-Power Crossfade + Gravity Collapse:** toàn bộ bản đồ hút mạnh về tâm (`scale 1.0→0.72`) nối lực hút nam châm `4.1`. |
| **Nhịp 4 / 4.1** — Magnetic Snap-Back Convergence | `f1293–f1340` (`47f`) | Seg 3 Downbeat `f1290` (`43.013s`) → `f1340` (`44.677s`) | **Remotion + Master Clip:** `public/assets/showreel_2026/staged_clips/PuffyMasterCommercial.mp4` (`local f1425–f1472`, `1920x1080`, `30fps`, `muted`) | 10 lớp nệm hút nam châm đóng chặt thành 1 khối duy nhất kèm vòng sóng xung kích bạc (`local f1440` = `global f1308`). Biểu tượng *"gom vạn thứ về một"*. | **Shockwave Dissolve to Dark Void (`8f`):** vòng sóng bạc tan vào không gian đen sâu đón 2 vệt sáng hội tụ `Aniara S09` ở `4.2`. |
| **Nhịp 4 / 4.2** — Aniara S09 Two Trails + Convergence Wireframe | `f1340–f1464` (`124f`) | Downbeat `f1340` (`44.677s`), `f1390`, `f1440` → **Transient `f1464` (`0.790`, `vocal_midrange`)** | **Remotion + fframes + Trimmed Clip:** `public/assets/showreel_2026/staged_clips/aniara_s09_v2v_trimmed_30fps.mp4` (`1920x1080`, `30fps`, **trimmed `142f` / `4.733s`**, dùng `local f0–f124`, `mixBlendMode: 'screen'`) + `public/assets/showreel_2026/fframes_clips/ff_04_convergence_wireframe.mp4` (`90f`, bắt đầu tại **`global f1399`** → lock **`2.15s` = `local f65` đúng `global f1464`**) | Hai vệt sáng hội tụ giữa vũ trụ đen (khóa sạch frozen tail của AI V2V). Từ `f1399`, wireframe phối cảnh của `ff_04` thu gọn khóa đúng footprint kép `16:10` Mac (`880×550`) + `~9:19.5` Phone (`240×520`). | **Wireframe-to-Physical Materialize Flash:** ngay khoảnh khắc `ff_04` khóa khung ở `f1464`, viền cyan lóe `4f` rồi vật chất hóa thành phần cứng thật trên đá basalt ở `4.3`. |
| **Nhịp 4 / 4.3** — Dual-Device Reveal (`BlackRockStage`) | `f1464–f1514` (`50f`) | Transient `f1464` (`48.805s`) → `f1514` (`50.469s`) | **Remotion + R3F Three.js:** `src/components/props-3d/BlackRockStage.tsx` + `MacBookPro3DStage.tsx` (Space Gray, mở `115°`) + `PhoneDevice3DStage.tsx` chạy `VideoTexture` `ac_landing_tour.mp4` + Safari Chrome Bar `artificialcraft.space` | Cú swoop crane-up (`spring({ damping: 22 })`) từ chân đá basalt lộ diện bộ đôi MacBook + Phone chạy trực tiếp `artificialcraft.space` — cả hệ sinh thái thu gọn trong lòng bàn tay. | **Continuous Camera Dolly-In:** không cắt, giữ một cú máy liền mạch lao thẳng FOV `42→34°` vào màn hình MacBook `4.4`. |
| **Nhịp 4 / 4.4** — Live WebGL Inspect (`DigitalMagnifier3D`) | `f1514–f1564` (`50f`) | Transient `f1514` (`50.469s`) → `f1564` (`52.122s`) | **Remotion + R3F Three.js:** `src/components/props-3d/DigitalMagnifier3D.tsx` (`zoomFactor: 4.5`) soi trên `MacBookPro3DStage` phát `transcoded_ac_enter_to_dream_loop.mp4` (`1920x1006`, `30fps`, `473f`, `muted`) | Kính lúp 3D bám theo con trỏ kiểm chứng chiều sâu WebGL tương tác thật (`60 FPS` live showroom, không phải video render chết). | **Spring Orbit 3/4 Pull-Back:** camera lượn 3/4 (`spring({ damping: 26 })`) đẩy bộ đôi thiết bị về 55% bên trái khung hình nhường chỗ cho cột chữ phải ở `4.5`. |
| **Nhịp 4 / 4.5** — Orbit 3/4 & Kinetic Pills | `f1564–f1613` (`49f`) | Transient `f1564` (`52.122s`) → **PEAK `f1613` (`0.922`, `sub_bass`)** | **Remotion + R3F Three.js:** Bộ đôi thiết bị giữ góc orbit 3/4 trên `BlackRockStage` (`fissureColor: #00E5FF`) + 3 pill kinetic `72px` (`[ LIVE WEBGL ]`, `[ 30FPS CFR ]`, `[ ZERO DRIFT ]`) | Khẳng định năng lực thực thi video-as-code & live showroom. 3 pill bật vào theo stagger `8f` với off-axis snap `-10°→0°`. | **Sub-Bass Lock-In Burst (`f1613`):** 3 pill gom nhanh opacity vào khối Headline + CTA Lockdown `4.6` đúng cú đánh sub-bass mạnh nhất Outro. |
| **Nhịp 4 / 4.6** — CTA Lockdown & Click Pulse | `f1613–f1703` (`90f`) | Peak `sub_bass` **`f1613` (`53.776s`)** → Transient `f1663` (`55.429s`) → `f1703` (`56.768s`) | **Remotion + R3F Three.js:** `MacBookPro3DStage` + `PhoneDevice3DStage` drift nhẹ `1.2°` + cột phải `left: 54%, width: 42%`: Headline *"ALL CRAFT. ONE LIVE SYSTEM."* + `CyberpunkMasterCtaButton` (`artificialcraft.space`) | Tactile click pulse đúng `f1613`, viền Electric Neon Border Beam quét quanh nút CTA. Từ `f1663` trở đi **khóa yên bố cục** cho người xem đọc rõ domain `artificialcraft.space` (**không rung beat**). | **Seamless Dim-Down Bridge:** không đổi bố cục, giảm dần ánh sáng môi trường & emissive fissure đá basalt khi bước vào cửa sổ fade-out âm thanh `4.7`. |
| **Nhịp 4 / 4.7** — Exponential Fade-Out Sign-Off | `f1703–f1787` (`84f`) | **Fade-out bắt đầu `56.768s` (`f1703`)** (`2.8s exponential`), Transient `f1712` (`57.082s`) → `f1787` (`59.568s`) | **Remotion + R3F Three.js:** Cùng stage `4.6` + vignette khép dần về `#070708` | Brand lockdown cuối: `ARTIFICIALCRAFT.SPACE // IN THE PALM OF A HAND · 2026`. Giữ tối giản, sạch sẽ, không flash. | **End of Timeline (`f1787`):** Fade-to-black `#070708` hoàn toàn đồng bộ đuôi exponential `2.8s` của `In the palm of a hand.mp3`. |

---

## 3. Kho tài nguyên tái sử dụng (Verified On Disk)

### 3.1. Track B — `fframes` Vector HUD (`public/assets/showreel_2026/fframes_clips/`)
| File | Codec / Res / FPS / Frames | Dung lượng | Vai trò |
| --- | --- | --- | --- |
| `ff_01_vector_hud.mp4` | `h264/High`, `1920x1080`, `yuv420p`, `30/1`, `90f` (`3.0s`) | `0.59MB` | Pilot baseline (`57ff7b9`) — lưới & khung mở màn Nhịp 1 (`1.1`) |
| `ff_02_shutter_liveview.mp4` | `h264/High`, `1920x1080`, `yuv420p`, `30/1`, `120f` (`4.0s`) | `0.77MB` | Trigger `1.50s` (`f45`), iris + 16 rays + captions — Nhịp 1 (`1.2–1.3`) |
| `ff_03_machine_telemetry.mp4` | `h264/High`, `1920x1080`, `yuv420p`, `30/1`, `180f` (`6.0s`) | `1.78MB` | 7 mốc telemetry Nhịp 3 (`GEARBOX` → `VIBEPATH`) |
| `ff_04_convergence_wireframe.mp4` | `h264/High`, `1920x1080`, `yuv420p`, `30/1`, `90f` (`3.0s`) | `0.92MB` | Khóa footprint kép `16:10` + `~9:19.5` tại `2.15s` (`f65`) — Nhịp 4 (`4.2`) |

### 3.2. Track A — Remotion UI Dissection Layers (`src/scenes/showreel_2026/ui_layers/`)
- `AveUiDissectionLayer.tsx` (`180f @ 30fps`, `1920x1080`): Shot 1 Isometric 5-Track NLE (`f0–f90`) + Shot 2 5-Node Bezier DAG (`f90–f180`).
- `AbeBannerDissectionLayer.tsx` (`150f @ 30fps`, `1920x1080`): 3D Keepsake Folder Lid (`f8–f65`) + Multi-ratio cards + 180° Y-flip (`f78–f135`).
- `NnvEditorialBreathLayer.tsx` (`150f @ 30fps`, `1920x1080`): Static editorial spread + `VeganGlassLogo3D` + `GlassSlate` (zero beat shake).

### 3.3. Track A — 11 Clip Đã Chuẩn Hóa `30fps CFR` (`public/assets/showreel_2026/staged_clips/`)
- `aniara_v3_s02b_30fps.mp4` (`1920x1080`, `151f` / `5.033s`, `3.97MB`)
- `aniara_v3_s03_30fps.mp4` (`1280x720`, `151f` / `5.033s`, `2.16MB`)
- `aniara_v3_s03b_30fps.mp4` (`1920x1080`, `153f` / `5.1s`, `7.86MB`)
- `aniara_vid_s05b1_30fps.mp4` (`1280x720`, `151f` / `5.033s`, `1.8MB`)
- `aniara_vid_s05b2_30fps.mp4` (`1280x720`, `151f` / `5.033s`, `1.61MB`)
- `aniara_vid_s05c_30fps.mp4` (`1280x720`, `151f` / `5.033s`, `1.92MB`)
- `aniara_s09_v2v_trimmed_30fps.mp4` (`1920x1080`, `142f` / `4.733s`, `1.55MB` — **đã cắt frozen tail**)
- `chai_meritz_partners_30fps.mp4` (`1080x1920`, `900f` / `30.0s`, `49.07MB`)
- `crabit_korea_commercial_30fps.mp4` (`1920x1080`, `1118f` / `37.266s`, `27.99MB`)
- `map_3d_flyover_30fps.mp4` (`1920x1080`, `3479f` / `115.966s`, `43.93MB`)
- `web_auto_video_engine_tour_30fps.mp4` (`1920x1080`, `773f` / `25.767s`, `14.39MB` — ambient background trong `AveUiDissectionLayer`)

### 3.4. Clip `30fps` Khác Đã Có Sẵn Trong `staged_clips/`
- `PuffyMasterCommercial.mp4` (`1920x1080`, `1890f` / `63.0s`, `46.57MB`)
- `ac_landing_tour.mp4` (`1920x1080`, `420f` / `14.0s`, `0.63MB`)
- `ac_showcase_playground_flipbook.mp4` (`1920x1080`, `353f` / `11.767s`, `2.23MB`)
- `anipang3_water_ad_30s.mp4` (`1080x1920`, `900f` / `30.0s`, `23.39MB`)
- `model3d_kinematic_differential_gearbox.mp4` (`1920x1080`, `113f` / `3.767s`, `1.01MB`)
- `model3d_optical_bench_interferometer.mp4` (`1920x1080`, `113f` / `3.767s`, `0.71MB`)
- `model3d_rolls_royce_trent_970.mp4` (`1920x1080`, `114f` / `3.8s`, `0.98MB`)
- `model3d_tokamak_reactor_core.mp4` (`1920x1080`, `114f` / `3.8s`, `1.15MB`)
- `model3d_holographiccore.mp4` (`1920x1080`, `113f` / `3.767s`, `2.13MB`)
- `transcoded_ac_packaging_foundry_loop.mp4` (`1920x880`, `537f` / `17.9s`, `6.36MB`)
- `transcoded_apf_scb6119_3d.mp4` (`2736x1254`, `269f` / `8.967s`, `9.01MB`)
- `transcoded_vibepath_saigon_landing.mp4` (`2780x1382`, `422f` / `14.067s`, `13.4MB`)
- `transcoded_ac_enter_to_dream_loop.mp4` (`1920x1006`, `473f` / `15.767s`, `10.59MB`)
- `transcoded_nnv_full_moon_night.mp4` (`1920x1080`, `300f` / `10.0s`, `12.58MB`)

### 3.5. Tài nguyên `new-normal-vegan/` Đã Khảo Sát (`ffprobe`)
- **Chọn dùng trực tiếp (`30fps` H.264 CFR):** `isolated/spring_loop_360_dark_30fps.mp4` (`960x1708`, `159f` / `5.3s`, `8.93MB`).
- **Cần transcode `60fps → 30fps CFR` trước khi dựng Master:** `pass_b_clean/01_intro_spring.mp4` (`660f`), `pass_b_clean/02_summer.mp4` (`570f`), và tùy chọn `pass_b_clean/03_autumn.mp4` (`390f`).
- **Dự phòng ProRes 4444 alpha (`.mov`, `yuva444p12le`, `30fps`):** 8 file trong `isolated/` (`33.77–149.27MB`) — chỉ dùng nếu cần alpha cutout tuyệt đối trên nền sáng/phức tạp.

### 3.6. R3F 3D Stage Components (`src/components/props-3d/`)
- `BlackRockStage.tsx`, `MacBookPro3DStage.tsx`, `PhoneDevice3DStage.tsx`, `DigitalMagnifier3D.tsx`, `StudioLightingRig.tsx`.

---

## 4. Pre-render / Transcode Batch còn lại trước khi dựng Master

- [ ] **Batch 1 — Transcode `new-normal-vegan/` `60fps → 30fps CFR` (chuẩn `libx264 -preset slow -crf 17 -r 30 -g 15 -keyint_min 15 -pix_fmt yuv420p -colorspace bt709 -movflags +faststart`):**
  - `pass_b_clean/01_intro_spring.mp4` → `staged_clips/nnv_pass_b_01_spring_30fps.mp4` (cần tối thiểu `~60f` cho Shot `2.7`).
  - `pass_b_clean/02_summer.mp4` → `staged_clips/nnv_pass_b_02_summer_30fps.mp4` (cần tối thiểu `~60f` cho Shot `2.8`).
  - *(Tùy chọn)* `pass_b_clean/03_autumn.mp4` → `staged_clips/nnv_pass_b_03_autumn_30fps.mp4` (nếu muốn thay cho `transcoded_nnv_full_moon_night.mp4` ở Shot `2.9`).
- [ ] **Batch 2 — Alpha Compatibility Check (nếu chọn dùng `.mov`):** Nếu cần bất kỳ file nào trong 8 file `isolated/*_alpha_30fps.mov` (`prores/4444`, `yuva444p12le`), chuyển sang WebM VP9 alpha hoặc kiểm thử decode trong Chromium/Remotion trước khi nhúng.
- [ ] **Batch 3 — Nguồn ngoài `[NEEDS_EXTERNAL_SOURCE: Showcase3DReel]`:** Nếu muốn thay baseline `AveUiDissectionLayer` ở Shot `2.2–2.3` (`f447–f547`), export 2–3 đoạn trích `30fps CFR 1920x1080` từ repo chứa `Showcase3DReel` (3D Orbital Lobby / NLE 7-Stage Pipeline / 5-Node DAG) và đặt vào `public/assets/showreel_2026/staged_clips/` trước khi build `Showreel2026Master.tsx`.
- [ ] **Batch 4 — Audio Master Slice:** Cắt & ghép 3 đoạn Plan A (`Seg 1` + `40ms equal_power` + `Seg 2` + `40ms equal_power` + `Seg 3` + `2.8s exponential fade-out` từ `56.768s`) từ `public/audio/sfx/In the palm of a hand.mp3` thành `public/assets/showreel_2026/staged_clips/showreel_2026_plan_a_master_audio.wav` (hoặc `.m4a` `48kHz`) đúng `59.568s` (`1787f @ 30fps`).
- [ ] **Batch 5 — Pre-render `AveUiDissectionLayer` / `AbeBannerDissectionLayer` / `NnvEditorialBreathLayer` (khuyến nghị tùy chọn):** Có thể nhúng trực tiếp bằng `<Sequence>` trong `Showreel2026Master.tsx` hoặc pre-render thành 3 file H.264 trung gian `30fps CFR` để giảm tải WebGL `Canvas` khi render toàn bộ `1787f`.

---

## 5. Bài học kỹ thuật & Guardrails bắt buộc

1. **Zero Audio Leakage:** Khóa cứng `muted volume={0}` trên toàn bộ `<OffthreadVideo>` / `<Video>` plate. Âm thanh duy nhất đến từ master track `In the palm of a hand.mp3` (Plan A) và SFX chủ đích.
2. **Tất định tuyệt đối (Deterministic Render):** Cấm `Math.random()`, `Date.now()`, `setTimeout()` và CSS transition trong render loop; chỉ dùng `interpolate(..., CLAMP_INTERPOLATE)`, `spring({ damping: 26 })` cho orbit lớn, và hàm `seeded()`.
3. **Chống sập chiều sâu 3D & flicker:** Tuyệt đối **cấm `rotateXDeg = 0°`** trên các mặt 3D (`AbeBannerDissectionLayer`, `AveUiDissectionLayer`, `NnvEditorialBreathLayer`, `PhoneDevice3DStage`), duy trì khoảng cách strata `translateZ >= 2px`, `backfaceVisibility: 'hidden'`, và giới hạn CSS `blur() < 10px`.
4. **Cắt bỏ frozen tail AI V2V:** Bắt buộc dùng `aniara_s09_v2v_trimmed_30fps.mp4` (`142f` / `4.733s`), không kéo dài quá `142f`.
5. **Tôn trọng khoảng thở tĩnh lặng (`f696–f825` & `f1663–f1787`):** Tắt hoàn toàn global beat bounce / camera shake trong đoạn **New Normal Vegan** và màn khóa CTA cuối.
6. **Bảo vệ tỷ lệ dọc (`9:16`) & siêu rộng (`24:11` / `2.01:1`):** Mọi clip dọc (`Chai`, `Anipang 3`, `NNV isolated`) phải bọc `PhoneDevice3DStage` hoặc `GlassSlate`; không bao giờ kéo giãn trực tiếp lên `16:9`.
7. **Đồng bộ `VideoTexture`:** Dùng `delayRender()` / `continueRender()` khi gắn `<video>` lên `MacBookPro3DStage` và `PhoneDevice3DStage` trong Nhịp 4.
8. **Không để `--` trong comment SVG XML** để tránh crash `resvg-js`.
