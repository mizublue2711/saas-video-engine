import React, { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';

export interface VeganGlassLogo3DProps {
  /** Normalized loop phase in [0, 1]. Drives all deterministic motion and bioluminescent flow. */
  progress?: number;
  /** Adaptive optical tuning for dark or bright studio environments. */
  themeMode?: 'dark' | 'light';
  /** Base tint of the transmissive glass body. */
  glassColor?: string;
  /** Internal absorption tint of the glass volume. */
  attenuationColor?: string;
  /** Bioluminescent energy sweep tint traveling along the logo. */
  flowColor?: string;
  /** Intensity multiplier for the bioluminescent sweep shader (recommended 0..2). */
  flowIntensity?: number;
  /** Toggles the beveled orbital emblem halo ring around the sculpture. */
  showHaloRing?: boolean;
  /** Normalized pointer coordinates [x, y] in [-1, 1] for subtle interactive tilt. */
  pointerTilt?: [number, number];
  /** Standard transform scale. */
  scale?: number | [number, number, number];
  /** Standard transform position. */
  position?: [number, number, number];
  /** Standard transform rotation in radians. */
  rotation?: [number, number, number];
  /** Optional external material override (e.g. clay or wireframe inspection). Never disposed internally. */
  materialOverride?: THREE.Material;
}

interface BioShaderUniforms {
  uProgress: { value: number };
  uFlowColor: { value: THREE.Color };
  uFlowIntensity: { value: number };
  uMinY: { value: number };
  uMaxY: { value: number };
  uThemeIsLight: { value: number };
}

interface LeafPlacement {
  key: string;
  position: [number, number, number];
  baseRotation: [number, number, number];
  scale: number;
  phaseOffset: number;
  swayAmp: number;
}

const DEFAULT_POINTER_TILT: [number, number] = [0, 0];
const DEFAULT_POSITION: [number, number, number] = [0, 0, 0];
const DEFAULT_ROTATION: [number, number, number] = [0, 0, 0];
const TWO_PI = Math.PI * 2;

const PILLAR_X_OFFSET = 0.82;
const PILLAR_HALF_WIDTH_CORE = 0.135;
const PILLAR_HALF_HEIGHT_CORE = 1.055;
const PILLAR_EXTRUDE_DEPTH = 0.26;
const PILLAR_BEVEL_SIZE = 0.045;
const PILLAR_BEVEL_THICKNESS = 0.045;
const PILLAR_BEVEL_SEGMENTS = 4;

const STEM_TUBULAR_SEGMENTS = 96;
const STEM_RADIAL_SEGMENTS = 24;
const STEM_BASE_RADIUS = 0.2;
const STEM_TIP_RADIUS = 0.05;

const BRANCH_TUBULAR_SEGMENTS = 36;
const BRANCH_RADIAL_SEGMENTS = 16;

const SHADER_CACHE_KEY_PRIMARY = 'vegan-glass-logo-3d-biolum-primary-v1';
const SHADER_CACHE_KEY_HALO = 'vegan-glass-logo-3d-biolum-halo-v1';

const SHADER_VERTEX_HEADER = `
#include <common>
varying vec3 vBioLocalPos;
varying vec3 vBioViewPos;
varying vec3 vBioViewNormal;
`;

const SHADER_VERTEX_PROJECT = `
#include <project_vertex>
vBioLocalPos = transformed;
vBioViewPos = -mvPosition.xyz;
vBioViewNormal = normalize( normalMatrix * objectNormal );
`;

const SHADER_FRAGMENT_HEADER = `
#include <common>
uniform float uProgress;
uniform vec3 uFlowColor;
uniform float uFlowIntensity;
uniform float uMinY;
uniform float uMaxY;
uniform float uThemeIsLight;
varying vec3 vBioLocalPos;
varying vec3 vBioViewPos;
varying vec3 vBioViewNormal;
`;

const SHADER_FRAGMENT_COLOR = `
#include <color_fragment>
{
  vec3 bioN = normalize( vBioViewNormal );
  vec3 bioV = normalize( vBioViewPos );
  float bioNdV = clamp( abs( dot( bioN, bioV ) ), 0.0, 1.0 );
  float bioFresnel = pow( 1.0 - bioNdV, 2.25 );
  // Deep botanical rim darkening on bright/light backdrops so glass edges remain razor-sharp.
  vec3 lightEdgeTint = vec3( 0.07, 0.30, 0.20 );
  float edgeMix = bioFresnel * uThemeIsLight * 0.68;
  diffuseColor.rgb = mix( diffuseColor.rgb, lightEdgeTint, edgeMix );
}
`;

const SHADER_FRAGMENT_EMISSIVE = `
#include <emissivemap_fragment>
{
  float normY = clamp( ( vBioLocalPos.y - uMinY ) / max( uMaxY - uMinY, 0.001 ), 0.0, 1.0 );

  // Circular distance across [0, 1] guarantees seamless looping between progress 0.0 and 1.0.
  float phase = fract( normY - uProgress );
  float dist = min( phase, 1.0 - phase );
  float primarySweep = exp( -( dist * dist ) / ( 2.0 * 0.072 * 0.072 ) );

  // Secondary harmonic caustic shimmer (integer frequency multipliers keep 0.0 == 1.0 exact).
  float causticA = 0.5 + 0.5 * sin( ( normY * 5.0 + vBioLocalPos.x * 1.9 - uProgress * 2.0 ) * 6.28318530718 );
  float causticB = 0.5 + 0.5 * sin( ( normY * 9.0 - vBioLocalPos.z * 3.4 + uProgress * 1.0 ) * 6.28318530718 );
  float causticMod = 0.68 + 0.32 * ( causticA * causticB );

  // Delicate harmonic pulse along the volume.
  float pulse = 0.10 + 0.06 * sin( uProgress * 6.28318530718 );

  vec3 bioN = normalize( vBioViewNormal );
  vec3 bioV = normalize( vBioViewPos );
  float bioNdV = clamp( abs( dot( bioN, bioV ) ), 0.0, 1.0 );
  float fresnel = pow( 1.0 - bioNdV, 2.8 );

  // Strong crisp bioluminescent band in dark mode; restrained luminous polish in light mode.
  float themeEmissiveScale = mix( 1.0, 0.42, uThemeIsLight );
  float rimGlow = fresnel * mix( 0.34, 0.10, uThemeIsLight );
  float bioEnergy = ( primarySweep * causticMod + pulse * 0.35 + rimGlow ) * uFlowIntensity * themeEmissiveScale;

  totalEmissiveRadiance += uFlowColor * bioEnergy;
}
`;

function normalizeLoopProgress(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return ((value % 1) + 1) % 1;
}

function clampUnit(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(-1, Math.min(1, value));
}

/**
 * Builds a sharp, faceted architectural glass pillar with subtle mitered diagonal corners
 * so specular highlights cascade crisply along its beveled facets.
 */
function createArchitecturalPillarGeometry(isRightPillar: boolean): THREE.ExtrudeGeometry {
  const hw = PILLAR_HALF_WIDTH_CORE;
  const hh = PILLAR_HALF_HEIGHT_CORE;
  const notch = 0.085;
  const sign = isRightPillar ? 1 : -1;

  const shape = new THREE.Shape();
  if (!isRightPillar) {
    // Left pillar: subtle outer top-left chamfer and inner top pocket bevel for organic crown merge.
    shape.moveTo(-hw, -hh);
    shape.lineTo(hw, -hh);
    shape.lineTo(hw, hh - notch * 0.7);
    shape.lineTo(hw - notch * 0.65, hh);
    shape.lineTo(-hw + notch * 0.9, hh);
    shape.lineTo(-hw, hh - notch * 0.9);
    shape.closePath();
  } else {
    // Right pillar: balanced rotational symmetry across center.
    shape.moveTo(-hw * sign + notch * 0.65, -hh);
    shape.lineTo(hw, -hh + notch * 0.9);
    shape.lineTo(hw, hh);
    shape.lineTo(-hw, hh);
    shape.lineTo(-hw, -hh + notch * 0.7);
    shape.closePath();
  }

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: PILLAR_EXTRUDE_DEPTH,
    bevelEnabled: true,
    bevelThickness: PILLAR_BEVEL_THICKNESS,
    bevelSize: PILLAR_BEVEL_SIZE,
    bevelSegments: PILLAR_BEVEL_SEGMENTS,
    curveSegments: 8,
  });

  // Center extrusion depth around local Z = 0.
  geometry.translate(0, 0, -PILLAR_EXTRUDE_DEPTH * 0.5);
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * Generates a watertight, smoothly tapered tube geometry along a CatmullRomCurve3
 * using a Parallel Transport (Bishop) frame to prevent twist flips at inflection points.
 * Rounded hemisphere endcaps keep refractive glass volumes optically solid from every angle.
 */
function createTaperedTubeGeometry(
  curve: THREE.CatmullRomCurve3,
  baseRadius: number,
  tipRadius: number,
  tubularSegments: number,
  radialSegments: number,
  taperPower = 0.85,
  capRings = 4
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const points: THREE.Vector3[] = [];
  const tangents: THREE.Vector3[] = [];
  const normals: THREE.Vector3[] = [];
  const binormals: THREE.Vector3[] = [];
  const radii: number[] = [];

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    points.push(curve.getPointAt(t));
    tangents.push(curve.getTangentAt(t).normalize());
    radii.push(THREE.MathUtils.lerp(baseRadius, tipRadius, Math.pow(t, taperPower)));
  }

  // Initial right-handed orthonormal frame {N0, B0, T0} with N0 x B0 = T0.
  const t0 = tangents[0];
  const ref = Math.abs(t0.z) < 0.9 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(1, 0, 0);
  const b0 = new THREE.Vector3().crossVectors(t0, ref).normalize();
  const n0 = new THREE.Vector3().crossVectors(b0, t0).normalize();
  normals.push(n0);
  binormals.push(b0);

  const deltaQuat = new THREE.Quaternion();
  for (let i = 1; i <= tubularSegments; i++) {
    deltaQuat.setFromUnitVectors(tangents[i - 1], tangents[i]);
    const ni = normals[i - 1].clone().applyQuaternion(deltaQuat).normalize();
    // Re-orthogonalize against tangent to guard against floating-point drift.
    ni.addScaledVector(tangents[i], -ni.dot(tangents[i])).normalize();
    const bi = new THREE.Vector3().crossVectors(tangents[i], ni).normalize();
    normals.push(ni);
    binormals.push(bi);
  }

  const ringStride = radialSegments + 1;
  const dir = new THREE.Vector3();
  const vertex = new THREE.Vector3();

  // Body rings.
  for (let i = 0; i <= tubularSegments; i++) {
    const p = points[i];
    const n = normals[i];
    const b = binormals[i];
    const r = radii[i];
    const vCoord = i / tubularSegments;

    for (let j = 0; j <= radialSegments; j++) {
      const uCoord = j / radialSegments;
      const angle = uCoord * TWO_PI;
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);

      dir.set(
        cosA * n.x + sinA * b.x,
        cosA * n.y + sinA * b.y,
        cosA * n.z + sinA * b.z
      );
      vertex.copy(p).addScaledVector(dir, r);
      positions.push(vertex.x, vertex.y, vertex.z);
      uvs.push(uCoord, vCoord);
    }
  }

  // Body quads with outward CCW winding: (d - a) x (b - a) = B x T = +N.
  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * ringStride + j;
      const b = (i + 1) * ringStride + j;
      const c = (i + 1) * ringStride + (j + 1);
      const d = i * ringStride + (j + 1);
      indices.push(a, d, b);
      indices.push(d, c, b);
    }
  }

  // Start hemisphere dome cap (protruding along -T0).
  const startCenter = points[0];
  const startT = tangents[0];
  const startN = normals[0];
  const startB = binormals[0];
  const startR = radii[0];
  let prevStartRingOffset = 0;

  for (let ring = 1; ring < capRings; ring++) {
    const phi = (ring / capRings) * (Math.PI * 0.5);
    const ringRadius = Math.cos(phi) * startR;
    const axialOffset = -Math.sin(phi) * startR;
    const currentRingOffset = positions.length / 3;

    for (let j = 0; j <= radialSegments; j++) {
      const uCoord = j / radialSegments;
      const angle = uCoord * TWO_PI;
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);
      dir.set(
        cosA * startN.x + sinA * startB.x,
        cosA * startN.y + sinA * startB.y,
        cosA * startN.z + sinA * startB.z
      );
      vertex
        .copy(startCenter)
        .addScaledVector(startT, axialOffset)
        .addScaledVector(dir, ringRadius);
      positions.push(vertex.x, vertex.y, vertex.z);
      uvs.push(uCoord, 0);
    }

    for (let j = 0; j < radialSegments; j++) {
      const a = prevStartRingOffset + j;
      const b = currentRingOffset + j;
      const c = currentRingOffset + (j + 1);
      const d = prevStartRingOffset + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
    prevStartRingOffset = currentRingOffset;
  }

  const startPoleIndex = positions.length / 3;
  vertex.copy(startCenter).addScaledVector(startT, -startR);
  positions.push(vertex.x, vertex.y, vertex.z);
  uvs.push(0.5, 0);
  for (let j = 0; j < radialSegments; j++) {
    indices.push(prevStartRingOffset + j, startPoleIndex, prevStartRingOffset + (j + 1));
  }

  // End hemisphere dome cap (protruding along +T1).
  const endCenter = points[tubularSegments];
  const endT = tangents[tubularSegments];
  const endN = normals[tubularSegments];
  const endB = binormals[tubularSegments];
  const endR = radii[tubularSegments];
  let prevEndRingOffset = tubularSegments * ringStride;

  for (let ring = 1; ring < capRings; ring++) {
    const phi = (ring / capRings) * (Math.PI * 0.5);
    const ringRadius = Math.cos(phi) * endR;
    const axialOffset = Math.sin(phi) * endR;
    const currentRingOffset = positions.length / 3;

    for (let j = 0; j <= radialSegments; j++) {
      const uCoord = j / radialSegments;
      const angle = uCoord * TWO_PI;
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);
      dir.set(
        cosA * endN.x + sinA * endB.x,
        cosA * endN.y + sinA * endB.y,
        cosA * endN.z + sinA * endB.z
      );
      vertex
        .copy(endCenter)
        .addScaledVector(endT, axialOffset)
        .addScaledVector(dir, ringRadius);
      positions.push(vertex.x, vertex.y, vertex.z);
      uvs.push(uCoord, 1);
    }

    for (let j = 0; j < radialSegments; j++) {
      const a = prevEndRingOffset + j;
      const b = currentRingOffset + j;
      const c = currentRingOffset + (j + 1);
      const d = prevEndRingOffset + (j + 1);
      indices.push(a, d, b);
      indices.push(d, c, b);
    }
    prevEndRingOffset = currentRingOffset;
  }

  const endPoleIndex = positions.length / 3;
  vertex.copy(endCenter).addScaledVector(endT, endR);
  positions.push(vertex.x, vertex.y, vertex.z);
  uvs.push(0.5, 1);
  for (let j = 0; j < radialSegments; j++) {
    indices.push(prevEndRingOffset + j, prevEndRingOffset + (j + 1), endPoleIndex);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * Builds a gracefully arched, subtly cupped botanical glass leaf pivoted at its petiole base (0, 0, 0).
 */
function createCurvedLeafGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(0.18, 0.14, 0.28, 0.42, 0.16, 0.72);
  shape.bezierCurveTo(0.10, 0.86, 0.04, 0.96, 0, 1.0);
  shape.bezierCurveTo(-0.04, 0.96, -0.10, 0.86, -0.16, 0.72);
  shape.bezierCurveTo(-0.28, 0.42, -0.18, 0.14, 0, 0);

  const depth = 0.024;
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.01,
    bevelSegments: 3,
    curveSegments: 20,
  });

  geometry.translate(0, 0, -depth * 0.5);

  // Deform vertices along a soft longitudinal botanical curve + delicate central midrib cup.
  const posAttr = geometry.getAttribute('position');
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const y = posAttr.getY(i);
    const z = posAttr.getZ(i);

    const t = THREE.MathUtils.clamp(y, 0, 1);
    const archZ = -0.22 * t * t + 0.10 * t;
    const cupZ = Math.abs(x) * 0.26 * Math.sin(t * Math.PI);
    const gentleYawX = Math.sin(t * Math.PI) * 0.018;

    posAttr.setXYZ(i, x + gentleYawX, y, z + archZ + cupZ);
  }
  posAttr.needsUpdate = true;
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * Builds a precision-beveled thin circular halo ring framing the emblem.
 */
function createHaloRingGeometry(): THREE.ExtrudeGeometry {
  const outerRadius = 1.66;
  const innerRadius = 1.575;
  const depth = 0.028;

  const ringShape = new THREE.Shape();
  ringShape.absarc(0, 0, outerRadius, 0, TWO_PI, false);

  const innerHole = new THREE.Path();
  innerHole.absarc(0, 0, innerRadius, 0, TWO_PI, true);
  ringShape.holes.push(innerHole);

  const geometry = new THREE.ExtrudeGeometry(ringShape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.012,
    bevelSegments: 3,
    curveSegments: 96,
  });

  geometry.translate(0, 0, -depth * 0.5);
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * Attaches the deterministic bioluminescent sweep + theme-adaptive Fresnel contrast shader
 * into a MeshPhysicalMaterial via onBeforeCompile with a unique customProgramCacheKey.
 */
function createBiolumGlassMaterial(
  cacheKey: string,
  uniforms: BioShaderUniforms,
  isHalo: boolean
): THREE.MeshPhysicalMaterial {
  const material = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#d8f3dc'),
    attenuationColor: new THREE.Color('#52b788'),
    attenuationDistance: isHalo ? 2.2 : 1.6,
    transmission: isHalo ? 0.94 : 1.0,
    ior: 1.52,
    thickness: isHalo ? 0.45 : 1.2,
    roughness: isHalo ? 0.08 : 0.06,
    metalness: isHalo ? 0.06 : 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    iridescence: isHalo ? 0.42 : 0.35,
    iridescenceIOR: 1.3,
    iridescenceThicknessRange: [180, 480],
    reflectivity: 0.9,
    envMapIntensity: isHalo ? 1.35 : 1.25,
    transparent: false,
    side: THREE.FrontSide,
  });

  material.customProgramCacheKey = () => cacheKey;
  material.onBeforeCompile = (shader: THREE.WebGLProgramParametersWithUniforms) => {
    shader.uniforms.uProgress = uniforms.uProgress;
    shader.uniforms.uFlowColor = uniforms.uFlowColor;
    shader.uniforms.uFlowIntensity = uniforms.uFlowIntensity;
    shader.uniforms.uMinY = uniforms.uMinY;
    shader.uniforms.uMaxY = uniforms.uMaxY;
    shader.uniforms.uThemeIsLight = uniforms.uThemeIsLight;

    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', SHADER_VERTEX_HEADER)
      .replace('#include <project_vertex>', SHADER_VERTEX_PROJECT);

    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', SHADER_FRAGMENT_HEADER)
      .replace('#include <color_fragment>', SHADER_FRAGMENT_COLOR)
      .replace('#include <emissivemap_fragment>', SHADER_FRAGMENT_EMISSIVE);
  };

  return material;
}

export const VeganGlassLogo3D: React.FC<VeganGlassLogo3DProps> = ({
  progress = 0,
  themeMode = 'dark',
  glassColor = '#d8f3dc',
  attenuationColor = '#52b788',
  flowColor = '#a7f3d0',
  flowIntensity = 0.65,
  showHaloRing = true,
  pointerTilt = DEFAULT_POINTER_TILT,
  scale = 1,
  position = DEFAULT_POSITION,
  rotation = DEFAULT_ROTATION,
  materialOverride,
}) => {
  const normalizedProgress = normalizeLoopProgress(progress);
  const theta = normalizedProgress * TWO_PI;

  const isLightTheme = themeMode === 'light';
  const clampedFlowIntensity = Math.max(0, Number.isFinite(flowIntensity) ? flowIntensity : 0.65);

  const tiltXInput = clampUnit(pointerTilt[0]);
  const tiltYInput = clampUnit(pointerTilt[1]);

  // Persistent GPU uniform containers updated without triggering shader recompilation.
  const primaryUniformsRef = useRef<BioShaderUniforms | null>(null);
  if (!primaryUniformsRef.current) {
    primaryUniformsRef.current = {
      uProgress: { value: normalizedProgress },
      uFlowColor: { value: new THREE.Color(flowColor) },
      uFlowIntensity: { value: clampedFlowIntensity },
      uMinY: { value: -1.18 },
      uMaxY: { value: 1.38 },
      uThemeIsLight: { value: isLightTheme ? 1.0 : 0.0 },
    };
  }

  const haloUniformsRef = useRef<BioShaderUniforms | null>(null);
  if (!haloUniformsRef.current) {
    haloUniformsRef.current = {
      uProgress: { value: normalizedProgress },
      uFlowColor: { value: new THREE.Color(flowColor) },
      uFlowIntensity: { value: clampedFlowIntensity * 0.72 },
      uMinY: { value: -1.68 },
      uMaxY: { value: 1.68 },
      uThemeIsLight: { value: isLightTheme ? 1.0 : 0.0 },
    };
  }

  // Build all procedural geometries and curve anchor placements once.
  const assets = useMemo(() => {
    const leftPillarGeo = createArchitecturalPillarGeometry(false);
    const rightPillarGeo = createArchitecturalPillarGeometry(true);

    // Standard "N" diagonal silhouette: anchored thick root at bottom-right ascending smoothly to top-left crown.
    const mainCurve = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(0.76, -0.96, -0.02),
        new THREE.Vector3(0.44, -0.46, 0.09),
        new THREE.Vector3(0.02, 0.02, 0.14),
        new THREE.Vector3(-0.38, 0.5, 0.05),
        new THREE.Vector3(-0.74, 0.96, -0.01),
      ],
      false,
      'centripetal',
      0.5
    );

    const mainStemGeo = createTaperedTubeGeometry(
      mainCurve,
      STEM_BASE_RADIUS,
      STEM_TIP_RADIUS,
      STEM_TUBULAR_SEGMENTS,
      STEM_RADIAL_SEGMENTS,
      0.85,
      5
    );

    // Sub-branch 1: sprouting from lower-mid diagonal into upper-right negative space.
    const b1Start = mainCurve.getPointAt(0.35);
    const branch1Curve = new THREE.CatmullRomCurve3(
      [
        b1Start.clone(),
        b1Start.clone().add(new THREE.Vector3(0.14, 0.22, 0.04)),
        b1Start.clone().add(new THREE.Vector3(0.24, 0.48, 0.08)),
      ],
      false,
      'centripetal',
      0.5
    );
    const branch1Geo = createTaperedTubeGeometry(
      branch1Curve,
      0.068,
      0.022,
      BRANCH_TUBULAR_SEGMENTS,
      BRANCH_RADIAL_SEGMENTS,
      0.9,
      4
    );

    // Sub-branch 2: sprouting from upper-mid diagonal rising gracefully toward center sky.
    const b2Start = mainCurve.getPointAt(0.72);
    const branch2Curve = new THREE.CatmullRomCurve3(
      [
        b2Start.clone(),
        b2Start.clone().add(new THREE.Vector3(0.16, 0.16, 0.04)),
        b2Start.clone().add(new THREE.Vector3(0.34, 0.34, 0.07)),
      ],
      false,
      'centripetal',
      0.5
    );
    const branch2Geo = createTaperedTubeGeometry(
      branch2Curve,
      0.056,
      0.018,
      BRANCH_TUBULAR_SEGMENTS,
      BRANCH_RADIAL_SEGMENTS,
      0.9,
      4
    );

    const leafGeo = createCurvedLeafGeometry();
    const haloRingGeo = createHaloRingGeometry();

    const b1Tip = branch1Curve.getPointAt(0.98);
    const midNode = mainCurve.getPointAt(0.5);
    const b2Tip = branch2Curve.getPointAt(0.98);
    const crownNode = mainCurve.getPointAt(0.96);

    const leaves: LeafPlacement[] = [
      {
        key: 'leaf-branch-right',
        position: [b1Tip.x, b1Tip.y, b1Tip.z],
        baseRotation: [0.18, 0.24, -0.52],
        scale: 0.56,
        phaseOffset: 0.0,
        swayAmp: 0.055,
      },
      {
        key: 'leaf-mid-left',
        position: [midNode.x - 0.06, midNode.y - 0.04, midNode.z + 0.04],
        baseRotation: [0.22, -0.28, 2.08],
        scale: 0.48,
        phaseOffset: TWO_PI * 0.25,
        swayAmp: 0.05,
      },
      {
        key: 'leaf-branch-upper',
        position: [b2Tip.x, b2Tip.y, b2Tip.z],
        baseRotation: [0.14, 0.18, -0.34],
        scale: 0.46,
        phaseOffset: TWO_PI * 0.52,
        swayAmp: 0.062,
      },
      {
        key: 'leaf-crown-sprout',
        position: [crownNode.x - 0.02, crownNode.y + 0.06, crownNode.z + 0.04],
        baseRotation: [0.16, -0.16, 0.28],
        scale: 0.39,
        phaseOffset: TWO_PI * 0.78,
        swayAmp: 0.068,
      },
    ];

    const primaryMaterial = createBiolumGlassMaterial(
      SHADER_CACHE_KEY_PRIMARY,
      primaryUniformsRef.current!,
      false
    );
    const haloMaterial = createBiolumGlassMaterial(
      SHADER_CACHE_KEY_HALO,
      haloUniformsRef.current!,
      true
    );

    return {
      leftPillarGeo,
      rightPillarGeo,
      mainStemGeo,
      branch1Geo,
      branch2Geo,
      leafGeo,
      haloRingGeo,
      leaves,
      primaryMaterial,
      haloMaterial,
    };
  }, []);

  // Synchronize optical properties and bioluminescent shader uniforms prior to paint.
  useLayoutEffect(() => {
    const pMat = assets.primaryMaterial;
    const hMat = assets.haloMaterial;

    pMat.color.set(glassColor);
    pMat.attenuationColor.set(attenuationColor);
    hMat.color.set(glassColor);
    hMat.attenuationColor.set(attenuationColor);

    if (isLightTheme) {
      pMat.transmission = 0.85;
      pMat.ior = 1.7;
      pMat.thickness = 1.35;
      pMat.attenuationDistance = 1.35;
      pMat.iridescence = 0.42;
      pMat.roughness = 0.055;
      pMat.envMapIntensity = 1.35;

      hMat.transmission = 0.82;
      hMat.ior = 1.7;
      hMat.thickness = 0.55;
      hMat.attenuationDistance = 1.5;
      hMat.iridescence = 0.45;
      hMat.roughness = 0.07;
      hMat.envMapIntensity = 1.4;
    } else {
      pMat.transmission = 1.0;
      pMat.ior = 1.52;
      pMat.thickness = 1.2;
      pMat.attenuationDistance = 1.6;
      pMat.iridescence = 0.35;
      pMat.roughness = 0.06;
      pMat.envMapIntensity = 1.25;

      hMat.transmission = 0.94;
      hMat.ior = 1.52;
      hMat.thickness = 0.45;
      hMat.attenuationDistance = 2.2;
      hMat.iridescence = 0.42;
      hMat.roughness = 0.08;
      hMat.envMapIntensity = 1.35;
    }

    const pUniforms = primaryUniformsRef.current;
    if (pUniforms) {
      pUniforms.uProgress.value = normalizedProgress;
      pUniforms.uFlowColor.value.set(flowColor);
      pUniforms.uFlowIntensity.value = clampedFlowIntensity;
      pUniforms.uThemeIsLight.value = isLightTheme ? 1.0 : 0.0;
    }

    const hUniforms = haloUniformsRef.current;
    if (hUniforms) {
      hUniforms.uProgress.value = normalizedProgress;
      hUniforms.uFlowColor.value.set(flowColor);
      hUniforms.uFlowIntensity.value = clampedFlowIntensity * 0.72;
      hUniforms.uThemeIsLight.value = isLightTheme ? 1.0 : 0.0;
    }
  }, [
    assets,
    glassColor,
    attenuationColor,
    flowColor,
    clampedFlowIntensity,
    isLightTheme,
    normalizedProgress,
  ]);

  // Dispose all internally allocated GPU geometries and materials cleanly on unmount.
  // External materialOverride is owned by the parent scene and never disposed here.
  useEffect(() => {
    return () => {
      assets.leftPillarGeo.dispose();
      assets.rightPillarGeo.dispose();
      assets.mainStemGeo.dispose();
      assets.branch1Geo.dispose();
      assets.branch2Geo.dispose();
      assets.leafGeo.dispose();
      assets.haloRingGeo.dispose();
      assets.primaryMaterial.dispose();
      assets.haloMaterial.dispose();
    };
  }, [assets]);

  const activePrimaryMaterial = materialOverride ?? assets.primaryMaterial;
  const activeHaloMaterial = materialOverride ?? assets.haloMaterial;

  // Deterministic zero-gravity bobbing, subtle sway, and pointer tilt.
  const floatY = Math.sin(theta) * 0.08;
  const coreRotX = -tiltYInput * 0.16 + Math.sin(theta) * 0.025;
  const coreRotY = tiltXInput * 0.24 + Math.cos(theta) * 0.06;
  const coreRotZ = Math.sin(theta + Math.PI * 0.5) * 0.018;

  // Synchronized seamless orbital halo rotation (exact match at progress 0.0 and 1.0).
  const haloRotX = 0.14 + Math.sin(theta) * 0.1;
  const haloRotY = Math.cos(theta) * 0.16;
  const haloRotZ = theta;

  return (
    <group name="vegan-glass-logo-3d" position={position} rotation={rotation} scale={scale}>
      <group
        name="logo-motion-root"
        position={[0, floatY, 0]}
        rotation={[coreRotX, coreRotY, coreRotZ]}
      >
        {/* Architectural glass pillars */}
        <mesh
          name="pillar-left"
          position={[-PILLAR_X_OFFSET, 0, 0]}
          geometry={assets.leftPillarGeo}
          material={activePrimaryMaterial}
          castShadow
          receiveShadow
        />
        <mesh
          name="pillar-right"
          position={[PILLAR_X_OFFSET, 0, 0]}
          geometry={assets.rightPillarGeo}
          material={activePrimaryMaterial}
          castShadow
          receiveShadow
        />

        {/* Organic tapered diagonal sprout stem */}
        <mesh
          name="sprout-diagonal-stem"
          geometry={assets.mainStemGeo}
          material={activePrimaryMaterial}
          castShadow
          receiveShadow
        />

        {/* Secondary slender glass branches */}
        <mesh
          name="sprout-branch-right"
          geometry={assets.branch1Geo}
          material={activePrimaryMaterial}
          castShadow
          receiveShadow
        />
        <mesh
          name="sprout-branch-upper"
          geometry={assets.branch2Geo}
          material={activePrimaryMaterial}
          castShadow
          receiveShadow
        />

        {/* Phase-shifted gently breathing curved glass leaves */}
        <group name="sprout-leaves">
          {assets.leaves.map((leaf) => {
            const swayZ = Math.sin(theta + leaf.phaseOffset) * leaf.swayAmp;
            const swayX = Math.cos(theta + leaf.phaseOffset) * (leaf.swayAmp * 0.55);
            return (
              <mesh
                key={leaf.key}
                name={leaf.key}
                position={leaf.position}
                rotation={[
                  leaf.baseRotation[0] + swayX,
                  leaf.baseRotation[1],
                  leaf.baseRotation[2] + swayZ,
                ]}
                scale={leaf.scale}
                geometry={assets.leafGeo}
                material={activePrimaryMaterial}
                castShadow
                receiveShadow
              />
            );
          })}
        </group>

        {/* Optional beveled orbital halo ring */}
        {showHaloRing && (
          <mesh
            name="orbital-halo-ring"
            rotation={[haloRotX, haloRotY, haloRotZ]}
            geometry={assets.haloRingGeo}
            material={activeHaloMaterial}
            castShadow
            receiveShadow
          />
        )}
      </group>
    </group>
  );
};

export default VeganGlassLogo3D;