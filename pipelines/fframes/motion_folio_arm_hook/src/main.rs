use std::process::ExitCode;

use fframes::cli::{self, clap};
use fframes::{EncoderOptions, RenderOptions, StaticMediaProvider};
use fframes_skia_renderer::{
    SkiaFFramesRenderer, SkiaPipelineConcurrencyPolicy, SkiaPipelineConfig,
};
use motion_folio_arm_hook::{FPS, HEIGHT, HookMedia, Show, WIDTH};

#[derive(Debug, clap::Args)]
struct Args {
    /// Render on CPU instead of GPU wgpu/Metal.
    #[arg(long, global = true)]
    cpu: bool,
    /// Print the 8 milestone frame indices and exit.
    #[arg(long, global = true)]
    print_milestones: bool,
}

fn main() -> ExitCode {
    let args = cli::parse::<Args>();
    let video = if args.app.cpu {
        Show::new().on_cpu()
    } else {
        Show::new()
    };

    if args.app.print_milestones {
        let list: Vec<String> = video
            .story
            .milestones()
            .iter()
            .map(|(name, t)| {
                let f = (t * FPS as f32).round() as usize;
                format!("{name}:{f}")
            })
            .collect();
        println!("{}", list.join(","));
        return ExitCode::SUCCESS;
    }

    let media = HookMedia::prepare().expect("media");
    let options = RenderOptions {
        media: Some(&media),
        video_encoder_options: EncoderOptions {
            preferred_encoder: Some("libx264"),
            codec_params: Some(&[
                ("crf", "11"),
                ("preset", "slow"),
                ("g", "15"),
                ("keyint_min", "15"),
            ]),
            ..Default::default()
        },
        ..Default::default()
    };

    let needs_export_gpu =
        !args.app.cpu && !matches!(args.command, Some(cli::Command::Preview(_)));
    let command = cli::new(&video, options)
        .args(args)
        .default_output("out.mp4");
    if !needs_export_gpu {
        return command.run();
    }

    #[cfg(target_os = "macos")]
    let gpu = fframes_skia_renderer::metal::SkiaMetalCtx::new(WIDTH, HEIGHT).expect("GPU context");
    #[cfg(not(target_os = "macos"))]
    let gpu =
        fframes_skia_renderer::vulkan::SkiaVulkanCtx::new(WIDTH, HEIGHT).expect("GPU context");
    let pipeline = SkiaPipelineConfig {
        concurrency_policy: SkiaPipelineConcurrencyPolicy::MaxPerformance,
        ..Default::default()
    };
    #[cfg(target_os = "macos")]
    let backend = SkiaFFramesRenderer::new_metal(&gpu, pipeline);
    #[cfg(not(target_os = "macos"))]
    let backend = SkiaFFramesRenderer::new_vulkan(&gpu, pipeline);
    command.backend(backend.expect("skia renderer")).run()
}
