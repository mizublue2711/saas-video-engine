/**
 * Beat4LiveReality.tsx
 * Nhịp 4 (f1293–f1787 | 494f) — 5-Phase Native 3D MacBook Showroom Finale:
 *   4.1 (40f):  f1293–f1333 Saigon Map reveal inside MacBook
 *   4.2 (143f): f1333–f1476 Đồi Cừu meadow dolly + DigitalMagnifier3D
 *   4.3 (88f):  f1476–f1564 Piano Pha 1 + Pha 2 -> Break-Out impact at transient f1564
 *   4.4 (118f): f1564–f1682 Shatter/Spring (20f) + 48f GLSL Magnetic Vortex (f1584–f1632)
 *                           + 50f SELECT YOUR screening tail (f1632–f1682, zero overlap)
 *   4.5 (105f): f1682–f1787 Static CTA lockdown (f1685–f1787, 2.8s fade-out from f1703)
 *
 * STRICT DETERMINISM: ZERO useFrame, ZERO Math.random, ZERO Date.now.
 */

import React from "react";
import { Canvas, useThree } from "@react-three/fiber";
import * as THREE from "three";
import {
  AbsoluteFill,
  Easing,
  Img,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { Beat4StudioEnvironment } from "../../../components/effects/Beat4StudioEnvironment";
import { MagneticVortexImplosion3D } from "../../../components/effects/MagneticVortexImplosion3D";
import { BlackRockStage } from "../../../components/props-3d/BlackRockStage";
import { DigitalMagnifier3D } from "../../../components/props-3d/DigitalMagnifier3D";
import { MacBookPro3DStage } from "../../../components/props-3d/MacBookPro3DStage";
import { PhoneDevice3DStage } from "../../../components/props-3d/PhoneDevice3DStage";
import {
  STUDIO_CANVAS_CONFIG,
  StudioLightingRig,
} from "../../../components/props-3d/StudioLightingRig";
import { CyberpunkMasterCtaButton } from "../../../components/ui/CyberpunkHudElements";
import {
  BEAT4_SCHEDULE,
  BEAT_DURATIONS,
  type ComputedShot,
} from "../showreelTimeline";
import {
  CLAMP_INTERPOLATE,
  SHOWREEL_FONTS,
  SHOWREEL_PALETTE,
} from "../ui_layers/adapted/tokens";
import {
  SNAPPY_RISE_EASE,
  WHIP_DROP_EASE,
  anticipationSnap,
  velocityBlurPx,
} from "../utils/motionCurves";
import { useDualFrameSequenceTextures } from "../utils/useRemotionVideoTexture";
import {
  ShotTagBadge,
  SilentPlate,
  normalizedProgress,
  safeBlurPx,
  type ShotRenderProps,
} from "../utils/showreelTransitions";

const [PHASE_0, PHASE_1, PHASE_2, PHASE_3] = BEAT4_SCHEDULE;

const PHONE_TEXTURE_FOLDER = "assets/showreel_2026/beat4_textures/phone_aniara_cera";
const PHONE_TEXTURE_TOTAL = 153;
const PIANO_VIDEO_SRC = "assets/showreel_2026/staged_clips/aniara_s06b_piano_ramped_30fps.mp4";
const PIANO_START_OFFSET = 11; // 11 + 88f = ramped f99 (door burst) right at f1564

const MAC_POS: [number, number, number] = [-0.36, 0.362, 0.05];
const MAC_ROT: [number, number, number] = [0, -0.16, 0];
const MAC_SCALE = 0.88;
const MAC_OPEN_DEG = 115;

// Beat 4 local frame landmarks (global = 1293 + local)
const PIANO_SWITCH_LOCAL = PHASE_2.startFrame; // 183 -> global f1476
const BREAKOUT_START_LOCAL = 261; // global f1554
const IMPACT_LOCAL = PHASE_3.startFrame; // 271 -> global f1564 (transient peak)
const CATCH_START_LOCAL = 283; // global f1576 (12f Impact + Apex Hold complete)
const CATCH_DURATION = 50; // f1576..f1626 (50f smooth camera settle pullback)
const CATCH_LAND_DURATION = 26; // f1576..f1602 (quad lands flush inside bezel before f1605)
const CATCH_END_LOCAL = CATCH_START_LOCAL + CATCH_DURATION; // 333 -> global f1626
const TAIL_START_LOCAL = 339; // global f1632 (6f Bezel Rim Pulse -> SELECT YOUR screening)
const CTA_ENTER_LOCAL = 310; // global f1603 (00:53:13)
const CTA_LOCK_LOCAL = 330; // global f1623 (00:54:03 — 100% static read lockdown)
const FADEOUT_START_LOCAL = 424; // global f1717 (2.33s = 70f fade-out to f1787)

const ARM_PEEK_FOLDER = "assets/showreel_2026/fframes_clips/arm_peek_alpha";
const ARM_PEEK_TOTAL_FRAMES = 105;
const ARM_PEEK_ENTER_LOCAL = 315; // global f1608
const ARM_PEEK_SETTLE_LOCAL = 334; // global f1627

function phaseProgress(localFrame: number, phase: ComputedShot): number {
  return normalizedProgress(localFrame - phase.startFrame, phase.dur);
}

const Beat4CameraRig: React.FC<{ localFrame: number }> = ({ localFrame }) => {
  const { camera, size, setSize } = useThree();
  const smooth = Easing.inOut(Easing.cubic);

  if (size.width !== 1920 || size.height !== 1080) {
    setSize(1920, 1080);
  }

  const p0 = phaseProgress(localFrame, PHASE_0);
  const p1 = phaseProgress(localFrame, PHASE_1);
  const p2 = phaseProgress(localFrame, PHASE_2);

  const pullBackP = interpolate(p0, [0.05, 0.96], [0, 1], {
    ...CLAMP_INTERPOLATE,
    easing: smooth,
  });

  const dollyInP = interpolate(p1, [0, 0.85, 1], [0, 1, 1], {
    ...CLAMP_INTERPOLATE,
    easing: smooth,
  });

  const pianoHeroP = interpolate(p2, [0, 0.88, 1], [0, 1, 1], {
    ...CLAMP_INTERPOLATE,
    easing: smooth,
  });

  // Smooth Expo Ease-In-Out camera pullback across Screen-Catch (f1576..f1626)
  // anchoring MacBook + Phone cleanly on the left half (x <= 48%)
  const ctaSettleP = interpolate(
    localFrame,
    [CATCH_START_LOCAL, CATCH_END_LOCAL],
    [0, 1],
    {
      ...CLAMP_INTERPOLATE,
      easing: Easing.inOut(Easing.exp),
    },
  );

  const tightCam: [number, number, number] = [-0.49, 2.53, 0.84];
  const tightLook: [number, number, number] = [-0.11, 1.43, -1.49];

  const revealCam: [number, number, number] = [-0.7, 2.25, 2.95];
  const revealLook: [number, number, number] = [-0.16, 1.32, -1.05];

  const meadowCam: [number, number, number] = [-0.52, 2.08, 1.72];
  const meadowLook: [number, number, number] = [-0.14, 1.38, -1.35];

  const pianoHeroCam: [number, number, number] = [0.22, 1.88, 4.35];
  const pianoHeroLook: [number, number, number] = [-0.22, 1.32, -0.15];

  const finalCam: [number, number, number] = [2.02, 1.98, 6.18];
  const finalLook: [number, number, number] = [1.79, 1.05, 0];

  const p01X = interpolate(pullBackP, [0, 1], [tightCam[0], revealCam[0]]);
  const p01Y = interpolate(pullBackP, [0, 1], [tightCam[1], revealCam[1]]);
  const p01Z = interpolate(pullBackP, [0, 1], [tightCam[2], revealCam[2]]);

  const p01LookX = interpolate(pullBackP, [0, 1], [tightLook[0], revealLook[0]]);
  const p01LookY = interpolate(pullBackP, [0, 1], [tightLook[1], revealLook[1]]);
  const p01LookZ = interpolate(pullBackP, [0, 1], [tightLook[2], revealLook[2]]);

  const midX = interpolate(dollyInP, [0, 1], [p01X, meadowCam[0]]);
  const midY = interpolate(dollyInP, [0, 1], [p01Y, meadowCam[1]]);
  const midZ = interpolate(dollyInP, [0, 1], [p01Z, meadowCam[2]]);

  const midLookX = interpolate(dollyInP, [0, 1], [p01LookX, meadowLook[0]]);
  const midLookY = interpolate(dollyInP, [0, 1], [p01LookY, meadowLook[1]]);
  const midLookZ = interpolate(dollyInP, [0, 1], [p01LookZ, meadowLook[2]]);

  const heroX = interpolate(pianoHeroP, [0, 1], [midX, pianoHeroCam[0]]);
  const heroY = interpolate(pianoHeroP, [0, 1], [midY, pianoHeroCam[1]]);
  const heroZ = interpolate(pianoHeroP, [0, 1], [midZ, pianoHeroCam[2]]);

  const heroLookX = interpolate(pianoHeroP, [0, 1], [midLookX, pianoHeroLook[0]]);
  const heroLookY = interpolate(pianoHeroP, [0, 1], [midLookY, pianoHeroLook[1]]);
  const heroLookZ = interpolate(pianoHeroP, [0, 1], [midLookZ, pianoHeroLook[2]]);

  const camX = interpolate(ctaSettleP, [0, 1], [heroX, finalCam[0]]);
  const camY = interpolate(ctaSettleP, [0, 1], [heroY, finalCam[1]]);
  const camZ = interpolate(ctaSettleP, [0, 1], [heroZ, finalCam[2]]);

  const lookX = interpolate(ctaSettleP, [0, 1], [heroLookX, finalLook[0]]);
  const lookY = interpolate(ctaSettleP, [0, 1], [heroLookY, finalLook[1]]);
  const lookZ = interpolate(ctaSettleP, [0, 1], [heroLookZ, finalLook[2]]);

  // Subtle deterministic FOV micro-pulses inside 4.2 Đồi Cừu aligned to WAV_ONSET f1390, f1439, f1464
  const meadowPulse =
    localFrame >= PHASE_1.startFrame && localFrame < PIANO_SWITCH_LOCAL
      ? [97, 146, 171].reduce((acc, pk) => {
          const dt = localFrame - pk;
          if (dt >= 0 && dt <= 10) {
            return acc + Math.sin((dt / 10) * Math.PI) * 1.4;
          }
          return acc;
        }, 0)
      : 0;

  const fovBase = interpolate(pullBackP, [0, 1], [38, 40]);
  const fovDolly = interpolate(dollyInP, [0, 1], [fovBase, 28]);
  const fovHero = interpolate(pianoHeroP, [0, 1], [fovDolly, 38]);
  const fov = interpolate(ctaSettleP, [0, 1], [fovHero, 36]) - meadowPulse;

  camera.position.set(camX, camY, camZ);
  camera.lookAt(lookX, lookY, lookZ);
  if ((camera as THREE.PerspectiveCamera).isPerspectiveCamera) {
    const pCam = camera as THREE.PerspectiveCamera;
    pCam.fov = fov;
    pCam.updateProjectionMatrix();
  }
  return null;
};

const Beat4R3FStageContent: React.FC<{ localFrame: number }> = ({ localFrame }) => {
  const { gl, scene, camera } = useThree();

  const isMeadowPhase =
    localFrame >= PHASE_1.startFrame && localFrame < PIANO_SWITCH_LOCAL;
  // Hold mac_piano throughout Phase 2, Screen-Catch (f1576..f1626), and Bezel Pulse (f1626..f1632)
  const isPianoOrCatch =
    localFrame >= PIANO_SWITCH_LOCAL && localFrame < TAIL_START_LOCAL;
  const isTailPhase = localFrame >= TAIL_START_LOCAL;
  const inCatch =
    localFrame >= CATCH_START_LOCAL && localFrame < CATCH_END_LOCAL;
  const inBezelPulse =
    localFrame >= CATCH_END_LOCAL && localFrame < TAIL_START_LOCAL;
  // Turn the real MacBook screen back ON at f1598 (4f before catch lands flush at f1602)
  // so there is never a dark frame or flash beneath the quad across f1602..f1626.
  const macScreenWaitingDark =
    localFrame >= BREAKOUT_START_LOCAL && localFrame < CATCH_START_LOCAL + 22;

  const pAll = normalizedProgress(localFrame, BEAT_DURATIONS.beat4);
  const p1 = phaseProgress(localFrame, PHASE_1);

  const dreamTotal = (PHASE_1.srcOut ?? 120) - (PHASE_1.srcIn ?? 0);
  const dreamFrame = !isMeadowPhase
    ? 0
    : Math.min(dreamTotal - 1, Math.floor(p1 * (dreamTotal - 1)));

  const pianoTotal = (PHASE_2.srcOut ?? 166) - (PHASE_2.srcIn ?? 0);
  const pianoFrame = !isPianoOrCatch
    ? 0
    : Math.min(
        pianoTotal - 1,
        Math.max(0, PIANO_START_OFFSET + (localFrame - PIANO_SWITCH_LOCAL)),
      );

  const tailTotal = (PHASE_3.srcOut ?? 125) - (PHASE_3.srcIn ?? 0);
  const tailFrame = !isTailPhase
    ? 0
    : Math.min(tailTotal - 1, Math.max(0, localFrame - TAIL_START_LOCAL));

  const macSpec = isTailPhase
    ? {
        folder: PHASE_3.sourceFile!,
        frame: tailFrame,
        totalFrames: tailTotal,
      }
    : isPianoOrCatch
      ? {
          folder: PHASE_2.sourceFile!,
          frame: pianoFrame,
          totalFrames: pianoTotal,
        }
      : isMeadowPhase
        ? {
            folder: PHASE_1.sourceFile!,
            frame: dreamFrame,
            totalFrames: dreamTotal,
          }
        : {
            folder: PHASE_0.sourceFile!,
            frame: localFrame,
            totalFrames: 77,
          };

  const { macTexture, phoneTexture } = useDualFrameSequenceTextures(macSpec, {
    folder: PHONE_TEXTURE_FOLDER,
    frame: Math.max(0, localFrame - 30),
    totalFrames: PHONE_TEXTURE_TOTAL,
  });

  // 2.8s (84f) fade-out starting at f1703 (local 410)
  const dimFactor = interpolate(
    localFrame,
    [FADEOUT_START_LOCAL, BEAT_DURATIONS.beat4 - 1],
    [1.0, 0.25],
    CLAMP_INTERPOLATE,
  );

  // Subtle exposure blooms across scene switches (kept gentle so Đồi Cừu never clips)
  const bloom1 = interpolate(
    localFrame,
    [PHASE_1.startFrame, PHASE_1.startFrame + 4, PHASE_1.startFrame + 10],
    [0, 0.08, 0],
    CLAMP_INTERPOLATE,
  );
  const bloom2 = interpolate(
    localFrame,
    [PIANO_SWITCH_LOCAL, PIANO_SWITCH_LOCAL + 4, PIANO_SWITCH_LOCAL + 10],
    [0, 0.14, 0],
    CLAMP_INTERPOLATE,
  );
  const bloomSeal = interpolate(
    localFrame,
    [TAIL_START_LOCAL - 2, TAIL_START_LOCAL + 2, TAIL_START_LOCAL + 10],
    [0, 0.08, 0],
    CLAMP_INTERPOLATE,
  );

  // Dynamic per-scene screenEmissive:
  //   - mac_map (4.1):           0.42 (dark UI map)
  //   - mac_dream (4.2):         0.15 (bright meadow — prevents blown-out white glare)
  //   - mac_piano (4.3+vort):    0.44 (dark tunnel)
  //   - mac_select_screen (4.4): 0.46 (dark UI carousel — crisp without clipping)
  const baseEmissive = interpolate(
    localFrame,
    [
      0,
      PHASE_1.startFrame - 3,
      PHASE_1.startFrame + 3,
      PIANO_SWITCH_LOCAL - 3,
      PIANO_SWITCH_LOCAL + 3,
      TAIL_START_LOCAL - 3,
      TAIL_START_LOCAL + 3,
      BEAT_DURATIONS.beat4 - 1,
    ],
    [0.42, 0.42, 0.15, 0.15, 0.44, 0.44, 0.46, 0.46],
    CLAMP_INTERPOLATE,
  );

  const macEmissive = macScreenWaitingDark
    ? 0
    : (baseEmissive + bloom1 + bloom2 + bloomSeal) * dimFactor;

  // End magnifier gracefully before 00:48:00 (f1440 = local 147, p1 = 0.753)
  // so 00:48:00–00:48:15 (f1440–f1455) stays completely clean on the right edge.
  const showMagnifier = isMeadowPhase && p1 >= 0.44 && p1 <= 0.72;
  const magX = interpolate(p1, [0.44, 0.62, 0.72], [-0.52, -0.02, -0.18], CLAMP_INTERPOLATE);
  const magY = interpolate(p1, [0.44, 0.62, 0.72], [1.56, 1.4, 1.48], CLAMP_INTERPOLATE);
  const magScale = interpolate(
    p1,
    [0.44, 0.49, 0.65, 0.72],
    [0.0, 0.54, 0.54, 0.0],
    CLAMP_INTERPOLATE,
  );

  // Separate quad landing (f1576..f1602, 26f) from camera settle (f1576..f1626, 50f)
  // so at f1602..f1626 catchProgress === 1.0 and the image rides rigidly inside the bezel.
  const catchProgress = inCatch
    ? Math.min(1, (localFrame - CATCH_START_LOCAL) / CATCH_LAND_DURATION)
    : localFrame >= CATCH_END_LOCAL
      ? 1
      : 0;
  const bezelPulseProgress = inBezelPulse
    ? (localFrame - CATCH_END_LOCAL) / Math.max(1, TAIL_START_LOCAL - CATCH_END_LOCAL - 1)
    : 0;

  React.useLayoutEffect(() => {
    gl.render(scene, camera);
  });

  return (
    <>
      <Beat4StudioEnvironment localFrame={localFrame} dimFactor={dimFactor} />
      <StudioLightingRig
        progress={pAll}
        accentColor="#E2E8F0"
        intensityMultiplier={1.18 * dimFactor}
        environmentIntensity={0.82 * dimFactor}
      />
      <Beat4CameraRig localFrame={localFrame} />

      <BlackRockStage
        position={[0, 0, 0]}
        plateauRadius={2.05}
        emissiveFissures={true}
        fissureColor="#5322FF"
        floating={false}
      >
        <MacBookPro3DStage
          progress={1}
          finish="space-gray"
          openAngleDeg={MAC_OPEN_DEG}
          screenTexture={macScreenWaitingDark ? null : macTexture}
          screenEmissive={macEmissive}
          floating={false}
          position={MAC_POS}
          rotation={MAC_ROT}
          scale={MAC_SCALE}
        />
        <PhoneDevice3DStage
          progress={pAll}
          screenTexture={phoneTexture}
          screenEmissive={0.48 * dimFactor}
          bezelColor="#1E2028"
          floating={false}
          position={[1.48, 0.362, 0.44]}
          rotation={[0, -0.3, 0]}
          scale={0.7}
        />
        {showMagnifier && magScale > 0.01 && (
          <DigitalMagnifier3D
            position={[magX, magY, 1.16]}
            scale={magScale}
            zoomFactor={4.5}
          />
        )}
      </BlackRockStage>

      {(inCatch || inBezelPulse) && (
        <MagneticVortexImplosion3D
          catchProgress={catchProgress}
          bezelPulseProgress={bezelPulseProgress}
          texture={macTexture}
          macPosition={MAC_POS}
          macRotation={MAC_ROT}
          macScale={MAC_SCALE}
          macOpenAngleDeg={MAC_OPEN_DEG}
        />
      )}
    </>
  );
};

/**
 * Piano Bezel Break-Out Launch & Spring Brake (f1554..f1584 / local 261..291):
 * Launches off the MacBook bezel via Expo Ease-In, hits transient peak f1564,
 * brakes with spring({damping:11, stiffness:240, mass:0.8}), then hands directly
 * off to the 3D GLSL MagneticVortexImplosion3D at f1584 (ZERO 2D rectangle shrink!).
 */
const Beat4PianoBreakOutLaunch: React.FC<{ localFrame: number }> = ({ localFrame }) => {
  if (localFrame < BREAKOUT_START_LOCAL || localFrame >= CATCH_START_LOCAL) {
    return null;
  }

  const sampleMotion = (lf: number): { scale: number; tx: number; ty: number } => {
    if (lf <= IMPACT_LOCAL) {
      const p = interpolate(lf, [BREAKOUT_START_LOCAL, IMPACT_LOCAL], [0, 1], {
        ...CLAMP_INTERPOLATE,
        easing: WHIP_DROP_EASE,
      });
      return {
        scale: interpolate(p, [0, 1], [0.46, 1.06], CLAMP_INTERPOLATE),
        tx: interpolate(p, [0, 1], [-220, 0], CLAMP_INTERPOLATE),
        ty: interpolate(p, [0, 1], [-65, 0], CLAMP_INTERPOLATE),
      };
    }

    const brakeSpring = spring({
      frame: lf - IMPACT_LOCAL,
      fps: 30,
      config: { damping: 11, stiffness: 240, mass: 0.8 },
    });
    return {
      scale: interpolate(brakeSpring, [0, 1], [1.06, 1.0], CLAMP_INTERPOLATE),
      tx: 0,
      ty: 0,
    };
  };

  const now = sampleMotion(localFrame);
  const prev = sampleMotion(Math.max(BREAKOUT_START_LOCAL, localFrame - 1));
  const delta = Math.hypot(
    (now.scale - prev.scale) * 520,
    now.tx - prev.tx,
    now.ty - prev.ty,
  );
  const blur = safeBlurPx(velocityBlurPx(delta, 0, 0.055, 4.5));

  const opacity = interpolate(
    localFrame,
    [BREAKOUT_START_LOCAL, BREAKOUT_START_LOCAL + 4],
    [0, 1],
    CLAMP_INTERPOLATE,
  );

  const startInVideo = PIANO_START_OFFSET + (BREAKOUT_START_LOCAL - PIANO_SWITCH_LOCAL); // 89

  return (
    <AbsoluteFill style={{ pointerEvents: "none", overflow: "hidden" }}>
      <AbsoluteFill
        style={{
          opacity,
          transform: `translate3d(${now.tx.toFixed(1)}px, ${now.ty.toFixed(1)}px, 0) scale(${now.scale.toFixed(4)})`,
          filter: blur > 0.15 ? `blur(${blur.toFixed(2)}px)` : undefined,
        }}
      >
        <Sequence
          from={BREAKOUT_START_LOCAL}
          durationInFrames={CATCH_START_LOCAL - BREAKOUT_START_LOCAL}
        >
          <SilentPlate
            src={PIANO_VIDEO_SRC}
            startFrom={startInVideo}
            endAt={startInVideo + (CATCH_START_LOCAL - BREAKOUT_START_LOCAL)}
          />
        </Sequence>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

function detShardRand(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Monochrome Glass Shatter Burst (f1564..f1590 / dt 0..26):
 * Bursts outward radially at transient f1564, handing visual momentum
 * straight into the 220 stretched GLSL vortex particles at f1584.
 */
const Beat4ShatterBurst: React.FC<{ localFrame: number }> = ({ localFrame }) => {
  const dt = localFrame - IMPACT_LOCAL;
  if (dt < 0 || dt > 16) return null;

  const blast =
    0.14 +
    0.86 *
      interpolate(dt, [0, 14], [0, 1], {
        ...CLAMP_INTERPOLATE,
        easing: SNAPPY_RISE_EASE,
      });

  const masterOpacity = interpolate(dt, [0, 2, 10, 16], [0.95, 1, 0.65, 0], CLAMP_INTERPOLATE);
  const flashOpacity = interpolate(dt, [0, 2, 8], [0.82, 0.52, 0], CLAMP_INTERPOLATE);
  const crackOpacity = interpolate(dt, [0, 2, 12], [0.95, 0.75, 0], CLAMP_INTERPOLATE);

  const originX = 680;
  const originY = 430;
  const shardCount = 30;

  const shards = Array.from({ length: shardCount }, (_, i) => {
    const r1 = detShardRand(i * 3 + 1);
    const r2 = detShardRand(i * 3 + 2);
    const r3 = detShardRand(i * 3 + 3);
    const baseAngle = (i / shardCount) * Math.PI * 2 + (r1 - 0.5) * 0.22;
    const speed = 420 + r2 * 960;
    const cx = originX + Math.cos(baseAngle) * blast * speed;
    const cy = originY + Math.sin(baseAngle) * blast * speed + Math.pow(dt / 24, 2) * 110;
    const w = 18 + r2 * 48;
    const h = 24 + r3 * 62;
    const rotDeg = (r1 - 0.5) * 240 * blast + (baseAngle * 180) / Math.PI;
    const pts =
      r1 > 0.45
        ? `${(-w * 0.5).toFixed(1)},${(-h * 0.4).toFixed(1)} ${(w * 0.55).toFixed(1)},${(-h * 0.15).toFixed(1)} ${(w * 0.2).toFixed(1)},${(h * 0.6).toFixed(1)} ${(-w * 0.35).toFixed(1)},${(h * 0.35).toFixed(1)}`
        : `0,${(-h * 0.55).toFixed(1)} ${(w * 0.5).toFixed(1)},${(h * 0.45).toFixed(1)} ${(-w * 0.45).toFixed(1)},${(h * 0.25).toFixed(1)}`;
    return (
      <g
        key={i}
        transform={`translate(${cx.toFixed(1)}, ${cy.toFixed(1)}) rotate(${rotDeg.toFixed(1)})`}
      >
        <polygon
          points={pts}
          fill={`rgba(240, 244, 250, ${(0.1 + r3 * 0.22).toFixed(2)})`}
          stroke={`rgba(255, 255, 255, ${(0.58 + r2 * 0.34).toFixed(2)})`}
          strokeWidth={1.15}
        />
      </g>
    );
  });

  const rays = Array.from({ length: 14 }, (_, i) => {
    const r = detShardRand(i + 97);
    const angle = (i / 14) * Math.PI * 2 + (r - 0.5) * 0.18;
    const len = 180 + r * 520 * (0.4 + blast * 0.6);
    return (
      <line
        key={i}
        x1={originX}
        y1={originY}
        x2={(originX + Math.cos(angle) * len).toFixed(1)}
        y2={(originY + Math.sin(angle) * len).toFixed(1)}
        stroke="rgba(255, 255, 255, 0.78)"
        strokeWidth={i % 3 === 0 ? 1.6 : 0.9}
      />
    );
  });

  return (
    <AbsoluteFill style={{ pointerEvents: "none", overflow: "hidden" }}>
      {flashOpacity > 0.01 && (
        <AbsoluteFill
          style={{
            background: `radial-gradient(circle at ${originX}px ${originY}px, rgba(255,255,255,${(flashOpacity * 0.5).toFixed(3)}) 0%, rgba(226,232,240,${(flashOpacity * 0.16).toFixed(3)}) 22%, rgba(7,7,8,0) 54%)`,
            mixBlendMode: "screen",
          }}
        />
      )}
      <svg
        width={1920}
        height={1080}
        viewBox="0 0 1920 1080"
        style={{ position: "absolute", inset: 0, opacity: masterOpacity }}
      >
        {crackOpacity > 0.01 && <g opacity={crackOpacity}>{rays}</g>}
        {shards}
      </svg>
    </AbsoluteFill>
  );
};

const Shot4TagOnlyOverlay: React.FC<ShotRenderProps> = () => (
  <ShotTagBadge
    label="ARTIFICIALCRAFT.SPACE // LIVE WEBGL SHOWROOM"
    align="top-left"
  />
);

const Shot4_3PianoAndPillsOverlay: React.FC<ShotRenderProps> = () => {
  const f = useCurrentFrame();
  const pills = ["[ LIVE WEBGL ]", "[ 30FPS CFR ]", "[ ZERO DRIFT ]"];
  // Active f1490..f1548 (local inside 4.3: 14..72), fading cleanly before f1554 launch
  const exitOpacity = interpolate(f, [58, 72], [1, 0], CLAMP_INTERPOLATE);

  return (
    <>
      <ShotTagBadge
        label="ARTIFICIALCRAFT.SPACE // LIVE WEBGL SHOWROOM"
        align="top-left"
      />
      {exitOpacity > 0.01 && (
        <div
          style={{
            position: "absolute",
            left: "58%",
            width: "38%",
            top: 320,
            display: "flex",
            flexDirection: "column",
            gap: 18,
            alignItems: "flex-start",
            pointerEvents: "none",
          }}
        >
          {pills.map((label, idx) => {
            const startF = 14 + idx * 7;
            const yNow = anticipationSnap(f, startF, 18, 42, 30);
            const yPrev = anticipationSnap(Math.max(0, f - 1), startF, 18, 42, 30);
            const blur = velocityBlurPx(yNow, yPrev, 0.28, 6.0);
            const itemP = interpolate(f, [startF, startF + 12], [0, 1], {
              ...CLAMP_INTERPOLATE,
              easing: SNAPPY_RISE_EASE,
            });
            const rotY = interpolate(itemP, [0, 1], [-10, 0], CLAMP_INTERPOLATE);
            return (
              <div
                key={label}
                style={{
                  padding: "16px 28px",
                  borderRadius: 10,
                  border: "1px solid rgba(255, 255, 255, 0.20)",
                  backgroundColor: "rgba(5,5,7,0.82)",
                  fontFamily: SHOWREEL_FONTS.mono,
                  fontSize: 28,
                  fontWeight: 700,
                  letterSpacing: "0.14em",
                  color: "#FFFFFF",
                  opacity: itemP * exitOpacity,
                  transform: `perspective(800px) rotateX(3deg) rotateY(${rotY.toFixed(2)}deg) translateY(${yNow.toFixed(2)}px)`,
                  filter: blur > 0.1 ? `blur(${blur.toFixed(2)}px)` : undefined,
                }}
              >
                {label}
              </div>
            );
          })}
        </div>
      )}
    </>
  );
};

/**
 * Right-Column CTA Lockdown Overlay (enters f1666..f1684, locked 100% static f1685..f1787,
 * exponential 2.8s fade-out starting at f1703).
 */
const Beat4CtaLockdownOverlay: React.FC<{ localFrame: number }> = ({ localFrame }) => {
  if (localFrame < CTA_ENTER_LOCAL) return null;

  const ctaOpacity = interpolate(
    localFrame,
    [CTA_ENTER_LOCAL, CTA_LOCK_LOCAL - 1, BEAT_DURATIONS.beat4 - 38, BEAT_DURATIONS.beat4 - 1],
    [0, 1, 1, 0],
    CLAMP_INTERPOLATE,
  );
  const clickPulse =
    localFrame >= CTA_LOCK_LOCAL && localFrame <= CTA_LOCK_LOCAL + 12
      ? interpolate(
          localFrame,
          [CTA_LOCK_LOCAL, CTA_LOCK_LOCAL + 4, CTA_LOCK_LOCAL + 12],
          [1.0, 0.96, 1.0],
          CLAMP_INTERPOLATE,
        )
      : 1.0;

  const fadeBlack = interpolate(
    localFrame,
    [FADEOUT_START_LOCAL, BEAT_DURATIONS.beat4 - 1],
    [0, 1],
    {
      ...CLAMP_INTERPOLATE,
      easing: Easing.in(Easing.quad),
    },
  );

  // Deterministic arm_peek_alpha mount (enters local 315 / global f1608, settles 334 / f1627).
  // Maps source blink frames (36 & 48.5 -> 49) to global f1648 (local 355) and f1668 (local 375).
  const showArmPeek = localFrame >= ARM_PEEK_ENTER_LOCAL;
  const armEnterProgress = interpolate(
    localFrame,
    [ARM_PEEK_ENTER_LOCAL, ARM_PEEK_SETTLE_LOCAL],
    [0, 1],
    {
      ...CLAMP_INTERPOLATE,
      easing: Easing.out(Easing.exp),
    },
  );
  const armOpacity = interpolate(
    localFrame,
    [ARM_PEEK_ENTER_LOCAL, ARM_PEEK_ENTER_LOCAL + 3],
    [0, 1],
    CLAMP_INTERPOLATE,
  );
  const rawArmIdx = interpolate(
    localFrame,
    [ARM_PEEK_ENTER_LOCAL, 355, 375, 470],
    [12, 36, 49, ARM_PEEK_TOTAL_FRAMES - 1],
    CLAMP_INTERPOLATE,
  );
  const armFrameIdx = Math.max(
    0,
    Math.min(ARM_PEEK_TOTAL_FRAMES - 1, Math.round(rawArmIdx)),
  );
  const armSrc = staticFile(
    `${ARM_PEEK_FOLDER}/frame_${String(armFrameIdx).padStart(4, "0")}.png`,
  );
  // Slide diagonally down-left from the top-right edge into the safe pocket just above Eyebrow.
  const armSlideX = interpolate(armEnterProgress, [0, 1], [110, 0], CLAMP_INTERPOLATE);
  const armSlideY = interpolate(armEnterProgress, [0, 1], [-280, 0], CLAMP_INTERPOLATE);
  const armTx = -570 + armSlideX;
  const armTy = -99 + armSlideY;

  return (
    <>
      {showArmPeek && (
        <div
          style={{
            position: "absolute",
            top: 0,
            right: 0,
            width: "36%",
            height: "33%",
            overflow: "hidden",
            pointerEvents: "none",
          }}
        >
          <Img
            src={armSrc}
            alt=""
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              width: 1920,
              height: 1080,
              maxWidth: "none",
              opacity: armOpacity,
              transformOrigin: "960px 265px",
              transform: `translate3d(${armTx.toFixed(1)}px, ${armTy.toFixed(1)}px, 0) rotate(-158deg) scale(1.15)`,
            }}
          />
        </div>
      )}

      <div
        style={{
          position: "absolute",
          left: "54%",
          width: "42%",
          top: "29%",
          display: "flex",
          flexDirection: "column",
          gap: 26,
          opacity: ctaOpacity,
          transform: `scale(${clickPulse})`,
          transformOrigin: "left center",
        }}
      >
        <div
          style={{
            fontFamily: SHOWREEL_FONTS.mono,
            fontSize: 14,
            letterSpacing: "0.22em",
            color: "rgba(255, 255, 255, 0.64)",
            textTransform: "uppercase",
          }}
        >
          2026 WRAPPED · NO ARMS WERE HARMED
        </div>
        <h1
          style={{
            margin: 0,
            fontFamily: SHOWREEL_FONTS.display,
            fontSize: 62,
            lineHeight: 1.06,
            fontWeight: 700,
            color: "#FFFFFF",
            letterSpacing: "-0.02em",
          }}
        >
          2026: TESTED.
          <br />
          2027: UNLEASHED.
        </h1>
        <div style={{ width: 420 }}>
          <CyberpunkMasterCtaButton
            label="artificialcraft.space"
            accentColor={SHOWREEL_PALETTE.accentCyan}
            clickFrame={CTA_LOCK_LOCAL}
            frameOverride={localFrame}
          />
        </div>
      </div>

      <AbsoluteFill
        style={{
          backgroundColor: "#050507",
          opacity: fadeBlack,
          pointerEvents: "none",
        }}
      />
    </>
  );
};

export const BEAT4_SHOT_REGISTRY: Readonly<Record<string, React.FC<ShotRenderProps>>> = {
  "4.1": Shot4TagOnlyOverlay,
  "4.2": Shot4TagOnlyOverlay,
  "4.3": Shot4_3PianoAndPillsOverlay,
  "4.4": Shot4TagOnlyOverlay,
  "4.5": () => null,
};

export const Beat4LiveReality: React.FC = () => {
  const f = useCurrentFrame();

  // Micro-shake strictly inside impact window (f1564..f1584), 0 everywhere after
  const shakeDt = f - IMPACT_LOCAL;
  const shakeMag =
    shakeDt >= 0 && shakeDt < 20 ? 3.5 * Math.exp(-shakeDt * 0.24) : 0;
  const shakeX = shakeMag > 0.05 ? Math.sin(f * 2.47) * shakeMag : 0;
  const shakeY = shakeMag > 0.05 ? Math.cos(f * 2.91) * shakeMag * 0.78 : 0;

  return (
    <AbsoluteFill style={{ backgroundColor: "#050507", overflow: "hidden" }}>
      <AbsoluteFill
        style={{
          transform:
            shakeMag > 0.05
              ? `translate3d(${shakeX.toFixed(2)}px, ${shakeY.toFixed(2)}px, 0) scale(1.006)`
              : undefined,
        }}
      >
        {/* SINGLE persistent <Canvas> across all 494 frames (including 3-layer GLSL Magnetic Vortex) */}
        <Canvas
          dpr={1}
          frameloop="always"
          shadows={STUDIO_CANVAS_CONFIG.shadows}
          style={{ width: 1920, height: 1080, display: "block" }}
          gl={{
            antialias: true,
            preserveDrawingBuffer: true,
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.12,
          }}
          camera={{ position: [-0.49, 2.53, 0.84], fov: 38, near: 0.1, far: 100 }}
        >
          <Beat4R3FStageContent localFrame={f} />
        </Canvas>

        <Beat4PianoBreakOutLaunch localFrame={f} />
        <Beat4ShatterBurst localFrame={f} />
      </AbsoluteFill>

      {BEAT4_SCHEDULE.map((shot) => {
        const Overlay = BEAT4_SHOT_REGISTRY[shot.id];
        if (!Overlay) return null;
        return (
          <Sequence
            key={shot.id}
            from={shot.startFrame}
            durationInFrames={shot.renderDuration}
          >
            <Overlay
              shot={shot}
              durationInFrames={shot.renderDuration}
              srcIn={shot.srcIn}
              srcOut={shot.srcOut}
              reversed={shot.reversed}
              playbackRate={shot.playbackRate}
            />
          </Sequence>
        );
      })}

      <Beat4CtaLockdownOverlay localFrame={f} />
    </AbsoluteFill>
  );
};
