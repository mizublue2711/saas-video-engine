use showreel_2026_hud::{
    run_video_cli, scenes::nhip3_machine_telemetry::Nhip3MachineTelemetry,
};
use std::process::ExitCode;

fn main() -> ExitCode {
    let video = Nhip3MachineTelemetry::new();
    run_video_cli(&video, "out/ff_03_machine_telemetry.raw.mp4")
}
