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
  </>
);
