import React from "react";
import { Composition } from "remotion";
import saasDemoConfig from "../site-configs/templates/saas-demo.json";
import { universalWebAppSchema } from "./schemas/templates/universalWebAppSchema";
import {
  MASTER_TOTAL_FRAMES,
  SaaSMasterCommercialTemplate,
} from "./scenes/templates/SaaSMasterCommercialTemplate";
import {
  ABE_BANNER_DISSECTION_DURATION_FRAMES,
  AVE_UI_DISSECTION_DURATION_FRAMES,
  AbeBannerDissectionLayer,
  AveUiDissectionLayer,
  NNV_EDITORIAL_BREATH_DURATION_FRAMES,
  NnvEditorialBreathLayer,
} from "./scenes/showreel_2026/ui_layers";
import {
  SLOWMO_EXPERIMENT_DURATION_FRAMES,
  SlowMo3DGeometricBgExperiment,
} from "./scenes/experiments/SlowMo3DGeometricBgExperiment";
import {
  LAPTOP_DUPLICATOR_DURATION_FRAMES,
  LaptopDuplicator100Experiment,
} from "./scenes/experiments/LaptopDuplicator100Experiment";
import {
  SHOWREEL_2026_MASTER_DURATION,
  Showreel2026Master,
} from "./scenes/showreel_2026/Showreel2026Master";
import {
  ARM_HOOK_CANONICAL_SRC,
  ARM_HOOK_DEFAULT_FRAMES,
  SHOWREEL_2026_FULL_WITH_HOOK_DURATION,
  Showreel2026FullWithHook,
  resolveShowreelWithHookMetadata,
} from "./scenes/showreel_2026/Showreel2026FullWithHook";

const saasTemplateProps = universalWebAppSchema.parse(saasDemoConfig);

export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id="SaaSMasterCommercialTemplate"
      component={SaaSMasterCommercialTemplate}
      durationInFrames={MASTER_TOTAL_FRAMES}
      fps={30}
      width={1920}
      height={1080}
      defaultProps={saasTemplateProps}
    />
    <Composition
      id="AveUiDissectionLayer"
      component={AveUiDissectionLayer}
      durationInFrames={AVE_UI_DISSECTION_DURATION_FRAMES}
      fps={30}
      width={1920}
      height={1080}
    />
    <Composition
      id="AbeBannerDissectionLayer"
      component={AbeBannerDissectionLayer}
      durationInFrames={ABE_BANNER_DISSECTION_DURATION_FRAMES}
      fps={30}
      width={1920}
      height={1080}
    />
    <Composition
      id="NnvEditorialBreathLayer"
      component={NnvEditorialBreathLayer}
      durationInFrames={NNV_EDITORIAL_BREATH_DURATION_FRAMES}
      fps={30}
      width={1920}
      height={1080}
    />
    <Composition
      id="SlowMo3DGeometricBgExperiment"
      component={SlowMo3DGeometricBgExperiment}
      durationInFrames={SLOWMO_EXPERIMENT_DURATION_FRAMES}
      fps={30}
      width={1920}
      height={1080}
      defaultProps={{ showDebugHud: true }}
    />
    <Composition
      id="LaptopDuplicator100Experiment"
      component={LaptopDuplicator100Experiment}
      durationInFrames={LAPTOP_DUPLICATOR_DURATION_FRAMES}
      fps={30}
      width={1920}
      height={1080}
      defaultProps={{ showDebugHud: true }}
    />
    <Composition
      id="Showreel2026Master"
      component={Showreel2026Master}
      durationInFrames={SHOWREEL_2026_MASTER_DURATION}
      fps={30}
      width={1920}
      height={1080}
    />
    <Composition
      id="Showreel2026FullWithHook"
      component={Showreel2026FullWithHook}
      durationInFrames={SHOWREEL_2026_FULL_WITH_HOOK_DURATION}
      fps={30}
      width={1920}
      height={1080}
      defaultProps={{
        hookVideoSrc: ARM_HOOK_CANONICAL_SRC,
        hookDurationInFrames: ARM_HOOK_DEFAULT_FRAMES,
        hookAvailable: true,
      }}
      calculateMetadata={resolveShowreelWithHookMetadata}
    />
  </>
);
