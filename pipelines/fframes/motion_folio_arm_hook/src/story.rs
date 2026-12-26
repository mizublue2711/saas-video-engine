//! Performance timeline for the 2026 Motion Folio arm hook:
//! - `"2026"` rests on the elevated violet-trimmed plinth at `z = YEAR_Z`.
//! - `"MOTION"` is already seated on the front row at `z = WORD_Z`.
//! - The arm wakes up, places `'F'` and `'O'`, shows off with `'L'` and accidentally drops it,
//!   freezes, looks nervously straight into the camera (jitter + rapid blink + panic pulse),
//!   recovers `'L'`, finishes `'I'` and `'O'`, and bows behind the complete title.

use fframes::three_d::math::smoothstep;
use fframes::three_d::*;

use crate::arm::{self, Joints, OPEN, frame, looking, solve, tool_down};

#[derive(Debug, Clone, Copy, PartialEq)]
pub enum Ease {
    Smooth,
    Out,
    In,
    OutBack(f32),
    InBack(f32),
}

impl Ease {
    pub fn apply(self, x: f32) -> f32 {
        let x = x.clamp(0.0, 1.0);
        match self {
            Ease::Smooth => x * x * x * (x * (x * 6.0 - 15.0) + 10.0),
            Ease::Out => 1.0 - (1.0 - x).powi(3),
            Ease::In => x * x * x,
            Ease::OutBack(s) => 1.0 + (s + 1.0) * (x - 1.0).powi(3) + s * (x - 1.0).powi(2),
            Ease::InBack(s) => (s + 1.0) * x * x * x - s * x * x,
        }
    }
}

#[derive(Debug, Clone, Copy)]
pub struct Key {
    pub t: f32,
    pub q: Joints,
    pub gap: f32,
    pub ease: Ease,
    pub alive: f32,
}

#[derive(Debug, Clone, Copy)]
pub struct ArmState {
    pub q: Joints,
    pub gap: f32,
}

#[derive(Debug, Clone, Default)]
pub struct Track {
    pub keys: Vec<Key>,
}

impl Track {
    pub fn sample(&self, t: f32) -> ArmState {
        let k = self.keys.partition_point(|k| k.t <= t);
        let (q, gap, alive) = if k == 0 {
            let f = &self.keys[0];
            (f.q, f.gap, f.alive)
        } else if k >= self.keys.len() {
            let l = &self.keys[self.keys.len() - 1];
            (l.q, l.gap, l.alive)
        } else {
            let (a, b) = (&self.keys[k - 1], &self.keys[k]);
            let s = (t - a.t) / (b.t - a.t).max(1e-6);
            let x = b.ease.apply(s);
            let linear = s.clamp(0.0, 1.0);
            (
                a.q.lerp(&b.q, x),
                a.gap + (b.gap - a.gap) * x,
                a.alive + (b.alive - a.alive) * linear,
            )
        };
        let idle = [
            0.032 * (t * 1.4).sin(),
            0.028 * (t * 1.8 + 1.0).sin(),
            0.036 * (t * 2.2 + 2.0).sin(),
            0.045 * (t * 0.95 + 3.0).sin(),
            0.06 * (t * 1.15 + 0.5).sin(),
            0.038 * (t * 0.75 + 1.5).sin(),
        ];
        ArmState {
            q: q.add(idle.map(|v| v * alive)),
            gap,
        }
    }
}

#[derive(Debug, Clone)]
pub enum Phase {
    Still(Mat4),
    Carried(Mat4),
    Falling(usize),
}

#[derive(Debug, Clone)]
pub struct Fall {
    pub start: f32,
    pub frames: Vec<Mat4>,
    pub impacts: Vec<(f32, f32)>,
}

impl Fall {
    pub const RATE: f32 = 480.0;

    pub fn at(&self, t: f32) -> Mat4 {
        let x = ((t - self.start) * Self::RATE).max(0.0);
        let i = (x as usize).min(self.frames.len() - 1);
        let j = (i + 1).min(self.frames.len() - 1);
        let f = (x - i as f32).clamp(0.0, 1.0);
        let (sa, ra, ta) = self.frames[i].to_scale_rotation_translation();
        let (_, rb, tb) = self.frames[j].to_scale_rotation_translation();
        Mat4::from_scale_rotation_translation(sa, ra.slerp(rb, f), ta.lerp(tb, f))
    }

    pub fn end(&self) -> f32 {
        self.start + self.frames.len() as f32 / Self::RATE
    }
}

#[derive(Debug, Clone)]
pub struct Piece {
    pub geometry: Geometry,
    pub bounds: Aabb,
    pub ch: char,
    pub is_accent: bool,
    pub slot: Mat4,
    pub rack: Mat4,
    pub top: Vec3,
    pub stem: (Vec3, f32),
    pub phases: Vec<(f32, Phase)>,
}

impl Piece {
    pub fn phase(&self, t: f32) -> &Phase {
        let i = self
            .phases
            .partition_point(|(s, _)| *s <= t)
            .saturating_sub(1);
        &self.phases[i].1
    }

    pub fn world(&self, t: f32, track: &Track, falls: &[Fall]) -> Mat4 {
        match self.phase(t) {
            Phase::Still(m) => *m,
            Phase::Carried(rel) => arm::tip(&track.sample(t).q) * *rel,
            Phase::Falling(f) => falls[*f].at(t),
        }
    }
}

#[derive(Debug, Clone)]
pub struct LogLine {
    pub t: f32,
    pub text: &'static str,
    pub alert: bool,
}

#[derive(Debug, Clone, Copy, Default)]
pub struct Beats {
    pub lights: f32,
    pub wake: f32,
    pub work: f32,
    pub show_off: f32,
    pub drop: f32,
    pub reaction: f32,
    pub glance: f32,
    pub recover: f32,
    pub placed_drop: f32,
    pub finish: f32,
    pub tada: f32,
    pub end: f32,
}

pub struct Story {
    pub track: Track,
    pub pieces: Vec<Piece>,
    pub falls: Vec<Fall>,
    pub log: Vec<LogLine>,
    pub blinks: Vec<f32>,
    pub beats: Beats,
    /// Index in `pieces` of the dropped letter (`'L'` in `FOLIO`).
    pub dropped: usize,
    /// Index in `pieces` of the very last letter placed (`'O'` in `FOLIO`).
    pub last_piece: usize,
}

pub const GUILTY_CAMERA: Vec3 = Vec3::new(0.42, 1.32, 3.05);
pub const FINAL_CAMERA: Vec3 = Vec3::new(0.0, 1.38, 7.15);
pub const HELLO_CAMERA: Vec3 = Vec3::new(3.15, 1.24, 5.05);

struct Director {
    track: Track,
    t: f32,
}

impl Director {
    fn last(&self) -> Key {
        *self.track.keys.last().expect("first key")
    }

    fn key(&mut self, dt: f32, q: Joints, gap: f32, ease: Ease, alive: f32) {
        self.t += dt;
        self.track.keys.push(Key {
            t: self.t,
            q,
            gap,
            ease,
            alive,
        });
    }

    fn pose(
        &mut self,
        dt: f32,
        tip: Vec3,
        rotation: Quat,
        gap: f32,
        ease: Ease,
        alive: f32,
    ) -> Joints {
        let q = solve(tip, rotation, &self.last().q);
        self.key(dt, q, gap, ease, alive);
        q
    }

    fn look(
        &mut self,
        dt: f32,
        at: Vec3,
        target: Vec3,
        roll: f32,
        ease: Ease,
        alive: f32,
    ) -> Joints {
        let gap = self.last().gap;
        self.pose(dt, at, looking(target - at, roll), gap, ease, alive)
    }

    fn hold(&mut self, dt: f32, alive: f32) {
        let k = self.last();
        self.key(dt, k.q, k.gap, Ease::Smooth, alive);
    }

    fn gap(&mut self, dt: f32, gap: f32) {
        let k = self.last();
        self.key(dt, k.q, gap, Ease::Out, 0.0);
    }

    fn joints(&mut self, dt: f32, offsets: [f32; 6], ease: Ease, alive: f32) {
        let k = self.last();
        self.key(dt, k.q.add(offsets), k.gap, ease, alive);
    }
}

fn spans(shapes: &[Shape], y: f32) -> Vec<(f32, f32)> {
    let mut xs = Vec::new();
    for shape in shapes {
        for contour in std::iter::once(&shape.outer).chain(&shape.holes) {
            for i in 0..contour.len() {
                let (a, b) = (contour[i], contour[(i + 1) % contour.len()]);
                if (a.y > y) != (b.y > y) {
                    xs.push(a.x + (y - a.y) * (b.x - a.x) / (b.y - a.y));
                }
            }
        }
    }
    xs.sort_by(f32::total_cmp);
    xs.as_chunks::<2>().0.iter().map(|c| (c[0], c[1])).collect()
}

fn simulate_fall(start: f32, m0: Mat4, v0: Vec3, w0: Vec3, bounds: &Aabb) -> Fall {
    let corners = bounds.corners();
    let (_, mut rot, mut pos) = m0.to_scale_rotation_translation();
    let (mut v, mut w) = (v0, w0);
    let dt = 1.0 / Fall::RATE;
    let mut frames = Vec::new();
    let mut impacts = Vec::new();
    let mut t = 0.0;
    let mut settling: Option<(f32, Quat, Vec3)> = None;
    loop {
        frames.push(Mat4::from_rotation_translation(rot, pos));
        if let Some((since, from_rot, from_pos)) = settling {
            let x = ((t - since) / 0.42).min(1.0);
            let up = rot * Vec3::Y;
            let heading = vec3(up.x, 0.0, up.z).normalize_or(Vec3::NEG_Z);
            let target_rot = Quat::from_mat3(&Mat3::from_cols(
                heading.cross(Vec3::Y).normalize(),
                heading,
                Vec3::Y,
            ));
            let e = 1.0 - (1.0 - x).powi(3);
            rot = from_rot.slerp(target_rot, e);
            let slide = from_pos + v * 0.1 * e;
            pos = vec3(slide.x, 0.0, slide.z);
            let lowest = corners
                .iter()
                .map(|c| (rot * *c).y)
                .fold(f32::INFINITY, f32::min);
            pos.y = -lowest + (1.0 - e) * 0.025 * (x * 20.0).sin().abs();
            if x >= 1.0 {
                frames.push(Mat4::from_rotation_translation(rot, pos));
                break;
            }
        } else {
            v.y -= 9.81 * dt;
            pos += v * dt;
            rot = (Quat::from_scaled_axis(w * dt) * rot).normalize();
            let lowest = corners
                .iter()
                .map(|c| (rot * *c + pos).y)
                .fold(f32::INFINITY, f32::min);
            if lowest < 0.0 && v.y < 0.0 {
                pos.y -= lowest;
                impacts.push((start + t, -v.y));
                v.y = -v.y * 0.32;
                v.x *= 0.52;
                v.z *= 0.52;
                w = w * 0.45 + vec3(v.z, 0.0, -v.x) * 3.0;
                if impacts.len() >= 2 || v.y < 0.65 {
                    settling = Some((t, rot, pos));
                }
            }
        }
        t += dt;
        if t > 3.5 {
            break;
        }
    }
    Fall {
        start,
        frames,
        impacts,
    }
}

/// Builds glyph pieces for a centered horizontal text line, skipping spaces.
fn layout_line(
    font: &[u8],
    text: &str,
    size: f32,
    depth: f32,
    tracking: f32,
    base_y: f32,
    z: f32,
    is_accent: bool,
) -> Vec<(Piece, char)> {
    let glyphs =
        Geometry::text_glyphs(font, text, size, depth, 0.008).expect("font has glyphs");
    let shapes = Geometry::text_shapes(font, text, size, 0.0).expect("font has shapes");
    let count = glyphs.len();
    let total_w = glyphs
        .last()
        .map_or(0.0, |g| g.origin.x + g.advance)
        + tracking * count.saturating_sub(1) as f32;

    let chars: Vec<char> = text.chars().filter(|c| !c.is_whitespace()).collect();
    glyphs
        .into_iter()
        .zip(shapes)
        .enumerate()
        .map(|(i, (glyph, outline))| {
            let ch = chars.get(i).copied().unwrap_or('?');
            let bounds = glyph.geometry.bounds();
            let top_y = bounds.max.y;
            let near: Vec<f32> = glyph
                .geometry
                .positions
                .iter()
                .filter(|p| p.y > top_y - 0.03)
                .map(|p| p.x)
                .collect();
            let grip_x = near.iter().sum::<f32>() / near.len().max(1) as f32;
            let stem_y = 0.35 * (bounds.max.y - bounds.min.y) + bounds.min.y;
            let stem = spans(&outline.shapes, stem_y)
                .last()
                .map_or((vec3(bounds.center().x, stem_y, 0.0), 0.04), |&(a, b)| {
                    (vec3(f32::midpoint(a, b), stem_y, 0.0), (b - a) * 0.5)
                });
            let slot = Mat4::from_translation(vec3(
                glyph.origin.x + i as f32 * tracking - total_w * 0.5,
                base_y,
                z,
            ));
            let piece = Piece {
                geometry: glyph.geometry,
                bounds,
                ch,
                is_accent,
                slot,
                rack: slot,
                top: vec3(grip_x, top_y - 0.025, 0.0),
                stem,
                phases: vec![(0.0, Phase::Still(slot))],
            };
            (piece, ch)
        })
        .collect()
}

impl Story {
    pub fn new(font: &[u8]) -> Story {
        let mut pieces: Vec<Piece> = Vec::new();

        // Row 1: "2026" seated proudly high on the elevated violet-trimmed plinth
        for (p, _) in layout_line(font, "2026", 0.56, 0.11, 0.045, 0.42, crate::YEAR_Z, true) {
            pieces.push(p);
        }

        // Row 2: "MOTION FOLIO" (two-word spacing synthesized by offsetting both halves cleanly)
        let motion_size = 0.36;
        let motion_depth = 0.095;
        let motion_track = 0.024;
        let word_gap = 0.24;

        let motion_raw = layout_line(
            font,
            "MOTION",
            motion_size,
            motion_depth,
            motion_track,
            0.0,
            crate::WORD_Z,
            false,
        );
        let folio_raw = layout_line(
            font,
            "FOLIO",
            motion_size,
            motion_depth,
            motion_track,
            0.0,
            crate::WORD_Z,
            false,
        );

        let motion_min_x = motion_raw
            .iter()
            .map(|(p, _)| p.slot.w_axis.x + p.bounds.min.x)
            .fold(f32::INFINITY, f32::min);
        let motion_max_x = motion_raw
            .iter()
            .map(|(p, _)| p.slot.w_axis.x + p.bounds.max.x)
            .fold(f32::NEG_INFINITY, f32::max);
        let folio_min_x = folio_raw
            .iter()
            .map(|(p, _)| p.slot.w_axis.x + p.bounds.min.x)
            .fold(f32::INFINITY, f32::min);
        let folio_max_x = folio_raw
            .iter()
            .map(|(p, _)| p.slot.w_axis.x + p.bounds.max.x)
            .fold(f32::NEG_INFINITY, f32::max);

        let motion_w = motion_max_x - motion_min_x;
        let folio_w = folio_max_x - folio_min_x;
        let row_w = motion_w + word_gap + folio_w;
        let left_edge = -row_w * 0.5;

        let motion_shift = left_edge - motion_min_x;
        let folio_shift = (left_edge + motion_w + word_gap) - folio_min_x;

        for (mut p, _) in motion_raw {
            p.slot = Mat4::from_translation(vec3(motion_shift, 0.0, 0.0)) * p.slot;
            p.rack = p.slot;
            p.phases = vec![(0.0, Phase::Still(p.slot))];
            pieces.push(p);
        }

        // The 5 active pieces of "FOLIO" wait on the rear dark rack.
        let folio_start = pieces.len();
        let rack_order = [2usize, 0, 4, 1, 3];
        for (i, (mut p, _)) in folio_raw.into_iter().enumerate() {
            p.slot = Mat4::from_translation(vec3(folio_shift, 0.0, 0.0)) * p.slot;
            let rack_slot = rack_order.iter().position(|&r| r == i).unwrap_or(i) as f32;
            let rack_x = -1.16 + rack_slot * 0.58 - p.bounds.center().x;
            p.rack = Mat4::from_translation(vec3(rack_x, 0.02, crate::RACK_Z));
            p.phases = vec![(0.0, Phase::Still(p.rack))];
            pieces.push(p);
        }

        let f_idx = folio_start;
        let o1_idx = folio_start + 1;
        let l_idx = folio_start + 2; // Hero dropped piece: 'L'
        let i_idx = folio_start + 3;
        let o2_idx = folio_start + 4;

        let mut log: Vec<LogLine> = Vec::new();
        let mut blinks = Vec::new();
        let mut falls = Vec::new();
        let mut beats = Beats::default();
        let say = |log: &mut Vec<LogLine>, t: f32, text: &'static str, alert: bool| {
            log.push(LogLine { t, text, alert });
        };

        // ---- Wake up in dark digital space
        let asleep = solve(
            vec3(0.05, 0.28, 0.92),
            looking(vec3(0.05, -0.9, 0.5), 0.2),
            &Joints {
                q: [0.0, 0.35, 0.95, 0.0, 0.75, 0.0],
            },
        );
        let mut d = Director {
            track: Track {
                keys: vec![Key {
                    t: 0.0,
                    q: asleep,
                    gap: 0.03,
                    ease: Ease::Smooth,
                    alive: 0.15,
                }],
            },
            t: 0.0,
        };

        beats.wake = 0.25;
        say(&mut log, 0.25, "BOOT  MF-ARM 26 ...... OK", false);
        d.hold(0.55, 0.18);
        d.look(
            0.7,
            vec3(0.15, 1.25, 0.95),
            HELLO_CAMERA,
            0.22,
            Ease::OutBack(1.1),
            0.35,
        );
        beats.lights = d.t - 0.3;
        blinks.push(d.t + 0.05);
        say(&mut log, d.t, "TASK  ASSEMBLE 2026 MOTION FOLIO", false);
        d.gap(0.18, OPEN);
        d.look(
            0.4,
            vec3(-0.15, 1.4, -0.35),
            vec3(0.0, 0.25, crate::RACK_Z),
            -0.1,
            Ease::Smooth,
            0.2,
        );
        beats.work = d.t;

        // ---- Quick confident placement of 'F' and 'O'
        let carry = 0.62;
        let rot = tool_down(Vec3::Z);
        let pick_place = |d: &mut Director, pieces: &mut [Piece], i: usize, pace: f32| -> f32 {
            let grab = pieces[i].rack.transform_point3(pieces[i].top);
            let place = pieces[i].slot.transform_point3(pieces[i].top);
            d.pose(0.52 * pace, grab + Vec3::Y * carry, rot, OPEN, Ease::Smooth, 0.0);
            d.pose(0.22 * pace, grab, rot, OPEN, Ease::Smooth, 0.0);
            d.gap(0.1 * pace, 0.054);
            let t_grab = d.t - 0.03 * pace;
            let rel = arm::tip(&d.track.sample(t_grab).q).inverse() * pieces[i].rack;
            pieces[i].phases.push((t_grab, Phase::Carried(rel)));
            d.pose(
                0.22 * pace,
                grab + Vec3::Y * carry,
                rot,
                0.054,
                Ease::OutBack(0.6),
                0.0,
            );
            d.pose(0.54 * pace, place + Vec3::Y * carry, rot, 0.054, Ease::Smooth, 0.0);
            d.pose(0.22 * pace, place, rot, 0.054, Ease::In, 0.0);
            let t_place = d.t;
            let slot = pieces[i].slot;
            pieces[i].phases.push((t_place, Phase::Still(slot)));
            d.gap(0.08 * pace, OPEN);
            d.pose(0.18 * pace, place + Vec3::Y * 0.3, rot, OPEN, Ease::Out, 0.15);
            t_place
        };

        let tf = pick_place(&mut d, &mut pieces, f_idx, 0.85);
        say(&mut log, tf, "PLACE  F ............. OK", false);
        let to1 = pick_place(&mut d, &mut pieces, o1_idx, 0.72);
        say(&mut log, to1, "PLACE  O ............. OK", false);

        // ---- Show off with 'L' -> slip and tumble!
        beats.show_off = d.t;
        let grab_l = pieces[l_idx].rack.transform_point3(pieces[l_idx].top);
        d.pose(0.45, grab_l + Vec3::Y * carry, rot, OPEN, Ease::Smooth, 0.0);
        d.pose(0.2, grab_l, rot, OPEN, Ease::Smooth, 0.0);
        d.gap(0.09, 0.054);
        let t_grab_l = d.t - 0.03;
        let rel_l = arm::tip(&d.track.sample(t_grab_l).q).inverse() * pieces[l_idx].rack;
        pieces[l_idx].phases.push((t_grab_l, Phase::Carried(rel_l)));
        say(&mut log, d.t, "PLACE  L  (FLOURISH)", false);

        let high = grab_l + vec3(0.0, 0.98, 0.25);
        d.pose(0.28, high, rot, 0.054, Ease::OutBack(0.8), 0.0);
        d.joints(0.22, [0.1, -0.08, -0.08, 0.0, 0.0, -0.55], Ease::Smooth, 0.0);
        let swing_from = d.t;
        let target_above = pieces[l_idx].slot.transform_point3(pieces[l_idx].top) + Vec3::Y * carry;
        let mut q = solve(target_above + vec3(0.18, 0.22, 0.0), rot, &d.last().q);
        q.q[5] += std::f32::consts::TAU * 1.4;
        d.key(0.82, q, 0.054, Ease::InBack(0.25), 0.0);

        let t_drop = swing_from + 0.54;
        beats.drop = t_drop;
        let dt = 1.0 / 240.0;
        let at = |t: f32| arm::tip(&d.track.sample(t).q) * rel_l;
        let (m0, ma, mb) = (at(t_drop), at(t_drop - dt), at(t_drop + dt));
        let v0 = (mb.w_axis - ma.w_axis).truncate() / (2.0 * dt);
        let (_, ra, _) = ma.to_scale_rotation_translation();
        let (_, rb, _) = mb.to_scale_rotation_translation();
        let w0 = (rb * ra.inverse()).to_scaled_axis() / (2.0 * dt);
        let landing = vec3(1.18, 0.0, 0.28);
        let p0 = m0.w_axis.truncate();
        let vy = v0.y.clamp(-0.4, 1.35);
        let flight = (vy + (vy * vy + 2.0 * 9.81 * p0.y).sqrt()) / 9.81;
        let reach = (landing - p0) * 0.88 / flight;
        let fall = simulate_fall(t_drop, m0, vec3(reach.x, vy, reach.z), w0 * 0.65, &pieces[l_idx].bounds);
        let lying = *fall.frames.last().expect("fall frames");
        let fall_end = fall.end();
        falls.push(fall);
        pieces[l_idx].phases.push((t_drop, Phase::Falling(0)));
        pieces[l_idx].phases.push((fall_end, Phase::Still(lying)));
        say(&mut log, t_drop + 0.04, "ERR 0x4C  GRIP SLIP DETECTED", true);

        // ---- Freeze -> look at dropped 'L' -> nervous whip-turn straight into camera!
        d.gap(0.14, OPEN);
        d.hold(0.45, 0.0);
        let letter_at = lying.transform_point3(pieces[l_idx].bounds.center());
        let head_pos = arm::tip(&d.last().q).w_axis.truncate();
        d.look(
            0.55,
            head_pos + vec3(0.0, -0.1, 0.0),
            letter_at,
            0.18,
            Ease::Smooth,
            0.05,
        );
        say(&mut log, d.t, "STATUS  ...UH OH", false);
        d.hold(0.32, 0.1);

        beats.reaction = d.t;
        let guilty = vec3(0.28, 1.28, 1.18);
        d.look(0.42, guilty, GUILTY_CAMERA, -0.22, Ease::OutBack(0.7), 0.0);
        blinks.push(d.t + 0.18);
        blinks.push(d.t + 0.34);
        d.hold(0.65, 0.0);
        // Quick guilty glance back down at the fallen 'L' and snap right back to camera!
        beats.glance = d.t;
        d.look(0.14, guilty, letter_at, 0.12, Ease::Out, 0.0);
        d.hold(0.18, 0.0);
        d.look(0.14, guilty, GUILTY_CAMERA, -0.2, Ease::OutBack(0.8), 0.0);
        blinks.push(d.t + 0.12);
        say(&mut log, d.t, "ALERT  CAMERA SAW THAT", true);
        d.hold(0.35, 0.0);
        d.joints(0.42, [0.0, 0.14, 0.22, 0.0, 0.32, 0.0], Ease::Smooth, 0.0);
        beats.recover = d.t;

        // ---- Hasty careful recovery of 'L'
        say(&mut log, d.t, "RETRY  L  (GENTLY)", false);
        let (stem_center, stem_half) = pieces[l_idx].stem;
        let stem_world = lying.transform_point3(stem_center);
        let (_, lying_rot, _) = lying.to_scale_rotation_translation();
        let grab_rot = lying_rot * frame(Vec3::X, Vec3::NEG_Z);

        d.look(
            0.55,
            stem_world + vec3(0.0, 0.5, 0.22),
            stem_world,
            0.22,
            Ease::Smooth,
            0.05,
        );
        d.pose(0.42, stem_world + Vec3::Y * 0.26, grab_rot, OPEN, Ease::Smooth, 0.0);
        d.pose(0.32, stem_world, grab_rot, OPEN, Ease::Smooth, 0.0);
        let stem_gap = stem_half + 0.008;
        d.gap(0.15, stem_gap);
        let t_regrab = d.t - 0.04;
        let rel2 = arm::tip(&d.track.sample(t_regrab).q).inverse() * lying;
        pieces[l_idx].phases.push((t_regrab, Phase::Carried(rel2)));
        d.pose(0.4, stem_world + Vec3::Y * 0.36, grab_rot, stem_gap, Ease::Smooth, 0.0);

        let slot_tip = pieces[l_idx].slot * rel2.inverse();
        let (_, slot_rot, slot_pos) = slot_tip.to_scale_rotation_translation();
        d.pose(0.72, slot_pos + Vec3::Y * 0.32, slot_rot, stem_gap, Ease::Smooth, 0.0);
        d.pose(0.36, slot_pos, slot_rot, stem_gap, Ease::Smooth, 0.0);
        let t_place_l = d.t;
        beats.placed_drop = t_place_l;
        let slot_l = pieces[l_idx].slot;
        pieces[l_idx].phases.push((t_place_l, Phase::Still(slot_l)));
        say(&mut log, t_place_l, "PLACE  L ............. OK", false);
        d.gap(0.1, OPEN);
        // Two quick reassuring pats on 'L'
        let top_l = pieces[l_idx].slot.transform_point3(pieces[l_idx].top);
        d.pose(0.28, top_l + Vec3::Y * 0.14, rot, 0.03, Ease::Smooth, 0.0);
        d.pose(0.08, top_l + Vec3::Y * 0.04, rot, 0.03, Ease::In, 0.0);
        d.pose(0.1, top_l + Vec3::Y * 0.14, rot, 0.03, Ease::Out, 0.0);
        beats.finish = d.t;

        // ---- Finish 'I' and 'O' swiftly
        let ti = pick_place(&mut d, &mut pieces, i_idx, 0.62);
        say(&mut log, ti, "PLACE  I ............. OK", false);
        let to2 = pick_place(&mut d, &mut pieces, o2_idx, 0.58);
        say(&mut log, to2, "PLACE  O ............. OK", false);
        say(&mut log, d.t + 0.05, "2026 MOTION FOLIO READY", false);

        // ---- Admire and bow behind the completed title
        d.look(
            0.55,
            vec3(0.0, 1.48, 0.62),
            FINAL_CAMERA,
            0.16,
            Ease::OutBack(1.1),
            0.25,
        );
        d.joints(0.35, [0.0, 0.18, 0.25, 0.0, 0.52, 0.0], Ease::Smooth, 0.0);
        d.hold(0.15, 0.0);
        d.joints(0.32, [0.0, -0.2, -0.26, 0.0, -0.56, 0.0], Ease::OutBack(1.2), 0.2);
        beats.tada = d.t;
        d.gap(0.08, 0.025);
        d.gap(0.08, OPEN);
        d.hold(1.1, 0.35);
        beats.end = d.t;

        Story {
            track: d.track,
            pieces,
            falls,
            log,
            blinks,
            beats,
            dropped: l_idx,
            last_piece: o2_idx,
        }
    }

    pub fn lid(&self, t: f32) -> f32 {
        let awake = smoothstep(self.beats.wake + 0.15, self.beats.wake + 0.45, t);
        let blink = self
            .blinks
            .iter()
            .map(|b| 1.0 - smoothstep(0.0, 0.065, (t - b).abs()))
            .fold(0.0, f32::max);
        awake * (1.0 - blink)
    }

    /// The 8 narrative milestone timestamps for `framesheet.png` review.
    pub fn milestones(&self) -> [(&'static str, f32); 8] {
        let b = &self.beats;
        [
            ("01_wake", b.lights + 0.35),
            ("02_placing", b.work + 2.4),
            ("03_drop_sparks", self.falls[0].impacts.first().map_or(b.drop + 0.35, |&(t, _)| t + 0.08)),
            ("04_look_down", b.reaction - 0.15),
            ("05_nervous_cam", b.reaction + 0.50),
            ("06_glance_back", b.glance + 0.32),
            ("07_recover_snap", b.placed_drop + 0.08),
            ("08_final_folio", b.tada + 0.45),
        ]
    }
}
