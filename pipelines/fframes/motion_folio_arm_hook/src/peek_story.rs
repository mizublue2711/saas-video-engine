//! Peek & double-blink choreography for the transparent Beat 4 CTA robot arm overlay.
//! Timeline: 1920x1080, 30fps, 105 frames (3.500s -> f00..f104).

use fframes::three_d::math::smoothstep;
use fframes::three_d::*;
use motion_folio_arm_hook::arm::{Joints, looking, solve};

pub const WIDTH: usize = 1920;
pub const HEIGHT: usize = 1080;
pub const FPS: usize = 30;
pub const TOTAL_FRAMES: usize = 105;

/// Output state for one animation frame of the peeking arm.
#[derive(Debug, Clone, Copy)]
pub struct PeekState {
    pub q: Joints,
    pub gap: f32,
    pub lid: f32,
    /// Additional vertical offset applied to the whole camera target to cleanly slide the
    /// robot head in from above the top frame edge (0.0 = fully visible peek pose).
    pub slide_up: f32,
}

fn ease_out_back(x: f32, s: f32) -> f32 {
    let x = x.clamp(0.0, 1.0);
    1.0 + (s + 1.0) * (x - 1.0).powi(3) + s * (x - 1.0).powi(2)
}

/// Evaluates the double-blink eyelid envelope (`1.0` = open, `0.08` = closed).
/// - Blink 1: `f34..f40` (minimum `0.08` at `f36`)
/// - Pause:   `f41..f46`
/// - Blink 2: `f47..f53` (minimum `0.08` at `f48`–`f49`)
fn double_blink_lid(frame: f32) -> f32 {
    let blink_dip = |center: f32, half_width: f32| -> f32 {
        let d = (frame - center).abs();
        if d >= half_width {
            0.0
        } else {
            1.0 - smoothstep(0.0, half_width, d)
        }
    };
    let b1 = blink_dip(36.0, 3.2);
    let b2 = blink_dip(48.5, 3.2);
    let closed = b1.max(b2);
    1.0 - closed * 0.92
}

/// Evaluates the arm joint angles, gripper gap, eyelid scale, and peek slide for `frame` (`0..105`).
pub fn sample_peek(frame: usize) -> PeekState {
    let f = frame as f32;
    let t = f / FPS as f32;

    // Base peek pose: wrist/head bent slightly forward and tilted playfully looking toward
    // the camera & slightly down-left toward the CTA text region so the circular iris, eyelid,
    // and dual LED bar are unmistakably readable during the double-blink.
    let head_pos = vec3(0.0, 1.56, 1.05);
    let look_target = vec3(-0.35, 1.12, 3.35);
    let base_hint = Joints {
        q: [0.0, 0.25, 0.85, 0.0, 0.45, 0.0],
    };
    let peek_q = solve(head_pos, looking(look_target - head_pos, -0.18), &base_hint);

    // Full unclipped pose throughout f00..f104 (no off-screen top-edge clipping) so Remotion
    // can freely animate entry slide, rotation, and placement in Beat 4.
    let slide_up = 0.0;

    // Playful tilt-in during peek + micro-idle hold after f32
    let tilt_env = smoothstep(14.0, 32.0, f);
    let idle_env = smoothstep(56.0, 66.0, f);

    let micro_yaw = 0.025 * (t * 2.1).sin() * idle_env;
    let micro_pitch = 0.022 * (t * 1.7 + 0.6).sin() * idle_env;
    let micro_roll = 0.04 * (t * 1.4 + 1.2).sin() * idle_env;

    // Slight curious tilt on entry settle
    let entry_nod = -0.10 * (1.0 - tilt_env);

    let q = peek_q.add([
        micro_yaw,
        0.0,
        0.0,
        0.0,
        entry_nod + micro_pitch,
        0.16 * (1.0 - tilt_env) + micro_roll,
    ]);

    // Gentle gripper pinch on idle, slightly open when peeking
    let gap = 0.045 + 0.008 * (t * 1.9).sin() * idle_env;
    let lid = double_blink_lid(f);

    PeekState {
        q,
        gap,
        lid,
        slide_up,
    }
}
