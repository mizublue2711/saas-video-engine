# YEAR-END RECAP INDEX (SSOT) — Showreel 2026: "IN THE PALM OF A HAND"

> **Trạng thái:** SSOT Resource & Beat Map — **Đã cập nhật bổ sung Track A, Track B (`ff_02..ff_04`), `new-normal-vegan/` và liên kết `docs/storyboards/showreel-2026.storyboard.md` (`DRAFT_READY_FOR_REVIEW`, 2026-12-25).** *(Chưa viết `Showreel2026Master.tsx`, chưa sửa `Root.tsx`, chưa render final.)*
> **Ngày khóa chỉ mục:** `2026-12-25`
> **Chủ đề xuyên suốt:** *IN THE PALM OF A HAND — Từ đôi tay thủ công & cú chạm đầu tiên đến hệ thống sống thu gọn trong lòng bàn tay.*
> **Quy ước đặt tên kịch bản tiếp theo:** `docs/storyboards/showreel-2026.storyboard.md` *(không dùng `SCRIPT.md` để tránh nhầm với thư mục `scripts/`).*
> **Nguồn sự thật âm thanh (LOCKED):** `public/assets/showreel_2026/staged_clips/audio_analysis_report.json` — Track `public/audio/sfx/In the palm of a hand.mp3` (`189.6s`, `48kHz`, stereo, `192kbps`, `144.23 BPM`, `bar_duration_sec: 1.664s`).
> **Cấm sử dụng:** `src/data/audio_beat_map.json` (`1890 frames @ 30fps`) — file này thuộc bản Puffy commercial `63.0s`, **TUYỆT ĐỐI KHÔNG** dùng cho Showreel 2026 Plan A (`1787 frames @ 30fps`).
> **Ranh giới CAPITAL:** Chỉ tái sử dụng linh kiện sạch trong `CAPITAL-RESOURCES/registry/` (`3d`, `motion`, `banner-ui`, `themes`). **TUYỆT ĐỐI CẤM** lấy bất kỳ file nào từ `CAPITAL-RESOURCES/staging_inbox/conflicts/`.

---

## 0. Tóm tắt Khung xương 4 Nhịp (Plan A — Rapid: 59.568s / 1787 frames @ 30fps)

| Nhịp | Khung thời gian (`dst`) | Frame (`@30fps`) | Tên phân đoạn | Vai trò trong sợi dây "In the palm of a hand" |
| :--- | :--- | :--- | :--- | :--- |
| **Nhịp 1** | `0.000s – 13.291s` | `f0 – f399` | **The Hand & The Trigger** | Đôi tay đất sét (Aniara), bàn tay máy / prosthetic (`vid_S05c.mp4` fallback cho `model3d_roboticshandnode.mp4 [MISSING]`), cú chạm logo (MagicSwap), cú click Trigger Engine (Puffy), mở ra `artificialcraft.space`. |
| **Nhịp 2** | `13.300s – 27.500s` | `f399 – f825` | **From Canvas to Human Stories** | Tự động hóa 2D/Video (Auto-Banner, Auto-Video) → 3 sắc thái kể chuyện (Chai Meritz, Anipang 3, Crabit) → Khoảng thở tĩnh lặng đắt giá (New Normal Vegan: nước chảy vách đá & đêm trăng). |
| **Nhịp 3** | `27.500s – 43.100s` | `f825 – f1293` | **Inside the Machine** | Thang độ phức tạp 3D tăng dần: Cơ khí vi mô (gearbox, interferometer, trent 970, tokamak, holographic core) → Kỹ thuật bao bì & giải phẫu 10 lớp (Packaging Foundry, SCB-6119, Puffy Act 03) → Đô thị & bản đồ (MAP 3D, Vibepath). |
| **Nhịp 4** | `43.100s – 59.568s` | `f1293 – f1787` | **In the Palm of a Hand (Live Reality)** | Lực hút hội tụ (Puffy Magnetic Snap-Back + Aniara 2 vệt sáng S09) thu gọn toàn bộ thế giới vào `MacBookPro3DStage` + `PhoneDevice3DStage` trên `BlackRockStage` chạy trực tiếp `artificialcraft.space`. |

---

## 1. Bảng A — Chỉ mục Phôi Video & Storyboard Cũ (Video Inventory)

### A.1. Clips trong `public/assets/showreel_2026/staged_clips/` (21 khớp `manifest.json` + 6 trên ổ đĩa chưa vào manifest + 4 `[MISSING]`)

| Nhịp (1-4) | project_id / Clip | Đường dẫn thực tế (local staged_clips hoặc R2) | Thông số gốc (Resolution / FPS / Duration) | Điểm cắt đề xuất (In - Out) gắn với sợi dây 'In the palm of a hand' | Xử lý tỷ lệ khi đưa lên 16:9 |
| :---: | :--- | :--- | :--- | :--- | :--- |
| **1** | `aniara` / `transcoded_ac_remotion_aniara_loop.mp4` | `public/assets/showreel_2026/staged_clips/transcoded_ac_remotion_aniara_loop.mp4` *(R2 master: `aniara/aniara_film_90s.mp4`)* | `1280x720` / `30.0fps` / `102.47s` (`h264 yuv420p`, `31.06MB`) | `0.00–3.00s` (Grit bọ ngựa đất sét trên quả cầu) hoặc `4.00–13.30s` (S02 đôi tay nặn máy ảnh đất sét) | Native `16:9` (upscale nhẹ `1.5x` lên `1920x1080`) |
| **1** | `aniara` / `model3d_roboticshandnode.mp4` | `[MISSING]` — không tồn tại trên ổ đĩa (`manifest.json` trỏ đường dẫn cũ `creative-automation-engine/out/showreel_2026/staged_clips/`) | `1920x1080` / `30.0fps` / `3.8s` *(theo manifest cũ)* | `[MISSING]` — thay thế tạm bằng `vid_S05c.mp4` (Aniara bàn tay giả Slip) ở bảng A.2 | Native `16:9` |
| **1** | `ave` / `transcoded_ave_flow_shot03_interaction.mp4` | `[MISSING]` — không tồn tại trên ổ đĩa (`manifest.json` cũ) | `1920x1080` / `30.0fps` / `5.0s` *(theo manifest cũ)* | `[MISSING]` — cần tái tạo hoặc lấy từ R2 / `auto-video-engine` | Native `16:9` |
| **1** | `magicswap-automation-48h` / `flow_ep1_04_tap_logo.mp4` | `[MISSING]` trong `staged_clips/` *(Storyboard gốc: `docs/storyboards/magicswap-automation-48h.storyboard.md`; R2 prefix: `magicswap-48h/`)* | `1080x1920` / `30.0fps` / `23.0s` (Master `690f`) | `8.60–12.50s` (`f258–f374`): cú chạm ngón tay Avery đúng logo MagicSwap tại `f280` (`x:0.4881, y:0.4647`) → zoom xuyên `2.8x` | Bọc `PhoneDevice3DStage` (tránh kéo giãn 9:16) |
| **1** | `puffy-master-commercial` / `PuffyMasterCommercial.mp4` *(unmanifested trên disk)* | `public/assets/showreel_2026/staged_clips/PuffyMasterCommercial.mp4` *(R2: `puffy/puffy_master_commercial.mp4`)* | `1920x1080` / `30.0fps` / `63.00s` (`h264 yuv420p`, `46.6MB`) | `4.00–6.50s` (`f120–f195`): cú nhấn `TRIGGER ENGINE` (`f145` Cyan impact flash) → mở vào đồ thị pipeline | Native `16:9` |
| **1** | `artificial-craft` / `ac_landing_tour.mp4` | `public/assets/showreel_2026/staged_clips/ac_landing_tour.mp4` | `1920x1080` / `30.0fps` / `14.00s` (`h264 yuv420p`, `0.63MB`) | `0.00–3.00s`: cú mở thế giới `artificialcraft.space` ngay sau cú click Trigger Engine | Native `16:9` |
| **1** | `artificial-craft` / `ac_showcase_playground_flipbook.mp4` | `public/assets/showreel_2026/staged_clips/ac_showcase_playground_flipbook.mp4` | `1920x1080` / `30.0fps` / `11.77s` (`h264 yuv420p`, `2.23MB`) | `2.00–5.00s`: lật nhanh danh mục showcase trên `artificialcraft.space` | Native `16:9` |
| **1** | `fframes` / `ff_01_vector_hud.mp4` *(pilot)* | `public/assets/showreel_2026/fframes_clips/ff_01_vector_hud.mp4` | `1920x1080` / `30.0fps` / `3.00s` (`h264 yuv420p`, `0.59MB`) | `0.00–3.00s`: lớp vector HUD cyan `#00E5FF` phủ mở màn Nhịp 1 | Native `16:9` |
| **2** | `auto-banner-engine` / `web_auto_banner_showcase.mp4` | `public/assets/showreel_2026/staged_clips/web_auto_banner_showcase.mp4` | `1920x1080` / `30.0fps` / `9.50s` (`h264 yuv420p`, `4.26MB`) | `1.00–4.00s`: lưới banner tự động sinh hàng loạt từ 1 cấu hình | Native `16:9` |
| **2** | `auto-banner-engine` / `transcoded_abe_cosrx_hevc.mp4` | `public/assets/showreel_2026/staged_clips/transcoded_abe_cosrx_hevc.mp4` | `1080x1440` (`3:4`) / `30.0fps` / `4.97s` (`h264 yuv420p`, `1.93MB`) | `0.50–3.00s`: ví dụ banner dọc COSRX xuất từ engine | Bọc `GlassSlate` / `PhoneDevice3DStage` |
| **2** | `artificial-craft` / `transcoded_ac_avery_loop.mp4` | `public/assets/showreel_2026/staged_clips/transcoded_ac_avery_loop.mp4` | `1280x720` / `30.0fps` / `23.00s` (`h264 yuv420p`, `7.08MB`) | `1.00–4.00s`: chuyển tiếp nhân vật Avery / AI workflow | Native `16:9` |
| **2** | `chai-meritz-2611` / `Chai_Communication_Meritz_Partners_24fps.mp4` *(unmanifested)* | `public/assets/showreel_2026/staged_clips/Chai_Communication_Meritz_Partners_24fps.mp4` *(R2: `Chai%20Korea/Chai_Communication_Meritz_Partners_24fps_v2.mp4`)* | `1080x1920` / `24.0fps` / `30.00s` (`h264 yuvj420p`, `42.6MB`) | `0.00–3.00s` (Meri loan tin `"150냥"`) hoặc `5.00–8.00s` (crowd reaction + badge nảy lò xo) | Bọc `PhoneDevice3DStage` (hoặc split `1:1` + backdrop blur `30px`) |
| **2** | `wemade-anipang3` / `anipang3_water_ad_30s.mp4` *(unmanifested)* | `public/assets/showreel_2026/staged_clips/anipang3_water_ad_30s.mp4` *(R2: `wemade-anipang3/anipang3_water_ad_30s.mp4`)* | `1080x1920` / `30.0fps` / `30.00s` (`h264 yuv420p`, `23.4MB`) | `7.00–9.50s` (S02 sét đánh xoáy nước) hoặc `22.00–24.50s` (S04 dấu `FAIL` đỏ dập xuống) | Bọc `PhoneDevice3DStage` |
| **2** | `crabit-korea` / `Crabit_Korea_Commercial_1080p.mp4` *(unmanifested)* | `public/assets/showreel_2026/staged_clips/Crabit_Korea_Commercial_1080p.mp4` *(R2: `Crabit/Crabit_Korea_Commercial_1080p.mp4`)* | `1920x1080` / `24.0fps` / `37.25s` (`h264 yuvj420p`, `28.8MB`) | `17.42–20.42s` (`CrabitSmartphone3D` split-screen) hoặc `32.71–35.71s` (`CrabitDebitCard` lật 3D + mưa xu) | Native `16:9` *(transcode `24→30fps` CFR)* |
| **2** | `new-normal-vegan` / `transcoded_nnv_water_flowing_cliff.mp4` | `public/assets/showreel_2026/staged_clips/transcoded_nnv_water_flowing_cliff.mp4` | `1080x1920` / `30.0fps` / `5.00s` (`h264 yuv420p`, `7.65MB`) | `0.50–3.00s`: khoảng thở tĩnh lặng nước chảy trên vách đá đen | Bọc `GlassSlate` (đặt lệch phải/trái cạnh typography tĩnh) |
| **2** | `new-normal-vegan` / `transcoded_nnv_full_moon_night.mp4` | `public/assets/showreel_2026/staged_clips/transcoded_nnv_full_moon_night.mp4` | `1920x1080` / `30.0fps` / `10.00s` (`h264 yuv420p`, `12.58MB`) | `2.00–5.00s`: đêm trăng tĩnh lặng — cầu nối cảm xúc trước khi bước vào thế giới máy móc Nhịp 3 | Native `16:9` |
| **2** | `new-normal-vegan` / `web_new_normal_vegan.mp4` | `public/assets/showreel_2026/staged_clips/web_new_normal_vegan.mp4` | `1920x1080` / `30.0fps` / `9.47s` (`h264 yuv420p`, `4.32MB`) | `1.00–4.00s`: cuộn trang editorial `new-normal-vegan.thuyvux.site` | Native `16:9` |
| **2** | `new-normal-vegan` / `New Normal vegan.mov` *(unmanifested)* | `public/assets/showreel_2026/staged_clips/New Normal vegan.mov` | `3388x2168` (`~1.56:1`) / `r=240fps` (`avg≈52.4fps` VFR) / `113.10s` (`h264 yuv420p`, `1.09GB`) | Dự phòng raw chất lượng cao; ưu tiên dùng 3 bản đã transcode phía trên cho nhẹ | `[NEEDS_TRANSCODE_CFR_30FPS]` + crop/letterbox `16:9` |
| **3** | `model3d` / `model3d_quantum_escapement_clock.mp4` | `[MISSING]` — không tồn tại trên ổ đĩa (`manifest.json` cũ) | `1920x1080` / `30.0fps` / `3.8s` *(theo manifest cũ)* | `[MISSING]` — bỏ khỏi slot cứng hoặc dựng lại từ nguồn 3D | Native `16:9` |
| **3** | `model3d` / `model3d_kinematic_differential_gearbox.mp4` | `public/assets/showreel_2026/staged_clips/model3d_kinematic_differential_gearbox.mp4` | `1920x1080` / `30.0fps` / `3.77s` (`h264 yuv420p`, `1.01MB`) | `0.50–2.50s`: cụm vi sai cơ khí chuyển động ăn khớp (mở màn thang độ phức tạp 3D) | Native `16:9` |
| **3** | `model3d` / `model3d_optical_bench_interferometer.mp4` | `public/assets/showreel_2026/staged_clips/model3d_optical_bench_interferometer.mp4` | `1920x1080` / `30.0fps` / `3.77s` (`h264 yuv420p`, `0.71MB`) | `0.50–2.50s`: bàn quang học giao thoa kế (chính xác photon) | Native `16:9` |
| **3** | `model3d` / `model3d_rolls_royce_trent_970.mp4` | `public/assets/showreel_2026/staged_clips/model3d_rolls_royce_trent_970.mp4` | `1920x1080` / `30.0fps` / `3.80s` (`h264 yuv420p`, `0.98MB`) | `0.50–2.50s`: động cơ phản lực Trent 970 cutaway | Native `16:9` |
| **3** | `model3d` / `model3d_tokamak_reactor_core.mp4` | `public/assets/showreel_2026/staged_clips/model3d_tokamak_reactor_core.mp4` | `1920x1080` / `30.0fps` / `3.80s` (`h264 yuv420p`, `1.15MB`) | `0.50–2.50s`: lõi lò phản ứng Tokamak (cao trào năng lượng cơ khí vi mô) | Native `16:9` |
| **3** | `model3d` / `model3d_holographiccore.mp4` | `public/assets/showreel_2026/staged_clips/model3d_holographiccore.mp4` | `1920x1080` / `30.0fps` / `3.77s` (`h264 yuv420p`, `2.13MB`) | `0.50–2.50s`: lõi holographic chuyển tiếp từ cơ khí sang dữ liệu | Native `16:9` |
| **3** | `packaging-foundry` / `transcoded_ac_packaging_foundry_loop.mp4` | `public/assets/showreel_2026/staged_clips/transcoded_ac_packaging_foundry_loop.mp4` | `1920x880` (`24:11`) / `30.0fps` / `17.90s` (`h264 yuv420p`, `6.36MB`) | `2.00–5.00s`: gấp/dựng bao bì tham số 3D | Letterbox nhẹ / bọc `GlassSlate` |
| **3** | `packaging-foundry` / `transcoded_apf_scb6119_3d.mp4` | `public/assets/showreel_2026/staged_clips/transcoded_apf_scb6119_3d.mp4` | `2736x1254` (`24:11`) / `30.0fps` / `8.97s` (`h264 yuv420p`, `9.01MB`) | `1.00–4.00s`: trình diễn 3D mẫu hộp `SCB-6119` | Letterbox nhẹ / bọc `GlassSlate` |
| **3** | `puffy-master-commercial` / `PuffyMasterCommercial.mp4` (Act 03) | `public/assets/showreel_2026/staged_clips/PuffyMasterCommercial.mp4` *(R2: `puffy/behind_the_seams/weave_media/act03_clip02_hero_coils_inspection.mp4`)* | `1920x1080` / `30.0fps` / `63.00s` (`h264 yuv420p`) | `43.33–46.33s` (`f1300–f1390`): giải phẫu 10 lớp nệm Puffy Royal, macro lò xo `L7/L8` + `DigitRoll` `10x` / `99.4%` | Native `16:9` |
| **3** | `3d-data-metropolis` / `web_3d_data_metropolis.mp4` | `[MISSING]` — không tồn tại trên ổ đĩa (`manifest.json` cũ) | `1920x1080` / `30.0fps` / `9.5s` *(theo manifest cũ)* | `[MISSING]` — tạm thay bằng `MAP 3D.mov.mp4` bên dưới | Native `16:9` |
| **3** | `map-3d` / `MAP 3D.mov.mp4` *(unmanifested)* | `public/assets/showreel_2026/staged_clips/MAP 3D.mov.mp4` | `1920x1080` / `24.0fps` / `115.96s` (`h264 yuv420p`, `84.4MB`) | Đề xuất xem nhanh để lấy đoạn flyover đô thị / bản đồ 3D (`3–4s`) thay thế `web_3d_data_metropolis.mp4` | Native `16:9` *(`[NEEDS_TRANSCODE_CFR_30FPS]` + bỏ khoảng trắng tên file)* |
| **3** | `vibepath` / `transcoded_ac_vibepath_loop.mp4` | `public/assets/showreel_2026/staged_clips/transcoded_ac_vibepath_loop.mp4` | `1920x954` (`2.01:1`) / `30.0fps` / `14.03s` (`h264 yuv420p`, `6.47MB`) | `1.00–4.00s`: bản đồ đêm ẩm thực Sài Gòn (cuối thang quy mô từ vi mô → đô thị) | Letterbox nhẹ / scale `cover` `16:9` |
| **3** | `vibepath` / `transcoded_vibepath_saigon_landing.mp4` | `public/assets/showreel_2026/staged_clips/transcoded_vibepath_saigon_landing.mp4` | `2780x1382` (`2.01:1`) / `30.0fps` / `14.07s` (`h264 yuv420p`, `13.4MB`) | `2.00–5.00s`: bản gốc độ phân giải cao hơn (ưu tiên nếu crop vào giữa) | Scale `cover` `16:9` |
| **4** | `puffy-master-commercial` / `PuffyMasterCommercial.mp4` (Act 03 Snap + Act 04) | `public/assets/showreel_2026/staged_clips/PuffyMasterCommercial.mp4` *(R2: `act03_clip03_magnetic_snap_back.mp4`)* | `1920x1080` / `30.0fps` / `63.00s` (`h264 yuv420p`) | `47.00–50.00s` (Magnetic Snap-Back hút 10 lớp về 1) + `57.17–60.17s` (`MacBookPro3DStage` trên `BlackRockStage`, click CTA `f1795`) | Native `16:9` |
| **4** | `puffy` / `transcoded_puffy_cinematic_tour_360.mp4` | `public/assets/showreel_2026/staged_clips/transcoded_puffy_cinematic_tour_360.mp4` | `3376x1770` (`1.91:1`) / `30.0fps` / `7.87s` (`h264 yuv420p`, `8.59MB`) | `0.50–3.00s`: tour 360° không gian giấc mơ (tùy chọn đặt bên trong màn hình MacBook) | Nhúng `VideoTexture` trên `MacBookPro3DStage` |
| **4** | `artificial-craft` / `transcoded_ac_enter_to_dream_loop.mp4` | `public/assets/showreel_2026/staged_clips/transcoded_ac_enter_to_dream_loop.mp4` | `1920x1006` (`1.91:1`) / `30.0fps` / `15.77s` (`h264 yuv420p`, `10.59MB`) | `1.00–4.00s`: bản demo tương tác showroom 3D trên trình duyệt | Nhúng `VideoTexture` trên `MacBookPro3DStage` |
| **4** | `webapp-presentation` / `web_webapp_presentation.mp4` | `public/assets/showreel_2026/staged_clips/web_webapp_presentation.mp4` | `1920x1080` / `30.0fps` / `7.97s` (`h264 yuv420p`, `2.77MB`) | `1.00–4.00s`: cảnh trình diễn WebApp tổng hợp ở cuối Nhịp 4 | Native `16:9` / `MacBookPro3DStage` |

### A.2. Nguồn Bổ sung Bàn tay & Claymation từ `creative-automation-engine/out/aniara/exports/from_weave/` (28 file đã `ffprobe` + kiểm tra màu)

> **Ưu tiên cho Nhịp 1 ("The Hand & The Trigger")** để bù đắp `model3d_roboticshandnode.mp4 [MISSING]` và bổ sung đúng chủ đề bàn tay đất sét → bàn tay cơ khí.
> Toàn bộ 28 clip đều là `h264 yuv420p @ 24fps` → cần `[NEEDS_TRANSCODE_CFR_30FPS]` khi nạp Remotion 30fps.
> Đo màu bằng `ffmpeg signalstats (SATAVG)` tại frame giữa clip: **`B&W/Grayscale`** (`SATAVG < 2.0`), **`Color`** (`SATAVG ≥ 2.0` — cần áp filter đồng nhất `grayscale(1.0) contrast(1.04)` nếu muốn giữ chất đen trắng).

| Ưu tiên | Tên file (đường dẫn gốc: `/Users/macbookpro/PROJECTS/creative-automation-engine/out/aniara/exports/from_weave/...`) | Codec / Độ phân giải / FPS / Thời lượng | Màu sắc (`SATAVG`) | Vai trò / Phân cảnh Aniara & Điểm cắt đề xuất |
| :---: | :--- | :--- | :--- | :--- |
| **HERO Nhịp 1** | `v3_S02b_2026-12-13_01-37-24.mp4` (`6.01MB`) | `h264 yuv420p` / `1926x1074` / `24fps` / `5.042s` | **B&W/Grayscale** | **Đôi tay đất sét nặn máy ảnh cổ điển (`S02b`)** — cảnh mở màn lõi cho sợi dây *In the palm of a hand*. Cắt `0.50–3.00s`. |
| **HERO Nhịp 1** | `v3_S03 Export_2026-12-13_02-37-15.mp4` (`3.37MB`) | `h264 yuv420p` / `1280x720` / `24fps` / `5.042s` | **B&W/Grayscale** | **Argil ngắm & bấm màn trập máy ảnh (`S03a`)** — cú *Trigger* thủ công đầu tiên. Cắt `1.00–3.50s`. |
| **HERO Nhịp 1** | `v3_S03b Export_2026-12-13_03-08-44.mp4` (`15.59MB`) | `h264 yuv420p` / `1920x1080` / `24fps` / `5.083s` | **B&W/Grayscale** | **Live-View POV soi bọ ngựa (`S03b` nét cao)** — ghép chung `camera_live_view_hud.svg`. |
| **HERO Nhịp 1** | `vid_S05c.mp4` (`2.60MB`) | `h264 yuv420p` / `1280x720` / `24fps` / `5.042s` | **B&W/Grayscale** | **Bàn tay giả cơ khí Slip (`S05c`)** — **fallback trực tiếp** thay thế `model3d_roboticshandnode.mp4 [MISSING]`. |
| **Cao (Nhịp 1)** | `vid_S05b1.mp4` (`2.65MB`) | `h264 yuv420p` / `1280x720` / `24fps` / `5.042s` | **B&W/Grayscale** | **Thợ máy một tay Shale đúc bàn tay (`S05b1`)** — ưu tiên dùng bản `1280x720` này thay vì `S05b1_A/B/C.mp4` (`640x360`). |
| **Cao (Nhịp 1)** | `vid_S05b2.mp4` (`2.50MB`) | `h264 yuv420p` / `1280x720` / `24fps` / `5.042s` | **B&W/Grayscale** | **Hoàn thiện bàn tay cơ khí (`S05b2`)** — nối mạch trực tiếp sang `vid_S05c.mp4`. |
| **HERO Nhịp 4** | `S09 V2V Export.mp4` (`3.97MB`) | `h264 yuv420p` / `1920x1080` / `24fps` / `5.042s` | **B&W/Grayscale** | **2 vệt sáng hội tụ (`S09`)** — **BẮT BUỘC trim frozen tail tại `4.75s`** theo storyboard Aniara. |
| Phụ trợ | `S01 Export_2026-12-13_01-10-33.mp4` (`2.53MB`) | `h264 yuv420p` / `1924x1076` / `24fps` / `5.083s` | **B&W/Grayscale** | `S01` Bọ ngựa Grit trên quả cầu đất sét. |
| Phụ trợ | `S02a Export_2026-12-13_01-12-11.mp4` (`8.45MB`) | `h264 yuv420p` / `1920x1080` / `24fps` / `5.083s` | **B&W/Grayscale** | `S02a` Bọ ngựa & lá nhà kính. |
| Phụ trợ | `vid_S02_swing.mp4` (`5.39MB`) | `h264 yuv420p` / `1926x1074` / `24fps` / `5.042s` | **B&W/Grayscale** | `S02` biến thể góc máy swing. |
| Phụ trợ | `v3_vid_S03b_grit_2026-12-13_03-09-10.mp4` (`1.75MB`) | `h264 yuv420p` / `1280x720` / `24fps` / `5.042s` | **Color (`SATAVG=2.2`)** | `S03b` Grit — *có ám màu nhẹ, áp `grayscale(1.0) contrast(1.04)` nếu ghép B&W.* |
| Phụ trợ | `Part 2 (S05-S09)_S05a Cera Export_2026-12-13_04-35-54.mp4` (`2.31MB`) | `h264 yuv420p` / `1920x1080` / `24fps` / `5.083s` | **Color (`SATAVG=2.7`)** | `S05a` Cera Android — *có ám màu nhẹ, áp `grayscale(1.0) contrast(1.04)` nếu ghép B&W.* |
| Phụ trợ | `vid_S05a_wire.mp4` (`2.34MB`) | `h264 yuv420p` / `1280x720` / `24fps` / `5.042s` | **B&W/Grayscale** | `S05a` Bầy nhện cơ khí Wire. |
| Phụ trợ (low-res) | `S05b1_A.mp4`, `S05b1_B.mp4`, `S05b1_C.mp4` (`1.60 / 1.87 / 2.11MB`) | `h264 yuv420p` / `640x360` / `24fps` / `10.000s` | **B&W/Grayscale** | Bản nháp phân giải thấp (`360p`) của `S05b1` — không dùng làm hero. |
| Phụ trợ | ` v3_S04a2 Export_2026-12-13_04-26-00.mp4` (`3.66MB`, *lưu ý dấu cách đầu tên file*) | `h264 yuv420p` / `1280x720` / `24fps` / `5.042s` | **B&W/Grayscale** | `S04a2` Loam & hạt bồ công anh. |
| Phụ trợ | `v3_S04a Seed Export_2026-12-13_04-56-43.mp4` (`2.54MB`) / `vid_S04a_seed.mp4` (`2.54MB`) | `h264 yuv420p` / `1280x720` / `24fps` / `5.042s` | **B&W/Grayscale** | `S04a` Hạt giống rơi. |
| Phụ trợ | `v3_S04a1 Export_2026-12-13_04-56-13.mp4` (`3.81MB`) | `h264 yuv420p` / `1280x720` / `24fps` / `5.042s` | **B&W/Grayscale** | `S04a1` Loam mở cửa. |
| Phụ trợ | `v3_S04b1 Export_2026-12-13_04-25-43.mp4` (`2.35MB`) / `vid_S04b2.mp4` (`1.98MB`) | `h264 yuv420p` / `1280x720` / `24fps` / `5.042s` | **B&W/Grayscale** | `S04b` Macro drift cánh cổng. |
| Phụ trợ | `vid_S04c.mp4` (`9.10MB`) | `h264 yuv420p` / `1920x1080` / `24fps` / `5.083s` | **B&W/Grayscale** | `S04c` Thoát qua khung cửa (1080p). |
| Phụ trợ | `S06a Intro.mp4` (`4.13MB`) | `h264 yuv420p` / `1920x1080` / `24fps` / `5.042s` | **B&W/Grayscale** | `S06a` Basalt chơi piano. |
| Phụ trợ | `vid_S06a.mp4` (`4.72MB`) / `vid_S06b.mp4` (`5.52MB`) | `h264 yuv420p` / `1280x716` / `24fps` / `5.042s` | **B&W/Grayscale** | `S06a/b` Đại sảnh & vỡ ly. |
| Phụ trợ | `S07 V2V.mp4` (`10.33MB`) | `h264 yuv420p` / `1920x1080` / `24fps` / `5.042s` | **B&W/Grayscale** | `S07` Pullback vòm Aniara (`0 frozen frames`). |
| Phụ trợ | `S08a I2V Export.mp4` (`3.79MB`) | `h264 yuv420p` / `1280x720` / `24fps` / `5.042s` | **B&W/Grayscale** | `S08a` Quỹ đạo barycenter (`0 frozen frames`). |

### A.3. Danh sách 7 Storyboard Cũ đã đọc đối chiếu
1. `docs/storyboards/aniara.storyboard.md` (`1920x1080`, `24fps`, `2459f` / `102.45s`)
2. `docs/storyboards/chai-meritz-2611.storyboard.md` (`1080x1920` / `1080x1080`, `24fps`, `720f` / `30.0s`)
3. `docs/storyboards/crabit-korea.storyboard.md` (`1920x1080`, `24fps`, `894f` / `37.25s`)
4. `docs/storyboards/magicswap-automation-48h.storyboard.md` (`1080x1920` / `4:5` / `1:1`, `30fps`, `690f` / `23.0s`)
5. `docs/storyboards/puffy-master-commercial.storyboard.md` (`1920x1080`, `30fps`, `1890f` / `63.0s`)
6. `docs/storyboards/puffy.storyboard.md` (`1920x1080`, `30fps`, `1890f` / `63.0s`)
7. `docs/storyboards/wemade-anipang3.storyboard.md` (`1080x1920`, `30fps`, `900f` / `30.0s`)

---

## 2. Bảng B — Chỉ mục Mảng Web, UI & Linh kiện CAPITAL (Web & UI Inventory)

> **Kiểm soát ranh giới CAPITAL:** Mọi đường dẫn bên dưới được xác minh từ `CAPITAL-RESOURCES/TREE.txt` thuộc nhánh sạch `CAPITAL-RESOURCES/registry/`. **Không có** bất kỳ file nào từ `CAPITAL-RESOURCES/staging_inbox/conflicts/` (đã loại trừ các bản trùng tên như `AnomalousNoiseField`, `CyberpunkMatrixBg`, `DataVectorArcsModule`, `HolographicBlueprintBg`, `HyperdriveGridBg`, `InvertedSubStructureModule`, `IsometricGridBg`, `MarqueeTicker`, `MasterCompositeScene`, `ParticleTunnelBg`, `proceduralTextures`, `PropPhoneScreenUI`, `QuantumWaveformBg`, `Seq2_ClassroomHandover`, `Seq6_FintechCelebration`, `StudyGearConvergenceScene`, `SwissGridHUD`, `VolumetricFogHUD`, `constants`).

| Trang web / Hệ thống | Clip quay sẵn (trong `staged_clips`) | Cụm UI / HUD cần bóc tách mới | Engine thi công | Linh kiện tái sử dụng sạch từ `CAPITAL-RESOURCES/registry/` |
| :--- | :--- | :--- | :--- | :--- |
| **`https://artificialcraft.space/`** | `ac_landing_tour.mp4` (`1920x1080`, `30fps`, `14.0s`), `ac_showcase_playground_flipbook.mp4` (`1920x1080`, `30fps`, `11.77s`) | Thanh URL Safari Chrome, thẻ Hero showcase grid, hover card chuyển cảnh mượt, Outro brand lockdown | **Remotion** (3D Stage) + **HyperFrames** (editorial UI) | `registry/3d/general/BlackRockStage.tsx`, `registry/3d/general/MacBookPro3DStage.tsx`, `registry/3d/general/PhoneDevice3DStage.tsx`, `registry/3d/general/StudioLightingRig.tsx`, `registry/motion/general/ArtificialCraftScene.tsx`, `registry/motion/general/ShowcaseProjectCard.tsx`, `registry/motion/general/ProjectHoverDropdown.tsx`, `registry/motion/general/ObsidianHairlineList.tsx` |
| **`https://auto-video-engine.artificialcraft.space/`** | `[NEEDS_CAPTURE]` — `transcoded_ave_flow_shot03_interaction.mp4` đang `[MISSING]` | Sơ đồ Node Pipeline (`200 OK` / `ANOMALY`), bộ đếm frame/FPS, overlay telemetry timeline | **fframes** (vector HUD) + **HyperFrames** (node cards) | `registry/motion/general/NleProcessSimulator.tsx`, `registry/motion/general/BroadcastTimecodeHud.tsx`, `registry/motion/general/WorkflowSvgCanvas.tsx`, `registry/motion/general/AgentWorkbenchTopology.tsx`, `registry/motion/general/AutomationCockpit.tsx`, `registry/motion/general/MetricBadge.tsx`, `registry/motion/DigitRoll.tsx` |
| **`https://new-normal-vegan.thuyvux.site/`** | `web_new_normal_vegan.mp4` (`1920x1080`, `30fps`, `9.47s`), `transcoded_nnv_full_moon_night.mp4` (`1920x1080`, `30fps`, `10.0s`), `transcoded_nnv_water_flowing_cliff.mp4` (`1080x1920`, `30fps`, `5.0s`) | Editorial typography tĩnh lặng, thanh quote tối giản kiểu tạp chí (không giật beat) | **HyperFrames** (editorial overlay) + **Remotion** (compositing) | `registry/3d/general/VeganGlassLogo3D.tsx`, `registry/3d/general/ObsidianIkebanaBranch.tsx`, `registry/3d/general/FrostedGlassMaterial.tsx`, `registry/motion/general/EditorialMixText.tsx`, `registry/motion/TextAsMask.tsx`, `registry/motion/DustField.tsx` |
| **`https://auto-banner-engine.artificialcraft.space/`** | `web_auto_banner_showcase.mp4` (`1920x1080`, `30fps`, `9.5s`), `transcoded_abe_cosrx_hevc.mp4` (`1080x1440`, `30fps`, `4.97s`) | Khung sinh đa kích thước banner (`16:9` / `9:16` / `1:1`), badge trạng thái batch export | **HyperFrames** (UI grid) + **Remotion** | `registry/banner-ui/banner-keepsake-suite/` (`index.js`, `style.css`, `schema.json`, `locales.json`, `contract-sample.json`), `registry/motion/general/BentoGrid.tsx`, `registry/motion/general/BatchProductionModal.tsx`, `registry/motion/PopupAlertCard.tsx` |
| **Hệ thống Bàn tay & Trigger (Nhịp 1)** | `ff_01_vector_hud.mp4` (`1920x1080`, `30fps`, `3.0s`) + Aniara `from_weave/` | Con trỏ kích nổ, vòng sóng xung kích chạm logo, Live-View HUD máy ảnh đất sét | **fframes** (cyan `#00E5FF` vector) + **Remotion** (3D) | `registry/3d/general/OrganicClayHandRig.tsx`, `registry/3d/general/ArticulatedRobotHandRig.tsx`, `registry/3d/general/DigitalTriggerGun3D.tsx`, `registry/3d/general/ClayAniaraCosmos.tsx`, `registry/3d/general/VintageClayCamera.tsx`, `registry/motion/TouchRippleButton.tsx`, `registry/motion/ShutterFlash.tsx`, `registry/motion/ScanlineWipe.tsx` |
| **Hệ thống Lớp Theme & Chuyển cảnh Chung** | *(Áp xuyên suốt 4 Nhịp)* | Bảng màu chuẩn, preset spring/easing, safe zone checker, hiệu ứng chuyển cảnh match-cut | **Remotion** + **fframes** | `registry/themes/general/colors.ts`, `registry/themes/general/motion.ts`, `registry/motion/general/safeZones.ts`, `registry/motion/BlurZoomTransition.tsx`, `registry/motion/LumaBurnTransition.tsx`, `registry/motion/SpotlightSweep.tsx`, `registry/motion/ScrambleTextMatrix.tsx`, `registry/motion/HandheldShake.tsx`, `registry/3d/general/DigitalMagnifier3D.tsx`, `registry/3d/general/FrostedMetricCapsule.tsx` |

---

## 3. Bảng C — Bản đồ Khớp Nhạc Plan A (1787 Frames @ 30fps)

> **LOCKED SSOT:** `public/assets/showreel_2026/staged_clips/audio_analysis_report.json` (`In the palm of a hand.mp3`, `144.23 BPM`, `bar = 1.664s`, crossfade `40ms equal_power`, fade-out bắt đầu tại `56.768s` / `f1703`, kéo dài `2.8s exponential`).
> **Cấm tuyệt đối:** Không tham chiếu `src/data/audio_beat_map.json` (`1890f` của Puffy `63s`).

### C.1. Ánh xạ 3 Đoạn Cắt Khóa Nhịp (Plan A) vào 4 Nhịp Câu chuyện

| Đoạn cắt Audio Plan A | Nguồn `In the palm of a hand.mp3` (`src`) | Đích Showreel 2026 (`dst`) | Số Bar / Beat / Downbeat | Mean RMS | Ánh xạ vào 4 Nhịp Câu chuyện |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Seg 1 — `hook_and_intro_build`** | `0.000s – 13.291s` (`f0 – f399`) | `0.000s – 13.291s` (`f0 – f399`) | `8 bars` / `33 beats` / `9 downbeats` | `-26.74 dB` | **Nhịp 1: The Hand & The Trigger** (`f0–f399`). Crossfade out `40ms`. |
| **Seg 2 — `rapid_cut_project_montage_climax`** | `56.405s – 86.208s` (`f1692 – f2586`) | `13.251s – 43.053s` (`f398 – f1292`) | `18 bars` / `73 beats` / `19 downbeats` | `-16.20 dB` | **Nhịp 2: From Canvas to Human Stories** (`f399–f825`) + **Nhịp 3: Inside the Machine** (`f825–f1293`). Crossfade out `40ms`. |
| **Seg 3 — `resolution_and_outro`** | `170.624s – 187.179s` (`f5119 – f5615`) | `43.013s – 59.568s` (`f1290 – f1787`) | `10 bars` / `41 beats` / `11 downbeats` | `-14.91 dB` | **Nhịp 4: In the Palm of a Hand (Live Reality)** (`f1293–f1787`). Fade-out exponential từ `56.768s` (`f1703`). |

### C.2. Mốc Downbeat & Top Transient Hits (Match-Cut Anchors theo `dst` @ 30fps)

| Phân đoạn | Loại mốc | `src` (`s` / `f30`) | `dst` (`s` / `f30`) | Strength / Band | Gợi ý Match-Cut / Hành động thị giác |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Seg 1 (Nhịp 1)** | Downbeat đầu | `0.085s` / `f3` | `0.085s` / `f3` | Downbeat bar 1 | Bắt đầu `ff_01_vector_hud.mp4` + đôi tay nặn máy ảnh đất sét (`v3_S02b`) |
| **Seg 1 (Nhịp 1)** | Downbeat | `1.749s` / `f52` | `1.749s` / `f52` | Downbeat bar 2 | Chuyển sang Argil ngắm máy (`v3_S03`) |
| **Seg 1 (Nhịp 1)** | Downbeat | `3.424s` / `f103` | `3.424s` / `f103` | Downbeat bar 3 | Match-cut sang bàn tay cơ khí Slip (`vid_S05c.mp4`) |
| **Seg 1 (Nhịp 1)** | Downbeat | `5.056s` / `f152` | `5.056s` / `f152` | Downbeat bar 4 | Ngón tay chạm logo MagicSwap / cú bấm `TRIGGER ENGINE` (`Puffy`) |
| **Seg 1 (Nhịp 1)** | Downbeat cuối | `8.34–13.29s` | `f250, f300, f349, f399` | Downbeat bars 6–9 | Mở ra `artificialcraft.space` (`ac_landing_tour.mp4`) và dọn vào Seg 2 tại `f398/f399` |
| **Seg 2 (Nhịp 2)** | **Transient Hit** | `57.451s` / `f1724` | `14.297s` / `f429` | `0.761` / `bass_body` | Bật Auto-Banner Engine (`web_auto_banner_showcase.mp4`) |
| **Seg 2 (Nhịp 2)** | **Transient Hit** | `59.723s` / `f1792` | `16.569s` / `f497` | `0.764` / `bass_body` | Cut sang Chai Meritz (`Chai_Communication_Meritz_Partners_24fps.mp4`) |
| **Seg 2 (Nhịp 2)** | **Transient Hit** | `60.139s` / `f1804` | `16.985s` / `f510` | `0.867` / `bass_body` | Pop badge `"150냥"` / micro-cut |
| **Seg 2 (Nhịp 2)** | **Transient Hit** | `60.757s` / `f1823` | `17.603s` / `f528` | **`0.915` / `bass_body`** | Đỉnh beat mạnh nhất Seg 2 — cut vào Anipang 3 (`S02` sét đánh / `S04` FAIL slam) |
| **Seg 2 (Nhịp 2)** | **Transient Hit** | `61.376s` / `f1841` | `18.222s` / `f547` | `0.847` / `bass_body` | Cut sang Crabit (`CrabitSmartphone3D` / `CrabitDebitCard` lật 3D) |
| **Seg 2 (Nhịp 2)** | **Transient Hit** | `69.653s` / `f2090` | `26.499s` / `f795` | **`0.879` / `bass_body`** | Hạ nhịp mở khoảng thở tĩnh lặng **New Normal Vegan** (vách đá nước chảy → đêm trăng) |
| **Seg 2 (Nhịp 3)** | **Transient Hit** | `74.624s` / `f2239` | `31.470s` / `f944` | `0.771` / `bass_body` | Đẩy thang 3D: Gearbox → Interferometer → Trent 970 → Tokamak |
| **Seg 2 (Nhịp 3)** | Downbeats cuối | `81.2–86.2s` | `f1143, f1192, f1242, f1292` | Downbeats | Packaging Foundry → Puffy Act 03 (`L7/L8` coils) → `MAP 3D` / Vibepath |
| **Seg 3 (Nhịp 4)** | Downbeats đầu | `170.6–175.6s` | `f1290, f1340, f1390, f1440` | Downbeats | Lực hút hội tụ: Puffy Magnetic Snap-Back + Aniara S09 (2 vệt sáng) |
| **Seg 3 (Nhịp 4)** | **Transient Hit** | `176.416s` / `f5292` | `48.805s` / `f1464` | `0.790` / `vocal_midrange` | Lộ diện `MacBookPro3DStage` + `PhoneDevice3DStage` trên `BlackRockStage` |
| **Seg 3 (Nhịp 4)** | **Transient Hit** | `178.080s` / `f5342` | `50.469s` / `f1514` | `0.797` / `vocal_midrange` | Dolly-in vào màn hình chạy trực tiếp `artificialcraft.space` |
| **Seg 3 (Nhịp 4)** | **Transient Hit** | `179.733s` / `f5392` | `52.122s` / `f1564` | `0.826` / `vocal_midrange` | Hiện pill/headline live WebGL showroom |
| **Seg 3 (Nhịp 4)** | **Transient Hit** | `181.387s` / `f5442` | `53.776s` / `f1613` | **`0.922` / `sub_bass`** | **Đỉnh sub-bass mạnh nhất Outro** — click CTA button / pulse viền Neon |
| **Seg 3 (Nhịp 4)** | **Transient Hit** | `183.040s` / `f5491` | `55.429s` / `f1663` | `0.868` / `vocal_midrange` | Khóa bố cục logo & domain cuối |
| **Seg 3 (Nhịp 4)** | **Transient Hit** | `184.693s` / `f5541` | `57.082s` / `f1712` | `0.788` / `vocal_midrange` | Đang trong vùng fade-out âm thanh (`56.768s` / `f1703` → `59.568s` / `f1787`) |

---

## 4. Bảng D — Danh sách Khoảng trống & Task Thi công Tiếp theo (Action Gap Checklist)

### (a) Khoảng trống Phôi Video, Playwright Capture & Transcode CFR 30fps
- [ ] **`[MISSING]` 4 clip cũ trong `manifest.json`:** `model3d_quantum_escapement_clock.mp4`, `model3d_roboticshandnode.mp4`, `transcoded_ave_flow_shot03_interaction.mp4`, `web_3d_data_metropolis.mp4` — giữ trạng thái `[MISSING]`, sử dụng fallback `vid_S05c.mp4` (Aniara) và `MAP 3D.mov.mp4` hoặc capture/render mới.
- [ ] **`[NEEDS_CAPTURE]` Playwright H.264 CFR 30fps:**
  - `https://auto-video-engine.artificialcraft.space/` (chưa có bất kỳ bản quay nào trong `staged_clips/`).
  - Kiểm tra bổ sung góc quay scroll/hover chi tiết cho `https://artificialcraft.space/` để nhúng sắc nét vào `MacBookPro3DStage` ở Nhịp 4.
- [ ] **`[NEEDS_TRANSCODE_CFR_30FPS]` Chuẩn hóa H.264 `yuv420p` `30fps` `-g 15 -keyint_min 15 +faststart` trước khi nạp Remotion:**
  - `Chai_Communication_Meritz_Partners_24fps.mp4` (`24fps`, `yuvj420p` → chuyển về `30fps`, `yuv420p`).
  - `Crabit_Korea_Commercial_1080p.mp4` (`24fps`, `yuvj420p` → chuyển về `30fps`, `yuv420p`).
  - `MAP 3D.mov.mp4` (`24fps`, **tên file có khoảng trắng & `.mov.mp4`** → đổi tên sạch `map_3d_flyover_30fps.mp4`).
  - `New Normal vegan.mov` (`r=240fps / avg≈52.4fps` VFR, **`.mov` & tên file có khoảng trắng**, `1.09GB` → chỉ trim đoạn cần dùng nếu không đủ 3 clip `nnv` có sẵn).
  - Các clip chọn dùng từ `creative-automation-engine/out/aniara/exports/from_weave/` (`v3_S02b`, `v3_S03`, `v3_S03b`, `vid_S05b1`, `vid_S05b2`, `vid_S05c`, `S09 V2V Export.mp4`) — toàn bộ đang ở **`24fps`**, cần transcode CFR `30fps` và lưu bản sạch vào `public/assets/showreel_2026/staged_clips/` trước khi render.
  - Lưu ý 2 clip `from_weave/` bị ám màu nhẹ (`v3_vid_S03b_grit_2026-12-13_03-09-10.mp4` `SATAVG=2.2`, `Part 2 (S05-S09)_S05a Cera Export_2026-12-13_04-35-54.mp4` `SATAVG=2.7`) — áp `grayscale(1.0) contrast(1.04)` khi ghép B&W Nhịp 1.

### (b) Các Scene Vector / HUD cần dựng thêm bằng `fframes`
- [ ] Mở rộng từ pilot `ff_01_vector_hud.mp4` (`1920x1080`, `30fps`, `3.0s`, `#00E5FF`):
  - **Nhịp 1:** HUD ống ngắm camera (`camera_live_view_hud.svg` vector hóa chuyển động tại mốc bấm màn trập) + đường tia chạm logo & vòng xung kích hairline.
  - **Nhịp 3:** Telemetry ruler / label tối giản (`L1–L10`, `GEARBOX`, `TRENT 970`, `TOKAMAK`, `SCB-6119`, `VIBEPATH`) chạy đồng bộ theo Transient Hits (`f944–f1292`).
  - **Nhịp 4:** Crosshair / wireframe hội tụ lực hút về khung `MacBookPro3DStage` & `PhoneDevice3DStage`.

### (c) Các Lớp UI / Editorial cần bóc sang `HyperFrames`
- [ ] **Nhịp 1:** Title card mở đầu *"IN THE PALM OF A HAND"* (typographic slam nhẹ, đồng bộ `f0–f52`).
- [ ] **Nhịp 2:** Thẻ node `200 OK` / `ANOMALY` gọn nhẹ cho Auto-Banner & Auto-Video; quote editorial tối giản cho khoảng thở **New Normal Vegan** (không giật beat).
- [ ] **Nhịp 4:** Thanh URL Safari Chrome (`artificialcraft.space`), badge `[ LIVE WEBGL SHOWROOM ]`, nút CTA cuối và credit line.

### (d) Cảnh báo Kỹ thuật bắt buộc kế thừa từ 7 Storyboard cũ
- [ ] **Cấm `rotateXDeg = 0°`** trên các phần tử 3D (nguồn: `crabit-korea` / `DO & DO NOT WITH 3D.md`) — tránh sập chiều sâu phối cảnh.
- [ ] **Cắt bỏ frozen tail trên clip AI V2V:** Bắt buộc trim `S09 V2V Export.mp4` tại **`4.75s`** (nguồn: `aniara.storyboard.md`).
- [ ] **Khóa `GLOBAL_BEAT_CUTOFF_FRAME = 750` (hoặc tương đương ở đoạn đọc chữ):** Không để global bounce/pulse làm rung chữ trong khoảng thở tĩnh lặng **New Normal Vegan** và màn khóa CTA cuối (nguồn: `puffy-master-commercial.storyboard.md`).
- [ ] **Zero Audio Leakage:** Khóa cứng `muted volume={0}` trên toàn bộ `<Video>` / `<OffthreadVideo>` AI plate; chỉ dùng âm thanh từ master track `In the palm of a hand.mp3` + SFX chủ đích (nguồn: `chai-meritz-2611` & `magicswap-automation-48h`).
- [ ] **Tất định tuyệt đối (Deterministic Render):** Cấm `Math.random()`, `Date.now()`, `setTimeout()` và CSS transitions trong render loop; thay bằng hàm hash `seeded()` và `interpolate()`/`spring()` bị clamp (nguồn: `magicswap-automation-48h`, `puffy`).
- [ ] **Cô lập phép lật gương (`scaleX(-1)`):** Chỉ lật riêng lớp video plate, không lật lớp chữ/HUD đi kèm (nguồn: `wemade-anipang3`).
- [ ] **Hàng rào đồng bộ `VideoTexture` & giới hạn Blur:** Dùng `delayRender()`/`continueRender()` khi nạp `<video>` vào `MacBookPro3DStage`, giữ CSS `blur() < 10px`, và dùng `spring({ damping: 26 })` cho cú orbit lớn (nguồn: `puffy-master-commercial`, `puffy`).
- [ ] **Cấm `--` trong comment SVG XML** để tránh crash `resvg-js` (nguồn: `crabit-korea`).
- [ ] **Kiểm định Safe Zone đa tỷ lệ (`safeZones.ts`):** Mọi badge/CTA trên `9:16` hoặc khi bọc trong `PhoneDevice3DStage` phải chạy kiểm tra không che mặt/không cắt mép.


---

## 5. Bổ sung Phôi Mới Khảo Sát & Đồng bộ Track A / Track B (`2026-12-25`)

> **Liên kết kịch bản chính:** [`docs/storyboards/showreel-2026.storyboard.md`](storyboards/showreel-2026.storyboard.md) (`1787 frames @ 30fps`, `1920x1080`, `DRAFT_READY_FOR_REVIEW`).

### 5.1. New Normal Vegan Showcase Assets (`public/assets/showreel_2026/new-normal-vegan/` — đã chạy `ffprobe`)

| Nhóm / File | Codec / Res / PixFmt / FPS / Frames | Dung lượng | Cờ kỹ thuật & Chọn dùng |
| --- | --- | --- | --- |
| `MASTER_CLEAN_1080p60.mp4` | `h264/High`, `1920x1080`, `yuv420p`, `60/1`, `2220f` (`37.0s`) | `32.49MB` | `[NEEDS_30FPS_CFR_TRANSCODE]` — tham chiếu |
| `MASTER_SHOWCASE_1080p60.mp4` | `h264/High`, `1920x1080`, `yuv420p`, `60/1`, `2790f` (`46.5s`) | `35.77MB` | `[NEEDS_30FPS_CFR_TRANSCODE]` — tham chiếu |
| `pass_a_editorial/01_intro_spring.mp4` | `h264/High`, `1920x1080`, `yuv420p`, `60/1`, `660f` (`11.0s`) | `9.9MB` | `[NEEDS_30FPS_CFR_TRANSCODE]` |
| `pass_a_editorial/02_summer.mp4` | `h264/High`, `1920x1080`, `yuv420p`, `60/1`, `570f` (`9.5s`) | `9.56MB` | `[NEEDS_30FPS_CFR_TRANSCODE]` |
| `pass_a_editorial/03_autumn.mp4` | `h264/High`, `1920x1080`, `yuv420p`, `60/1`, `390f` (`6.5s`) | `6.38MB` | `[NEEDS_30FPS_CFR_TRANSCODE]` |
| `pass_a_editorial/04_winter.mp4` | `h264/High`, `1920x1080`, `yuv420p`, `60/1`, `600f` (`10.0s`) | `5.76MB` | `[NEEDS_30FPS_CFR_TRANSCODE]` |
| `pass_a_editorial/05_ui_corridor_blog.mp4` | `h264/High`, `1920x1080`, `yuv420p`, `60/1`, `570f` (`9.5s`) | `4.17MB` | `[NEEDS_30FPS_CFR_TRANSCODE]` |
| **`pass_b_clean/01_intro_spring.mp4`** | `h264/High`, `1920x1080`, `yuv420p`, `60/1`, `660f` (`11.0s`) | `9.22MB` | **`[SELECTED Shot 2.7]`** `[NEEDS_30FPS_CFR_TRANSCODE]` |
| **`pass_b_clean/02_summer.mp4`** | `h264/High`, `1920x1080`, `yuv420p`, `60/1`, `570f` (`9.5s`) | `10.19MB` | **`[SELECTED Shot 2.8]`** `[NEEDS_30FPS_CFR_TRANSCODE]` |
| **`pass_b_clean/03_autumn.mp4`** | `h264/High`, `1920x1080`, `yuv420p`, `60/1`, `390f` (`6.5s`) | `7.09MB` | *(Tùy chọn Shot 2.9)* `[NEEDS_30FPS_CFR_TRANSCODE]` |
| `pass_b_clean/04_winter.mp4` | `h264/High`, `1920x1080`, `yuv420p`, `60/1`, `600f` (`10.0s`) | `5.99MB` | `[NEEDS_30FPS_CFR_TRANSCODE]` |
| **`isolated/spring_loop_360_dark_30fps.mp4`** | `h264/High`, `960x1708`, `yuv420p`, `30/1`, `159f` (`5.3s`) | `8.93MB` | **`[SELECTED Shot 2.7]`** Ready CFR `30fps` |
| `isolated/*_dark_30fps.mp4` (7 file còn lại) | `h264/High`, `960x1708`, `yuv420p`, `30/1`, `63f–88f` | `1.26–2.64MB` | Ready CFR `30fps` (`spring_food_dropping`, `spring_motion_end`, `summer_ingredients_dropping`, `summer_vegan_bowl_turntable`, `winter_cooking_pot_turntable`, `winter_ingredients_dropping_wine`, `winter_wine_pouring_pot`) |
| `isolated/*_alpha_30fps.mov` (8 file) | `prores/4444`, `960x1708`, `yuva444p12le`, `30/1`, `63f–159f` | `33.77–149.27MB` | `[PRO_RES_ALPHA_MOV]` — dự phòng cutout alpha; kiểm thử decode Chromium/VP9 nếu nhúng trực tiếp |

### 5.2. Track A & Track B Outputs Đã Verify (Khớp `STATE.json`)

- **Track B (`public/assets/showreel_2026/fframes_clips/`, `1920x1080`, `h264/High`, `yuv420p`, `30/1 fps`):**
  - `ff_01_vector_hud.mp4` (`90f` / `3.0s`, `0.59MB`) — commit `57ff7b9`
  - `ff_02_shutter_liveview.mp4` (`120f` / `4.0s`, `0.77MB`, trigger @ `1.50s` = `f45`) — commit `2e1e0e0`
  - `ff_03_machine_telemetry.mp4` (`180f` / `6.0s`, `1.78MB`, 7 mốc `GEARBOX` → `VIBEPATH`) — commit `2e1e0e0`
  - `ff_04_convergence_wireframe.mp4` (`90f` / `3.0s`, `0.92MB`, lock @ `2.15s` = `f65`) — commit `2e1e0e0`
- **Track A UI Dissection Layers (`src/scenes/showreel_2026/ui_layers/`, đã đăng ký trong `src/Root.tsx`, `1920x1080 @ 30fps`):**
  - `AveUiDissectionLayer.tsx` (`180f` / `6.0s`): Shot 1 Isometric 5-Track NLE (`f0–f90`) + Shot 2 5-Node Bezier DAG (`f90–f180`).
  - `AbeBannerDissectionLayer.tsx` (`150f` / `5.0s`): 3D Keepsake Folder Lid (`f8–f65`) + Multi-ratio cards + 180° Y-flip (`f78–f135`).
  - `NnvEditorialBreathLayer.tsx` (`150f` / `5.0s`): Static editorial spread + `VeganGlassLogo3D` + `GlassSlate` (zero beat shake).
- **Track A Normalized `30fps CFR` Clips (`public/assets/showreel_2026/staged_clips/`):** `aniara_v3_s02b_30fps.mp4`, `aniara_v3_s03_30fps.mp4`, `aniara_v3_s03b_30fps.mp4`, `aniara_vid_s05b1_30fps.mp4`, `aniara_vid_s05b2_30fps.mp4`, `aniara_vid_s05c_30fps.mp4`, `aniara_s09_v2v_trimmed_30fps.mp4` (`142f` / `4.733s`), `chai_meritz_partners_30fps.mp4`, `crabit_korea_commercial_30fps.mp4`, `map_3d_flyover_30fps.mp4`, `web_auto_video_engine_tour_30fps.mp4`.

### 5.3. Ghi chú `Showcase3DReel`
- Composition `Showcase3DReel` / `Showcase3DReelScene` **không tồn tại** trong `saas-video-engine/src/`.
- Storyboard Showreel 2026 tạm khóa **baseline đã verify** `AveUiDissectionLayer` cho Shot `2.2–2.3` (`f447–f547`) và gắn cờ `[NEEDS_EXTERNAL_SOURCE: Showcase3DReel]` để thay thế sau khi trích xuất bản render `30fps CFR` từ repo nguồn bên ngoài.
