use showreel_2026_hud::{
    run_video_cli, scenes::nhip4_convergence_wireframe::Nhip4ConvergenceWireframe,
};
use std::process::ExitCode;

fn main() -> ExitCode {
    let video = Nhip4ConvergenceWireframe::new();
    run_video_cli(&video, "out/ff_04_convergence_wireframe.raw.mp4")
}
