# Showreel 2026 — Master Assembly Implementation Plan

> **Status:** `PLAN_AWAITING_APPROVAL`  
> **Task:** `PLAN_SHOWREEL_2026_MASTER_ARCHITECTURE`  
> **Role:** `Window_Master_Planner` (`An_Antigravity_Worker`)  
> **Target Composition:** `Showreel2026Master` (`1920×1080`, `30fps CFR`, `1787 frames` / `59.568s`)  
> **Storyboard SSOT:** [`docs/storyboards/showreel-2026.storyboard.md`](../storyboards/showreel-2026.storyboard.md)  
> **Audio SSOT:** `public/assets/showreel_2026/staged_clips/audio_analysis_report.json` (`In the palm of a hand.mp3`, `144.23 BPM`, Plan A Rapid)  
> **Date:** `2026-12-25`

> [!IMPORTANT]
> **Concurrency & Stop-Gate Compliance:**
> - Trong phase lập plan này, **chưa** tạo `Showreel2026Master.tsx`, **chưa** chạy `ffmpeg` transcode, và **chưa** sửa các đường dẫn bị khóa (`src/scenes/experiments/`, `src/components/props-3d/BionicDragon3D.tsx`, `src/Root.tsx`, `out/review_geometric_bg/`).
> - Mọi thông số codec, resolution, fps, frame count, và audio timestamp bên dưới đều được đọc trực tiếp từ `ffprobe`, `audio_analysis_report.json`, mã nguồn Rust `nhip3_machine_telemetry.rs`, và kiểm tra visual trực tiếp trên `ave_showcase_3d_reel_30fps.mp4`.

---

## Quyết định cần User chốt trước khi triển khai (Approval Gates)

1. **Slot cho `BionicDragon3D` (`SlowMo3DGeometricBgExperiment`):**
   - Hiện tại `out/SlowMo3DGeometricBgExperiment.mp4` (`1920×1080`, `h264`, `yuv420p`, `30/1 CFR`, `240f` / `8.0s`, `14.18MB`) **đã xuất ra `out/`** nhưng **chưa** copy sang `public/assets/showreel_2026/staged_clips/`.
   - Đề xuất 3 phương án cho Nhịp 3 (`468f`, giữ nguyên đồng bộ Audio Plan A):
     - **Option A (Khuyến nghị mặc định an toàn):** Giữ nguyên 34 shot theo storyboard gốc (không chèn rồng), giữ `model3d_holographiccore.mp4` ở Shot `3.5`.
     - **Option B (Thay slot `3.5` — ít xâm lấn nhất):** Thay Shot `3.5` (`45f`, `f1005–f1050`, cầu nối dữ liệu giữa Tokamak và bao bì) bằng 1 lát `45f` từ `bionic_dragon_geometric_30fps.mp4` (sau khi copy từ `out/SlowMo3DGeometricBgExperiment.mp4` sang `staged_clips/` khi cửa sổ song song hoàn tất hẳn). Không đổi độ dài bất kỳ shot nào khác, không lệch nhịp beat.
     - **Option C (Cộng thêm Shot `3.5b`):** Chèn `30f` rồng (`f1050–f1080`) và rút gọn đều `3–5f` từ các shot `3.6–3.10` để tổng Nhịp 3 vẫn giữ cứng `468f`. *(Lưu ý: dễ làm xê dịch nhẹ mốc downbeat `f1143`, `f1192`, `f1242` hơn Option B).*
2. **Tinh chỉnh cửa sổ cắt Shot `2.2` trong `ave_showcase_3d_reel_30fps.mp4`:**
   - Plan gốc: `local f320–f370` (`10.67s–12.33s`).
   - Kết quả soi frame trực tiếp: ở `f315` (`10.5s`) vẫn đang mờ chuyển từ Step `03 FOUNDRY & STORYBOARD` (bọ ngựa); từ `f330` (`11.0s`) Step `04 2-STEP RENDER -> REMOTION` vào khung 3D; từ **`f345–f360` (`11.5s–12.0s`)** hình sắc nét 100%, sáng rõ toàn bộ timeline.
   - Đề xuất: **giữ `f320–f370`** nếu muốn có hiệu ứng 15f vào góc nghiêng mở màn, **HOẶC dịch sang `f335–f385`** để cả 50f đều sắc nét hero ngay từ frame đầu.
3. **Batch 1 tùy chọn (`03_autumn.mp4`):**
   - Giữ `transcoded_nnv_full_moon_night.mp4` (`30fps CFR` có sẵn) ở Shot `2.9`, hay transcode thêm `pass_b_clean/03_autumn.mp4` (`60→30fps`) để thay thế?

---

## 1. Bảng kiểm kê 100% tài nguyên (34 Shots) & Lệnh Batch 1 + Batch 4

### 1.1. Ma trận kiểm kê phôi thực tế trên đĩa (`ffprobe` verified `2026-12-25`)

| Beat / Shot | Global Frame (`dur`) | Nguồn chính | Spec `ffprobe` thực tế | Audio gốc | Trạng thái | Ghi chú xử lý |
| --- | --- | --- | --- | --- | --- | --- |
| **1.1** | `f0–f52` (`52f`) | `staged_clips/aniara_v3_s02b_30fps.mp4` | `h264/High`, `1920×1080`, `yuv420p`, `bt709/tv`, `30/1`, `151f` | Không | `READY` | B&W `grayscale(1) contrast(1.04)` |
| 1.1 HUD | `f0–f52` (`52f`) | `fframes_clips/ff_01_vector_hud.mp4` | `h264/High`, `1920×1080`, `yuv420p`, `bt709/tv`, `30/1`, `90f` | Không | `READY` | `mixBlendMode: 'screen'`, `startFrom={0} endAt={52}` |
| **1.2** | `f52–f103` (`51f`) | `staged_clips/aniara_v3_s03_30fps.mp4` | `h264/High`, `1280×720`, `yuv420p`, `bt709/tv`, `30/1`, `151f` | Không | `READY` | Upscale `objectFit: 'cover'` (16:9 chuẩn) |
| 1.2 HUD | `f52–f103` (`51f`) | `fframes_clips/ff_02_shutter_liveview.mp4` | `h264/High`, `1920×1080`, `yuv420p`, `bt709/tv`, `30/1`, `120f` | Không | `READY` | `startFrom={0} endAt={51}`, trigger `f45` (`global f97`) |
| **1.3** | `f103–f152` (`49f`) | `staged_clips/aniara_v3_s03b_30fps.mp4` | `h264/High`, `1920×1080`, `yuv420p`, `bt709/tv`, `30/1`, `153f` | Không | `READY` | `screen` overlay `ff_02` |
| 1.3 HUD | `f103–f152` (`49f`) | `fframes_clips/ff_02_shutter_liveview.mp4` | `h264/High`, `1920×1080`, `yuv420p`, `bt709/tv`, `30/1`, `120f` | Không | `READY` | `startFrom={51} endAt={100}` |
| **1.4a** | `f152–f176` (`24f`) | `staged_clips/aniara_vid_s05b1_30fps.mp4` | `h264/High`, `1280×720`, `yuv420p`, `bt709/tv`, `30/1`, `151f` | Không | `READY` | `startFrom={0} endAt={24}` |
| **1.4b** | `f176–f201` (`25f`) | `staged_clips/aniara_vid_s05b2_30fps.mp4` | `h264/High`, `1280×720`, `yuv420p`, `bt709/tv`, `30/1`, `151f` | Không | `READY` | `startFrom={24} endAt={49}`, micro-punch `1.04` |
| **1.5** | `f201–f250` (`49f`) | `staged_clips/aniara_vid_s05c_30fps.mp4` | `h264/High`, `1280×720`, `yuv420p`, `bt709/tv`, `30/1`, `151f` | Không | `READY` | Thay fallback cho `model3d_roboticshandnode.mp4` |
| **1.6** | `f250–f300` (`50f`) | `staged_clips/PuffyMasterCommercial.mp4` | `h264/High`, `1920×1080`, `yuv420p`, `tv`, `30/1`, `1890f` | **CÓ (AAC 48kHz)** | `READY` | **Bắt buộc `muted volume={0}`**, `startFrom={120} endAt={170}` |
| **1.7** | `f300–f349` (`49f`) | `staged_clips/ac_landing_tour.mp4` | `h264/High`, `1920×1080`, `yuv420p`, `30/1`, `420f` | Không | `READY` | Dolly-in `1.0→1.08` |
| **1.8** | `f349–f399` (`50f`) | `staged_clips/ac_showcase_playground_flipbook.mp4` | `h264/High`, `1920×1080`, `yuv420p`, `30/1`, `353f` | Không | `READY` | 40ms audio crossfade nối sang Beat 2 |
| **2.1** | `f399–f447` (`48f`) | `AbeBannerDissectionLayer` (TSX) | `1920×1080`, `30fps`, `150f` | Không | `READY` | Jump-cut `local f8–f38` → `local f78–f96` tại `f429` |
| **2.2** | `f447–f497` (`50f`) | `staged_clips/ave_showcase_3d_reel_30fps.mp4` | `h264/High`, `1920×1080`, `yuv420p`, `bt709/tv`, `30/1`, `765f` | Không | `READY (NEW)` | **Thay `AveUiDissectionLayer`!** Cắt `f320–f370` (hoặc `f335–f385`) |
| **2.3** | `f497–f547` (`50f`) | `staged_clips/ave_showcase_3d_reel_30fps.mp4` | `h264/High`, `1920×1080`, `yuv420p`, `bt709/tv`, `30/1`, `765f` | Không | `READY (NEW)` | **Thay `AveUiDissectionLayer`!** Cắt `f510–f560` (5-Node DAG) |
| **2.4** | `f547–f597` (`50f`) | `staged_clips/chai_meritz_partners_30fps.mp4` | `h264/High`, `1080×1920`, `yuv420p`, `bt709/tv`, `30/1`, `900f` | Không | `READY` | `startFrom={150} endAt={200}`, bọc khung dọc `9:16` |
| **2.5** | `f597–f646` (`49f`) | `staged_clips/anipang3_water_ad_30s.mp4` | `h264/High`, `1080×1920`, `yuv420p`, `tv`, `30/1`, `900f` | **CÓ (AAC 48kHz)** | `READY` | **Bắt buộc `muted volume={0}`**, `startFrom={660} endAt={709}` |
| **2.6** | `f646–f696` (`50f`) | `staged_clips/crabit_korea_commercial_30fps.mp4` | `h264/High`, `1920×1080`, `yuv420p`, `bt709/tv`, `30/1`, `1118f` | Không | `READY` | `startFrom={981} endAt={1031}` |
| **2.7a** | `f696–f745` (`49f`) | `new-normal-vegan/pass_b_clean/01_intro_spring.mp4` | `h264/High`, `1920×1080`, `yuv420p`, **`60/1`**, `660f` | Không | **`NEEDS_BATCH_1`** | Transcode `60→30fps CFR` → `nnv_pass_b_01_spring_30fps.mp4` |
| **2.7b** | `f696–f745` (`49f`) | `new-normal-vegan/isolated/spring_loop_360_dark_30fps.mp4` | `h264/High`, `960×1708`, `yuv420p`, `bt470bg/tv`, `30/1`, `159f` | Không | `READY` | `screen`-blend overlay tĩnh, **ZERO shake** |
| **2.8** | `f745–f795` (`50f`) | `NnvEditorialBreathLayer` + `pass_b_clean/02_summer.mp4` | `02_summer.mp4`: `1920×1080`, **`60/1`**, `570f` | Không | **`NEEDS_BATCH_1`** | Transcode `60→30fps CFR` → `nnv_pass_b_02_summer_30fps.mp4` |
| **2.9** | `f795–f825` (`30f`) | `staged_clips/transcoded_nnv_full_moon_night.mp4` | `h264/High`, `1920×1080`, `yuv420p`, `smpte170m/tv`, `30/1`, `300f` | Không | `READY` | *(Tùy chọn)* thay bằng `03_autumn.mp4` (`60→30fps`) |
| **3.1** | `f825–f870` (`45f`) | `staged_clips/model3d_kinematic_differential_gearbox.mp4` | `h264/High`, `1920×1080`, `yuv420p`, `30/1`, `113f` | Không | `READY` | + `ff_03` lát 1 (`startFrom={0} endAt={25}`) |
| **3.2** | `f870–f915` (`45f`) | `staged_clips/model3d_optical_bench_interferometer.mp4` | `h264/High`, `1920×1080`, `yuv420p`, `30/1`, `113f` | Không | `READY` | + `ff_03` lát 2 (`startFrom={25} endAt={50}`) |
| **3.3** | `f915–f960` (`45f`) | `staged_clips/model3d_rolls_royce_trent_970.mp4` | `h264/High`, `1920×1080`, `yuv420p`, `30/1`, `114f` | Không | `READY` | + `ff_03` lát 3 (`startFrom={50} endAt={75}`) |
| **3.4** | `f960–f1005` (`45f`) | `staged_clips/model3d_tokamak_reactor_core.mp4` | `h264/High`, `1920×1080`, `yuv420p`, `30/1`, `114f` | Không | `READY` | + `ff_03` lát 4 (`startFrom={75} endAt={100}`) |
| **3.5** | `f1005–f1050` (`45f`) | `staged_clips/model3d_holographiccore.mp4` | `h264/High`, `1920×1080`, `yuv420p`, `30/1`, `113f` | Không | `READY` | Slot cân nhắc `BionicDragon3D` (xem Option B) |
| **3.6** | `f1050–f1098` (`48f`) | `staged_clips/transcoded_ac_packaging_foundry_loop.mp4` | `h264/High`, `1920×880`, `yuv420p`, `bt709/tv`, `30/1`, `537f` | Không | `READY` | Bọc `GlassSlate` (tỷ lệ `2.18:1`) tránh cắt |
| **3.7** | `f1098–f1143` (`45f`) | `staged_clips/transcoded_apf_scb6119_3d.mp4` | `h264/High`, `2736×1254`, `yuv420p`, `bt709/tv`, `30/1`, `269f` | Không | `READY` | Bọc `GlassSlate` + `ff_03` lát 5 (`100→125`) |
| **3.8** | `f1143–f1192` (`49f`) | `staged_clips/PuffyMasterCommercial.mp4` | `h264/High`, `1920×1080`, `yuv420p`, `tv`, `30/1`, `1890f` | **CÓ (AAC 48kHz)** | `READY` | `muted volume={0}`, `1300→1349` + `ff_03` lát 6 (`125→150`) |
| **3.9** | `f1192–f1242` (`50f`) | `staged_clips/map_3d_flyover_30fps.mp4` | `h264/High`, `1920×1080`, `yuv420p`, `bt709/tv`, `30/1`, `3479f` | Không | `READY` | Urban scale flyover |
| **3.10** | `f1242–f1293` (`51f`) | `staged_clips/transcoded_vibepath_saigon_landing.mp4` | `h264/High`, `2780×1382`, `yuv420p`, `bt709/tv`, `30/1`, `422f` | Không | `READY` | `objectFit: 'cover'` + `ff_03` lát 7 (`150→180`) |
| **4.1** | `f1293–f1340` (`47f`) | `staged_clips/PuffyMasterCommercial.mp4` | `h264/High`, `1920×1080`, `yuv420p`, `tv`, `30/1`, `1890f` | **CÓ (AAC 48kHz)** | `READY` | `muted volume={0}`, `startFrom={1425} endAt={1472}` |
| **4.2** | `f1340–f1464` (`124f`) | `staged_clips/aniara_s09_v2v_trimmed_30fps.mp4` + `ff_04` | `1920×1080`, `30/1`, `142f` (`4.733s`) + `ff_04` `90f` | Không | `READY` | `ff_04` đặt tại `global f1399` → lock `f1464` (`local f65`) |
| **4.3** | `f1464–f1514` (`50f`) | R3F `BlackRockStage` + `MacBookPro3DStage` + `PhoneDevice3DStage` | `ac_landing_tour.mp4` (`420f`, `30/1`) | Không | `READY` | **Bắt buộc `screenTexture` + `delayRender()`** |
| **4.4** | `f1514–f1564` (`50f`) | R3F + `DigitalMagnifier3D` | `transcoded_ac_enter_to_dream_loop.mp4` (`1920×1006`, `473f`) | Không | `READY` | `zoomFactor: 4.5`, continuous dolly-in |
| **4.5** | `f1564–f1613` (`49f`) | R3F Orbit 3/4 + 3 Kinetic Pills | Live WebGL / `VideoTexture` | Không | `READY` | Stagger `8f`, off-axis snap `-10°→0°` |
| **4.6** | `f1613–f1703` (`90f`) | R3F + `CyberpunkMasterCtaButton` | Peak sub-bass **`f1613`** → lock `f1663` | Không | `READY` | **TẮT beat shake từ `f1663`** |
| **4.7** | `f1703–f1787` (`84f`) | R3F Dim-Down + Vignette `#070708` | Fade-out window `2.8s` | Không | `READY` | Đồng bộ exponential fade-out audio |
| **AUDIO** | `f0–f1787` (`59.568s`) | `public/audio/sfx/In the palm of a hand.mp3` | `mp3`, `48kHz`, stereo, `189.6s`, `4.34MB` | **Master** | **`NEEDS_BATCH_4`** | Cắt ghép Plan A (`cut_count: 2`) |

> **Phát hiện phụ quan trọng:** `public/assets/showreel_2026/staged_clips/transcoded_nnv_water_flowing_cliff.mp4` (`1080×1920`, `30/1 CFR`, `150f`) hiện đã có sẵn trong `staged_clips/` và đang được `NnvEditorialBreathLayer.tsx` tham chiếu trực tiếp. Khi thực thi `Beat2CanvasStories.tsx`, có thể giữ nguyên nó hoặc thêm prop tùy chọn để nhận `nnv_pass_b_02_summer_30fps.mp4` (`16:9`) trong `GlassSlate` đúng storyboard.

### 1.2. Lệnh `ffmpeg` Batch 1 — Chuẩn hóa `new-normal-vegan/pass_b_clean` (`60fps → 30fps CFR`)

*(KHÔNG chạy trong task lập plan này — chỉ thực thi sau khi User duyệt Plan)*

```bash
# 1) Shot 2.7 — 01_intro_spring (660f @ 60fps -> 330f @ 30fps CFR)
ffmpeg -y -i public/assets/showreel_2026/new-normal-vegan/pass_b_clean/01_intro_spring.mp4 \
  -c:v libx264 -preset slow -crf 17 -r 30 -fps_mode cfr -g 15 -keyint_min 15 \
  -pix_fmt yuv420p -color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709 \
  -an -movflags +faststart \
  public/assets/showreel_2026/staged_clips/nnv_pass_b_01_spring_30fps.mp4

# 2) Shot 2.8 — 02_summer (570f @ 60fps -> 285f @ 30fps CFR)
ffmpeg -y -i public/assets/showreel_2026/new-normal-vegan/pass_b_clean/02_summer.mp4 \
  -c:v libx264 -preset slow -crf 17 -r 30 -fps_mode cfr -g 15 -keyint_min 15 \
  -pix_fmt yuv420p -color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709 \
  -an -movflags +faststart \
  public/assets/showreel_2026/staged_clips/nnv_pass_b_02_summer_30fps.mp4

# 3) (Tùy chọn) Shot 2.9 — 03_autumn (390f @ 60fps -> 195f @ 30fps CFR)
ffmpeg -y -i public/assets/showreel_2026/new-normal-vegan/pass_b_clean/03_autumn.mp4 \
  -c:v libx264 -preset slow -crf 17 -r 30 -fps_mode cfr -g 15 -keyint_min 15 \
  -pix_fmt yuv420p -color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709 \
  -an -movflags +faststart \
  public/assets/showreel_2026/staged_clips/nnv_pass_b_03_autumn_30fps.mp4
```

### 1.3. Lệnh `ffmpeg` Batch 4 — Master Audio Plan A (`59.568s` / `1787f @ 30fps`)

Thông số trích trực tiếp từ `showreel_edit_plans.plan_a_rapid_60s` trong `audio_analysis_report.json`:
- **Seg 1 (`hook_and_intro_build`):** `0.000s → 13.291s` (`13.291s`)
- **Crossfade 1→2:** `40ms` (`0.040s`), `equal_power` (`c1=qsin:c2=qsin`)
- **Seg 2 (`rapid_cut_project_montage_climax`):** `56.405s → 86.208s` (`29.803s`)
- **Crossfade 2→3:** `40ms` (`0.040s`), `equal_power` (`c1=qsin:c2=qsin`)
- **Seg 3 (`resolution_and_outro`):** `170.624s → 187.179s` (`16.555s`)
- **Fade-out cuối:** `2.8s` `exponential` bắt đầu từ `56.768s` (`f1703 → f1787`)
- **Tổng toán học:** `13.291 + 29.803 - 0.040 + 16.555 - 0.040 = 59.569s` (trim đúng `59.568s` = `1787/30 ≈ 59.567s`)

```bash
ffmpeg -y -i "public/audio/sfx/In the palm of a hand.mp3" -filter_complex "\
  [0:a]atrim=start=0.000:end=13.291,asetpts=PTS-STARTPTS[s1]; \
  [0:a]atrim=start=56.405:end=86.208,asetpts=PTS-STARTPTS[s2]; \
  [0:a]atrim=start=170.624:end=187.179,asetpts=PTS-STARTPTS[s3]; \
  [s1][s2]acrossfade=d=0.040:c1=qsin:c2=qsin[s12]; \
  [s12][s3]acrossfade=d=0.040:c1=qsin:c2=qsin[s123]; \
  [s123]atrim=0:59.568,afade=t=out:st=56.768:d=2.800:curve=exp,aresample=48000[aout]" \
  -map "[aout]" -c:a pcm_s16le -ar 48000 -ac 2 \
  public/assets/showreel_2026/staged_clips/showreel_2026_plan_a_master_audio.wav
```

---

## 2. Phương án thay thế `AveUiDissectionLayer` bằng `ave_showcase_3d_reel_30fps.mp4`

### 2.1. Kết quả kiểm định trực tiếp (`ffprobe` + visual frame inspection)
- **File:** `public/assets/showreel_2026/staged_clips/ave_showcase_3d_reel_30fps.mp4`
- **Specs:** `h264 (High)`, `1920×1080`, `yuv420p`, `bt709 / tv`, `30/1` CFR, **`765 frames` (`25.500s`)**, `18.41MB`, `has_audio: false`.
- **Soi nội dung thực tế tại các mốc cắt:**
  - `f315` (`10.5s`): Đang mờ chuyển ra khỏi `03 FOUNDRY & STORYBOARD` (bọ ngựa).
  - `f330` (`11.0s`): `04 2-STEP RENDER -> REMOTION` (giao diện NLE nhiều track 3D isometric) đang vào tiêu cự.
  - `f345–f360` (`11.5s–12.0s`): NLE 7-Stage Pipeline sắc nét 100%, hiển thị đầy đủ các track `VIDEO & VISUAL`, `VISUAL & FOOTAGE`, `PIPELINE`, `VOICE`, `SFX` và preview bọ ngựa nhà kính.
  - **`f465–f468` (`15.500s–15.633s`):** Nhịp tối chuyển cảnh — **né hoàn toàn**.
  - **`f510–f555` (`17.0s–18.5s`):** `SIMPLIFIED node TO frame consistency` (5-Node DAG: `01 CHARACTER & REF`, `02 ENVIRONMENT`, `03 START FRAME`, `04 MOTION & SEED`, `05 QA GATE & CUT`) — 100% sáng rõ, góc camera 3D dịch mượt không chớp tối.

### 2.2. Mapping chính xác vào Nhịp 2 (`Beat2CanvasStories.tsx`)
Thay thế trực tiếp cả 2 shot dùng `AveUiDissectionLayer` bằng `<OffthreadVideo>` cắt từ `ave_showcase_3d_reel_30fps.mp4`:

- **Shot 2.2 (`global f447–f497`, `50f`) — NLE 7-Stage Pipeline:**
  ```tsx
  <OffthreadVideo
    src={staticFile("assets/showreel_2026/staged_clips/ave_showcase_3d_reel_30fps.mp4")}
    startFrom={320} // hoặc 335 nếu User chốt bỏ 15f mờ đầu
    endAt={370}     // hoặc 385
    muted
    volume={0}
    style={{ width: "100%", height: "100%", objectFit: "cover" }}
  />
  ```
- **Shot 2.3 (`global f497–f547`, `50f`) — 5-Node DAG:**
  ```tsx
  <OffthreadVideo
    src={staticFile("assets/showreel_2026/staged_clips/ave_showcase_3d_reel_30fps.mp4")}
    startFrom={510}
    endAt={560}
    muted
    volume={0}
    style={{ width: "100%", height: "100%", objectFit: "cover" }}
  />
  ```
- **Chuyển cảnh `2.2 → 2.3` đúng transient `f497`:** Match-axis horizontal whip-pan (`translateX 0→-10%` kết hợp `blur 0→6px` trong 6f cuối `2.2` và `translateX +10%→0` trong 6f đầu `2.3`) + vệt `SpotlightSweep` cyan `#00E5FF` (`angle={-15}`).
- **Ghi chú dọn dẹp:** Giữ nguyên file `src/scenes/showreel_2026/ui_layers/AveUiDissectionLayer.tsx` để lưu vết/fallback, nhưng **không import** vào `Beat2CanvasStories.tsx`.

---

## 3. Phương án ghép `ff_03_machine_telemetry.mp4` (`180f`) trên Nhịp 3 (`468f`)

> [!IMPORTANT]
> **Nguyên tắc khóa cứng:** TUYỆT ĐỐI **KHÔNG** dùng `playbackRate < 1` để kéo giãn `180f` lên `468f` (tránh stutter, nhân đôi frame và lệch label khỏi mốc milestone).

Từ mã nguồn Rust `pipelines/fframes/showreel_2026_hud/src/scenes/nhip3_machine_telemetry.rs`, `ff_03_machine_telemetry.mp4` (`180f`) được chia thành đúng **7 lát milestone gốc** (`25f × 6 + 30f = 180f`). Ta cắt đúng 7 lát `<OffthreadVideo startFrom={...} endAt={...} />` (`playbackRate={1}`) đặt ngay **đầu** mỗi shot milestone tương ứng, kèm fade-out `opacity 1→0` ở 4 frame cuối của mỗi lát để rút HUD mượt mà:

| Shot Nhịp 3 | `global` (`dur`) | Milestone Rust | `ff_03` `startFrom → endAt` (`dur`) | Độ phủ trong shot |
| --- | --- | --- | --- | --- |
| **3.1** Gearbox | `f825–f870` (`45f`) | `0: GEARBOX` | `startFrom={0} endAt={25}` (`25f`) | `local f0–f25` (fade-out `f21–f25`) |
| **3.2** Interferometer | `f870–f915` (`45f`) | `1: INTERFERO` | `startFrom={25} endAt={50}` (`25f`) | `local f0–f25` (fade-out `f21–f25`) |
| **3.3** Trent 970 | `f915–f960` (`45f`) | `2: TRENT 970` | `startFrom={50} endAt={75}` (`25f`) | `local f0–f25` (fade-out `f21–f25`) |
| **3.4** Tokamak | `f960–f1005` (`45f`) | `3: TOKAMAK` | `startFrom={75} endAt={100}` (`25f`) | `local f0–f25` (fade-out `f21–f25`) |
| **3.5** Holographic Core | `f1005–f1050` (`45f`) | *(none)* | — | Clean visual bridge (không phủ HUD) |
| **3.6** Packaging Foundry | `f1050–f1098` (`48f`) | *(none)* | — | Clean `GlassSlate` (không phủ HUD) |
| **3.7** SCB-6119 | `f1098–f1143` (`45f`) | `4: SCB-6119` | `startFrom={100} endAt={125}` (`25f`) | `local f0–f25` (fade-out `f21–f25`) |
| **3.8** Puffy L1..L10 | `f1143–f1192` (`49f`) | `5: L1..L10` | `startFrom={125} endAt={150}` (`25f`) | `local f0–f25` (fade-out `f21–f25`) |
| **3.9** MAP 3D Flyover | `f1192–f1242` (`50f`) | *(none)* | — | Toàn cảnh đô thị thở sạch (không phủ HUD) |
| **3.10** Vibepath Saigon | `f1242–f1293` (`51f`) | `6: VIBEPATH` | `startFrom={150} endAt={180}` (`30f`) | `local f0–f30` (fade-out `f26–f30`) |

Tổng frames của 7 lát: `25 + 25 + 25 + 25 + 25 + 25 + 30 = 180f` (khớp 100% file nguồn).

---

## 4. Kiến trúc thư mục & Component (`Showreel2026Master`)

```text
src/scenes/showreel_2026/
├── Showreel2026Master.tsx            # Master <Series> 1787f + Master <Audio> + Global BeatShake Gate
├── showreelTimeline.ts               # SSOT constants: 4 beats, 34 shots, transient peaks, quiet zones
├── utils/
│   ├── showreelTransitions.tsx       # Transition helpers tất định (ShutterFlash, ScanlineWipe, LumaBurn, IrisSnap, WhipPan, GlassSlateFrame)
│   ├── beatImpulse.ts                # Hàm xung beat thuần toán học (tự động trả về 0 trong f696–f825 & f1663–f1787)
│   └── useRemotionVideoTexture.ts    # Hook sync THREE.VideoTexture + delayRender/continueRender (tái dùng pattern Act04)
├── beats/
│   ├── Beat1HandTrigger.tsx          # 399f (f0–f399) — Shots 1.1..1.8
│   ├── Beat2CanvasStories.tsx        # 426f (f399–f825) — Shots 2.1..2.9 (thay Ave bằng ave_showcase_3d_reel_30fps.mp4)
│   ├── Beat3InsideMachine.tsx        # 468f (f825–f1293) — Shots 3.1..3.10 (7 lát ff_03 exact-frame)
│   └── Beat4LiveReality.tsx          # 494f (f1293–f1787) — Shots 4.1..4.7 (BlackRockStage + MacBook + Phone + Magnifier)
└── ui_layers/                        # (Giữ nguyên Track A đã VERIFIED)
    ├── AbeBannerDissectionLayer.tsx
    ├── AveUiDissectionLayer.tsx      # Giữ lại làm archive/fallback, không import vào Beat2
    └── NnvEditorialBreathLayer.tsx
```

```mermaid
flowchart LR
  M["Showreel2026Master (1787f @ 30fps)"] --> A["Master Audio (Plan A WAV, 48kHz)"]
  M --> S["Series (0 gaps, 0 overlaps)"]
  S --> B1["Beat1HandTrigger (399f)"]
  S --> B2["Beat2CanvasStories (426f)"]
  S --> B3["Beat3InsideMachine (468f)"]
  S --> B4["Beat4LiveReality (494f)"]
  B1 --> FF1["ff_01 (52f) + ff_02 (51f + 49f)"]
  B2 --> AVE["ave_showcase_3d_reel (f320-370, f510-560)"]
  B2 --> QZ1["Quiet Zone: ZERO shake (f696-f825)"]
  B3 --> FF3["ff_03 (7 exact slices = 180f)"]
  B4 --> FF4["ff_04 (90f @ f1399 -> lock f1464)"]
  B4 --> R3F["BlackRockStage + MacBook + Phone + Magnifier (delayRender)"]
  B4 --> QZ2["Quiet Zone: ZERO shake (f1663-f1787)"]
```

### 4.1. Chi tiết kỹ thuật bắt buộc trong từng file

1. **`showreelTimeline.ts`:** Khai báo `BEAT_DURATIONS = { beat1: 399, beat2: 426, beat3: 468, beat4: 494 }`, kiểm chứng runtime `399 + 426 + 468 + 494 === 1787`. Khai báo toàn bộ transient peaks quy đổi từ `audio_analysis_report.json`: `f429, f497, f510, f528, f547, f795, f944, f1464, f1514, f1564, f1613, f1663, f1712`.
2. **`beatImpulse.ts`:**
   ```ts
   export const QUIET_ZONES: ReadonlyArray<[number, number]> = [
     [696, 825],   // New Normal Vegan — Quiet Breath
     [1663, 1787], // Final CTA Read Lock & Exponential Fade-Out
   ];

   export function getBeatShakeAmount(globalFrame: number, peaks: number[], amplitude = 1): number {
     const inQuiet = QUIET_ZONES.some(([s, e]) => globalFrame >= s && globalFrame <= e);
     if (inQuiet) return 0; // Khóa cứng = 0, ZERO shake, ZERO pulse
     let energy = 0;
     for (const p of peaks) {
       const dt = globalFrame - p;
       if (dt >= 0 && dt <= 8) energy = Math.max(energy, Math.exp(-dt * 0.48));
     }
     return energy * amplitude;
   }
   ```
3. **`showreelTransitions.tsx`:** Toàn bộ transition helpers thuần tất định (`interpolate(..., CLAMP_INTERPOLATE)` và `spring({ damping: 26 })`), cấm `Math.random()`, `Date.now()`, CSS transition, và giới hạn `blur() < 10px` (chú ý: **không** dùng `BlurZoomTransition` nguyên bản ở mức `blur = 12px` mà cap ở `8px` để tuân thủ guardrail chống flicker).
4. **Khóa cứng `muted volume={0}`:** Tạo wrapper `<SilentPlate />` nội bộ bọc `<OffthreadVideo muted volume={0} />` dùng chung trên cả 4 Beat — đảm bảo không bao giờ rò rỉ âm thanh từ `PuffyMasterCommercial.mp4` hoặc `anipang3_water_ad_30s.mp4`.
5. **Fix `VideoTexture` đồng bộ trên `MacBookPro3DStage` & `PhoneDevice3DStage` (Beat 4):**
   - Kiểm tra trực tiếp `MacBookPro3DStage.tsx` (dòng 314–353) cho thấy prop `videoSrc` tự tạo `<video autoplay>` và **KHÔNG** có `delayRender()`/`continueRender()` — sẽ bị lệch frame/đen màn hình khi headless render Remotion!
   - Vì vậy ở `Beat4LiveReality.tsx`, **không** truyền `videoSrc` vào `MacBookPro3DStage`; thay vào đó dùng hook `useRemotionVideoTexture(src, localFrame, fps, label)` (trích từ pattern đã chạy ổn ở `src/scenes/Act04InteractiveWebappOutro.tsx`, seek tất định `video.currentTime = frame / fps` guarded bởi `delayRender()` / `continueRender()` + timeout safety `3000ms`), rồi truyền `screenTexture={macTex}` và `screenTexture={phoneTex}` trực tiếp!
6. **Chống sập chiều sâu 3D & bảo vệ tỷ lệ:**
   - Cấm `rotateXDeg = 0°` trên mọi mặt 3D (`PhoneDevice3DStage`, `GlassSlate`, `AbeBannerDissectionLayer`, `NnvEditorialBreathLayer`).
   - Duy trì `backfaceVisibility: 'hidden'`, `translateZ >= 2px`.
   - `Chai` (`9:16`), `Anipang 3` (`9:16`), `NNV isolated` (`960×1708`) luôn bọc `PhoneDevice3DStage` hoặc khung `9:16` có nền blur ambient; `packaging_foundry` (`1920×880`) và `scb6119` (`2736×1254`) luôn bọc `GlassSlate`.
7. **Đăng ký `Root.tsx` (chỉ thực hiện ở phase Implementation sau khi parallel window kết thúc):** Thêm `<Composition id="Showreel2026Master" component={Showreel2026Master} durationInFrames={1787} fps={30} width={1920} height={1080} />` mà không sửa bất kỳ composition cũ nào.

---

## 5. Chiến lược Pre-render / Framesheet kiểm định trước khi render MP4 cuối

### 5.1. Cổng kiểm tra tĩnh (Static Gates)
1. `npm run build` (`tsc --noEmit`) — bắt buộc exit code `0`.
2. Quét regex cấm: `Math.random|Date.now|setTimeout` (ngoài timeout an toàn `useRemotionVideoTexture`), `audio_beat_map.json`, và đảm bảo 100% `<OffthreadVideo` có `muted` + `volume={0}`.
3. `ffprobe` xác nhận đầu ra Batch 1 (`nnv_pass_b_01_spring_30fps.mp4`, `nnv_pass_b_02_summer_30fps.mp4`) và Batch 4 (`showreel_2026_plan_a_master_audio.wav`, `duration ≈ 59.568s`, `48kHz`, stereo).

### 5.2. Chụp Still & ghép Framesheet bằng `scripts/build_framesheet.py`
Chụp các frame ranh giới chuyển nhịp & hero frame vào `out/qa_stills/master_2026/`:

| Nhóm Sheet | Các frame bắt buộc chụp (`npx remotion still`) | Mục tiêu kiểm định |
| --- | --- | --- |
| **Sheet A — Beat 1 & Beat 2 Boundary** | `f000`, `f052`, `f097`, `f152`, `f275`, `f398`, `f402`, `f447` | HUD `ff_01`/`ff_02`, flash trigger `f97`, seam crossfade `1→2`, `AbeBanner` |
| **Sheet B — AVE Replacement & Stories** | `f450`, `f472`, `f497`, `f512`, `f547`, `f570`, `f615`, `f670` | `ave_showcase_3d_reel` sắc nét không lọt khung tối `f465–f468`, tỷ lệ `9:16` Chai/Anipang, Crabit |
| **Sheet C — NNV Quiet & Beat 3 Machine** | `f700`, `f770`, `f810`, `f835`, `f880`, `f925`, `f970`, `f1020` | NNV tĩnh lặng 0 shake, `ff_03` lát 1–4 sắc nét không kéo giãn, slot `3.5` |
| **Sheet D — Beat 3 End & Beat 4 R3F** | `f1110`, `f1155`, `f1255`, `f1308`, `f1420`, `f1464`, `f1485`, `f1540` | `ff_03` lát 5–7, `aniara_s09` không đứng hình, `ff_04` khóa khung `f1464`, **`VideoTexture` trên `BlackRockStage` KHÔNG ĐEN** |
| **Sheet E — Finale & Fade-Out** | `f1585`, `f1613`, `f1665`, `f1715`, `f1760`, `f1786` | 3 kinetic pills, click pulse `f1613`, khóa chữ đọc rõ từ `f1663`, fade mượt về `#070708` |

Sau khi chụp xong:
```bash
python3 scripts/build_framesheet.py out/qa_stills/master_2026 --cols 4 --out out/qa_stills/master_2026/framesheet_all.png
```
Soi trực tiếp từng sheet bằng `read_file` trước khi cấp phép render MP4 cuối (`--codec h264 --crf 17 --pix-fmt yuv420p`).

### 5.3. Stress Check `VideoTexture` riêng cho Nhịp 4 (`BlackRockStage`)
- Render nhanh đoạn kiểm thử ngắn `npx remotion render src/index.ts Showreel2026Master out/qa_stills/master_2026/beat4_smoke.mp4 --frames=1460-1565` (chỉ ~3.5s) để xác nhận:
  1. `ac_landing_tour.mp4` trên `MacBookPro3DStage` & `PhoneDevice3DStage` chuyển động đều frame-by-frame (không đóng băng ở frame 0, không màn hình đen).
  2. `DigitalMagnifier3D` ở `f1514–f1564` phóng đại đúng texture `transcoded_ac_enter_to_dream_loop.mp4`.
  3. Không timeout `delayRender()` trong Chromium headless.

---

## 6. Thứ tự thực thi sau khi Plan được duyệt (Implementation Sequence)

1. Xác nhận cửa sổ render `SlowMo3DGeometricBgExperiment` đã hoàn tất (không còn đụng `src/Root.tsx`).
2. Chạy Batch 1 (`ffmpeg` 60→30fps CFR cho `01_intro_spring.mp4`, `02_summer.mp4`, tùy chọn `03_autumn.mp4`) + Batch 4 (`showreel_2026_plan_a_master_audio.wav`) và verify `ffprobe`.
3. Viết `showreelTimeline.ts`, `beatImpulse.ts`, `showreelTransitions.tsx`, `useRemotionVideoTexture.ts`.
4. Viết 4 sub-scenes: `Beat1HandTrigger.tsx`, `Beat2CanvasStories.tsx`, `Beat3InsideMachine.tsx`, `Beat4LiveReality.tsx`.
5. Viết `Showreel2026Master.tsx` và đăng ký vào `src/Root.tsx`.
6. Chạy `npm run build` + quét guardrail + chụp framesheet 5 nhóm + smoke test `Beat4` `VideoTexture`.
7. Sau khi Visual QA pass 100%, render full `out/Showreel2026Master.mp4` (`1787f @ 30fps`), verify `ffprobe` + audio sync, và cập nhật `STATE.json` → `VERIFIED`.
