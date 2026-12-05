# SaaS Video Engine

Standalone Remotion engine for a 63-second SaaS product commercial (1920×1080, 30 fps, 1890 frames):

1. **Hook (465f / 15.5s):** kinetic brand opener.
2. **Architecture (360f / 12s):** four-tier cloud architecture slates.
3. **Features (465f / 15.5s):** metric-led bento cards.
4. **Product outro (600f / 20s):** MacBook dashboard reveal and CTA.

## Create a video for a webapp

Copy `site-configs/templates/saas-demo.json` to a new JSON file in that directory and update the brand, hook, architecture labels, 3–4 features, and outro screenshot path. The data is validated against `src/schemas/templates/universalWebAppSchema.ts` when the composition loads.

```sh
npm install
npm run dev
npm run render:saas
```

To render a different config, pass its path to Remotion:

```sh
npx remotion render src/index.ts SaaSMasterCommercialTemplate out/saas-commercial.mp4 --props=site-configs/templates/your-webapp.json
```
