/**
 * Beat4StudioEnvironment.tsx
 * 3-Layer Obsidian Studio Environment for Beat 4:
 *   - Layer 1: Deep Obsidian (#050507) + left-biased figure-ground radial lift
 *              (#12151E -> #050507) strictly behind BlackRockStage (x <= 48%),
 *              keeping the right CTA column (x >= 52%) spotless #050507.
 *   - Layer 2: Dark architectural hairline grid floor (#1E232D / #334155,
 *              opacity ~0.15) fading cleanly into Exp2 fog (#050507).
 *   - Layer 3: Deterministic drifting micro-DustField (useCurrentFrame / localFrame
 *              + seededRandom only) + subtle #5322FF / #CBD5E1 left rim accent.
 *
 * STRICT DETERMINISM: ZERO useFrame, ZERO Math.random, ZERO Date.now.
 */

import React, { useEffect, useMemo } from "react";
import * as THREE from "three";

export interface Beat4StudioEnvironmentProps {
  localFrame: number;
  dimFactor: number;
}

function seededRandom(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

const GRID_FLOOR_VERT = /* glsl */ `
  varying vec2 vWorldXZ;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldXZ = wp.xz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const GRID_FLOOR_FRAG = /* glsl */ `
  uniform float uDimFactor;
  uniform float uOpacity;
  varying vec2 vWorldXZ;

  float gridLine(vec2 coord, float stepSize, float thickness) {
    vec2 g = abs(fract(coord / stepSize - 0.5) - 0.5) / (thickness / stepSize);
    return 1.0 - min(min(g.x, g.y), 1.0);
  }

  void main() {
    float minor = gridLine(vWorldXZ, 0.8, 0.016);
    float major = gridLine(vWorldXZ, 3.2, 0.024);

    // Subtle distance fade around BlackRockStage origin (biased slightly left)
    float dist = length(vWorldXZ - vec2(-0.35, 0.0));
    float radialFade = smoothstep(13.5, 2.2, dist);

    // Keep right side (CTA zone) very calm so text contrast stays absolute
    float rightFade = 1.0 - smoothstep(1.6, 5.2, vWorldXZ.x) * 0.72;

    vec3 minorCol = vec3(0.180, 0.215, 0.285); // Cool Slate
    vec3 majorCol = vec3(0.320, 0.380, 0.490); // Crisp Slate hairline
    vec3 col = minorCol * minor * 0.8 + majorCol * major * 1.25;

    float alpha = clamp((minor * 0.55 + major * 1.0) * radialFade * rightFade * uOpacity * uDimFactor, 0.0, 0.36);
    gl_FragColor = vec4(col, alpha);
  }
`;

const LIFT_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const LIFT_FRAG = /* glsl */ `
  uniform float uDimFactor;
  varying vec2 vUv;

  void main() {
    // Left-biased radial glow (#12151E -> #050507) with ultra-subtle #5322FF fringe
    vec2 center = vec2(0.32, 0.48);
    float d = length((vUv - center) * vec2(1.15, 1.35));
    float glow = smoothstep(0.68, 0.0, d);
    // Hard-calm right half so CTA column stays pure #050507
    float leftMask = 1.0 - smoothstep(0.46, 0.68, vUv.x);

    vec3 liftCol = mix(vec3(0.020, 0.020, 0.027), vec3(0.071, 0.082, 0.118), glow);
    vec3 violetHint = vec3(0.325, 0.133, 1.0) * glow * glow * 0.055;
    vec3 col = (liftCol + violetHint) * uDimFactor;
    float alpha = glow * leftMask * 0.92 * uDimFactor;

    gl_FragColor = vec4(col, alpha);
  }
`;

const DUST_COUNT = 130;

export const Beat4StudioEnvironment: React.FC<Beat4StudioEnvironmentProps> = ({
  localFrame,
  dimFactor,
}) => {
  const t = localFrame / 30;

  const floorGeo = useMemo(() => new THREE.PlaneGeometry(34, 34, 1, 1), []);
  const liftGeo = useMemo(() => new THREE.PlaneGeometry(18, 10, 1, 1), []);
  const dustGeo = useMemo(() => new THREE.OctahedronGeometry(0.018, 0), []);

  const floorMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: GRID_FLOOR_VERT,
        fragmentShader: GRID_FLOOR_FRAG,
        uniforms: {
          uDimFactor: { value: 1 },
          uOpacity: { value: 0.34 },
        },
        transparent: true,
        depthWrite: false,
      }),
    [],
  );

  const liftMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: LIFT_VERT,
        fragmentShader: LIFT_FRAG,
        uniforms: {
          uDimFactor: { value: 1 },
        },
        transparent: true,
        depthWrite: false,
      }),
    [],
  );

  const dustMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: "#ffffff",
        transparent: true,
        opacity: 0.48,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    [],
  );

  const dustSeeds = useMemo(
    () =>
      Array.from({ length: DUST_COUNT }, (_, i) => {
        const s1 = seededRandom(i * 6 + 1);
        const s2 = seededRandom(i * 6 + 2);
        const s3 = seededRandom(i * 6 + 3);
        const s4 = seededRandom(i * 6 + 4);
        const s5 = seededRandom(i * 6 + 5);
        const s6 = seededRandom(i * 6 + 6);
        const color =
          s6 > 0.78
            ? new THREE.Color("#5322ff")
            : s6 > 0.35
              ? new THREE.Color("#CBD5E1")
              : new THREE.Color("#94A3B8");
        return {
          // Biased left around BlackRockStage (-5.5..+2.0) to keep CTA side uncluttered
          baseX: -5.4 + s1 * 7.2,
          baseY: 0.35 + s2 * 3.8,
          baseZ: -5.8 + s3 * 6.4,
          driftX: (s4 - 0.5) * 0.18,
          driftY: 0.08 + s5 * 0.14,
          phase: s1 * Math.PI * 2,
          scale: 0.45 + s4 * 1.1,
          color,
        };
      }),
    [],
  );

  const dustMesh = useMemo(() => {
    const m = new THREE.InstancedMesh(dustGeo, dustMat, DUST_COUNT);
    m.frustumCulled = false;
    dustSeeds.forEach((p, idx) => m.setColorAt(idx, p.color));
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    return m;
  }, [dustGeo, dustMat, dustSeeds]);

  useEffect(() => {
    return () => {
      floorGeo.dispose();
      liftGeo.dispose();
      dustGeo.dispose();
      floorMat.dispose();
      liftMat.dispose();
      dustMat.dispose();
    };
  }, [floorGeo, liftGeo, dustGeo, floorMat, liftMat, dustMat]);

  floorMat.uniforms.uDimFactor.value = dimFactor;
  liftMat.uniforms.uDimFactor.value = dimFactor;
  dustMat.opacity = 0.46 * dimFactor;

  const dummy = new THREE.Object3D();
  for (let i = 0; i < DUST_COUNT; i += 1) {
    const p = dustSeeds[i];
    const x = p.baseX + Math.sin(t * 0.45 + p.phase) * 0.18 + t * p.driftX * 0.25;
    const y = 0.3 + ((p.baseY + t * p.driftY) % 3.8);
    const z = p.baseZ + Math.cos(t * 0.35 + p.phase) * 0.14;
    const twinkle = 0.6 + 0.4 * Math.sin(t * 1.8 + p.phase * 2.1);
    dummy.position.set(x, y, z);
    dummy.scale.setScalar(p.scale * twinkle);
    dummy.updateMatrix();
    dustMesh.setMatrixAt(i, dummy.matrix);
  }
  dustMesh.instanceMatrix.needsUpdate = true;

  return (
    <group name="Beat4StudioEnvironment">
      {/* Layer 1: Deep Obsidian (#050507) + Exp2 Fog */}
      <color attach="background" args={["#050507"]} />
      <fogExp2 attach="fog" args={["#050507", 0.058]} />

      {/* Soft left-biased radial backdrop lift behind BlackRockStage */}
      <mesh
        geometry={liftGeo}
        material={liftMat}
        position={[-0.9, 2.0, -5.6]}
        rotation={[0, -0.22, 0]}
        renderOrder={-2}
      />

      {/* Layer 2: Architectural hairline grid fading seamlessly into Deep Obsidian (#050507) */}
      <mesh
        geometry={floorGeo}
        material={floorMat}
        position={[0, -0.02, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        renderOrder={-1}
      />

      {/* Layer 3: Deterministic drifting micro-DustField */}
      <primitive object={dustMesh} renderOrder={1} />

      {/* Subtle #5322FF + silver #CBD5E1 left-edge rim lights on BlackRockStage */}
      <pointLight
        position={[-2.9, 1.35, -1.1]}
        color="#5322FF"
        intensity={4.2 * dimFactor}
        distance={7.5}
        decay={2}
      />
      <pointLight
        position={[-2.2, 2.1, 1.8]}
        color="#CBD5E1"
        intensity={2.4 * dimFactor}
        distance={6.5}
        decay={2}
      />
    </group>
  );
};
