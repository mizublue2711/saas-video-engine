pub mod scenes;

use fframes::{MediaDirectory, RenderOptions, Video};
use std::process::ExitCode;

pub fn run_video_cli<V: Video + Send + Sync>(video: &V, default_output: &str) -> ExitCode {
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

    let options = RenderOptions {
        media: Some(&media),
        default_font: scenes::common::FONT_FAMILY,
        ..Default::default()
    };

    fframes::cli::new(video, options)
        .default_output(default_output)
        .run()
}
