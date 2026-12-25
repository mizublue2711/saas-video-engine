use crate::scenes::common::{
    build_grid_lines, corner_brackets, ease_in_out_cubic, ease_out_cubic, ease_out_expo, lerp,
    ACCENT_CYAN, ACCENT_CYAN_DIM, ACCENT_CYAN_FAINT, ACCENT_CYAN_SOFT, BG_COLOR,
    BORDER_MUTED_COLOR, CROSSHAIR_COLOR, FONT_FAMILY, TEXT_DIM_COLOR, TEXT_MUTED_COLOR,
    TEXT_PRIMARY_COLOR, VIDEO_FPS, VIDEO_HEIGHT, VIDEO_WIDTH,
};
use fframes::{
    animation::Easing,
    captions::{CaptionCue, CaptionMode, CaptionRect, CaptionTrack, CaptionWord, Captions},
    AudioMap, Color, Duration, FFramesContext, Frame, Svgr, Transform, Video,
};

pub const TOTAL_DURATION_SECONDS: f32 = 4.0;
pub const TOTAL_FRAMES: usize = 120;
const TRIGGER_TIME_SEC: f32 = 1.50;
const VIEW_X: f32 = 160.0;
const VIEW_Y: f32 = 120.0;
const VIEW_W: f32 = 1600.0;
const VIEW_H: f32 = 840.0;
const CX: f32 = 960.0;
const CY: f32 = 540.0;
const RADIAL_RAY_COUNT: usize = 16;

pub struct Nhip1ShutterLiveViewHud {
    grid_lines: Vec<Svgr<'static>>,
    view_brackets: Svgr<'static>,
    captions: Captions,
}

impl Nhip1ShutterLiveViewHud {
    pub fn new() -> Self {
        let track = CaptionTrack::new([
            CaptionCue::words(
                0.20,
                2.15,
                [
                    CaptionWord::new("THE", 0.20, 0.50),
                    CaptionWord::new("HAND", 0.50, 0.90),
                    CaptionWord::new("&", 0.90, 1.15),
                    CaptionWord::new("THE", 1.15, 1.45),
                    CaptionWord::new("TRIGGER", 1.45, 2.15),
                ],
            ),
            CaptionCue::words(
                2.15,
                3.85,
                [
                    CaptionWord::new("OPTICAL", 2.15, 2.55),
                    CaptionWord::new("LOCK", 2.55, 2.95),
                    CaptionWord::new("//", 2.95, 3.15),
                    CaptionWord::new("ENGAGED", 3.15, 3.85),
                ],
            ),
        ])
        .expect("static caption track timings are strictly ordered and valid");

        let captions = Captions::new(track, CaptionRect::new(260.0, 815.0, 1400.0, 108.0))
            .font(FONT_FAMILY, 44)
            .font_weight(700)
            .line_height(1.2)
            .mode(CaptionMode::Highlight)
            .active_fill(ACCENT_CYAN)
            .upcoming_fill(TEXT_DIM_COLOR)
            .spoken_fill(TEXT_PRIMARY_COLOR)
            .underline(ACCENT_CYAN, 3.0);

        Self {
            grid_lines: build_grid_lines(),
            view_brackets: corner_brackets(VIEW_X, VIEW_Y, VIEW_W, VIEW_H, 52.0, ACCENT_CYAN, "2.5"),
            captions,
        }
    }

    fn build_horizon_ticks(pitch_offset: f32) -> Vec<Svgr<'static>> {
        let mut ticks = Vec::with_capacity(22);
        for i in -5..=5 {
            let y = CY + (i as f32) * 44.0 + pitch_offset;
            let len = if i == 0 { 30.0 } else if i % 2 == 0 { 18.0 } else { 10.0 };
            let stroke = if i == 0 { ACCENT_CYAN } else { BORDER_MUTED_COLOR };
            let sw = if i == 0 { "1.5" } else { "1" };

            ticks.push(fframes::svgr!(
                <line
                    x1={202.0}
                    y1={y}
                    x2={202.0 + len}
                    y2={y}
                    stroke={stroke}
                    stroke-width={sw}
                />
            ));
            ticks.push(fframes::svgr!(
                <line
                    x1={1718.0 - len}
                    y1={y}
                    x2={1718.0}
                    y2={y}
                    stroke={stroke}
                    stroke-width={sw}
                />
            ));
        }
        ticks
    }

    fn build_exposure_ticks() -> Vec<Svgr<'static>> {
        let mut out = Vec::with_capacity(13);
        let start_x = 750.0;
        let step = 35.0;
        for i in 0..=12 {
            let x = start_x + (i as f32) * step;
            let is_major = i % 2 == 0;
            let is_zero = i == 6;
            let h = if is_zero { 18.0 } else if is_major { 12.0 } else { 6.0 };
            let stroke = if is_zero { ACCENT_CYAN } else { BORDER_MUTED_COLOR };
            out.push(fframes::svgr!(
                <line
                    x1={x}
                    y1={1000.0 - h}
                    x2={x}
                    y2={1000.0}
                    stroke={stroke}
                    stroke-width={if is_zero { "2" } else { "1" }}
                />
            ));
        }
        out
    }

    fn build_radial_burst(t: f32) -> Option<Svgr<'static>> {
        let dt = t - TRIGGER_TIME_SEC;
        if dt < 0.0 || dt > 1.05 {
            return None;
        }
        let p = (dt / 1.05).clamp(0.0, 1.0);
        let eased = ease_out_expo(p);
        let opacity = if p < 0.12 {
            lerp(0.2, 1.0, p / 0.12)
        } else {
            (1.0 - (p - 0.12) / 0.88).clamp(0.0, 1.0).powf(1.35)
        };

        let r_wave1 = lerp(22.0, 470.0, eased);
        let r_wave2 = lerp(14.0, 315.0, ease_out_cubic(p));

        let ray_inner = lerp(34.0, 320.0, eased);
        let ray_outer = lerp(74.0, 485.0, eased);

        let mut rays = Vec::with_capacity(RADIAL_RAY_COUNT);
        for i in 0..RADIAL_RAY_COUNT {
            let angle = (i as f32) * (std::f32::consts::TAU / RADIAL_RAY_COUNT as f32);
            let ca = angle.cos();
            let sa = angle.sin();
            let x1 = CX + ca * ray_inner;
            let y1 = CY + sa * ray_inner;
            let x2 = CX + ca * ray_outer;
            let y2 = CY + sa * ray_outer;
            let sw = if i % 4 == 0 { "2.2" } else { "1.2" };
            rays.push(fframes::svgr!(
                <line
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke={ACCENT_CYAN}
                    stroke-width={sw}
                />
            ));
        }

        Some(fframes::svgr!(
            <g opacity={opacity}>
                <circle
                    cx={CX}
                    cy={CY}
                    r={r_wave1}
                    fill="none"
                    stroke={ACCENT_CYAN}
                    stroke-width="1.8"
                />
                <circle
                    cx={CX}
                    cy={CY}
                    r={r_wave2}
                    fill="none"
                    stroke={ACCENT_CYAN_SOFT}
                    stroke-width="1"
                />
                <g>
                    {rays}
                </g>
            </g>
        ))
    }
}

impl Default for Nhip1ShutterLiveViewHud {
    fn default() -> Self {
        Self::new()
    }
}

impl Video for Nhip1ShutterLiveViewHud {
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

    fn render_frame<'a>(&'a self, mut frame: Frame, ctx: &FFramesContext<'a, '_>) -> Svgr<'a> {
        let t = frame.seconds();
        let locked = t >= TRIGGER_TIME_SEC;

        let rec_label = format!("REC {:03}/{:03}", frame.index, TOTAL_FRAMES);
        let time_label = format!("T: {:.2}s", t);
        let mode_label = if locked {
            "TRIGGER // LOCKED"
        } else {
            "AF-C // SCANNING"
        };
        let mode_color = if locked { ACCENT_CYAN } else { TEXT_PRIMARY_COLOR };

        // Deterministic AF reticle scan trajectory -> lock at (960, 540) by t = 1.45s
        let (af_x, af_y) = if t < 0.60 {
            let p = ease_in_out_cubic(t / 0.60);
            (lerp(660.0, 1180.0, p), lerp(400.0, 620.0, p))
        } else if t < 1.45 {
            let p = ease_out_expo((t - 0.60) / 0.85);
            (lerp(1180.0, CX, p), lerp(620.0, CY, p))
        } else {
            (CX, CY)
        };

        let af_size = if t < 1.40 {
            168.0
        } else if t < 1.65 {
            lerp(168.0, 118.0, ease_out_expo((t - 1.40) / 0.25))
        } else {
            118.0
        };
        let af_half = af_size * 0.5;
        let af_brackets = corner_brackets(
            af_x - af_half,
            af_y - af_half * 0.78,
            af_size,
            af_size * 0.78,
            24.0,
            if locked { ACCENT_CYAN } else { TEXT_PRIMARY_COLOR },
            if locked { "2.2" } else { "1.6" },
        );

        let pitch_offset = if t < TRIGGER_TIME_SEC {
            (t * 2.2).sin() * 14.0 * (1.0 - t / TRIGGER_TIME_SEC)
        } else {
            0.0
        };
        let pitch_deg = format!("PITCH: {:+.1}°", -pitch_offset * 0.25);
        let horizon_ticks = Self::build_horizon_ticks(pitch_offset);
        let exposure_ticks = Self::build_exposure_ticks();

        // Exposure meter needle drifts from -2.0 EV to 0.0 EV at lock
        let ev_needle_x = if t < TRIGGER_TIME_SEC {
            let p = ease_out_cubic(t / TRIGGER_TIME_SEC);
            lerp(820.0, 960.0, p) + (t * 5.0).sin() * 18.0 * (1.0 - p)
        } else {
            960.0
        };

        // Brief hairline shutter blink around trigger (always >= 2px height for SVG safety)
        let iris_gap = if t > 1.44 && t <= 1.50 {
            lerp(420.0, 18.0, ease_in_out_cubic((t - 1.44) / 0.06))
        } else if t > 1.50 && t < 1.62 {
            lerp(18.0, 420.0, ease_out_expo((t - 1.50) / 0.12))
        } else {
            420.0
        };
        let shutter_alpha = if t > 1.44 && t < 1.62 {
            let dist = ((t - 1.50).abs() / 0.12).clamp(0.0, 1.0);
            lerp(0.85, 0.0, dist)
        } else {
            0.0
        };

        let radial_burst = Self::build_radial_burst(t);
        let caption_svg = self.captions.render_with(&mut frame, ctx, |scope, preset| {
            if scope.word.text == "&" {
                let fill = match scope.word.state {
                    fframes::captions::WordState::Active => ACCENT_CYAN,
                    fframes::captions::WordState::Spoken => TEXT_PRIMARY_COLOR,
                    fframes::captions::WordState::Upcoming => TEXT_DIM_COLOR,
                };
                let underline = if scope.is_active() {
                    Some(fframes::svgr!(
                        <rect
                            x="0"
                            y={scope.height() - 3.0}
                            width={scope.width().max(1.0)}
                            height="3"
                            fill={ACCENT_CYAN}
                        />
                    ))
                } else {
                    None
                };
                fframes::svgr!(
                    <g>
                        <text
                            x="0"
                            y={scope.height() * 0.78}
                            font-family={FONT_FAMILY}
                            font-size="44"
                            font-weight="700"
                            fill={fill}
                        >
                            "&amp;"
                        </text>
                        {underline}
                    </g>
                )
            } else {
                preset
            }
        });

        fframes::svgr!(
            <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 1920 1080"
                width={ctx.current_video_size.width}
                height={ctx.current_video_size.height}
            >
                // Layer 1: Background Plate
                <rect x="0" y="0" width="1920" height="1080" fill={BG_COLOR} />

                // Layer 2: Swiss 1px Grid & Global Crosshair
                <g opacity="1">
                    {self.grid_lines.clone()}
                    <line x1="960" y1="0" x2="960" y2="1080" stroke={CROSSHAIR_COLOR} stroke-width="1" />
                    <line x1="0" y1="540" x2="1920" y2="540" stroke={CROSSHAIR_COLOR} stroke-width="1" />
                </g>

                // Layer 3: Camera Live-View Viewfinder
                <g
                    opacity={frame.animate(fframes::timeline!(
                        at 0.0 => 0.25, animate 0.35 => 1.0, Easing::EaseOut,
                        at 3.70 => 3.98, animate 1.0 => 0.65, Easing::EaseIn,
                    ))}
                >
                    <rect
                        x={VIEW_X}
                        y={VIEW_Y}
                        width={VIEW_W}
                        height={VIEW_H}
                        fill={ACCENT_CYAN_FAINT}
                        stroke={ACCENT_CYAN_DIM}
                        stroke-width="1"
                    />

                    // Rule-of-thirds 1px hairlines
                    <line x1="693.3" y1="120" x2="693.3" y2="960" stroke="rgba(255,255,255,0.09)" stroke-width="1" />
                    <line x1="1226.7" y1="120" x2="1226.7" y2="960" stroke="rgba(255,255,255,0.09)" stroke-width="1" />
                    <line x1="160" y1="400" x2="1760" y2="400" stroke="rgba(255,255,255,0.09)" stroke-width="1" />
                    <line x1="160" y1="680" x2="1760" y2="680" stroke="rgba(255,255,255,0.09)" stroke-width="1" />

                    // Viewfinder outer corner brackets
                    {self.view_brackets.clone()}

                    // Left/Right pitch horizon ticks
                    {horizon_ticks}

                    // Center level line
                    <line x1="830" y1={CY} x2="926" y2={CY} stroke={ACCENT_CYAN_DIM} stroke-width="1.2" />
                    <line x1="994" y1={CY} x2="1090" y2={CY} stroke={ACCENT_CYAN_DIM} stroke-width="1.2" />
                    <circle cx={CX} cy={CY} r="4" fill="none" stroke={ACCENT_CYAN} stroke-width="1.5" />

                    // Dynamic AF target lock reticle
                    <g>
                        {af_brackets}
                        <line x1={af_x - 14.0} y1={af_y} x2={af_x + 14.0} y2={af_y} stroke={ACCENT_CYAN} stroke-width="1.4" />
                        <line x1={af_x} y1={af_y - 14.0} x2={af_x} y2={af_y + 14.0} stroke={ACCENT_CYAN} stroke-width="1.4" />
                        <text
                            x={af_x}
                            y={af_y - af_half * 0.78 - 12.0}
                            text-anchor="middle"
                            font-family={FONT_FAMILY}
                            font-size="13"
                            font-weight="500"
                            letter-spacing="2"
                            fill={if locked { ACCENT_CYAN } else { TEXT_MUTED_COLOR }}
                        >
                            {if locked { "TARGET // 960,540 LOCK" } else { "AF_TRACKING..." }}
                        </text>
                    </g>

                    // Shutter iris hairline sweep at trigger
                    <g opacity={shutter_alpha}>
                        <line x1="160" y1={CY - iris_gap} x2="1760" y2={CY - iris_gap} stroke={ACCENT_CYAN} stroke-width="2" />
                        <line x1="160" y1={CY + iris_gap} x2="1760" y2={CY + iris_gap} stroke={ACCENT_CYAN} stroke-width="2" />
                        <rect
                            x="160"
                            y={CY - 4.0}
                            width="1600"
                            height="8"
                            fill="rgba(0, 229, 255, 0.25)"
                        />
                    </g>
                </g>

                // Layer 4: Trigger Shockwave & 16 Radial Rays (#00E5FF)
                {radial_burst}

                // Layer 5: Top & Bottom Camera Telemetry Bars
                <g font-family={FONT_FAMILY} font-size="16" font-weight="500" letter-spacing="1.6">
                    // Top-Left
                    <circle
                        cx="172"
                        cy="76"
                        r="5.5"
                        fill={ACCENT_CYAN}
                        opacity={frame.animate(fframes::timeline!(
                            at 0.0 => 0.5, animate 1.0 => 0.3, Easing::EaseInOut,
                            at 0.5 => 1.0, animate 0.3 => 1.0, Easing::EaseInOut,
                            at 1.0 => 1.5, animate 1.0 => 0.3, Easing::EaseInOut,
                            at 1.5 => 2.0, animate 0.3 => 1.0, Easing::EaseInOut,
                            at 2.0 => 2.5, animate 1.0 => 0.3, Easing::EaseInOut,
                            at 2.5 => 3.0, animate 0.3 => 1.0, Easing::EaseInOut,
                            at 3.0 => 3.5, animate 1.0 => 0.3, Easing::EaseInOut,
                            at 3.5 => 4.0, animate 0.3 => 1.0, Easing::EaseInOut,
                        ))}
                    />
                    <text x="190" y="82" fill={mode_color} font-weight="700">
                        {mode_label}
                    </text>

                    // Top-Center Optical Specs
                    <text x="960" y="82" text-anchor="middle" fill={TEXT_MUTED_COLOR} font-size="15">
                        "1/120   F/2.8   ISO 400   35MM // PRIME"
                    </text>

                    // Top-Right
                    <text x="1760" y="82" text-anchor="end" fill={TEXT_PRIMARY_COLOR}>
                        {rec_label}
                    </text>

                    // Side Pitch Readout
                    <text x="202" y="160" fill={TEXT_DIM_COLOR} font-size="13">
                        {pitch_deg}
                    </text>
                    <text x="1718" y="160" text-anchor="end" fill={ACCENT_CYAN_SOFT} font-size="13">
                        "NHIP 01 // LIVE VIEW"
                    </text>

                    // Bottom-Left
                    <text x="160" y="1018" fill={TEXT_MUTED_COLOR} font-size="15">
                        "SHOWREEL 2026 // SHUTTER HUD"
                    </text>

                    // Bottom-Center Exposure Scale
                    <g>
                        <line x1="750" y1="1000" x2="1170" y2="1000" stroke={BORDER_MUTED_COLOR} stroke-width="1" />
                        {exposure_ticks}
                        <line
                            x1={ev_needle_x}
                            y1="976"
                            x2={ev_needle_x}
                            y2="1004"
                            stroke={ACCENT_CYAN}
                            stroke-width="2.5"
                        />
                        <text x="750" y="1026" text-anchor="middle" fill={TEXT_DIM_COLOR} font-size="12">"-3"</text>
                        <text x="890" y="1026" text-anchor="middle" fill={TEXT_DIM_COLOR} font-size="12">"-1"</text>
                        <text x="960" y="1026" text-anchor="middle" fill={ACCENT_CYAN} font-size="12" font-weight="700">"0"</text>
                        <text x="1030" y="1026" text-anchor="middle" fill={TEXT_DIM_COLOR} font-size="12">"+1"</text>
                        <text x="1170" y="1026" text-anchor="middle" fill={TEXT_DIM_COLOR} font-size="12">"+3"</text>
                    </g>

                    // Bottom-Right
                    <text x="1760" y="1018" text-anchor="end" fill={ACCENT_CYAN} font-size="15" font-weight="700">
                        {time_label} " | BT.709"
                    </text>
                </g>

                // Layer 6: fframes::captions Narrative Strip
                <g
                    transform={frame.animate(fframes::timeline!(
                        at 0.0 => 0.25, animate Transform::translate(0.0, 14.0) => Transform::translate(0.0, 0.0), Easing::EaseOut,
                    ))}
                >
                    <rect
                        x="540"
                        y="858"
                        width="840"
                        height="76"
                        fill={BG_COLOR}
                        fill-opacity="0.72"
                    />
                    {caption_svg}
                </g>
            </svg>
        )
    }
}
