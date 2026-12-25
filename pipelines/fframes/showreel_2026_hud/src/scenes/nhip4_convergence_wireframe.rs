use crate::scenes::common::{
    build_grid_lines, corner_brackets, ease_in_out_cubic, ease_out_expo, lerp, ACCENT_CYAN,
    ACCENT_CYAN_DIM, ACCENT_CYAN_FAINT, ACCENT_CYAN_SOFT, BG_COLOR, BORDER_MUTED_COLOR,
    CROSSHAIR_COLOR, FONT_FAMILY, TEXT_DIM_COLOR, TEXT_MUTED_COLOR, TEXT_PRIMARY_COLOR, VIDEO_FPS,
    VIDEO_HEIGHT, VIDEO_WIDTH,
};
use fframes::{AudioMap, Color, Duration, FFramesContext, Frame, Svgr, Video};

pub const TOTAL_DURATION_SECONDS: f32 = 3.0;
pub const TOTAL_FRAMES: usize = 90;
const CX: f32 = 960.0;
const CY: f32 = 540.0;
const LOCK_TIME_SEC: f32 = 2.15;

// Final symmetric dual-stage target footprint: x=[370..1550] (1180px span, 370px margins L/R)
const MAC_X_FINAL: f32 = 370.0;
const MAC_Y_FINAL: f32 = 265.0;
const MAC_W_FINAL: f32 = 880.0;
const MAC_H_FINAL: f32 = 550.0; // exact 16:10

const PHONE_X_FINAL: f32 = 1310.0;
const PHONE_Y_FINAL: f32 = 280.0;
const PHONE_W_FINAL: f32 = 240.0;
const PHONE_H_FINAL: f32 = 520.0; // ~9:19.5

pub struct Nhip4ConvergenceWireframe {
    grid_lines: Vec<Svgr<'static>>,
}

impl Nhip4ConvergenceWireframe {
    pub fn new() -> Self {
        Self {
            grid_lines: build_grid_lines(),
        }
    }

    fn build_nested_wireframes(p: f32) -> Vec<Svgr<'static>> {
        let mut out = Vec::with_capacity(5);
        let stage_x0 = lerp(0.0, 330.0, p);
        let stage_y0 = lerp(0.0, 225.0, p);
        let stage_w = lerp(1920.0, 1260.0, p);
        let stage_h = lerp(1080.0, 630.0, p);

        for i in 0..4 {
            let k = (i as f32) / 4.0;
            let t_ring = k * (0.85 * p + 0.15);
            let x = lerp(0.0, stage_x0, t_ring);
            let y = lerp(0.0, stage_y0, t_ring);
            let w = lerp(1920.0, stage_w, t_ring);
            let h = lerp(1080.0, stage_h, t_ring);
            let stroke = if i == 3 {
                ACCENT_CYAN_SOFT
            } else if i == 2 {
                ACCENT_CYAN_DIM
            } else {
                "rgba(255, 255, 255, 0.10)"
            };
            out.push(fframes::svgr!(
                <rect x={x} y={y} width={w} height={h} fill="none" stroke={stroke} stroke-width="1" />
            ));
        }

        // 8 perspective convergence rays from canvas edges to target envelope
        let x1 = stage_x0 + stage_w;
        let y1 = stage_y0 + stage_h;
        let rays: [(f32, f32, f32, f32); 8] = [
            (0.0, 0.0, stage_x0, stage_y0),
            (1920.0, 0.0, x1, stage_y0),
            (0.0, 1080.0, stage_x0, y1),
            (1920.0, 1080.0, x1, y1),
            (960.0, 0.0, 960.0, stage_y0),
            (960.0, 1080.0, 960.0, y1),
            (0.0, 540.0, stage_x0, 540.0),
            (1920.0, 540.0, x1, 540.0),
        ];

        for (i, (ax, ay, bx, by)) in rays.iter().enumerate() {
            let stroke = if i < 4 { ACCENT_CYAN_DIM } else { CROSSHAIR_COLOR };
            out.push(fframes::svgr!(
                <line x1={*ax} y1={*ay} x2={*bx} y2={*by} stroke={stroke} stroke-width="1" />
            ));
        }

        out
    }
}

impl Default for Nhip4ConvergenceWireframe {
    fn default() -> Self {
        Self::new()
    }
}

impl Video for Nhip4ConvergenceWireframe {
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
        let raw_p = (t / LOCK_TIME_SEC).clamp(0.0, 1.0);
        let p = ease_in_out_cubic(raw_p);
        let p_fast = ease_out_expo(raw_p);
        let locked = t >= LOCK_TIME_SEC;

        let nested = Self::build_nested_wireframes(p);

        // Desktop 16:10 wireframe converges from wide safe inset -> locked slot
        let mac_x = lerp(200.0, MAC_X_FINAL, p);
        let mac_y = lerp(140.0, MAC_Y_FINAL, p);
        let mac_w = lerp(1520.0, MAC_W_FINAL, p);
        let mac_h = lerp(800.0, MAC_H_FINAL, p);
        let mac_brackets = corner_brackets(mac_x, mac_y, mac_w, mac_h, 34.0, ACCENT_CYAN, "2.4");
        let label_alpha = ((raw_p - 0.15) / 0.35).clamp(0.0, 1.0);

        // Mobile 9:19.5 wireframe converges from right edge -> locked companion slot
        let phone_x = lerp(1640.0, PHONE_X_FINAL, p_fast);
        let phone_y = lerp(150.0, PHONE_Y_FINAL, p_fast);
        let phone_w = lerp(240.0, PHONE_W_FINAL, p_fast);
        let phone_h = lerp(780.0, PHONE_H_FINAL, p_fast);
        let phone_alpha = lerp(0.18, 1.0, (raw_p * 1.4).clamp(0.0, 1.0));
        let phone_brackets =
            corner_brackets(phone_x, phone_y, phone_w, phone_h, 24.0, ACCENT_CYAN, "2.2");

        // Rotating precision crosshair reticle at center
        let ret_r1 = lerp(240.0, 128.0, p);
        let ret_r2 = lerp(150.0, 74.0, p);
        let ret_r3 = lerp(68.0, 26.0, p);
        let ret_rot = if t < LOCK_TIME_SEC {
            lerp(-45.0, 0.0, p_fast)
        } else {
            0.0
        };
        let ret_alpha = if locked {
            lerp(0.65, 0.25, ((t - LOCK_TIME_SEC) / 0.85).clamp(0.0, 1.0))
        } else {
            0.75
        };

        let lock_glow = if locked {
            let phase = ((t - LOCK_TIME_SEC) / 0.85).clamp(0.0, 1.0);
            lerp(0.16, 0.07, phase)
        } else {
            0.025
        };

        let pct = (raw_p * 100.0).round() as usize;
        let conv_label = format!("CONVERGENCE // {:03}%", pct);
        let frame_label = format!("F: {:03}/{:03}", frame.index, TOTAL_FRAMES);
        let time_label = format!("T: {:.2}s", t);
        let status_label = if locked {
            "LOCKED // MACBOOK_3D + PHONE_3D"
        } else {
            "ALIGNING // DUAL ASPECT STAGES"
        };

        fframes::svgr!(
            <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 1920 1080"
                width={ctx.current_video_size.width}
                height={ctx.current_video_size.height}
            >
                // Layer 1: Background Plate
                <rect x="0" y="0" width="1920" height="1080" fill={BG_COLOR} />

                // Layer 2: Swiss 1px Grid & Global Axis Crosshair
                <g opacity="1">
                    {self.grid_lines.clone()}
                    <line x1="960" y1="0" x2="960" y2="1080" stroke={CROSSHAIR_COLOR} stroke-width="1" />
                    <line x1="0" y1="540" x2="1920" y2="540" stroke={CROSSHAIR_COLOR} stroke-width="1" />
                </g>

                // Layer 3: Full-Screen Converging Perspective Wireframe
                <g>{nested}</g>

                // Layer 4: Center Rotating Precision Crosshair Reticle
                <g
                    opacity={ret_alpha}
                    transform={format!("rotate({ret_rot} {CX} {CY})")}
                    fill="none"
                >
                    <circle cx={CX} cy={CY} r={ret_r1} stroke={ACCENT_CYAN_DIM} stroke-width="1" />
                    <circle cx={CX} cy={CY} r={ret_r2} stroke={ACCENT_CYAN_SOFT} stroke-width="1.2" />
                    <circle cx={CX} cy={CY} r={ret_r3} stroke={ACCENT_CYAN} stroke-width="1.5" />
                    <line x1={CX - ret_r1 - 18.0} y1={CY} x2={CX - ret_r3 - 10.0} y2={CY} stroke={ACCENT_CYAN} stroke-width="1" />
                    <line x1={CX + ret_r3 + 10.0} y1={CY} x2={CX + ret_r1 + 18.0} y2={CY} stroke={ACCENT_CYAN} stroke-width="1" />
                    <line x1={CX} y1={CY - ret_r1 - 18.0} x2={CX} y2={CY - ret_r3 - 10.0} stroke={ACCENT_CYAN} stroke-width="1" />
                    <line x1={CX} y1={CY + ret_r3 + 10.0} x2={CX} y2={CY + ret_r1 + 18.0} stroke={ACCENT_CYAN} stroke-width="1" />
                </g>

                // Layer 5: Primary Desktop Wireframe (16:10 -> MacBookPro3DStage)
                <g>
                    <rect
                        x={mac_x}
                        y={mac_y}
                        width={mac_w}
                        height={mac_h}
                        fill="rgba(0, 229, 255, 0.04)"
                        stroke={ACCENT_CYAN_SOFT}
                        stroke-width="1.2"
                    />
                    <rect
                        x={mac_x + 14.0}
                        y={mac_y + 14.0}
                        width={(mac_w - 28.0).max(2.0)}
                        height={(mac_h - 28.0).max(2.0)}
                        fill={ACCENT_CYAN_FAINT}
                        fill-opacity={lock_glow}
                        stroke={BORDER_MUTED_COLOR}
                        stroke-width="1"
                    />
                    // Camera notch tick
                    <rect
                        x={mac_x + mac_w * 0.5 - 38.0}
                        y={mac_y + 14.0}
                        width="76"
                        height="12"
                        rx="4"
                        fill="none"
                        stroke={ACCENT_CYAN_DIM}
                        stroke-width="1"
                    />
                    // Subtle hinge base line
                    <line
                        x1={mac_x - 24.0}
                        y1={mac_y + mac_h + 12.0}
                        x2={mac_x + mac_w + 24.0}
                        y2={mac_y + mac_h + 12.0}
                        stroke={ACCENT_CYAN}
                        stroke-width="1.8"
                    />
                    {mac_brackets}
                    <text
                        x={mac_x + 10.0}
                        y={mac_y - 14.0}
                        font-family={FONT_FAMILY}
                        font-size="14"
                        font-weight="700"
                        letter-spacing="2"
                        fill={ACCENT_CYAN}
                        opacity={label_alpha}
                    >
                        "STAGE_A // 16:10 DESKTOP"
                    </text>
                    <text
                        x={mac_x + mac_w - 10.0}
                        y={mac_y - 14.0}
                        text-anchor="end"
                        font-family={FONT_FAMILY}
                        font-size="13"
                        font-weight="500"
                        letter-spacing="1.6"
                        fill={TEXT_DIM_COLOR}
                        opacity={label_alpha}
                    >
                        "880x550"
                    </text>
                </g>

                // Layer 6: Secondary Mobile Wireframe (9:19.5 -> PhoneDevice3DStage)
                <g opacity={phone_alpha}>
                    <rect
                        x={phone_x}
                        y={phone_y}
                        width={phone_w}
                        height={phone_h}
                        rx="20"
                        fill="rgba(0, 229, 255, 0.04)"
                        stroke={ACCENT_CYAN_SOFT}
                        stroke-width="1.2"
                    />
                    <rect
                        x={phone_x + 10.0}
                        y={phone_y + 10.0}
                        width={(phone_w - 20.0).max(2.0)}
                        height={(phone_h - 20.0).max(2.0)}
                        rx="14"
                        fill={ACCENT_CYAN_FAINT}
                        fill-opacity={lock_glow}
                        stroke={BORDER_MUTED_COLOR}
                        stroke-width="1"
                    />
                    // Dynamic Island tick
                    <rect
                        x={phone_x + phone_w * 0.5 - 32.0}
                        y={phone_y + 20.0}
                        width="64"
                        height="10"
                        rx="5"
                        fill="none"
                        stroke={ACCENT_CYAN}
                        stroke-width="1"
                    />
                    {phone_brackets}
                    <text
                        x={phone_x + phone_w * 0.5}
                        y={phone_y - 14.0}
                        text-anchor="middle"
                        font-family={FONT_FAMILY}
                        font-size="13"
                        font-weight="700"
                        letter-spacing="1.6"
                        fill={ACCENT_CYAN}
                    >
                        "STAGE_B // 9:19.5"
                    </text>
                </g>

                // Center datum lock readout when aligned
                <g opacity={if locked { 1.0 } else { 0.0 }}>
                    <text
                        x={CX}
                        y="932"
                        text-anchor="middle"
                        font-family={FONT_FAMILY}
                        font-size="22"
                        font-weight="700"
                        letter-spacing="5"
                        fill={TEXT_PRIMARY_COLOR}
                    >
                        "READY // LIVE REALITY HANDOFF"
                    </text>
                </g>

                // Layer 7: Outer 4-Corner Telemetry
                <g font-family={FONT_FAMILY} font-size="16" font-weight="500" letter-spacing="1.6">
                    <text x="60" y="70" fill={ACCENT_CYAN} font-weight="700">
                        {conv_label}
                    </text>
                    <text x="1860" y="70" text-anchor="end" fill={TEXT_MUTED_COLOR}>
                        "RES: 1920x1080 | FPS: 30"
                    </text>
                    <text x="60" y="1020" fill={TEXT_MUTED_COLOR}>
                        {status_label}
                    </text>
                    <text x="1860" y="1020" text-anchor="end" fill={ACCENT_CYAN} font-weight="700">
                        {frame_label} " | " {time_label}
                    </text>
                </g>
            </svg>
        )
    }
}
