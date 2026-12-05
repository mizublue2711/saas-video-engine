import React from "react";
import { Composition } from "remotion";
import saasDemoConfig from "../site-configs/templates/saas-demo.json";
import { universalWebAppSchema } from "./schemas/templates/universalWebAppSchema";
import {
  MASTER_TOTAL_FRAMES,
  SaaSMasterCommercialTemplate,
} from "./scenes/templates/SaaSMasterCommercialTemplate";

const saasTemplateProps = universalWebAppSchema.parse(saasDemoConfig);

export const RemotionRoot: React.FC = () => (
  <Composition
    id="SaaSMasterCommercialTemplate"
    component={SaaSMasterCommercialTemplate}
    durationInFrames={MASTER_TOTAL_FRAMES}
    fps={30}
    width={1920}
    height={1080}
    defaultProps={saasTemplateProps}
  />
);
