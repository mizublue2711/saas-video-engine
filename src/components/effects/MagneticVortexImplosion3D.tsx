/**
 * MagneticVortexImplosion3D.tsx
 * Clean Planar Screen-Catch Pull-Back & Bezel Rim Pulse for Beat 4:
 *   - ZERO confetti particles, ZERO cone trail, ZERO pillow/corner-pinch warp.
 *   - Rigid bilinear PlaneGeometry(1, 1, 8, 8) mapping the full-screen mac_piano
 *     frame directly onto the exact 4 world-space corners of MacBookPro3DStage's
 *     3.42 x 2.14 (16:10) display plane along Expo Ease-In-Out.
 *   - Subtle 8-tap monochrome radial zoom blur at peak pullback velocity (< 8px).
 *   - Thin white/silver Bezel Rim Pulse sweeping all 4 edges at lock-in (f1626–f1632).
 *
 * STRICT DETERMINISM: ZERO useFrame, ZERO Math.random, ZERO Date.now.
 */

import React, { useEffect, useMemo } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Easing } from "remotion";

export interface MagneticVortexImplosion3DProps {
  /** Normalized progress in [0, 1] across the Screen-Catch pull-back (f1576–f1626) */
  catchProgress: number;
  /** Normalized progress in [0, 1] across the Bezel Rim Pulse (f1626–f1632) */
  bezelPulseProgress: number;
  /** Active texture caught onto the MacBook screen (mac_piano) */
  texture: THREE.Texture | null;
  /** MacBookPro3DStage world transform props (read-only match) */
  macPosition?: [number, number, number];
  macRotation?: [number, number, number];
  macScale?: number;
  macOpenAngleDeg?: number;
}

/**
 * Computes exact world-space screen center, 4 corners, and outward normal
 * matching MacBookPro3DStage.tsx geometry constants (baseThickness=0.16,
 * baseDepth=2.48, screenWidth=3.42, screenHeight=2.14, screen offset [0, -0.003, 0.016]).
 */
export function computeMacBookScreenTransform(
  macPosition: [number, number, number],
  macRotation: [number, number, number],
  macScale: number,
  openAngleDeg: number,
): {
  center: THREE.Vector3;
  normal: THREE.Vector3;
  corners: {
    bl: THREE.Vector3;
    br: THREE.Vector3;
    tl: THREE.Vector3;
    tr: THREE.Vector3;
  };
} {
  const baseDepth = 2.48;
  const baseThickness = 0.16;
  const halfW = 3.42 / 2;
  const halfH = 2.14 / 2;

  const rootMat = new THREE.Matrix4().compose(
    new THREE.Vector3(...macPosition),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(...macRotation, "XYZ")),
    new THREE.Vector3(macScale, macScale, macScale),
  );
  const hingeMat = new THREE.Matrix4().compose(
    new THREE.Vector3(0, baseThickness / 2, -baseDepth / 2),
    new THREE.Quaternion().setFromEuler(
      new THREE.Euler((-openAngleDeg * Math.PI) / 180, 0, 0, "XYZ"),
    ),
    new THREE.Vector3(1, 1, 1),
  );
  const lidOffsetMat = new THREE.Matrix4().makeTranslation(0, 0, baseDepth / 2);
  const screenLocalMat = new THREE.Matrix4().compose(
    new THREE.Vector3(0, -0.003, 0.016),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0, "XYZ")),
    new THREE.Vector3(1, 1, 1),
  );

  // LidGroup is a sibling of BaseGroup in MacBookPro3DStage.tsx (never multiply baseGroupMat).
  const worldMat = rootMat
    .clone()
    .multiply(hingeMat)
    .multiply(lidOffsetMat)
    .multiply(screenLocalMat);

  const center = new THREE.Vector3(0, 0, 0).applyMatrix4(worldMat);
  const bl = new THREE.Vector3(-halfW, -halfH, 0).applyMatrix4(worldMat);
  const br = new THREE.Vector3(halfW, -halfH, 0).applyMatrix4(worldMat);
  const tl = new THREE.Vector3(-halfW, halfH, 0).applyMatrix4(worldMat);
  const tr = new THREE.Vector3(halfW, halfH, 0).applyMatrix4(worldMat);

  const normalMat = new THREE.Matrix3().getNormalMatrix(worldMat);
  const normal = new THREE.Vector3(0, 0, 1).applyMatrix3(normalMat).normalize();

  return { center, normal, corners: { bl, br, tl, tr } };
}

const SCREEN_CATCH_VERT = /* glsl */ `
  uniform vec3 uStartBL;
  uniform vec3 uStartBR;
  uniform vec3 uStartTL;
  uniform vec3 uStartTR;
  uniform vec3 uEndBL;
  uniform vec3 uEndBR;
  uniform vec3 uEndTL;
  uniform vec3 uEndTR;
  uniform float uProgress;

  varying vec2 vUv;

  void main() {
    vUv = uv;
    // Strict rigid planar interpolation onto the exact 4 MacBook 16:10 corners (zero pillow warp)
    vec3 startPos = mix(mix(uStartBL, uStartBR, uv.x), mix(uStartTL, uStartTR, uv.x), uv.y);
    vec3 endPos = mix(mix(uEndBL, uEndBR, uv.x), mix(uEndTL, uEndTR, uv.x), uv.y);
    vec3 pos = mix(startPos, endPos, clamp(uProgress, 0.0, 1.0));
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const SCREEN_CATCH_FRAG = /* glsl */ `
  uniform sampler2D uTexture;
  uniform float uHasTexture;
  uniform float uBlurAmount;
  uniform float uOpacity;

  varying vec2 vUv;

  void main() {
    if (uHasTexture < 0.5) {
      gl_FragColor = vec4(0.02, 0.02, 0.027, uOpacity);
      return;
    }

    vec2 toEdge = vUv - vec2(0.5);
    float cornerWeight = smoothstep(0.18, 0.72, length(toEdge));
    float strength = uBlurAmount * cornerWeight;

    // 8-tap monochrome-balanced radial zoom blur (strictly subtle < 8px equivalent)
    vec3 acc = vec3(0.0);
    const int SAMPLES = 8;
    for (int i = 0; i < SAMPLES; i++) {
      float t = (float(i) / float(SAMPLES - 1)) - 0.5;
      vec2 sampleUv = clamp(vUv - toEdge * t * strength, vec2(0.002), vec2(0.998));
      acc += texture2D(uTexture, sampleUv).rgb;
    }
    vec3 col = acc / float(SAMPLES);

    // Subtle crisp edge framing during pullback so the shrinking screen reads cleanly
    vec2 border = abs(vUv - 0.5) * 2.0;
    float edgeLine = smoothstep(0.975, 0.998, max(border.x, border.y));
    col += vec3(0.75, 0.80, 0.88) * edgeLine * clamp(uBlurAmount * 14.0, 0.0, 0.35);

    gl_FragColor = vec4(col, uOpacity);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

const BEZEL_PULSE_VERT = /* glsl */ `
  uniform vec3 uEndBL;
  uniform vec3 uEndBR;
  uniform vec3 uEndTL;
  uniform vec3 uEndTR;

  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec3 pos = mix(mix(uEndBL, uEndBR, uv.x), mix(uEndTL, uEndTR, uv.x), uv.y);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const BEZEL_PULSE_FRAG = /* glsl */ `
  uniform float uPulseProgress;
  varying vec2 vUv;

  void main() {
    float p = clamp(uPulseProgress, 0.0, 1.0);
    // Thin rectangular hairline tracing all 4 edges of the 16:10 MacBook bezel
    vec2 dEdge = min(vUv, vec2(1.0) - vUv);
    float distToBorder = min(dEdge.x, dEdge.y * 0.625); // aspect-compensated
    float rim = 1.0 - smoothstep(0.002, 0.016, distToBorder);
    float outerHalo = (1.0 - smoothstep(0.0, 0.048, distToBorder)) * 0.32;

    // Traveling brightness wave around bezel perimeter
    vec2 c = vUv - 0.5;
    float ang = (atan(c.y, c.x) + 3.14159265) / 6.2831853;
    float wave = 0.55 + 0.45 * cos((ang - p) * 6.2831853 * 2.0);

    float env = sin(p * 3.14159265);
    float alpha = (rim * 0.95 + outerHalo) * wave * env;
    vec3 col = mix(vec3(0.82, 0.86, 0.93), vec3(1.0, 1.0, 1.0), rim);
    gl_FragColor = vec4(col * alpha * 1.45, clamp(alpha, 0.0, 0.92));
  }
`;

export const MagneticVortexImplosion3D: React.FC<MagneticVortexImplosion3DProps> = ({
  catchProgress,
  bezelPulseProgress,
  texture,
  macPosition = [-0.36, 0.362, 0.05],
  macRotation = [0, -0.16, 0],
  macScale = 0.88,
  macOpenAngleDeg = 115,
}) => {
  const { camera } = useThree();
  const rawCatch = Math.max(0, Math.min(1, catchProgress));
  const rawPulse = Math.max(0, Math.min(1, bezelPulseProgress));

  const expoInOut = Easing.inOut(Easing.exp);
  const easedP = expoInOut(rawCatch);
  const easedPrev = expoInOut(Math.max(0, rawCatch - 0.02));
  // Instantaneous velocity drives subtle radial zoom blur (0 at start, peaks mid-flight, 0 at lock)
  const velocity = Math.min(1, Math.abs(easedP - easedPrev) * 14.0);
  const blurAmount = rawCatch < 0.99 && rawCatch > 0.01 ? velocity * 0.042 : 0;

  const macScreen = useMemo(
    () =>
      computeMacBookScreenTransform(
        macPosition,
        macRotation,
        macScale,
        macOpenAngleDeg,
      ),
    [
      macPosition[0],
      macPosition[1],
      macPosition[2],
      macRotation[0],
      macRotation[1],
      macRotation[2],
      macScale,
      macOpenAngleDeg,
    ],
  );

  // Camera near-viewport quad at fixed depth d = 2.55 in front of active camera
  const camRight = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
  const camUp = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
  const camFwd = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
  const pCam = camera as THREE.PerspectiveCamera;
  const fovRad = ((pCam.fov ?? 38) * Math.PI) / 180;
  const aspect = pCam.aspect || 16 / 9;
  const planeDist = 2.55;
  const vpHalfH = Math.tan(fovRad / 2) * planeDist;
  const vpHalfW = vpHalfH * aspect;
  const vpCenter = camera.position.clone().addScaledVector(camFwd, planeDist);

  const startBL = vpCenter.clone().addScaledVector(camRight, -vpHalfW).addScaledVector(camUp, -vpHalfH);
  const startBR = vpCenter.clone().addScaledVector(camRight, vpHalfW).addScaledVector(camUp, -vpHalfH);
  const startTL = vpCenter.clone().addScaledVector(camRight, -vpHalfW).addScaledVector(camUp, vpHalfH);
  const startTR = vpCenter.clone().addScaledVector(camRight, vpHalfW).addScaledVector(camUp, vpHalfH);

  // Sit flush just in front of the real active screen (+0.012 along normal) so all 4
  // corners lock pixel-tight to the MacBook bezel with zero parallax drift or spillover.
  const toCam = camera.position.clone().sub(macScreen.center).normalize();
  const faceSign = macScreen.normal.dot(toCam) >= 0 ? 1 : -1;
  const screenOffset = macScreen.normal.clone().multiplyScalar(0.012 * faceSign);
  const pulseOffset = macScreen.normal.clone().multiplyScalar(0.016 * faceSign);

  const endBL = macScreen.corners.bl.clone().add(screenOffset);
  const endBR = macScreen.corners.br.clone().add(screenOffset);
  const endTL = macScreen.corners.tl.clone().add(screenOffset);
  const endTR = macScreen.corners.tr.clone().add(screenOffset);

  const catchGeo = useMemo(() => new THREE.PlaneGeometry(1, 1, 8, 8), []);
  const pulseGeo = useMemo(() => new THREE.PlaneGeometry(1, 1, 1, 1), []);

  const catchMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: SCREEN_CATCH_VERT,
        fragmentShader: SCREEN_CATCH_FRAG,
        uniforms: {
          uStartBL: { value: new THREE.Vector3() },
          uStartBR: { value: new THREE.Vector3() },
          uStartTL: { value: new THREE.Vector3() },
          uStartTR: { value: new THREE.Vector3() },
          uEndBL: { value: new THREE.Vector3() },
          uEndBR: { value: new THREE.Vector3() },
          uEndTL: { value: new THREE.Vector3() },
          uEndTR: { value: new THREE.Vector3() },
          uProgress: { value: 0 },
          uTexture: { value: null },
          uHasTexture: { value: 0 },
          uBlurAmount: { value: 0 },
          uOpacity: { value: 1 },
        },
        transparent: true,
        depthTest: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -6,
        polygonOffsetUnits: -6,
        side: THREE.DoubleSide,
      }),
    [],
  );

  const pulseMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: BEZEL_PULSE_VERT,
        fragmentShader: BEZEL_PULSE_FRAG,
        uniforms: {
          uEndBL: { value: new THREE.Vector3() },
          uEndBR: { value: new THREE.Vector3() },
          uEndTL: { value: new THREE.Vector3() },
          uEndTR: { value: new THREE.Vector3() },
          uPulseProgress: { value: 0 },
        },
        transparent: true,
        depthTest: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
    [],
  );

  useEffect(() => {
    return () => {
      catchGeo.dispose();
      pulseGeo.dispose();
      catchMat.dispose();
      pulseMat.dispose();
    };
  }, [catchGeo, pulseGeo, catchMat, pulseMat]);

  // Keep the mac_piano mesh at full opacity=1.0 through the entire catch window up to lock-in (f1626)
  const showCatch = rawCatch <= 1.0 && rawPulse <= 0.001;
  const showPulse = rawPulse > 0.001 && rawPulse < 0.999;

  catchMat.uniforms.uStartBL.value.copy(startBL);
  catchMat.uniforms.uStartBR.value.copy(startBR);
  catchMat.uniforms.uStartTL.value.copy(startTL);
  catchMat.uniforms.uStartTR.value.copy(startTR);
  catchMat.uniforms.uEndBL.value.copy(endBL);
  catchMat.uniforms.uEndBR.value.copy(endBR);
  catchMat.uniforms.uEndTL.value.copy(endTL);
  catchMat.uniforms.uEndTR.value.copy(endTR);
  catchMat.uniforms.uProgress.value = easedP;
  catchMat.uniforms.uTexture.value = texture;
  catchMat.uniforms.uHasTexture.value = texture ? 1 : 0;
  catchMat.uniforms.uBlurAmount.value = blurAmount;
  catchMat.uniforms.uOpacity.value = 1.0;

  pulseMat.uniforms.uEndBL.value.copy(macScreen.corners.bl.clone().add(pulseOffset));
  pulseMat.uniforms.uEndBR.value.copy(macScreen.corners.br.clone().add(pulseOffset));
  pulseMat.uniforms.uEndTL.value.copy(macScreen.corners.tl.clone().add(pulseOffset));
  pulseMat.uniforms.uEndTR.value.copy(macScreen.corners.tr.clone().add(pulseOffset));
  pulseMat.uniforms.uPulseProgress.value = rawPulse;

  return (
    <group name="MagneticVortexImplosion3D">
      {showCatch && (
        <mesh
          geometry={catchGeo}
          material={catchMat}
          frustumCulled={false}
          renderOrder={12}
        />
      )}
      {showPulse && (
        <mesh
          geometry={pulseGeo}
          material={pulseMat}
          frustumCulled={false}
          renderOrder={14}
        />
      )}
    </group>
  );
};
