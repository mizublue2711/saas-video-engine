//! Standalone transparent-alpha renderer for the Beat 4 CTA peeking robot arm.
//! Reuses the exact `Arm`, `Palette`, and monochrome studio lighting from `motion_folio_arm_hook`.
//! Exports 105 straight-RGBA8 PNGs to `public/assets/showreel_2026/fframes_clips/arm_peek_alpha/`.

#[path = "../peek_story.rs"]
mod peek_story;

use std::fs::{self, File};
use std::io::BufWriter;
use std::path::Path;

use fframes::three_d::*;
use motion_folio_arm_hook::FONT;
use motion_folio_arm_hook::arm::{Arm, Expression, Palette};
use peek_story::{HEIGHT, TOTAL_FRAMES, WIDTH, sample_peek};

const OUT_DIR: &str = "public/assets/showreel_2026/fframes_clips/arm_peek_alpha";

/// Monochrome studio environment matching `lab.rs` exactly (`#1A1D24`, `#0B0D11`, `#050507`,
/// `#FFFFFF`, `#E2E8F0`, `#64748B`).
fn studio_env() -> Environment {
    Environment::Studio(Studio {
        sky: Rgb::hex(0x1a1d24),
        horizon: Rgb::hex(0x0b0d11),
        ground: Rgb::hex(0x050507),
        softboxes: vec![
            SoftBox::new(vec3(0.0, 1.0, 0.2), 18.0, 62.0, Rgb::hex(0xffffff) * 3.2),
            SoftBox::new(vec3(-0.9, 0.45, -0.3), 14.0, 52.0, Rgb::hex(0xe2e8f0) * 2.6),
            SoftBox::new(vec3(0.95, 0.35, 0.55), 12.0, 48.0, Rgb::hex(0x64748b) * 2.0),
            SoftBox::new(vec3(0.15, 0.55, 0.95), 56.0, 16.0, Rgb::hex(0xffffff) * 2.1),
        ],
        intensity: 0.78,
        rotation: 0.0,
    })
}

fn write_rgba_png(path: &Path, width: u32, height: u32, rgba: &[u8]) -> std::io::Result<()> {
    let file = File::create(path)?;
    let w = BufWriter::new(file);
    let mut encoder = png::Encoder::new(w, width, height);
    encoder.set_color(png::ColorType::Rgba);
    encoder.set_depth(png::BitDepth::Eight);
    let mut writer = encoder.write_header()?;
    writer.write_image_data(rgba)?;
    Ok(())
}

fn main() {
    fs::create_dir_all(OUT_DIR).expect("create arm_peek_alpha output dir");

    let mut scene = Scene::new();
    scene.background = Background::Transparent;
    scene.fog = None;
    scene.environment = studio_env();

    // Monochrome lighting rig matching `lab.rs` (`key #FFFFFF`, `rim_silver #E2E8F0`, `fill_slate #64748B`).
    scene.add(Node::light(Light::sun(
        Rgb::hex(0xffffff),
        3.4,
        vec3(2.2, 6.8, 4.2),
    )));
    scene.add(Node::light(Light::directional(
        Rgb::hex(0xe2e8f0),
        2.1,
        vec3(-4.2, 2.8, -2.2),
    )));
    scene.add(Node::light(Light::directional(
        Rgb::hex(0x64748b),
        1.3,
        vec3(3.8, 2.0, 2.4),
    )));
    scene.add(Node::light(Light::hemisphere(0x64748b, 0x0b0d11, 1.05)));

    let arm_rig = Arm::build(&mut scene, &Palette::new(), FONT);

    // Note: keep bloom disabled for the transparent cutout so alpha edges stay razor-clean
    // and never bleed soft halos into the CTA safe zone.
    // Disable bloom for crisp straight-alpha edges on the full unclipped robot cutout.
    let renderer = Renderer::new(WIDTH as u32, HEIGHT as u32)
        .gpu()
        .tone_mapping(ToneMapping::Neutral)
        .exposure(1.32);

    for frame in 0..TOTAL_FRAMES {
        let state = sample_peek(frame);
        let mut frame_scene = scene.clone();

        let face = Expression {
            ring: 1.6,
            status: 2.2,
            eye: 6.5,
            lid: state.lid,
            beam: 0.0,
            panic: 0.0, // Crisp monochrome #E2E8F0 eye & sensor LEDs
        };
        arm_rig.apply(&mut frame_scene, &state.q, state.gap, &face);

        // Full-arm centered framing with generous transparent alpha margin on all 4 edges.
        let camera = Camera::perspective(34.0)
            .position(vec3(0.45, 1.38, 4.95))
            .look_at(vec3(0.0, 1.02, 0.25));

        let pixels = renderer.render_pixels(&frame_scene, &camera);
        let straight_rgba = pixels.to_straight_rgba();

        let out_path = Path::new(OUT_DIR).join(format!("frame_{frame:04}.png"));
        write_rgba_png(&out_path, WIDTH as u32, HEIGHT as u32, &straight_rgba)
            .expect("write frame png");

        if frame % 15 == 0 || frame == TOTAL_FRAMES - 1 {
            println!("rendered {}/{} -> {}", frame + 1, TOTAL_FRAMES, out_path.display());
        }
    }
    println!("done: {} RGBA frames in {}", TOTAL_FRAMES, OUT_DIR);
}
