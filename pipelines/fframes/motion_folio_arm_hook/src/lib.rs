//! 2026 MOTION FOLIO HOOK: a 6-DOF robot arm with a camera eye assembles `2026 MOTION FOLIO`
//! over a pure monochrome B&W / slate-gray CAD grid background (`#050507 -> #0B0D11`).

#![allow(clippy::unreadable_literal)]

pub mod arm;
pub mod effects;
pub mod lab;
pub mod story;

use fframes::three_d::math::smoothstep;
use fframes::three_d::*;
use fframes::{AudioMap, Color, Duration, FFramesContext, Frame, Svgr, Video, include_media_dir, svgr};

use crate::arm::{Arm, Expression, Joints, Palette};
use crate::effects::{hash, noise, progress};
use crate::story::{Phase, Story};

include_media_dir!(pub struct HookMedia, "media");

pub const WIDTH: usize = 1920;
pub const HEIGHT: usize = 1080;
pub const FPS: usize = 30;

pub const FONT: &[u8] = include_bytes!("../media/Inter_18pt-ExtraBold.ttf");
pub const YEAR_Z: f32 = 0.62;
pub const WORD_Z: f32 = 1.56;
pub const RACK_Z: f32 = -1.20;

const MONO: &str = "IBM Plex Mono";
const ACCENT_SILVER: &str = "#E2E8F0";
const ACCENT_SLATE: &str = "#64748B";
const INK_LIGHT: &str = "#E2E8F0";
const ACCENT_WHITE: &str = "#FFFFFF";
const SHUTTER: f32 = 0.5;

pub struct Show {
    scene: Scene,
    arm: Arm,
    lab: lab::Lab,
    piece_nodes: Vec<NodeId>,
    dust: NodeId,
    sparks: NodeId,
    pub story: Story,
    renderer: Renderer,
    read_back: bool,
}

impl std::fmt::Debug for Show {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.debug_struct("Show").finish_non_exhaustive()
    }
}

impl Show {
    pub fn new() -> Self {
        let mut scene = Scene::new();
        let lab = lab::build(&mut scene, FONT);
        let arm = Arm::build(&mut scene, &Palette::new(), FONT);
        let story = Story::new(FONT);

        let dark_lacquer = Material::standard(0xffffff)
            .roughness(0.22)
            .metalness(0.18)
            .clearcoat(0.85)
            .emissive(0xcbd5e1, 0.52);
        let year_lacquer = Material::standard(0xffffff)
            .roughness(0.16)
            .metalness(0.15)
            .clearcoat(1.0)
            .emissive(0xffffff, 0.72);

        let piece_nodes = story
            .pieces
            .iter()
            .map(|p| {
                let mat = if p.is_accent {
                    year_lacquer.clone()
                } else {
                    dark_lacquer.clone()
                };
                scene.add(Node::mesh(p.geometry.clone(), mat))
            })
            .collect();

        let dust = scene.add(Node::particles(Vec::new(), Blending::Additive));
        let sparks = scene.add(Node::particles(Vec::new(), Blending::Additive));

        Self {
            scene,
            arm,
            lab,
            piece_nodes,
            dust,
            sparks,
            story,
            renderer: Renderer::new(WIDTH as u32, HEIGHT as u32)
                .gpu()
                .tone_mapping(ToneMapping::Neutral)
                .exposure(1.02)
                .bloom(Bloom {
                    strength: 0.45,
                    radius: 0.48,
                    threshold: 1.05,
                }),
            read_back: false,
        }
    }

    pub fn duration(&self) -> f32 {
        self.story.beats.end + 0.4
    }

    pub fn on_cpu(mut self) -> Self {
        self.renderer = self.renderer.cpu();
        self
    }

    pub fn read_back(mut self) -> Self {
        self.read_back = true;
        self
    }

    pub fn image(&self, t: f32) -> fframes::media::ImageData<'static> {
        if self.motion_blur(t) {
            let moment = |offset: f32| self.scene_at(t + offset * SHUTTER / FPS as f32);
            if self.read_back {
                return self
                    .renderer
                    .render_motion_blur_pixels(3, moment)
                    .into_image();
            }
            return self.renderer.render_motion_blur(3, moment);
        }
        let (scene, camera) = self.scene_at(t);
        if self.read_back {
            return self.renderer.render_pixels(&scene, &camera).into_image();
        }
        self.renderer.render(&scene, &camera)
    }

    fn motion_blur(&self, t: f32) -> bool {
        (self.story.beats.show_off..self.story.beats.reaction).contains(&t)
    }

    fn lights(&self, t: f32) -> f32 {
        let on = self.story.beats.lights;
        if t < on {
            return 0.0;
        }
        smoothstep(on, on + 0.45, t)
    }

    fn lagged(&self, t: f32, point: impl Fn(&Joints) -> Vec3) -> Vec3 {
        (0..5)
            .map(|k| point(&self.story.track.sample((t - k as f32 * 0.045).max(0.0)).q))
            .sum::<Vec3>()
            / 5.0
    }

    fn lagged_tip(&self, t: f32) -> Vec3 {
        self.lagged(t, |q| arm::tip(q).w_axis.truncate())
    }

    fn lagged_eye(&self, t: f32) -> Vec3 {
        self.lagged(t, arm::eye)
    }

    fn camera(&self, t: f32) -> Camera {
        let b = &self.story.beats;
        let lens = Camera::perspective(32.0);
        if t < b.work {
            let x = progress(t, 0.0, b.work);
            let eye = self.lagged_eye(t);
            lens.fov(31.0)
                .position(story::HELLO_CAMERA + vec3(0.2 * (1.0 - x), 0.04 * x, 0.3 * (1.0 - x)))
                .look_at(eye.lerp(vec3(0.0, 0.65, 0.85), 0.48))
                .focus_on(eye, 6.0)
        } else if t < b.show_off {
            let x = progress(t, b.work, b.show_off);
            let tip = self.lagged_tip(t);
            lens.fov(34.0)
                .orbit(
                    vec3(0.0, 0.58, 0.45).lerp(tip, 0.12),
                    6.95 - 0.2 * x,
                    -30.0 + 16.0 * x,
                    14.0,
                )
                .focus_on(tip, 8.0)
        } else if t < b.reaction {
            let x = progress(t, b.show_off, b.reaction);
            let camera = lens
                .fov(36.0)
                .position(vec3(3.4 - 0.25 * x, 1.68, 4.15 - 0.25 * x))
                .look_at(vec3(0.0, 0.68, 0.35))
                .focus(5.3, 5.5);
            let hits = self.story.falls.iter().flat_map(|f| &f.impacts);
            effects::shake(camera, t, hits.map(|&(at, speed)| (at, 0.42 * speed)))
        } else if t < b.recover {
            let eye = self.lagged_eye(t);
            lens.fov(28.0)
                .position(story::GUILTY_CAMERA)
                .look_at(eye.lerp(vec3(0.0, 0.6, 0.7), 0.14))
                .focus_on(eye, 13.0)
        } else if t < b.finish {
            let tip = self.lagged_tip(t);
            let piece = self.story.pieces[self.story.dropped]
                .world(t, &self.story.track, &self.story.falls)
                .w_axis
                .truncate();
            let target = piece.lerp(tip, 0.38);
            lens.fov(33.0)
                .position(vec3(2.8, 0.85, 3.05))
                .look_at(target + vec3(0.0, 0.12, 0.0))
                .focus_on(target, 9.0)
        } else if t < b.tada - 0.35 {
            let x = progress(t, b.finish, b.tada - 0.35);
            lens.orbit(vec3(0.0, 0.55, 0.45), 5.9, 26.0 - 18.0 * x, 22.0 - 4.0 * x)
                .focus(5.9, 4.5)
        } else {
            let x = smoothstep(b.tada - 0.35, b.end, t);
            lens.fov(30.0)
                .position(story::FINAL_CAMERA + vec3(0.0, -0.04 * x, -0.35 * x))
                .look_at(vec3(0.0, 0.72, 0.78))
                .focus(story::FINAL_CAMERA.z - WORD_Z - 0.35 * x, 7.0)
        }
    }

    fn dust(&self, t: f32, q: &Joints, beam: f32) -> Vec<Particle> {
        let eye = arm::eye(q);
        let axis = arm::flange(q).z_axis.truncate();
        let silver = Rgb::hex(0xe2e8f0);
        let slate = Rgb::hex(0x64748b);
        (0..2600u32)
            .filter_map(|i| {
                let r = |k: u32| hash(i * 4 + k);
                let home = vec3(-1.8 + 3.6 * r(0), 0.08 + 2.3 * r(1), -1.0 + 3.6 * r(2));
                let drift = vec3(
                    noise(i, t * 0.25),
                    noise(i + 7919, t * 0.2),
                    noise(i + 15_485, t * 0.25),
                );
                let p = home + drift * 0.09 - Vec3::Y * 0.01 * t;
                let to = p - eye;
                let distance = to.length().max(0.05);
                let cone = smoothstep(deg(18.0).cos(), deg(9.0).cos(), to.dot(axis) / distance);
                let ambient = if r(3) > 0.86 { 0.16 } else { 0.0 };
                let light = (beam * cone / (1.0 + distance * distance)).max(ambient);
                (light > 0.015).then(|| {
                    let col = if i % 3 == 0 { slate } else { silver };
                    Particle::new(p, 0.005 + 0.004 * r(3), col * (2.6 * light))
                        .opacity(light.min(0.95))
                })
            })
            .collect()
    }

    fn sparks(&self, t: f32) -> Vec<Particle> {
        let piece = &self.story.pieces[self.story.dropped];
        self.story
            .falls
            .iter()
            .flat_map(|fall| &fall.impacts)
            .enumerate()
            .filter(|&(_, &(_, speed))| speed > 0.65)
            .flat_map(|(i, &(at, speed))| {
                let center = piece
                    .world(at, &self.story.track, &self.story.falls)
                    .w_axis;
                let hit = vec3(center.x, 0.012, center.z);
                let count = (speed * 16.0).max(18.0) as u32;
                effects::sparks(hit, at, speed * 0.95, count, i as u32, t, 1.8 / FPS as f32)
            })
            .collect()
    }

    fn carrying(&self, t: f32) -> bool {
        self.story
            .pieces
            .iter()
            .any(|p| matches!(p.phase(t), Phase::Carried(_)))
    }

    pub fn scene_at(&self, t: f32) -> (Scene, Camera) {
        let mut scene = self.scene.clone();
        let light_lvl = self.lights(t);
        lab::set_lights(&mut scene, &self.lab, light_lvl);

        let mut state = self.story.track.sample(t);
        let b = &self.story.beats;

        // Nervous micro-jitter & flashing #FFFFFF gripper sensor from drop-look (f254) through recovery (f310+)
        let panic_window = (b.reaction - 0.65..b.recover).contains(&t);
        let panic_wave = if panic_window {
            let env = smoothstep(b.reaction - 0.65, b.reaction - 0.35, t)
                * (1.0 - smoothstep(b.recover - 0.2, b.recover, t));
            let jitter = (t * 36.0).sin() * 0.022 * env;
            state.q.q[4] += jitter;
            state.q.q[5] += (t * 29.0).cos() * 0.025 * env;
            (0.65 + 0.35 * (t * 18.0).sin().abs()) * env
        } else {
            0.0
        };

        let wake = b.wake;
        let booting = smoothstep(wake, wake + 0.35, t);
        let beam = 0.45 + 0.55 * (1.0 - light_lvl).clamp(0.0, 1.0);
        let face = Expression {
            ring: 1.4
                + booting * (2.1 + 0.6 * (t * 2.5).sin().max(0.0))
                + 2.4 * smoothstep(b.tada, b.tada + 0.3, t),
            status: if self.carrying(t) { 7.5 } else { 1.0 * booting },
            eye: 7.5 * smoothstep(wake + 0.05, wake + 0.35, t),
            lid: self.story.lid(t),
            beam,
            panic: panic_wave,
        };
        self.arm.apply(&mut scene, &state.q, state.gap, &face);

        let dust = self.dust(t, &state.q, beam * (face.eye / 7.5) * face.lid);
        if let Object::Particles(p) = &mut scene[self.dust].object {
            p.items = dust;
        }
        if let Object::Particles(p) = &mut scene[self.sparks].object {
            p.items = self.sparks(t);
        }

        for (piece, node) in self.story.pieces.iter().zip(&self.piece_nodes) {
            let (_, rotation, position) = piece
                .world(t, &self.story.track, &self.story.falls)
                .to_scale_rotation_translation();
            scene[*node].position = position;
            scene[*node].rotation = rotation;
            if let Some(m) = scene[*node].material_mut() {
                if piece.is_accent {
                    m.emissive_intensity = 0.72 + 0.28 * smoothstep(b.tada, b.tada + 0.4, t);
                } else {
                    m.emissive_intensity = 0.52 + 0.20 * smoothstep(b.tada, b.tada + 0.4, t);
                }
            }
        }
        (scene, self.camera(t))
    }

    /// Projected CAD tracking bracket pinned to the dropped `'L'`.
    fn marker(&self, t: f32, camera: &Camera) -> Svgr<'static> {
        let piece = &self.story.pieces[self.story.dropped];
        let lost = match piece.phase(t) {
            Phase::Falling(_) => true,
            Phase::Still(m) => *m != piece.slot,
            Phase::Carried(_) => false,
        };
        let shown = smoothstep(self.story.beats.drop + 0.18, self.story.beats.drop + 0.35, t);
        if !lost || shown <= 0.0 {
            return Svgr::empty();
        }
        let world = piece.world(t, &self.story.track, &self.story.falls);
        let center = world.transform_point3(piece.bounds.center());
        let Some(at) = camera.project(center, WIDTH as f32, HEIGHT as f32) else {
            return Svgr::empty();
        };
        let size = camera.pixel_size(center, 0.36, HEIGHT as f32).clamp(48.0, 260.0);
        let (x0, y0) = (at.x - size * 0.5, at.y - size * 0.5);
        let (x1, y1) = (x0 + size, y0 + size);
        let corner = (size * 0.24).max(10.0);
        let corners = format!(
            "M{x0} {} V{y0} H{} M{} {y0} H{x1} V{} M{x1} {} V{y1} H{} M{} {y1} H{x0} V{}",
            y0 + corner,
            x0 + corner,
            x1 - corner,
            y0 + corner,
            y1 - corner,
            x1 - corner,
            x0 + corner,
            y1 - corner,
        );
        let slot = piece.slot.transform_point3(piece.bounds.center());
        let away = format!("{:.2}M OFFSET", center.distance(slot));
        let col = if (self.story.beats.reaction..self.story.beats.recover).contains(&t) {
            ACCENT_WHITE
        } else {
            ACCENT_SILVER
        };
        svgr!(
            <g opacity={shown} font-family={MONO} fill={col}>
                <path d={corners} fill="none" stroke={col} stroke-width="2" />
                <text x={x1 + 12.0} y={y0 + 14.0} font-weight="600" font-size="14" letter-spacing="2">"TARGET  \"L\""</text>
                <text x={x1 + 12.0} y={y0 + 34.0} font-weight="400" font-size="12" letter-spacing="1.5" opacity="0.85">{away}</text>
            </g>
        )
    }

    /// Dark Digital SVG background (`#050507 -> #0B0D11`) with 1px CAD grid and subtle glows.
    fn background_svg(&self) -> Svgr<'static> {
        let mut lines = String::new();
        // 1px minor CAD grid every 60px
        for x in (0..=WIDTH).step_by(60) {
            lines.push_str(&format!("M{x} 0 V{HEIGHT} "));
        }
        for y in (0..=HEIGHT).step_by(60) {
            lines.push_str(&format!("M0 {y} H{WIDTH} "));
        }
        let mut major = String::new();
        // Major CAD divisions every 240px
        for x in (0..=WIDTH).step_by(240) {
            major.push_str(&format!("M{x} 0 V{HEIGHT} "));
        }
        for y in (0..=HEIGHT).step_by(240) {
            major.push_str(&format!("M0 {y} H{WIDTH} "));
        }
        svgr!(
            <g>
                <defs>
                    <linearGradient id="bgGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                        <stop offset="0%" stop-color="#07080B" />
                        <stop offset="100%" stop-color="#101319" />
                    </linearGradient>
                    <radialGradient id="topGlow" cx="24%" cy="32%" r="54%">
                        <stop offset="0%" stop-color={ACCENT_WHITE} stop-opacity="0.065" />
                        <stop offset="100%" stop-color={ACCENT_WHITE} stop-opacity="0.0" />
                    </radialGradient>
                    <radialGradient id="sideGlow" cx="76%" cy="58%" r="50%">
                        <stop offset="0%" stop-color={ACCENT_SLATE} stop-opacity="0.10" />
                        <stop offset="100%" stop-color={ACCENT_SLATE} stop-opacity="0.0" />
                    </radialGradient>
                </defs>
                <rect x="0" y="0" width={WIDTH} height={HEIGHT} fill="url(#bgGrad)" />
                <rect x="0" y="0" width={WIDTH} height={HEIGHT} fill="url(#topGlow)" />
                <rect x="0" y="0" width={WIDTH} height={HEIGHT} fill="url(#sideGlow)" />
                <path d={lines} fill="none" stroke={ACCENT_SLATE} stroke-width="1" stroke-opacity="0.08" />
                <path d={major} fill="none" stroke={ACCENT_SLATE} stroke-width="1" stroke-opacity="0.16" />
                <path d="M40 80 V40 H80 M1840 40 H1880 V80 M40 1000 V1040 H80 M1840 1040 H1880 V1000"
                      fill="none" stroke={ACCENT_SILVER} stroke-width="1.5" stroke-opacity="0.45" />
            </g>
        )
    }

    fn overlay(&self, t: f32) -> Svgr<'static> {
        let placed = self
            .story
            .pieces
            .iter()
            .filter(|p| matches!(p.phase(t), Phase::Still(m) if *m == p.slot))
            .count();
        let b = &self.story.beats;
        let ui = 0.92 * (1.0 - smoothstep(b.end - 0.5, b.end, t));
        let shown: Vec<_> = self.story.log.iter().filter(|l| l.t <= t).collect();
        let tail = &shown[shown.len().saturating_sub(4)..];
        let lines: Vec<Svgr> = tail
            .iter()
            .enumerate()
            .map(|(i, line)| {
                let chars = (((t - line.t) * 52.0) as usize).min(line.text.len());
                let text: String = line.text.chars().take(chars).collect();
                let y = 1004.0 - (tail.len() - 1 - i) as f32 * 22.0;
                let fade = 0.4 + 0.6 * (i as f32 + 1.0) / tail.len() as f32;
                let color = if line.alert { ACCENT_WHITE } else { INK_LIGHT };
                let cursor = if i == tail.len() - 1 && (t * 2.5).fract() < 0.5 { "_" } else { "" };
                svgr!(<text x="72" y={y} fill={color} opacity={fade}>{format!("> {text}{cursor}")}</text>)
            })
            .collect();
        let caption = smoothstep(b.tada, b.tada + 0.35, t);
        let panic_banner = if (b.reaction..b.recover).contains(&t) {
            0.88 * (0.65 + 0.35 * (t * 14.0).sin().abs())
        } else {
            0.0
        };
        svgr!(
            <g>
                <g opacity={ui} font-family={MONO} font-weight="600" font-size="13" letter-spacing="2.8" fill={INK_LIGHT}>
                    <text x="72" y="76" fill={ACCENT_WHITE}>"ARTIFICIAL CRAFT // AC-26"</text>
                    <text x="72" y="96" opacity="0.58">"MF-ARM 26  /  2026 HOOK"</text>
                    <text x="1848" y="76" text-anchor="end">{format!("{placed:02} / {:02}", self.story.pieces.len())}</text>
                    <text x="1848" y="96" text-anchor="end" fill={ACCENT_SLATE} opacity="0.95">"GLYPHS LOCKED"</text>
                    <g font-weight="400" font-size="14" letter-spacing="1.4">{lines}</g>
                </g>
                <g opacity={panic_banner} font-family={MONO}>
                    <rect x="1420" y="132" width="428" height="36" rx="4" fill="#0B0D11" fill-opacity="0.90" stroke="#5322FF" stroke-width="1.6" />
                    <text x="1634" y="155" text-anchor="middle" font-weight="600" font-size="13" letter-spacing="2.5" fill={ACCENT_WHITE}>"! GRIP SLIP / EYE CONTACT !"</text>
                </g>
                <g opacity={caption} font-family={MONO} fill={INK_LIGHT}>
                    <rect x="928" y="966" width="64" height="2" fill={ACCENT_WHITE} />
                    <text x="960" y="998" text-anchor="middle" font-weight="600" font-size="13" letter-spacing="6" opacity="0.82">"2026 MOTION FOLIO"</text>
                    <text x="960" y="1020" text-anchor="middle" font-weight="400" font-size="11" letter-spacing="4" opacity="0.55">"ARTIFICIAL CRAFT // AC-26"</text>
                </g>
            </g>
        )
    }
}

impl Default for Show {
    fn default() -> Self {
        Self::new()
    }
}

impl Video for Show {
    const FPS: usize = FPS;
    const WIDTH: usize = WIDTH;
    const HEIGHT: usize = HEIGHT;
    const BACKGROUND_COLOR: Color = Color::hex("#07080B");

    fn duration(&self) -> Duration<'_> {
        Duration::Seconds(Show::duration(self))
    }

    fn audio(&self) -> AudioMap<'_> {
        AudioMap::none()
    }

    fn render_frame<'a>(&'a self, frame: Frame, _ctx: &FFramesContext<'a, '_>) -> Svgr<'a> {
        let t = frame.seconds();
        let bg = self.background_svg();
        let image = self.image(t);
        let marker = self.marker(t, &self.camera(t));
        let overlay = self.overlay(t);
        svgr!(
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080" width={WIDTH} height={HEIGHT}>
                {bg}
                <image href={image.href()} x="0" y="0" width="1920" height="1080" />
                {marker}
                {overlay}
            </svg>
        )
    }
}
