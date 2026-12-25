use fframes::Svgr;

pub const VIDEO_WIDTH: usize = 1920;
pub const VIDEO_HEIGHT: usize = 1080;
pub const VIDEO_FPS: usize = 30;

pub const BG_COLOR: &str = "#0B0D11";
pub const ACCENT_CYAN: &str = "#00E5FF";
pub const ACCENT_CYAN_SOFT: &str = "rgba(0, 229, 255, 0.42)";
pub const ACCENT_CYAN_DIM: &str = "rgba(0, 229, 255, 0.22)";
pub const ACCENT_CYAN_FAINT: &str = "rgba(0, 229, 255, 0.08)";
pub const GRID_LINE_COLOR: &str = "rgba(255, 255, 255, 0.05)";
pub const CROSSHAIR_COLOR: &str = "rgba(0, 229, 255, 0.15)";
pub const BORDER_MUTED_COLOR: &str = "rgba(255, 255, 255, 0.18)";
pub const TEXT_PRIMARY_COLOR: &str = "#FFFFFF";
pub const TEXT_MUTED_COLOR: &str = "rgba(255, 255, 255, 0.60)";
pub const TEXT_DIM_COLOR: &str = "rgba(255, 255, 255, 0.34)";
pub const FONT_FAMILY: &str = "JetBrains Mono";

pub const GRID_STEP: usize = 40;

pub fn build_grid_lines() -> Vec<Svgr<'static>> {
    let mut lines =
        Vec::with_capacity((VIDEO_WIDTH / GRID_STEP) + (VIDEO_HEIGHT / GRID_STEP) + 2);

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

pub fn corner_brackets(x0: f32, y0: f32, w: f32, h: f32, len: f32, stroke: &str, sw: &str) -> Svgr<'static> {
    let x1 = x0 + w;
    let y1 = y0 + h;

    let tl = format!("M {x0} {} L {x0} {y0} L {} {y0}", y0 + len, x0 + len);
    let tr = format!("M {} {y0} L {x1} {y0} L {x1} {}", x1 - len, y0 + len);
    let bl = format!("M {x0} {} L {x0} {y1} L {} {y1}", y1 - len, x0 + len);
    let br = format!("M {} {y1} L {x1} {y1} L {x1} {}", x1 - len, y1 - len);

    let stroke_owned = stroke.to_owned();
    let sw_owned = sw.to_owned();

    fframes::svgr!(
        <g fill="none" stroke={stroke_owned} stroke-width={sw_owned}>
            <path d={tl} />
            <path d={tr} />
            <path d={bl} />
            <path d={br} />
        </g>
    )
}

pub fn clamp01(v: f32) -> f32 {
    v.clamp(0.0, 1.0)
}

pub fn ease_out_cubic(t: f32) -> f32 {
    let t = clamp01(t);
    1.0 - (1.0 - t).powi(3)
}

pub fn ease_in_out_cubic(t: f32) -> f32 {
    let t = clamp01(t);
    if t < 0.5 {
        4.0 * t * t * t
    } else {
        1.0 - (-2.0 * t + 2.0).powi(3) / 2.0
    }
}

pub fn ease_out_expo(t: f32) -> f32 {
    let t = clamp01(t);
    if t >= 1.0 {
        1.0
    } else {
        1.0 - 2.0_f32.powf(-10.0 * t)
    }
}

pub fn lerp(a: f32, b: f32, t: f32) -> f32 {
    a + (b - a) * t
}
