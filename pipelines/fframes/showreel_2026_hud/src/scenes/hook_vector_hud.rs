use fframes::{
    animation::Easing,
    AudioMap, Color, Duration, FFramesContext, Frame, Svgr, Transform, Video,
};

pub const VIDEO_WIDTH: usize = 1920;
pub const VIDEO_HEIGHT: usize = 1080;
pub const VIDEO_FPS: usize = 30;
pub const TOTAL_DURATION_SECONDS: f32 = 3.0;
pub const TOTAL_FRAMES: usize = 90;

pub const BG_COLOR: &str = "#0B0D11";
pub const ACCENT_CYAN: &str = "#00E5FF";
pub const GRID_LINE_COLOR: &str = "rgba(255, 255, 255, 0.05)";
pub const CROSSHAIR_COLOR: &str = "rgba(0, 229, 255, 0.15)";
pub const TEXT_MUTED_COLOR: &str = "rgba(255, 255, 255, 0.60)";
pub const FONT_FAMILY: &str = "JetBrains Mono";

const GRID_STEP: usize = 40;
const FRAME_X: f32 = 360.0;
const FRAME_Y: f32 = 330.0;
const FRAME_W: f32 = 1200.0;
pub const FRAME_H: f32 = 420.0;
const BRACKET_LEN: f32 = 44.0;

pub struct HookVectorHud;

impl HookVectorHud {
    pub fn new() -> Self {
        Self
    }

    fn build_grid_lines() -> Vec<Svgr<'static>> {
        let mut lines = Vec::with_capacity(
            (VIDEO_WIDTH / GRID_STEP) + (VIDEO_HEIGHT / GRID_STEP) + 2,
        );

        let mut x = 0;
        while x <= VIDEO_WIDTH {
            let x_str = x.to_string();
            lines.push(fframes::svgr!(
                <line
                    x1={x_str.clone()}
                    y1="0"
                    x2={x_str}
                    y2="1080"
                    stroke={GRID_LINE_COLOR}
                    stroke-width="1"
                />
            ));
            x += GRID_STEP;
        }

        let mut y = 0;
        while y <= VIDEO_HEIGHT {
            let y_str = y.to_string();
            lines.push(fframes::svgr!(
                <line
                    x1="0"
                    y1={y_str.clone()}
                    x2="1920"
                    y2={y_str}
                    stroke={GRID_LINE_COLOR}
                    stroke-width="1"
                />
            ));
            y += GRID_STEP;
        }

        lines
    }

    fn corner_brackets() -> Svgr<'static> {
        let x0 = FRAME_X;
        let y0 = FRAME_Y;
        let x1 = FRAME_X + FRAME_W;
        let y1 = FRAME_Y + FRAME_H;
        let b = BRACKET_LEN;

        let tl = format!("M {x0} {} L {x0} {y0} L {} {y0}", y0 + b, x0 + b);
        let tr = format!("M {} {y0} L {x1} {y0} L {x1} {}", x1 - b, y0 + b);
        let bl = format!("M {x0} {} L {x0} {y1} L {} {y1}", y1 - b, x0 + b);
        let br = format!("M {} {y1} L {x1} {y1} L {x1} {}", x1 - b, y1 - b);

        fframes::svgr!(
            <g fill="none" stroke={ACCENT_CYAN} stroke-width="2.5">
                <path d={tl} />
                <path d={tr} />
                <path d={bl} />
                <path d={br} />
            </g>
        )
    }
}

impl Default for HookVectorHud {
    fn default() -> Self {
        Self::new()
    }
}

impl Video for HookVectorHud {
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
        let grid_lines = Self::build_grid_lines();
        let brackets = Self::corner_brackets();

        let rec_label = format!("REC: {:03}/{:03}", frame.index, TOTAL_FRAMES);
        let time_label = format!("T: {:.2}s", frame.seconds());

        fframes::svgr!(
            <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 1920 1080"
                width={ctx.current_video_size.width}
                height={ctx.current_video_size.height}
            >
                <defs>
                    <linearGradient id="laser-trail-grad" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stop-color="#00E5FF" stop-opacity="0.0" />
                        <stop offset="100%" stop-color="#00E5FF" stop-opacity="0.22" />
                    </linearGradient>
                    <clipPath id="target-frame-clip">
                        <rect x="360" y="330" width="1200" height="420" />
                    </clipPath>
                </defs>

                // Layer 1: Background Plate
                <rect x="0" y="0" width="1920" height="1080" fill={BG_COLOR} />

                // Layer 2: Swiss Grid 1px & Crosshair
                <g opacity="1">
                    {grid_lines}
                    <line
                        x1="960" y1="0" x2="960" y2="1080"
                        stroke={CROSSHAIR_COLOR}
                        stroke-width="1"
                    />
                    <line
                        x1="0" y1="540" x2="1920" y2="540"
                        stroke={CROSSHAIR_COLOR}
                        stroke-width="1"
                    />
                    <circle
                        cx="960" cy="540" r="10"
                        fill="none"
                        stroke={CROSSHAIR_COLOR}
                        stroke-width="1"
                    />
                </g>

                // Layer 3: Active Laser Sweep & Target Frame
                <g>
                    // Subtle outer border for target frame
                    <rect
                        x="360" y="330" width="1200" height="420"
                        fill="rgba(0, 229, 255, 0.025)"
                        stroke="rgba(0, 229, 255, 0.22)"
                        stroke-width="1"
                        opacity={frame.animate(fframes::timeline!(
                            at 0.0 => 0.35, animate 0.25 => 1.0, Easing::EaseOut,
                            at 2.55 => 2.95, animate 1.0 => 0.35, Easing::EaseIn,
                        ))}
                    />

                    // Clipped sweeping laser beam & trail from 0.0s -> 3.0s
                    <g clip-path="url(#target-frame-clip)">
                        <g
                            transform={frame.animate(fframes::timeline!(
                                at 0.0 => 1.5,
                                animate Transform::translate(-180.0, 0.0) => Transform::translate(1200.0, 0.0),
                                Easing::EaseInOut,
                                at 1.5 => 3.0,
                                animate Transform::translate(1200.0, 0.0) => Transform::translate(-180.0, 0.0),
                                Easing::EaseInOut,
                            ))}
                        >
                            <rect
                                x="180" y="330" width="180" height="420"
                                fill="url(#laser-trail-grad)"
                            />
                            <line
                                x1="360" y1="330" x2="360" y2="750"
                                stroke={ACCENT_CYAN}
                                stroke-width="2"
                            />
                        </g>

                        // Secondary horizontal precision scan line
                        <line
                            x1="360" y1="330" x2="1560" y2="330"
                            stroke="rgba(0, 229, 255, 0.55)"
                            stroke-width="1"
                            transform={frame.animate(fframes::timeline!(
                                at 0.0 => 3.0,
                                animate Transform::translate(0.0, 0.0) => Transform::translate(0.0, 420.0),
                                Easing::EaseInOut,
                            ))}
                        />
                    </g>

                    // Corner reticle brackets
                    <g
                        opacity={frame.animate(fframes::timeline!(
                            at 0.0 => 0.25, animate 0.4 => 1.0, Easing::EaseOut,
                            at 2.6 => 2.95, animate 1.0 => 0.5, Easing::EaseIn,
                        ))}
                    >
                        {brackets}
                    </g>

                    // Micro registration ticks along top & bottom edges of target frame
                    <text
                        x="368" y="318"
                        font-family={FONT_FAMILY}
                        font-size="14"
                        font-weight="500"
                        letter-spacing="2"
                        fill={TEXT_MUTED_COLOR}
                    >
                        "FRAME_LOCK // 1200x420"
                    </text>
                    <text
                        x="1552" y="318"
                        text-anchor="end"
                        font-family={FONT_FAMILY}
                        font-size="14"
                        font-weight="500"
                        letter-spacing="2"
                        fill={ACCENT_CYAN}
                    >
                        "BT.709 // CFR"
                    </text>
                </g>

                // Layer 4: Dynamic 4-Corner Telemetry (JetBrains Mono)
                <g font-family={FONT_FAMILY} font-size="18" font-weight="500" letter-spacing="1.5">
                    // Top-Left
                    <circle
                        cx="66" cy="64" r="6"
                        fill={ACCENT_CYAN}
                        opacity={frame.animate(fframes::timeline!(
                            at 0.0 => 0.5, animate 1.0 => 0.35, Easing::EaseInOut,
                            at 0.5 => 1.0, animate 0.35 => 1.0, Easing::EaseInOut,
                            at 1.0 => 1.5, animate 1.0 => 0.35, Easing::EaseInOut,
                            at 1.5 => 2.0, animate 0.35 => 1.0, Easing::EaseInOut,
                            at 2.0 => 2.5, animate 1.0 => 0.35, Easing::EaseInOut,
                            at 2.5 => 3.0, animate 0.35 => 1.0, Easing::EaseInOut,
                        ))}
                    />
                    <text x="84" y="70" fill={ACCENT_CYAN} font-weight="700">
                        "SYS//ONLINE"
                    </text>
                    <text x="60" y="102" fill="#FFFFFF" font-size="16">
                        {rec_label}
                    </text>
                    <text x="60" y="130" fill={TEXT_MUTED_COLOR} font-size="16">
                        {time_label}
                    </text>

                    // Top-Right
                    <text x="1860" y="70" text-anchor="end" fill={TEXT_MUTED_COLOR} font-size="16">
                        "RES: 1920x1080 | FPS: 30"
                    </text>

                    // Bottom-Left
                    <text x="60" y="1020" fill={TEXT_MUTED_COLOR} font-size="16">
                        "SHOWREEL 2026 // VECTOR ENGINE"
                    </text>

                    // Bottom-Right
                    <text x="1860" y="1020" text-anchor="end" fill={ACCENT_CYAN} font-size="16" font-weight="700">
                        "ARTIFICIAL CRAFT // #00E5FF"
                    </text>
                </g>

                // Layer 5: Center Headline ('2026 // SYSTEM ARCHIVE')
                <g
                    opacity={frame.animate(fframes::timeline!(
                        at 0.0 => 0.4, animate 0.0 => 0.0, Easing::Linear,
                        at 0.4 => 1.2, animate 0.0 => 1.0, Easing::EaseOut,
                        at 1.2 => 2.35, animate 1.0 => 1.0, Easing::Linear,
                        at 2.35 => 2.85, animate 1.0 => 0.0, Easing::EaseIn,
                    ))}
                    transform={frame.animate(fframes::timeline!(
                        at 0.0 => 0.4,
                        animate Transform::translate(0.0, 26.0) => Transform::translate(0.0, 26.0),
                        Easing::Linear,
                        at 0.4 => 1.2,
                        animate Transform::translate(0.0, 26.0) => Transform::translate(0.0, 0.0),
                        Easing::EaseOut,
                        at 1.2 => 2.35,
                        animate Transform::translate(0.0, 0.0) => Transform::translate(0.0, 0.0),
                        Easing::Linear,
                        at 2.35 => 2.85,
                        animate Transform::translate(0.0, 0.0) => Transform::translate(0.0, -18.0),
                        Easing::EaseIn,
                    ))}
                >
                    <text
                        x="960" y="556"
                        text-anchor="middle"
                        font-family={FONT_FAMILY}
                        font-size="68"
                        font-weight="700"
                        letter-spacing="8"
                        fill="#FFFFFF"
                    >
                        "2026 // SYSTEM ARCHIVE"
                    </text>
                    <line
                        x1="620" y1="590" x2="1300" y2="590"
                        stroke={ACCENT_CYAN}
                        stroke-width="2"
                    />
                    <text
                        x="960" y="626"
                        text-anchor="middle"
                        font-family={FONT_FAMILY}
                        font-size="18"
                        font-weight="500"
                        letter-spacing="6"
                        fill={ACCENT_CYAN}
                    >
                        "DETERMINISTIC SWISS CYBER-BRUTALISM HUD"
                    </text>
                </g>
            </svg>
        )
    }
}
