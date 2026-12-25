use showreel_2026_hud::{
    run_video_cli, scenes::nhip1_shutter_liveview_hud::Nhip1ShutterLiveViewHud,
};
use std::process::ExitCode;

fn main() -> ExitCode {
    let video = Nhip1ShutterLiveViewHud::new();
    run_video_cli(&video, "out/ff_02_shutter_liveview.raw.mp4")
}
