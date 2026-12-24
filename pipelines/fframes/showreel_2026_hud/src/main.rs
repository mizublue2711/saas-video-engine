mod scenes;

use fframes::{MediaDirectory, RenderOptions};
use scenes::hook_vector_hud::HookVectorHud;
use std::process::ExitCode;

fn main() -> ExitCode {
    let media_dir = match MediaDirectory::read_folder("assets/fonts") {
        Ok(dir) => dir,
        Err(err) => {
            eprintln!("Failed to read assets/fonts: {err}");
            return ExitCode::FAILURE;
        }
    };
    let media = match media_dir.process_media_source() {
        Ok(media) => media,
        Err(err) => {
            eprintln!("Failed to process media fonts: {err}");
            return ExitCode::FAILURE;
        }
    };

    let video = HookVectorHud::new();
    let options = RenderOptions {
        media: Some(&media),
        default_font: "JetBrains Mono",
        ..Default::default()
    };

    fframes::cli::new(&video, options)
        .default_output("out/ff_01_vector_hud.raw.mp4")
        .run()
}
