use crate::scenes::common::{
    build_grid_lines, corner_brackets, ease_out_expo, lerp, ACCENT_CYAN, ACCENT_CYAN_DIM,
    ACCENT_CYAN_FAINT, ACCENT_CYAN_SOFT, BG_COLOR, BORDER_MUTED_COLOR, CROSSHAIR_COLOR,
    FONT_FAMILY, TEXT_DIM_COLOR, TEXT_MUTED_COLOR, TEXT_PRIMARY_COLOR, VIDEO_FPS, VIDEO_HEIGHT,
    VIDEO_WIDTH,
};
use fframes::{AudioMap, Color, Duration, FFramesContext, Frame, Svgr, Transform, Video};

pub const TOTAL_DURATION_SECONDS: f32 = 6.0;
pub const TOTAL_FRAMES: usize = 180;
const STEP_FRAMES: usize = 25; // 2 beats @ 144.23 BPM (0.833s)

struct MilestoneSpec {
    index_str: &'static str,
    title: &'static str,
    short_label: &'static str,
    spec_line: &'static str,
    metric_line: &'static str,
    start_frame: usize,
    end_frame: usize,
}

const MILESTONES: [MilestoneSpec; 7] = [
    MilestoneSpec {
        index_str: "01",
        title: "GEARBOX",
        short_label: "GEARBOX",
        spec_line: "KINEMATIC // DIFF-3D",
        metric_line: "RATIO 4.12:1 | MESH OK",
        start_frame: 0,
        end_frame: 25,
    },
    MilestoneSpec {
        index_str: "02",
        title: "INTERFEROMETER",
        short_label: "INTERFERO",
        spec_line: "OPTICAL // 632.8NM",
        metric_line: "PHASE LOCK | dL ≤ 0.05um",
        start_frame: 25,
        end_frame: 50,
    },
    MilestoneSpec {
        index_str: "03",
        title: "TRENT 970",
        short_label: "TRENT 970",
        spec_line: "TURBOFAN // CUTAWAY",
        metric_line: "RPM 12,480 | BYPASS 8.7:1",
        start_frame: 50,
        end_frame: 75,
    },
    MilestoneSpec {
        index_str: "04",
        title: "TOKAMAK",
        short_label: "TOKAMAK",
        spec_line: "FUSION // PLASMA CORE",
        metric_line: "B-FIELD 11.8T | TORUS LOCK",
        start_frame: 75,
        end_frame: 100,
    },
    MilestoneSpec {
        index_str: "05",
        title: "SCB-6119",
        short_label: "SCB-6119",
        spec_line: "PARAMETRIC // FOUNDRY",
        metric_line: "FOLD 90.0° | TOL ±0.15MM",
        start_frame: 100,
        end_frame: 125,
    },
    MilestoneSpec {
        index_str: "06",
        title: "L1..L10",
        short_label: "L1..L10",
        spec_line: "ANATOMY // 10-LAYER STACK",
        metric_line: "COIL CORE | 10X EXPLODE",
        start_frame: 125,
        end_frame: 150,
    },
    MilestoneSpec {
        index_str: "07",
        title: "VIBEPATH",
        short_label: "VIBEPATH",
        spec_line: "URBAN // SPATIAL MAP",
        metric_line: "10.7769N 106.7009E | SAIGON",
        start_frame: 150,
        end_frame: 180,
    },
];

pub struct Nhip3MachineTelemetry {
    grid_lines: Vec<Svgr<'static>>,
    stage_brackets: Svgr<'static>,
}

impl Nhip3MachineTelemetry {
    pub fn new() -> Self {
        Self {
            grid_lines: build_grid_lines(),
            stage_brackets: corner_brackets(120.0, 336.0, 1680.0, 468.0, 42.0, ACCENT_CYAN, "2.2"),
        }
    }

    fn active_milestone_index(frame_idx: usize) -> usize {
        for (i, m) in MILESTONES.iter().enumerate() {
            if frame_idx >= m.start_frame && frame_idx < m.end_frame {
                return i;
            }
        }
        MILESTONES.len() - 1
    }

    fn build_ruler_ticks(y_base: f32, downwards: bool, scroll_px: f32) -> Vec<Svgr<'static>> {
        let mut ticks = Vec::with_capacity(110);
        let spacing = 20.0;
        let offset = scroll_px % spacing;
        let first_idx = (scroll_px / spacing).floor() as i32;

        let mut i = 0;
        while i <= 86 {
            let x = 120.0 + (i as f32) * spacing - offset;
            if x >= 118.0 && x <= 1802.0 {
                let tick_num = first_idx + i;
                let is_major = tick_num.rem_euclid(10) == 0;
                let is_mid = tick_num.rem_euclid(5) == 0;
                let len = if is_major { 28.0 } else if is_mid { 18.0 } else { 10.0 };
                let y2 = if downwards { y_base + len } else { y_base - len };
                let stroke = if is_major {
                    ACCENT_CYAN_SOFT
                } else if is_mid {
                    BORDER_MUTED_COLOR
                } else {
                    "rgba(255,255,255,0.10)"
                };

                ticks.push(fframes::svgr!(
                    <line x1={x} y1={y_base} x2={x} y2={y2} stroke={stroke} stroke-width="1" />
                ));

                if is_major {
                    let label_y = if downwards { y_base + 48.0 } else { y_base - 38.0 };
                    let label = format!("{:03}", (tick_num.rem_euclid(100)) * 10);
                    ticks.push(fframes::svgr!(
                        <text
                            x={x}
                            y={label_y}
                            text-anchor="middle"
                            font-family={FONT_FAMILY}
                            font-size="12"
                            font-weight="500"
                            fill={TEXT_DIM_COLOR}
                        >
                            {label}
                        </text>
                    ));
                }
            }
            i += 1;
        }
        ticks
    }

    fn build_stage_rail(active_idx: usize) -> Vec<Svgr<'static>> {
        let mut items = Vec::with_capacity(MILESTONES.len());
        let rail_x = 120.0;
        let rail_y = 248.0;
        let gap = 10.0;
        let total_w = 1680.0;
        let slot_w = (total_w - gap * (MILESTONES.len() as f32 - 1.0)) / (MILESTONES.len() as f32);

        for (i, m) in MILESTONES.iter().enumerate() {
            let x = rail_x + (i as f32) * (slot_w + gap);
            let is_active = i == active_idx;
            let is_past = i < active_idx;
            let fill = if is_active {
                "rgba(0, 229, 255, 0.12)"
            } else if is_past {
                "rgba(255, 255, 255, 0.03)"
            } else {
                "rgba(255, 255, 255, 0.01)"
            };
            let stroke = if is_active {
                ACCENT_CYAN
            } else if is_past {
                ACCENT_CYAN_DIM
            } else {
                "rgba(255, 255, 255, 0.12)"
            };
            let label_fill = if is_active {
                ACCENT_CYAN
            } else if is_past {
                TEXT_MUTED_COLOR
            } else {
                TEXT_DIM_COLOR
            };
            let label = format!("{} {}", m.index_str, m.short_label);

            items.push(fframes::svgr!(
                <g>
                    <rect
                        x={x}
                        y={rail_y}
                        width={slot_w}
                        height="44"
                        fill={fill}
                        stroke={stroke}
                        stroke-width={if is_active { "1.8" } else { "1" }}
                    />
                    <text
                        x={x + slot_w * 0.5}
                        y={rail_y + 28.0}
                        text-anchor="middle"
                        font-family={FONT_FAMILY}
                        font-size="14"
                        font-weight={if is_active { "700" } else { "500" }}
                        letter-spacing="1.4"
                        fill={label_fill}
                    >
                        {label}
                    </text>
                </g>
            ));
        }
        items
    }

    fn build_schematic_glyph(active_idx: usize, local_p: f32, t: f32) -> Svgr<'static> {
        let cx = 1495.0;
        let cy = 570.0;

        match active_idx {
            // 0: GEARBOX — concentric pitch circles & 12 tooth ticks
            0 => {
                let mut teeth = Vec::with_capacity(12);
                let rot = t * 1.4;
                for i in 0..12 {
                    let a = rot + (i as f32) * (std::f32::consts::TAU / 12.0);
                    let (ca, sa) = (a.cos(), a.sin());
                    teeth.push(fframes::svgr!(
                        <line
                            x1={cx + ca * 98.0}
                            y1={cy + sa * 98.0}
                            x2={cx + ca * 124.0}
                            y2={cy + sa * 124.0}
                            stroke={ACCENT_CYAN}
                            stroke-width="2"
                        />
                    ));
                }
                fframes::svgr!(
                    <g fill="none">
                        <circle cx={cx} cy={cy} r="108" stroke={ACCENT_CYAN_SOFT} stroke-width="1" />
                        <circle cx={cx} cy={cy} r="64" stroke={ACCENT_CYAN} stroke-width="1.5" />
                        <circle cx={cx} cy={cy} r="22" stroke={TEXT_PRIMARY_COLOR} stroke-width="1.5" />
                        {teeth}
                    </g>
                )
            }
            // 1: INTERFEROMETER — optical split beam paths
            1 => {
                let beam_x = lerp(cx - 120.0, cx + 120.0, local_p);
                fframes::svgr!(
                    <g fill="none">
                        <rect x={cx - 135.0} y={cy - 105.0} width="270" height="210" stroke={ACCENT_CYAN_DIM} stroke-width="1" />
                        <line x1={cx - 120.0} y1={cy} x2={cx + 120.0} y2={cy} stroke={ACCENT_CYAN} stroke-width="1.8" />
                        <line x1={cx} y1={cy - 95.0} x2={cx} y2={cy + 95.0} stroke={ACCENT_CYAN_SOFT} stroke-width="1.5" />
                        <line x1={cx - 28.0} y1={cy + 28.0} x2={cx + 28.0} y2={cy - 28.0} stroke={TEXT_PRIMARY_COLOR} stroke-width="2.5" />
                        <line x1={beam_x} y1={cy - 24.0} x2={beam_x} y2={cy + 24.0} stroke={ACCENT_CYAN} stroke-width="1.2" />
                        <circle cx={cx} cy={cy} r="36" stroke={ACCENT_CYAN_DIM} stroke-width="1" />
                    </g>
                )
            }
            // 2: TRENT 970 — rotating turbofan blades
            2 => {
                let mut blades = Vec::with_capacity(14);
                let rot = t * 2.2;
                for i in 0..14 {
                    let a = rot + (i as f32) * (std::f32::consts::TAU / 14.0);
                    let a2 = a + 0.16;
                    blades.push(fframes::svgr!(
                        <line
                            x1={cx + a.cos() * 28.0}
                            y1={cy + a.sin() * 28.0}
                            x2={cx + a2.cos() * 120.0}
                            y2={cy + a2.sin() * 120.0}
                            stroke={if i % 2 == 0 { ACCENT_CYAN } else { ACCENT_CYAN_SOFT }}
                            stroke-width="1.8"
                        />
                    ));
                }
                fframes::svgr!(
                    <g fill="none">
                        <circle cx={cx} cy={cy} r="126" stroke={TEXT_PRIMARY_COLOR} stroke-width="1.4" />
                        <circle cx={cx} cy={cy} r="94" stroke={ACCENT_CYAN_DIM} stroke-width="1" />
                        <circle cx={cx} cy={cy} r="28" stroke={ACCENT_CYAN} stroke-width="2" />
                        {blades}
                    </g>
                )
            }
            // 3: TOKAMAK — nested toroidal plasma coils
            3 => {
                let mut coils = Vec::with_capacity(6);
                for i in 0..6 {
                    let rx = 44.0 + (i as f32) * 18.0;
                    let ry = 108.0 - (i as f32) * 10.0;
                    let deg = ((i as f32) * 30.0) + t * 24.0;
                    coils.push(fframes::svgr!(
                        <ellipse
                            cx={cx}
                            cy={cy}
                            rx={rx}
                            ry={ry}
                            stroke={if i % 2 == 0 { ACCENT_CYAN } else { ACCENT_CYAN_DIM }}
                            stroke-width="1.3"
                            transform={format!("rotate({deg} {cx} {cy})")}
                        />
                    ));
                }
                fframes::svgr!(
                    <g fill="none">
                        <circle cx={cx} cy={cy} r="118" stroke={BORDER_MUTED_COLOR} stroke-width="1" />
                        {coils}
                        <circle cx={cx} cy={cy} r="24" stroke={TEXT_PRIMARY_COLOR} stroke-width="2" />
                    </g>
                )
            }
            // 4: SCB-6119 — isometric parametric box die-line
            4 => {
                let d = lerp(0.0, 14.0, ease_out_expo(local_p));
                let outer = format!(
                    "M {} {} L {} {} L {} {} L {} {} Z",
                    cx - 105.0,
                    cy - 75.0 - d * 0.5,
                    cx + 105.0,
                    cy - 75.0 - d * 0.5,
                    cx + 105.0,
                    cy + 75.0 + d * 0.5,
                    cx - 105.0,
                    cy + 75.0 + d * 0.5
                );
                let fold_h = format!("M {} {} L {} {}", cx - 105.0, cy, cx + 105.0, cy);
                let fold_v1 = format!("M {} {} L {} {}", cx - 42.0, cy - 75.0, cx - 42.0, cy + 75.0);
                let fold_v2 = format!("M {} {} L {} {}", cx + 42.0, cy - 75.0, cx + 42.0, cy + 75.0);
                fframes::svgr!(
                    <g fill="none">
                        <path d={outer} stroke={ACCENT_CYAN} stroke-width="2" />
                        <path d={fold_h} stroke={ACCENT_CYAN_SOFT} stroke-width="1" />
                        <path d={fold_v1} stroke={BORDER_MUTED_COLOR} stroke-width="1" />
                        <path d={fold_v2} stroke={BORDER_MUTED_COLOR} stroke-width="1" />
                        <rect x={cx - 42.0} y={cy - 40.0} width="84" height="80" stroke={TEXT_PRIMARY_COLOR} stroke-width="1.4" />
                    </g>
                )
            }
            // 5: L1..L10 — 10-layer crisp exploded stack ladder
            5 => {
                let active_layer = ((local_p * 10.0).floor() as usize).min(9);
                let mut bars = Vec::with_capacity(10);
                for layer in 0..10 {
                    let y = 432.0 + (layer as f32) * 28.0;
                    let is_lit = layer <= active_layer;
                    let is_head = layer == active_layer;
                    let w = if is_head { 260.0 } else { 220.0 };
                    let x = cx - w * 0.5;
                    let label = format!("L{}", layer + 1);
                    bars.push(fframes::svgr!(
                        <g>
                            <rect
                                x={x}
                                y={y}
                                width={w}
                                height="18"
                                fill={if is_head { ACCENT_CYAN } else if is_lit { ACCENT_CYAN_DIM } else { "rgba(255,255,255,0.04)" }}
                                stroke={if is_lit { ACCENT_CYAN } else { "rgba(255,255,255,0.16)" }}
                                stroke-width="1"
                            />
                            <text
                                x={x - 14.0}
                                y={y + 13.0}
                                text-anchor="end"
                                font-family={FONT_FAMILY}
                                font-size="12"
                                font-weight="700"
                                fill={if is_lit { ACCENT_CYAN } else { TEXT_DIM_COLOR }}
                            >
                                {label}
                            </text>
                        </g>
                    ));
                }
                fframes::svgr!(<g>{bars}</g>)
            }
            // 6: VIBEPATH — spatial street grid + route polyline
            _ => {
                let mut grid = Vec::with_capacity(10);
                for i in 0..5 {
                    let gx = cx - 120.0 + (i as f32) * 60.0;
                    let gy = cy - 90.0 + (i as f32) * 45.0;
                    grid.push(fframes::svgr!(
                        <line x1={gx} y1={cy - 90.0} x2={gx} y2={cy + 90.0} stroke="rgba(255,255,255,0.10)" stroke-width="1" />
                    ));
                    grid.push(fframes::svgr!(
                        <line x1={cx - 120.0} y1={gy} x2={cx + 120.0} y2={gy} stroke="rgba(255,255,255,0.10)" stroke-width="1" />
                    ));
                }
                let route = format!(
                    "M {} {} L {} {} L {} {} L {} {}",
                    cx - 108.0,
                    cy + 72.0,
                    cx - 32.0,
                    cy + 16.0,
                    cx + 28.0,
                    cy + 40.0,
                    cx + 106.0,
                    cy - 68.0
                );
                fframes::svgr!(
                    <g fill="none">
                        {grid}
                        <path d={route} stroke={ACCENT_CYAN} stroke-width="2.5" />
                        <circle cx={cx - 108.0} cy={cy + 72.0} r="6" fill={TEXT_PRIMARY_COLOR} />
                        <circle cx={cx + 106.0} cy={cy - 68.0} r="8" fill={ACCENT_CYAN} />
                        <circle cx={cx + 106.0} cy={cy - 68.0} r={14.0 + local_p * 14.0} stroke={ACCENT_CYAN_SOFT} stroke-width="1.2" />
                    </g>
                )
            }
        }
    }
}

impl Default for Nhip3MachineTelemetry {
    fn default() -> Self {
        Self::new()
    }
}

impl Video for Nhip3MachineTelemetry {
    const FPS: usize = VIDEO_FPS;
    const WIDTH: usize = VIDEO_WIDTH;
    const HEIGHT: usize = VIDEO_HEIGHT;
    const BACKGROUND_COLOR: Color = Color::hex("#0B0D11");

    fn duration(&self) -> Duration<'_> {
        Duration::Seconds(TOTAL_DURATION_SECONDS)
    }

    fn audio(&self) -> AudioMap<'_> {
        AudioMap::none()
    }

    fn render_frame<'a>(&'a self, frame: Frame, ctx: &FFramesContext<'a, '_>) -> Svgr<'a> {
        let t = frame.seconds();
        let active_idx = Self::active_milestone_index(frame.index);
        let m = &MILESTONES[active_idx];
        let seg_len = (m.end_frame - m.start_frame).max(1) as f32;
        let local_frame = frame.index.saturating_sub(m.start_frame) as f32;
        let local_p = (local_frame / seg_len).clamp(0.0, 1.0);

        // Restrained transient pulse on the left vertical accent bar (decays over 8 frames)
        let hit_decay = (1.0 - local_frame / 8.0).clamp(0.0, 1.0);
        let title_shift_x = lerp(18.0, 0.0, ease_out_expo((local_frame / 9.0).clamp(0.0, 1.0)));

        // High-speed scrolling ruler driven deterministically by frame time
        let scroll_top = t * 520.0;
        let scroll_bot = t * 380.0;
        let top_ticks = Self::build_ruler_ticks(196.0, false, scroll_top);
        let bot_ticks = Self::build_ruler_ticks(884.0, true, scroll_bot);
        let rail = Self::build_stage_rail(active_idx);
        let glyph = Self::build_schematic_glyph(active_idx, local_p, t);

        let index_counter = format!("{} / 07", m.index_str);
        let frame_label = format!("F: {:03}/{:03}", frame.index, TOTAL_FRAMES);
        let time_label = format!("T: {:.2}s", t);
        let bar_w = (local_p * 860.0).max(2.0);
        let title_font_size = if m.title.len() >= 13 { "78" } else { "92" };

        fframes::svgr!(
            <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 1920 1080"
                width={ctx.current_video_size.width}
                height={ctx.current_video_size.height}
            >
                <defs>
                    <clipPath id="ruler-clip">
                        <rect x="120" y="120" width="1680" height="840" />
                    </clipPath>
                </defs>

                // Layer 1: Background Plate
                <rect x="0" y="0" width="1920" height="1080" fill={BG_COLOR} />

                // Layer 2: Swiss 1px Grid & Playhead Crosshair
                <g opacity="1">
                    {self.grid_lines.clone()}
                    <line x1="960" y1="0" x2="960" y2="1080" stroke={CROSSHAIR_COLOR} stroke-width="1" />
                    <line x1="0" y1="540" x2="1920" y2="540" stroke="rgba(255,255,255,0.05)" stroke-width="1" />
                </g>

                // Layer 3: High-Speed Scrolling Top & Bottom Telemetry Rulers
                <g clip-path="url(#ruler-clip)">
                    <line x1="120" y1="196" x2="1800" y2="196" stroke={BORDER_MUTED_COLOR} stroke-width="1" />
                    {top_ticks}
                    <line x1="120" y1="884" x2="1800" y2="884" stroke={BORDER_MUTED_COLOR} stroke-width="1" />
                    {bot_ticks}
                </g>

                // Center fixed playhead marker needles on rulers
                <path d="M 960 212 L 950 196 L 970 196 Z" fill={ACCENT_CYAN} />
                <path d="M 960 868 L 950 884 L 970 884 Z" fill={ACCENT_CYAN} />

                // Layer 4: 7-Slot Transient Hit Stage Rail
                <g>{rail}</g>

                // Layer 5: Main Telemetry Readout Frame
                <g>
                    <rect
                        x="120"
                        y="336"
                        width="1680"
                        height="468"
                        fill={ACCENT_CYAN_FAINT}
                        stroke={ACCENT_CYAN_DIM}
                        stroke-width="1"
                    />
                    {self.stage_brackets.clone()}

                    // Vertical divider between title block and schematic panel
                    <line x1="1190" y1="364" x2="1190" y2="776" stroke="rgba(255,255,255,0.10)" stroke-width="1" />

                    // Transient hit accent bar on left edge
                    <rect
                        x="120"
                        y="336"
                        width={6.0 + hit_decay * 10.0}
                        height="468"
                        fill={ACCENT_CYAN}
                        opacity={0.45 + hit_decay * 0.55}
                    />

                    // Left Title & Spec Block
                    <g transform={Transform::translate(title_shift_x, 0.0)}>
                        <text
                            x="184"
                            y="428"
                            font-family={FONT_FAMILY}
                            font-size="18"
                            font-weight="700"
                            letter-spacing="4"
                            fill={ACCENT_CYAN}
                        >
                            "STAGE " {index_counter} " // " {m.spec_line}
                        </text>

                        <text
                            x="184"
                            y="566"
                            font-family={FONT_FAMILY}
                            font-size={title_font_size}
                            font-weight="700"
                            letter-spacing="4"
                            fill={TEXT_PRIMARY_COLOR}
                        >
                            {m.title}
                        </text>

                        <line x1="184" y1="610" x2="1044" y2="610" stroke="rgba(255,255,255,0.16)" stroke-width="1" />
                        <rect x="184" y="608" width={bar_w} height="4" fill={ACCENT_CYAN} />

                        <text
                            x="184"
                            y="664"
                            font-family={FONT_FAMILY}
                            font-size="22"
                            font-weight="500"
                            letter-spacing="2.5"
                            fill={TEXT_MUTED_COLOR}
                        >
                            {m.metric_line}
                        </text>

                        <text
                            x="184"
                            y="724"
                            font-family={FONT_FAMILY}
                            font-size="15"
                            font-weight="500"
                            letter-spacing="2"
                            fill={TEXT_DIM_COLOR}
                        >
                            "STEP WINDOW: " {STEP_FRAMES.to_string()} "F // 2-BEAT CADENCE @ 144.23 BPM"
                        </text>
                    </g>

                    // Right Technical Schematic Panel
                    <g>
                        <text
                            x="1495"
                            y="394"
                            text-anchor="middle"
                            font-family={FONT_FAMILY}
                            font-size="13"
                            font-weight="500"
                            letter-spacing="2.5"
                            fill={TEXT_DIM_COLOR}
                        >
                            "SCHEMATIC // " {m.index_str}
                        </text>
                        {glyph}
                        <text
                            x="1495"
                            y="758"
                            text-anchor="middle"
                            font-family={FONT_FAMILY}
                            font-size="13"
                            font-weight="500"
                            letter-spacing="2"
                            fill={ACCENT_CYAN_SOFT}
                        >
                            "AXIS: LOCKED // CFR 30FPS"
                        </text>
                    </g>
                </g>

                // Layer 6: Outer 4-Corner Telemetry
                <g font-family={FONT_FAMILY} font-size="16" font-weight="500" letter-spacing="1.6">
                    <text x="120" y="84" fill={ACCENT_CYAN} font-weight="700">
                        "SYS//TELEMETRY // NHIP 03"
                    </text>
                    <text x="1800" y="84" text-anchor="end" fill={TEXT_MUTED_COLOR}>
                        "BPM: 144.23 | STEP: 0.833S"
                    </text>
                    <text x="120" y="1014" fill={TEXT_MUTED_COLOR}>
                        "INSIDE THE MACHINE // MICRO → URBAN"
                    </text>
                    <text x="1800" y="1014" text-anchor="end" fill={ACCENT_CYAN} font-weight="700">
                        {frame_label} " | " {time_label}
                    </text>
                </g>
            </svg>
        )
    }
}
