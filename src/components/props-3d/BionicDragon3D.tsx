import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';

export interface BionicDragon3DProps {
  /** Chu kỳ hoạt ảnh tất định trong khoảng 0.0 -> 1.0 (vòng lặp khép kín) */
  progress?: number;
  /** Màu đường nét CAD chính (mặc định trắng tinh khiết) */
  primaryColor?: string;
  /** Màu quầng sáng thứ cấp và dải năng lượng sống lưng */
  glowColor?: string;
  /** Hệ số nhân cường độ HDR cho vật liệu phát sáng (tương thích Bloom) */
  glowIntensity?: number;
  /** Biên độ uốn lượn sóng sin dọc thân rồng */
  undulationAmplitude?: number;
  /** Tần số sóng uốn dọc theo chiều dài thân rồng */
  waveFrequency?: number;
  /** Góc xoay nghiêng mặt phẳng bảng quảng cáo ngoài trời [pitchX, yawY, rollZ] theo độ */
  billboardTiltDeg?: [number, number, number];
  /** Kích thước khung tỷ lệ bảng quảng cáo [width, height] để neo gọn biên độ thân rồng */
  billboardBounds?: [number, number];
  /** Độ nhô 3D về phía trục +Z của phần đầu và thân trước ra khỏi mặt phẳng bảng */
  popOutDepth?: number;
  /** Bật/tắt khung dây 1px căn khớp mặt phẳng bảng quảng cáo (tắt khi render chính thức) */
  showMountFrame?: boolean;
  /** Góc nghiêng trục X mặc định khi xem độc lập chống sập chiều sâu 3D (set 0 khi ghép bảng) */
  rotateXDeg?: number;
  /** Mức độ bung rã kỹ thuật các đốt giáp CAD (tự động kẹp trong 0.0 - 0.12) */
  dispersionAmount?: number;
  /** Tỷ lệ tổng thể của mô hình */
  scale?: number | [number, number, number];
  /** Vị trí không gian 3D */
  position?: [number, number, number];
  /** Góc xoay không gian 3D theo radian */
  rotation?: [number, number, number];
  /** Ghi đè vật liệu tùy chỉnh từ hệ thống bên ngoài */
  materialOverride?: THREE.Material;
  /** Bật lõi đặc màu đen (#050507 polygonOffset) bên trong giáp thân/đầu/sừng/vây để che đường nền/seam phía sau */
  opaqueCore?: boolean;
  /** Màu viên bi mắt phát sáng tách biệt khỏi materialOverride (mặc định '#00F0FF') */
  eyeColor?: string;
  /** Hệ số HDR cường độ sáng viên bi mắt Cyan (mặc định 4.2) */
  eyeGlowIntensity?: number;
}

const SEGMENT_COUNT = 20;
const EDGE_THRESHOLD_DEG = 38;
const WHISKER_STEPS = 24;
const STREAM_STEPS = 44;

interface SpineSample {
  position: THREE.Vector3;
  rotation: THREE.Euler;
  right: THREE.Vector3;
  up: THREE.Vector3;
  forward: THREE.Vector3;
  radius: number;
  length: number;
  s: number;
}

interface DragonGeometryBank {
  // Spine & Armor
  segmentOuterShell: THREE.EdgesGeometry;
  segmentInnerCore: THREE.EdgesGeometry;
  segmentVentralScute: THREE.EdgesGeometry;
  dorsalFinPrimary: THREE.EdgesGeometry;
  dorsalFinHalo: THREE.EdgesGeometry;
  // Head & Cranial Assembly
  headUpperCranium: THREE.EdgesGeometry;
  headUpperHalo: THREE.EdgesGeometry;
  headCheekFin: THREE.EdgesGeometry;
  headLowerJaw: THREE.EdgesGeometry;
  headFang: THREE.EdgesGeometry;
  headManeBlade: THREE.EdgesGeometry;
  hornMainBeam: THREE.EdgesGeometry;
  hornUpperSegment: THREE.EdgesGeometry;
  hornTipSegment: THREE.EdgesGeometry;
  hornTine: THREE.EdgesGeometry;
  eyeFrame: THREE.EdgesGeometry;
  eyeSocketMesh: THREE.BufferGeometry;
  eyeCoreMesh: THREE.SphereGeometry;
  eyeHaloMesh: THREE.SphereGeometry;
  // Limbs & Claws
  limbPauldron: THREE.EdgesGeometry;
  limbUpperArm: THREE.EdgesGeometry;
  limbForearm: THREE.EdgesGeometry;
  limbElbowFin: THREE.EdgesGeometry;
  clawHub: THREE.EdgesGeometry;
  clawTalonBase: THREE.EdgesGeometry;
  clawTalonTip: THREE.EdgesGeometry;
  // Shoulder Energy Wings & Tail Spear
  wingSparPrimary: THREE.EdgesGeometry;
  wingSparHalo: THREE.EdgesGeometry;
  wingWebFrame: THREE.EdgesGeometry;
  tailSpearCore: THREE.EdgesGeometry;
  tailFinBlade: THREE.EdgesGeometry;
  // Dynamic Pre-allocated BufferGeometries
  whiskerPrimaryGeo: THREE.BufferGeometry;
  whiskerHaloGeo: THREE.BufferGeometry;
  dorsalStreamGeo: THREE.BufferGeometry;
  mountFrameGeo: THREE.BufferGeometry;
  // Solid Core Occlusion BufferGeometries (used only when opaqueCore={true})
  segmentOuterShellSolid: THREE.BufferGeometry;
  segmentInnerCoreSolid: THREE.BufferGeometry;
  segmentVentralScuteSolid: THREE.BufferGeometry;
  dorsalFinPrimarySolid: THREE.BufferGeometry;
  headUpperCraniumSolid: THREE.BufferGeometry;
  headCheekFinSolid: THREE.BufferGeometry;
  headLowerJawSolid: THREE.BufferGeometry;
  headManeBladeSolid: THREE.BufferGeometry;
  hornMainBeamSolid: THREE.BufferGeometry;
  hornUpperSegmentSolid: THREE.BufferGeometry;
  hornTipSegmentSolid: THREE.BufferGeometry;
  hornTineSolid: THREE.BufferGeometry;
  tailSpearCoreSolid: THREE.BufferGeometry;
}

interface DragonMaterialBank {
  primaryLine: THREE.LineBasicMaterial;
  secondaryLine: THREE.LineBasicMaterial;
  haloLine: THREE.LineBasicMaterial;
  eyeCore: THREE.ShaderMaterial;
  eyeHaloMat: THREE.ShaderMaterial;
  eyeSocketMat: THREE.MeshBasicMaterial;
  mountFrame: THREE.LineBasicMaterial;
  opaqueCoreMat: THREE.MeshBasicMaterial;
  dorsalPulseLines: THREE.LineBasicMaterial[];
}

function degToRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function toCleanEdges(
  sourceGeo: THREE.BufferGeometry,
  thresholdAngle: number = EDGE_THRESHOLD_DEG
): THREE.EdgesGeometry {
  const edges = new THREE.EdgesGeometry(sourceGeo, thresholdAngle);
  sourceGeo.dispose();
  return edges;
}

function createExtrudedGeometry(
  points: ReadonlyArray<readonly [number, number]>,
  depth: number,
  bevelSize: number = 0,
  bevelThickness: number = 0
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  points.forEach(([x, y], index) => {
    if (index === 0) {
      shape.moveTo(x, y);
    } else {
      shape.lineTo(x, y);
    }
  });
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevelSize > 0 && bevelThickness > 0,
    bevelSegments: 1,
    steps: 1,
    bevelSize,
    bevelThickness,
  });
  geo.translate(0, 0, -depth * 0.5);
  return geo;
}

function createExtrudedEdges(
  points: ReadonlyArray<readonly [number, number]>,
  depth: number,
  bevelSize: number = 0,
  bevelThickness: number = 0
): THREE.EdgesGeometry {
  return toCleanEdges(
    createExtrudedGeometry(points, depth, bevelSize, bevelThickness),
    EDGE_THRESHOLD_DEG
  );
}

function createExtrudedWithSolid(
  points: ReadonlyArray<readonly [number, number]>,
  depth: number,
  bevelSize: number = 0,
  bevelThickness: number = 0
): { solid: THREE.BufferGeometry; edges: THREE.EdgesGeometry } {
  const solid = createExtrudedGeometry(points, depth, bevelSize, bevelThickness);
  const edges = new THREE.EdgesGeometry(solid, EDGE_THRESHOLD_DEG);
  return { solid, edges };
}

function segmentRadiusAt(s: number): number {
  if (s < 0.16) {
    // Cổ rồng mảnh và cơ bắp mở dần sang ngực
    const k = s / 0.16;
    return 0.125 + 0.068 * Math.sin(k * Math.PI * 0.5);
  }
  if (s < 0.42) {
    // Ngực và thân trước uy nghi
    const k = (s - 0.16) / 0.26;
    return 0.193 - 0.025 * k;
  }
  // Thân sau thuôn dần về đuôi
  const k = (s - 0.42) / 0.58;
  return 0.168 * Math.pow(1 - k * 0.78, 1.15);
}

function evaluateSpinePoint(
  s: number,
  phase: number,
  width: number,
  height: number,
  popOutDepth: number,
  undulationAmplitude: number,
  waveFrequency: number,
  target: THREE.Vector3
): THREE.Vector3 {
  const safeS = clamp(s, -0.05, 1.05);

  // Đường cong chữ S phương Đông nằm gọn trong billboardBounds
  const xBase = (0.33 - safeS * 0.76) * width;
  const yBase =
    Math.sin(safeS * Math.PI * 2.05 + 0.35) * height * 0.21 +
    (1 - safeS) * height * 0.085 -
    0.04 * height;

  // Hiệu ứng trồi khối Anamorphic Billboard ở phần đầu và thân trước (+Z)
  const popEnvelope = Math.pow(Math.max(0, 1 - safeS * 1.42), 1.55);
  const zBase =
    popOutDepth * popEnvelope -
    Math.sin(safeS * Math.PI * 1.45) * 0.11;

  // Sóng sin uốn lượn tất định lan truyền từ đầu xuống đuôi
  const waveArg = safeS * Math.PI * 2 * waveFrequency - phase;
  const tailWhipFactor = 0.32 + 0.68 * Math.sin(clamp(safeS, 0, 1) * Math.PI * 0.85 + 0.25);

  const dx = Math.cos(waveArg) * undulationAmplitude * width * 0.018;
  const dy = Math.sin(waveArg) * undulationAmplitude * height * 0.115 * tailWhipFactor;
  const dz =
    Math.cos(waveArg - 0.65) *
    undulationAmplitude *
    0.16 *
    (0.45 + 0.55 * (1 - clamp(safeS, 0, 1) * 0.35));

  target.set(xBase + dx, yBase + dy, zBase + dz);
  return target;
}

function buildSpineSamples(
  phase: number,
  width: number,
  height: number,
  popOutDepth: number,
  undulationAmplitude: number,
  waveFrequency: number
): SpineSample[] {
  const samples: SpineSample[] = [];
  const worldUp = new THREE.Vector3(0, 1, 0);
  const fallbackZ = new THREE.Vector3(0, 0, 1);
  const pPrev = new THREE.Vector3();
  const pNext = new THREE.Vector3();
  const basisMat = new THREE.Matrix4();
  const eps = 0.015;

  for (let i = 0; i < SEGMENT_COUNT; i++) {
    const s = i / (SEGMENT_COUNT - 1);
    const pos = evaluateSpinePoint(
      s,
      phase,
      width,
      height,
      popOutDepth,
      undulationAmplitude,
      waveFrequency,
      new THREE.Vector3()
    );

    evaluateSpinePoint(
      s - eps,
      phase,
      width,
      height,
      popOutDepth,
      undulationAmplitude,
      waveFrequency,
      pPrev
    );
    evaluateSpinePoint(
      s + eps,
      phase,
      width,
      height,
      popOutDepth,
      undulationAmplitude,
      waveFrequency,
      pNext
    );

    // Vector tiếp tuyến hướng về phía đầu (+X cục bộ)
    const forward = new THREE.Vector3().subVectors(pPrev, pNext).normalize();
    const right = new THREE.Vector3().crossVectors(forward, worldUp);
    if (right.lengthSq() < 1e-6) {
      right.copy(fallbackZ);
    } else {
      right.normalize();
    }
    const up = new THREE.Vector3().crossVectors(right, forward).normalize();

    // Độ nghiêng lượn (bank roll) tự nhiên theo sóng sin
    const waveArg = s * Math.PI * 2 * waveFrequency - phase;
    const bankAngle = Math.sin(waveArg) * 0.24 * clamp(undulationAmplitude, 0, 2);
    const cosB = Math.cos(bankAngle);
    const sinB = Math.sin(bankAngle);

    const bankedUp = up
      .clone()
      .multiplyScalar(cosB)
      .addScaledVector(right, sinB)
      .normalize();
    const bankedRight = right
      .clone()
      .multiplyScalar(cosB)
      .addScaledVector(up, -sinB)
      .normalize();

    basisMat.makeBasis(forward, bankedUp, bankedRight);
    const rotation = new THREE.Euler().setFromRotationMatrix(basisMat, 'XYZ');

    const radius = segmentRadiusAt(s) * clamp(height / 2.2, 0.55, 1.65);

    samples.push({
      position: pos,
      rotation,
      right: bankedRight,
      up: bankedUp,
      forward,
      radius,
      length: 0.16,
      s,
    });
  }

  // Cập nhật chiều dài đốt khớp theo khoảng cách thực tế giữa các đốt kế cận
  for (let i = 0; i < SEGMENT_COUNT; i++) {
    const prevIdx = Math.max(0, i - 1);
    const nextIdx = Math.min(SEGMENT_COUNT - 1, i + 1);
    const span = samples[prevIdx].position.distanceTo(samples[nextIdx].position);
    const avgDist = prevIdx === nextIdx ? 0.16 : span / (nextIdx - prevIdx);
    samples[i].length = avgDist * 0.86;
  }

  return samples;
}

function buildDragonGeometries(): DragonGeometryBank {
  // 1. Đốt giáp thân 8 cạnh vát kỹ thuật (góc nhị diện 45° > 38° => không mạng nhện)
  const segmentOuterShellSolid = new THREE.CylinderGeometry(0.92, 1.06, 1.0, 8, 1, false);
  segmentOuterShellSolid.rotateZ(-Math.PI * 0.5);
  segmentOuterShellSolid.scale(1.0, 0.84, 0.94);
  const segmentOuterShell = new THREE.EdgesGeometry(segmentOuterShellSolid, EDGE_THRESHOLD_DEG);

  // Lõi xương sống lục giác kết nối giữa các đốt
  const segmentInnerCoreSolid = new THREE.CylinderGeometry(0.52, 0.52, 1.24, 6, 1, false);
  segmentInnerCoreSolid.rotateZ(-Math.PI * 0.5);
  const segmentInnerCore = new THREE.EdgesGeometry(segmentInnerCoreSolid, EDGE_THRESHOLD_DEG);

  // Giáp bụng (Ventral scute plate)
  const { solid: segmentVentralScuteSolid, edges: segmentVentralScute } =
    createExtrudedWithSolid(
      [
        [0.44, -0.78],
        [-0.48, -0.84],
        [-0.36, -1.04],
        [0.32, -0.96],
      ],
      0.82
    );

  // Vây gai lưng sắc nhọn swept-back
  const { solid: dorsalFinPrimarySolid, edges: dorsalFinPrimary } =
    createExtrudedWithSolid(
      [
        [0.36, 0.0],
        [0.08, 0.54],
        [-0.56, 1.0],
        [-0.22, 0.34],
        [-0.44, 0.0],
      ],
      0.11,
      0.025,
      0.025
    );

  const dorsalFinHalo = createExtrudedEdges(
    [
      [0.42, -0.02],
      [0.10, 0.62],
      [-0.66, 1.16],
      [-0.26, 0.38],
      [-0.50, -0.02],
    ],
    0.16
  );

  // 2. Cụm đầu rồng CAD đa diện
  const { solid: headUpperCraniumSolid, edges: headUpperCranium } =
    createExtrudedWithSolid(
      [
        [-0.24, 0.04],
        [-0.14, 0.21],
        [0.06, 0.24],
        [0.24, 0.16],
        [0.46, 0.15],
        [0.54, 0.21],
        [0.60, 0.07],
        [0.52, -0.02],
        [0.18, -0.04],
        [-0.18, -0.06],
      ],
      0.22,
      0.032,
      0.032
    );

  const headUpperHalo = createExtrudedEdges(
    [
      [-0.27, 0.04],
      [-0.15, 0.24],
      [0.07, 0.27],
      [0.26, 0.19],
      [0.56, 0.24],
      [0.64, 0.07],
      [0.54, -0.04],
      [-0.20, -0.08],
    ],
    0.27
  );

  // Giáp má vát ngược bảo vệ hai bên thái dương
  const { solid: headCheekFinSolid, edges: headCheekFin } =
    createExtrudedWithSolid(
      [
        [0.24, 0.06],
        [-0.08, 0.16],
        [-0.36, 0.08],
        [-0.20, -0.06],
        [0.14, -0.05],
      ],
      0.045
    );

  // Hàm dưới khớp đóng/mở
  const { solid: headLowerJawSolid, edges: headLowerJaw } =
    createExtrudedWithSolid(
      [
        [-0.04, 0.02],
        [0.45, -0.01],
        [0.48, -0.06],
        [0.34, -0.13],
        [0.06, -0.11],
        [-0.08, -0.07],
      ],
      0.16,
      0.02,
      0.02
    );

  // Nanh rồng 4 cạnh sắc bén
  const fangRaw = new THREE.CylinderGeometry(0.002, 0.022, 0.095, 4, 1, false);
  const headFang = toCleanEdges(fangRaw, EDGE_THRESHOLD_DEG);

  // Bờm năng lượng sau gáy đầu rồng
  const { solid: headManeBladeSolid, edges: headManeBlade } =
    createExtrudedWithSolid(
      [
        [0.08, 0.0],
        [-0.38, 0.24],
        [-0.24, 0.04],
        [-0.10, -0.04],
      ],
      0.032
    );

  // Sừng phân nhánh (Antler Horns)
  const hornMainBeamSolid = new THREE.CylinderGeometry(0.024, 0.042, 0.34, 6, 1, false);
  hornMainBeamSolid.translate(0, 0.17, 0);
  const hornMainBeam = new THREE.EdgesGeometry(hornMainBeamSolid, EDGE_THRESHOLD_DEG);

  const hornUpperSegmentSolid = new THREE.CylinderGeometry(0.016, 0.025, 0.30, 6, 1, false);
  hornUpperSegmentSolid.translate(0, 0.15, 0);
  const hornUpperSegment = new THREE.EdgesGeometry(hornUpperSegmentSolid, EDGE_THRESHOLD_DEG);

  const hornTipSegmentSolid = new THREE.CylinderGeometry(0.003, 0.016, 0.24, 6, 1, false);
  hornTipSegmentSolid.translate(0, 0.12, 0);
  const hornTipSegment = new THREE.EdgesGeometry(hornTipSegmentSolid, EDGE_THRESHOLD_DEG);

  const hornTineSolid = new THREE.CylinderGeometry(0.003, 0.017, 0.22, 5, 1, false);
  hornTineSolid.translate(0, 0.11, 0);
  const hornTine = new THREE.EdgesGeometry(hornTineSolid, EDGE_THRESHOLD_DEG);

  // Hốc mắt vát chéo dữ dằn (almond shape góc cạnh) + bi mắt + quầng halo cộng sáng 1.48x
  const { solid: eyeSocketMesh, edges: eyeFrame } = createExtrudedWithSolid(
    [
      [-0.088, 0.018],
      [-0.032, 0.048],
      [0.044, 0.032],
      [0.088, -0.012],
      [0.038, -0.038],
      [-0.038, -0.028],
    ],
    0.048,
    0.008,
    0.008
  );

  const eyeCoreMesh = new THREE.SphereGeometry(0.028, 24, 24);
  const eyeHaloMesh = new THREE.SphereGeometry(0.028 * 1.48, 20, 20);

  // 3. Cụm chi và móng vuốt (4 Limbs & Claws)
  const pauldronRaw = new THREE.CylinderGeometry(0.068, 0.088, 0.095, 6, 1, false);
  const limbPauldron = toCleanEdges(pauldronRaw, EDGE_THRESHOLD_DEG);

  const upperArmRaw = new THREE.CylinderGeometry(0.042, 0.058, 0.25, 6, 1, false);
  upperArmRaw.translate(0, -0.125, 0);
  const limbUpperArm = toCleanEdges(upperArmRaw, EDGE_THRESHOLD_DEG);

  const forearmRaw = new THREE.CylinderGeometry(0.030, 0.044, 0.24, 6, 1, false);
  forearmRaw.translate(0, -0.12, 0);
  const limbForearm = toCleanEdges(forearmRaw, EDGE_THRESHOLD_DEG);

  const limbElbowFin = createExtrudedEdges(
    [
      [0.02, 0.04],
      [-0.18, 0.10],
      [-0.10, -0.06],
      [0.02, -0.04],
    ],
    0.026
  );

  const clawHubRaw = new THREE.OctahedronGeometry(0.046, 0);
  clawHubRaw.scale(1.15, 0.85, 1.15);
  const clawHub = toCleanEdges(clawHubRaw, EDGE_THRESHOLD_DEG);

  const talonBaseRaw = new THREE.CylinderGeometry(0.011, 0.018, 0.105, 4, 1, false);
  talonBaseRaw.rotateZ(-Math.PI * 0.5);
  talonBaseRaw.translate(0.0525, 0, 0);
  const clawTalonBase = toCleanEdges(talonBaseRaw, EDGE_THRESHOLD_DEG);

  const talonTipRaw = new THREE.CylinderGeometry(0.002, 0.011, 0.095, 4, 1, false);
  talonTipRaw.rotateZ(-Math.PI * 0.5);
  talonTipRaw.translate(0.0475, 0, 0);
  const clawTalonTip = toCleanEdges(talonTipRaw, EDGE_THRESHOLD_DEG);

  // 4. Cặp cánh năng lượng vai (Shoulder Energy Fins) & Đuôi giáo
  const wingSparPrimary = createExtrudedEdges(
    [
      [0.08, 0.0],
      [-0.68, 0.18],
      [-0.78, 0.12],
      [-0.18, -0.05],
    ],
    0.028
  );

  const wingSparHalo = createExtrudedEdges(
    [
      [0.10, 0.0],
      [-0.74, 0.21],
      [-0.86, 0.13],
      [-0.20, -0.06],
    ],
    0.042
  );

  const wingWebFrame = createExtrudedEdges(
    [
      [0.0, 0.0],
      [-0.72, 0.28],
      [-0.90, 0.04],
      [-0.62, -0.18],
      [-0.18, -0.08],
    ],
    0.012
  );

  const { solid: tailSpearCoreSolid, edges: tailSpearCore } =
    createExtrudedWithSolid(
      [
        [0.12, 0.0],
        [-0.16, 0.09],
        [-0.56, 0.0],
        [-0.16, -0.09],
      ],
      0.055,
      0.014,
      0.014
    );

  const tailFinBlade = createExtrudedEdges(
    [
      [0.08, 0.02],
      [-0.22, 0.26],
      [-0.52, 0.18],
      [-0.30, 0.02],
    ],
    0.024
  );

  // 5. Các BufferGeometry động cấp phát 1 lần (Zero GC per render)
  const whiskerPrimaryGeo = new THREE.BufferGeometry();
  whiskerPrimaryGeo.setAttribute(
    'position',
    new THREE.BufferAttribute(new Float32Array(2 * WHISKER_STEPS * 2 * 3), 3)
  );

  const whiskerHaloGeo = new THREE.BufferGeometry();
  whiskerHaloGeo.setAttribute(
    'position',
    new THREE.BufferAttribute(new Float32Array(2 * WHISKER_STEPS * 2 * 3), 3)
  );

  const dorsalStreamGeo = new THREE.BufferGeometry();
  dorsalStreamGeo.setAttribute(
    'position',
    new THREE.BufferAttribute(new Float32Array(3 * STREAM_STEPS * 2 * 3), 3)
  );

  const mountFrameGeo = new THREE.BufferGeometry();
  mountFrameGeo.setAttribute(
    'position',
    new THREE.BufferAttribute(new Float32Array(19 * 2 * 3), 3)
  );

  return {
    segmentOuterShell,
    segmentInnerCore,
    segmentVentralScute,
    dorsalFinPrimary,
    dorsalFinHalo,
    headUpperCranium,
    headUpperHalo,
    headCheekFin,
    headLowerJaw,
    headFang,
    headManeBlade,
    hornMainBeam,
    hornUpperSegment,
    hornTipSegment,
    hornTine,
    eyeFrame,
    eyeSocketMesh,
    eyeCoreMesh,
    eyeHaloMesh,
    limbPauldron,
    limbUpperArm,
    limbForearm,
    limbElbowFin,
    clawHub,
    clawTalonBase,
    clawTalonTip,
    wingSparPrimary,
    wingSparHalo,
    wingWebFrame,
    tailSpearCore,
    tailFinBlade,
    whiskerPrimaryGeo,
    whiskerHaloGeo,
    dorsalStreamGeo,
    mountFrameGeo,
    segmentOuterShellSolid,
    segmentInnerCoreSolid,
    segmentVentralScuteSolid,
    dorsalFinPrimarySolid,
    headUpperCraniumSolid,
    headCheekFinSolid,
    headLowerJawSolid,
    headManeBladeSolid,
    hornMainBeamSolid,
    hornUpperSegmentSolid,
    hornTipSegmentSolid,
    hornTineSolid,
    tailSpearCoreSolid,
  };
}

function buildDragonMaterials(): DragonMaterialBank {
  const primaryLine = new THREE.LineBasicMaterial({
    color: new THREE.Color('#FFFFFF'),
    depthWrite: false,
    toneMapped: false,
    transparent: false,
  });

  const secondaryLine = new THREE.LineBasicMaterial({
    color: new THREE.Color('#E2E8F0'),
    depthWrite: false,
    toneMapped: false,
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
  });

  const haloLine = new THREE.LineBasicMaterial({
    color: new THREE.Color('#E2E8F0'),
    depthWrite: false,
    toneMapped: false,
    transparent: true,
    opacity: 0.34,
    blending: THREE.AdditiveBlending,
  });

  const EYE_VERTEX_SHADER = `
    varying vec3 vNormalView;
    varying vec3 vViewDir;

    void main() {
      vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
      vNormalView = normalize(normalMatrix * normal);
      vViewDir = normalize(-mvPos.xyz);
      gl_Position = projectionMatrix * mvPos;
    }
  `;

  const eyeCore = new THREE.ShaderMaterial({
    uniforms: {
      uEyeColor: { value: new THREE.Color('#00F0FF') },
      uGlowIntensity: { value: 4.2 },
    },
    vertexShader: EYE_VERTEX_SHADER,
    fragmentShader: `
      uniform vec3 uEyeColor;
      uniform float uGlowIntensity;
      varying vec3 vNormalView;
      varying vec3 vViewDir;

      void main() {
        float ndv = max(dot(normalize(vNormalView), normalize(vViewDir)), 0.0);
        // Dark teal rim (#003B4D) -> saturated cyan (#00F0FF) -> white-cyan core (#CCFFFF -> #FFFFFF)
        vec3 rimDark = vec3(0.0, 0.231, 0.302);
        vec3 midCyan = uEyeColor;
        vec3 innerWhiteCyan = mix(uEyeColor, vec3(1.0, 1.0, 1.0), 0.85);
        vec3 pureWhite = vec3(1.0, 1.0, 1.0);

        vec3 col = mix(rimDark, midCyan, smoothstep(0.06, 0.48, ndv));
        col = mix(col, innerWhiteCyan, smoothstep(0.42, 0.78, ndv));
        col = mix(col, pureWhite, pow(ndv, 3.6));

        float energy = mix(0.35, max(1.0, uGlowIntensity * 0.52), smoothstep(0.12, 0.85, ndv));
        gl_FragColor = vec4(col * energy, 1.0);
      }
    `,
    depthWrite: true,
    depthTest: true,
    toneMapped: false,
    transparent: false,
  });

  const eyeHaloMat = new THREE.ShaderMaterial({
    uniforms: {
      uEyeColor: { value: new THREE.Color('#00F0FF') },
      uGlowIntensity: { value: 4.2 },
    },
    vertexShader: EYE_VERTEX_SHADER,
    fragmentShader: `
      uniform vec3 uEyeColor;
      uniform float uGlowIntensity;
      varying vec3 vNormalView;
      varying vec3 vViewDir;

      void main() {
        float ndv = max(dot(normalize(vNormalView), normalize(vViewDir)), 0.0);
        float halo = pow(ndv, 2.8);
        vec3 col = mix(uEyeColor, vec3(0.8, 1.0, 1.0), halo * 0.35);
        float alpha = clamp(halo * 0.62, 0.0, 1.0);
        gl_FragColor = vec4(col * (0.85 + uGlowIntensity * 0.12), alpha);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    depthTest: true,
    toneMapped: false,
    side: THREE.FrontSide,
  });

  const eyeSocketMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#020305'),
    depthWrite: true,
    depthTest: true,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
    toneMapped: false,
  });

  const mountFrame = new THREE.LineBasicMaterial({
    color: new THREE.Color('#E2E8F0'),
    depthWrite: false,
    toneMapped: false,
    transparent: true,
    opacity: 0.62,
    blending: THREE.AdditiveBlending,
  });

  const opaqueCoreMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#050507'),
    depthWrite: true,
    depthTest: true,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
    toneMapped: false,
  });

  const dorsalPulseLines: THREE.LineBasicMaterial[] = [];
  for (let i = 0; i < SEGMENT_COUNT; i++) {
    dorsalPulseLines.push(
      new THREE.LineBasicMaterial({
        color: new THREE.Color('#E2E8F0'),
        depthWrite: false,
        toneMapped: false,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
      })
    );
  }

  return {
    primaryLine,
    secondaryLine,
    haloLine,
    eyeCore,
    eyeHaloMat,
    eyeSocketMat,
    mountFrame,
    opaqueCoreMat,
    dorsalPulseLines,
  };
}

function writeSegment(
  array: Float32Array,
  segmentIndex: number,
  x1: number,
  y1: number,
  z1: number,
  x2: number,
  y2: number,
  z2: number
): void {
  const offset = segmentIndex * 6;
  array[offset] = x1;
  array[offset + 1] = y1;
  array[offset + 2] = z1;
  array[offset + 3] = x2;
  array[offset + 4] = y2;
  array[offset + 5] = z2;
}

export const BionicDragon3D: React.FC<BionicDragon3DProps> = ({
  progress = 0,
  primaryColor = '#FFFFFF',
  glowColor = '#E2E8F0',
  glowIntensity = 2.2,
  undulationAmplitude = 1.0,
  waveFrequency = 1.35,
  billboardTiltDeg = [0, 0, 0],
  billboardBounds = [4.0, 2.2],
  popOutDepth = 0.45,
  showMountFrame = false,
  rotateXDeg = 28,
  dispersionAmount = 0,
  scale = 1,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  materialOverride,
  opaqueCore = false,
  eyeColor = '#00F0FF',
  eyeGlowIntensity = 4.2,
}) => {
  const normalizedProgress = ((progress % 1) + 1) % 1;
  const phase = normalizedProgress * Math.PI * 2;
  const clampedDispersion = clamp(dispersionAmount, 0, 0.12);

  const boundsWidth = Math.max(1.2, billboardBounds[0]);
  const boundsHeight = Math.max(0.8, billboardBounds[1]);
  const modelUnitScale = clamp(boundsHeight / 2.2, 0.55, 1.65);

  const geos = useMemo(() => buildDragonGeometries(), []);
  const materials = useMemo(() => buildDragonMaterials(), []);

  // Giải phóng bộ nhớ GPU sạch sẽ khi unmount
  useEffect(() => {
    return () => {
      geos.segmentOuterShell.dispose();
      geos.segmentInnerCore.dispose();
      geos.segmentVentralScute.dispose();
      geos.dorsalFinPrimary.dispose();
      geos.dorsalFinHalo.dispose();
      geos.headUpperCranium.dispose();
      geos.headUpperHalo.dispose();
      geos.headCheekFin.dispose();
      geos.headLowerJaw.dispose();
      geos.headFang.dispose();
      geos.headManeBlade.dispose();
      geos.hornMainBeam.dispose();
      geos.hornUpperSegment.dispose();
      geos.hornTipSegment.dispose();
      geos.hornTine.dispose();
      geos.eyeFrame.dispose();
      geos.eyeSocketMesh.dispose();
      geos.eyeCoreMesh.dispose();
      geos.eyeHaloMesh.dispose();
      geos.limbPauldron.dispose();
      geos.limbUpperArm.dispose();
      geos.limbForearm.dispose();
      geos.limbElbowFin.dispose();
      geos.clawHub.dispose();
      geos.clawTalonBase.dispose();
      geos.clawTalonTip.dispose();
      geos.wingSparPrimary.dispose();
      geos.wingSparHalo.dispose();
      geos.wingWebFrame.dispose();
      geos.tailSpearCore.dispose();
      geos.tailFinBlade.dispose();
      geos.whiskerPrimaryGeo.dispose();
      geos.whiskerHaloGeo.dispose();
      geos.dorsalStreamGeo.dispose();
      geos.mountFrameGeo.dispose();
      geos.segmentOuterShellSolid.dispose();
      geos.segmentInnerCoreSolid.dispose();
      geos.segmentVentralScuteSolid.dispose();
      geos.dorsalFinPrimarySolid.dispose();
      geos.headUpperCraniumSolid.dispose();
      geos.headCheekFinSolid.dispose();
      geos.headLowerJawSolid.dispose();
      geos.headManeBladeSolid.dispose();
      geos.hornMainBeamSolid.dispose();
      geos.hornUpperSegmentSolid.dispose();
      geos.hornTipSegmentSolid.dispose();
      geos.hornTineSolid.dispose();
      geos.tailSpearCoreSolid.dispose();
    };
  }, [geos]);

  useEffect(() => {
    return () => {
      materials.primaryLine.dispose();
      materials.secondaryLine.dispose();
      materials.haloLine.dispose();
      materials.eyeCore.dispose();
      materials.eyeHaloMat.dispose();
      materials.eyeSocketMat.dispose();
      materials.mountFrame.dispose();
      materials.opaqueCoreMat.dispose();
      for (let i = 0; i < materials.dorsalPulseLines.length; i++) {
        materials.dorsalPulseLines[i].dispose();
      }
    };
  }, [materials]);

  // Cập nhật cường độ HDR & làn sóng năng lượng sống lưng tất định theo progress
  useMemo(() => {
    const hdrIntensity = Math.max(0.1, glowIntensity);
    const basePrimary = new THREE.Color(primaryColor);
    const baseGlow = new THREE.Color(glowColor);

    materials.primaryLine.color.copy(basePrimary).multiplyScalar(hdrIntensity);
    materials.secondaryLine.color.copy(baseGlow).multiplyScalar(hdrIntensity * 0.82);
    materials.haloLine.color.copy(baseGlow).multiplyScalar(hdrIntensity * 0.56);
    materials.eyeCore.uniforms.uEyeColor.value.set(eyeColor);
    materials.eyeCore.uniforms.uGlowIntensity.value = Math.max(0.1, eyeGlowIntensity);
    materials.eyeHaloMat.uniforms.uEyeColor.value.set(eyeColor);
    materials.eyeHaloMat.uniforms.uGlowIntensity.value = Math.max(0.1, eyeGlowIntensity);
    materials.mountFrame.color.copy(baseGlow).multiplyScalar(hdrIntensity * 0.65);

    for (let i = 0; i < SEGMENT_COUNT; i++) {
      const s = i / (SEGMENT_COUNT - 1);
      const pulseWave = 0.5 + 0.5 * Math.cos((s * 1.9 - normalizedProgress) * Math.PI * 2);
      const pulseSharp = Math.pow(pulseWave, 2.6);
      const segGlow = hdrIntensity * (0.58 + 1.15 * pulseSharp);
      materials.dorsalPulseLines[i].color
        .copy(baseGlow)
        .lerp(basePrimary, pulseSharp)
        .multiplyScalar(segGlow);
      materials.dorsalPulseLines[i].opacity = 0.44 + 0.56 * pulseSharp;
    }
  }, [
    materials,
    primaryColor,
    glowColor,
    glowIntensity,
    eyeColor,
    eyeGlowIntensity,
    normalizedProgress,
  ]);

  // Tính toán giải phẫu 20 đốt sống theo đường cong 3D chữ S
  const spineSamples = useMemo(
    () =>
      buildSpineSamples(
        phase,
        boundsWidth,
        boundsHeight,
        popOutDepth,
        undulationAmplitude,
        waveFrequency
      ),
    [phase, boundsWidth, boundsHeight, popOutDepth, undulationAmplitude, waveFrequency]
  );

  // Cập nhật 2 râu rồng uốn lượn mềm theo sóng sin lệch pha (trong không gian đầu rồng)
  useMemo(() => {
    const primaryAttr = geos.whiskerPrimaryGeo.getAttribute(
      'position'
    ) as THREE.BufferAttribute;
    const haloAttr = geos.whiskerHaloGeo.getAttribute('position') as THREE.BufferAttribute;
    const primaryArr = primaryAttr.array as Float32Array;
    const haloArr = haloAttr.array as Float32Array;

    let segCursor = 0;
    const whiskerLength = 1.05;

    for (let sideIdx = 0; sideIdx < 2; sideIdx++) {
      const side = sideIdx === 0 ? 1 : -1;
      const sidePhaseOffset = sideIdx === 0 ? 0 : Math.PI * 0.55;

      let prevX = 0.48;
      let prevY = 0.04;
      let prevZ = side * 0.105;

      let prevHaloX = prevX;
      let prevHaloY = prevY + 0.012;
      let prevHaloZ = prevZ + side * 0.014;

      for (let step = 1; step <= WHISKER_STEPS; step++) {
        const u = step / WHISKER_STEPS;
        const env = Math.pow(u, 1.15);
        const wave = u * Math.PI * 2.4 - phase + sidePhaseOffset;

        // Râu vươn nhẹ về phía trước rồi uốn mềm về hai bên & phía sau
        const x =
          0.48 +
          Math.sin(u * Math.PI * 0.72) * 0.18 -
          Math.pow(u, 1.35) * whiskerLength * 0.92 +
          Math.cos(wave * 0.85) * 0.045 * env;

        const y =
          0.04 -
          0.14 * Math.sin(u * Math.PI * 1.1) +
          Math.sin(wave) * 0.145 * env * (0.65 + 0.35 * undulationAmplitude);

        const z =
          side * (0.105 + u * 0.56) +
          Math.cos(wave - 0.5) * 0.115 * env * (0.65 + 0.35 * undulationAmplitude);

        const haloOffset = 0.014 * (1 - u * 0.5);
        const hx = x;
        const hy = y + haloOffset;
        const hz = z + side * haloOffset;

        writeSegment(primaryArr, segCursor, prevX, prevY, prevZ, x, y, z);
        writeSegment(haloArr, segCursor, prevHaloX, prevHaloY, prevHaloZ, hx, hy, hz);
        segCursor += 1;

        prevX = x;
        prevY = y;
        prevZ = z;
        prevHaloX = hx;
        prevHaloY = hy;
        prevHaloZ = hz;
      }
    }

    primaryAttr.needsUpdate = true;
    haloAttr.needsUpdate = true;
    geos.whiskerPrimaryGeo.computeBoundingSphere();
    geos.whiskerHaloGeo.computeBoundingSphere();
  }, [geos, phase, undulationAmplitude]);

  // Cập nhật 3 dải năng lượng liên tục dọc sống lưng và hai mạn sườn rồng
  useMemo(() => {
    const streamAttr = geos.dorsalStreamGeo.getAttribute(
      'position'
    ) as THREE.BufferAttribute;
    const arr = streamAttr.array as Float32Array;

    const pCur = new THREE.Vector3();
    const pPrev = new THREE.Vector3();
    const pNext = new THREE.Vector3();
    const worldUp = new THREE.Vector3(0, 1, 0);
    const fallbackZ = new THREE.Vector3(0, 0, 1);
    const forward = new THREE.Vector3();
    const right = new THREE.Vector3();
    const up = new THREE.Vector3();

    const prevPoints: [THREE.Vector3, THREE.Vector3, THREE.Vector3] = [
      new THREE.Vector3(),
      new THREE.Vector3(),
      new THREE.Vector3(),
    ];
    const currPoints: [THREE.Vector3, THREE.Vector3, THREE.Vector3] = [
      new THREE.Vector3(),
      new THREE.Vector3(),
      new THREE.Vector3(),
    ];

    let segCursor = 0;

    for (let step = 0; step <= STREAM_STEPS; step++) {
      const s = step / STREAM_STEPS;
      evaluateSpinePoint(
        s,
        phase,
        boundsWidth,
        boundsHeight,
        popOutDepth,
        undulationAmplitude,
        waveFrequency,
        pCur
      );
      evaluateSpinePoint(
        s - 0.012,
        phase,
        boundsWidth,
        boundsHeight,
        popOutDepth,
        undulationAmplitude,
        waveFrequency,
        pPrev
      );
      evaluateSpinePoint(
        s + 0.012,
        phase,
        boundsWidth,
        boundsHeight,
        popOutDepth,
        undulationAmplitude,
        waveFrequency,
        pNext
      );

      forward.subVectors(pPrev, pNext).normalize();
      right.crossVectors(forward, worldUp);
      if (right.lengthSq() < 1e-6) {
        right.copy(fallbackZ);
      } else {
        right.normalize();
      }
      up.crossVectors(right, forward).normalize();

      const radius = segmentRadiusAt(s) * modelUnitScale;
      const dorsalLift = radius * (1.28 + 0.14 * Math.sin(s * Math.PI * 6 - phase));
      const lateralOffset = radius * 1.18;

      // Dải 0: Sống lưng phát sáng trên đỉnh gai
      currPoints[0].copy(pCur).addScaledVector(up, dorsalLift);
      // Dải 1 & 2: Dải năng lượng hai bên mạn giáp
      currPoints[1]
        .copy(pCur)
        .addScaledVector(right, lateralOffset)
        .addScaledVector(up, radius * 0.22);
      currPoints[2]
        .copy(pCur)
        .addScaledVector(right, -lateralOffset)
        .addScaledVector(up, radius * 0.22);

      if (step > 0) {
        for (let lineIdx = 0; lineIdx < 3; lineIdx++) {
          const a = prevPoints[lineIdx];
          const b = currPoints[lineIdx];
          writeSegment(arr, segCursor, a.x, a.y, a.z, b.x, b.y, b.z);
          segCursor += 1;
        }
      }

      prevPoints[0].copy(currPoints[0]);
      prevPoints[1].copy(currPoints[1]);
      prevPoints[2].copy(currPoints[2]);
    }

    streamAttr.needsUpdate = true;
    geos.dorsalStreamGeo.computeBoundingSphere();
  }, [
    geos,
    phase,
    boundsWidth,
    boundsHeight,
    popOutDepth,
    undulationAmplitude,
    waveFrequency,
    modelUnitScale,
  ]);

  // Cập nhật khung căn khớp bảng quảng cáo (Mount Frame trên mặt phẳng Z = 0)
  useMemo(() => {
    const attr = geos.mountFrameGeo.getAttribute('position') as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;
    const hw = boundsWidth * 0.5;
    const hh = boundsHeight * 0.5;
    const tick = Math.min(boundsWidth, boundsHeight) * 0.08;
    const cross = tick * 0.65;
    const pop = Math.max(0.05, popOutDepth);
    const tipSize = 0.045;

    let idx = 0;
    // Khung chữ nhật ngoài của mặt bảng
    writeSegment(arr, idx++, -hw, -hh, 0, hw, -hh, 0);
    writeSegment(arr, idx++, hw, -hh, 0, hw, hh, 0);
    writeSegment(arr, idx++, hw, hh, 0, -hw, hh, 0);
    writeSegment(arr, idx++, -hw, hh, 0, -hw, -hh, 0);

    // 4 dấu góc căn phối cảnh (Corner Registration Brackets)
    writeSegment(arr, idx++, -hw + tick, -hh + tick * 0.35, 0, -hw + tick * 0.35, -hh + tick * 0.35, 0);
    writeSegment(arr, idx++, -hw + tick * 0.35, -hh + tick * 0.35, 0, -hw + tick * 0.35, -hh + tick, 0);

    writeSegment(arr, idx++, hw - tick, -hh + tick * 0.35, 0, hw - tick * 0.35, -hh + tick * 0.35, 0);
    writeSegment(arr, idx++, hw - tick * 0.35, -hh + tick * 0.35, 0, hw - tick * 0.35, -hh + tick, 0);

    writeSegment(arr, idx++, hw - tick, hh - tick * 0.35, 0, hw - tick * 0.35, hh - tick * 0.35, 0);
    writeSegment(arr, idx++, hw - tick * 0.35, hh - tick * 0.35, 0, hw - tick * 0.35, hh - tick, 0);

    writeSegment(arr, idx++, -hw + tick, hh - tick * 0.35, 0, -hw + tick * 0.35, hh - tick * 0.35, 0);
    writeSegment(arr, idx++, -hw + tick * 0.35, hh - tick * 0.35, 0, -hw + tick * 0.35, hh - tick, 0);

    // Tâm neo mặt phẳng bảng (billboardOrigin)
    writeSegment(arr, idx++, -cross, 0, 0, cross, 0, 0);
    writeSegment(arr, idx++, 0, -cross, 0, 0, cross, 0);

    // Trục đo độ nhô Anamorphic +Z (popOutDepth)
    writeSegment(arr, idx++, 0, 0, 0, 0, 0, pop);
    writeSegment(arr, idx++, -tipSize, 0, pop, 0, tipSize, pop);
    writeSegment(arr, idx++, 0, tipSize, pop, tipSize, 0, pop);
    writeSegment(arr, idx++, tipSize, 0, pop, 0, -tipSize, pop);
    writeSegment(arr, idx++, 0, -tipSize, pop, -tipSize, 0, pop);

    attr.needsUpdate = true;
    geos.mountFrameGeo.computeBoundingSphere();
  }, [geos, boundsWidth, boundsHeight, popOutDepth]);

  // Chọn vật liệu thực thi (tôn trọng materialOverride nhưng CÔ LẬP hốc mắt đen & viên bi Cyan)
  const activePrimaryMat: THREE.Material = materialOverride ?? materials.primaryLine;
  const activeSecondaryMat: THREE.Material = materialOverride ?? materials.secondaryLine;
  const activeHaloMat: THREE.Material = materialOverride ?? materials.haloLine;
  const activeMountMat: THREE.Material = materialOverride ?? materials.mountFrame;

  // Thông số nhịp thở và khớp chuyển động đầu rồng
  const headAnchor = spineSamples[0];
  const jawOpenRad = 0.08 + 0.145 * (0.5 + 0.5 * Math.sin(phase));
  const headBreathPitch = 0.045 * Math.sin(phase - 0.35);
  const headBreathYaw = 0.065 * Math.cos(phase);
  const headPopOffsetX = 0.11 * modelUnitScale + clampedDispersion * 0.85;

  // Góc nghiêng tổ hợp Billboard + RotateX độc lập
  const compositeTilt: [number, number, number] = [
    degToRad(billboardTiltDeg[0] + rotateXDeg),
    degToRad(billboardTiltDeg[1]),
    degToRad(billboardTiltDeg[2]),
  ];

  // Định nghĩa 4 cụm chi (2 chi trước tại đốt 3, 2 chi sau tại đốt 11)
  const limbConfigs: ReadonlyArray<{
    id: string;
    segmentIndex: number;
    side: 1 | -1;
    isFront: boolean;
    gaitPhaseOffset: number;
  }> = [
    { id: 'front-right', segmentIndex: 3, side: 1, isFront: true, gaitPhaseOffset: 0 },
    { id: 'front-left', segmentIndex: 3, side: -1, isFront: true, gaitPhaseOffset: Math.PI },
    { id: 'rear-right', segmentIndex: 11, side: 1, isFront: false, gaitPhaseOffset: Math.PI * 0.75 },
    { id: 'rear-left', segmentIndex: 11, side: -1, isFront: false, gaitPhaseOffset: Math.PI * 1.75 },
  ];

  const wingAnchor = spineSamples[3];
  const tailAnchor = spineSamples[SEGMENT_COUNT - 1];
  const wingFlapRad = Math.sin(phase - 0.6) * 0.18;

  return (
    <group name="BionicDragon3D" position={position} rotation={rotation} scale={scale}>
      <group name="BillboardAlignmentGroup" rotation={compositeTilt}>
        {/* Khung dây căn khớp mặt phẳng bảng quảng cáo ngoài trời (ẩn mặc định) */}
        {showMountFrame && (
          <lineSegments
            name="BillboardMountFrame"
            geometry={geos.mountFrameGeo}
            material={activeMountMat}
          />
        )}

        {/* Dải quầng sáng năng lượng liên tục dọc sống lưng và hai mạn giáp */}
        <lineSegments
          name="DorsalEnergyStream"
          geometry={geos.dorsalStreamGeo}
          material={activeHaloMat}
        />

        {/* ============================================================
            1. CỤM ĐẦU RỒNG, HÀM THỞ, SỪNG PHÂN NHÁNH, RÂU RỒNG & MẮT HDR
           ============================================================ */}
        <group
          name="DragonHeadAssembly"
          position={[
            headAnchor.position.x,
            headAnchor.position.y,
            headAnchor.position.z,
          ]}
          rotation={[
            headAnchor.rotation.x,
            headAnchor.rotation.y + headBreathYaw,
            headAnchor.rotation.z + headBreathPitch,
          ]}
          scale={modelUnitScale}
        >
          <group position={[headPopOffsetX, 0.02, 0]}>
            {/* Hộp sọ trên & giáp mũi */}
            {opaqueCore && (
              <mesh geometry={geos.headUpperCraniumSolid} material={materials.opaqueCoreMat} />
            )}
            <lineSegments geometry={geos.headUpperCranium} material={activePrimaryMat} />
            <lineSegments geometry={geos.headUpperHalo} material={activeHaloMat} />

            {/* Giáp má hai bên */}
            {opaqueCore && (
              <mesh
                geometry={geos.headCheekFinSolid}
                material={materials.opaqueCoreMat}
                position={[0.0, 0.02, 0.135 + clampedDispersion * 0.35]}
                rotation={[0.08, -0.22, 0.06]}
              />
            )}
            <lineSegments
              geometry={geos.headCheekFin}
              material={activePrimaryMat}
              position={[0.0, 0.02, 0.135 + clampedDispersion * 0.35]}
              rotation={[0.08, -0.22, 0.06]}
            />
            {opaqueCore && (
              <mesh
                geometry={geos.headCheekFinSolid}
                material={materials.opaqueCoreMat}
                position={[0.0, 0.02, -0.135 - clampedDispersion * 0.35]}
                rotation={[-0.08, 0.22, 0.06]}
              />
            )}
            <lineSegments
              geometry={geos.headCheekFin}
              material={activePrimaryMat}
              position={[0.0, 0.02, -0.135 - clampedDispersion * 0.35]}
              rotation={[-0.08, 0.22, 0.06]}
            />

            {/* Nanh hàm trên */}
            <lineSegments
              geometry={geos.headFang}
              material={activePrimaryMat}
              position={[0.42, -0.055, 0.072]}
              rotation={[0, 0, Math.PI - 0.16]}
            />
            <lineSegments
              geometry={geos.headFang}
              material={activePrimaryMat}
              position={[0.42, -0.055, -0.072]}
              rotation={[0, 0, Math.PI - 0.16]}
            />

            {/* Hàm dưới đóng mở nhịp nhàng theo tiến trình progress */}
            <group
              name="DragonLowerJaw"
              position={[0.02, -0.045 - clampedDispersion * 0.3, 0]}
              rotation={[0, 0, -jawOpenRad]}
            >
              <lineSegments geometry={geos.headLowerJaw} material={activePrimaryMat} />
              {opaqueCore && (
                <mesh geometry={geos.headLowerJawSolid} material={materials.opaqueCoreMat} />
              )}
              <lineSegments
                geometry={geos.headFang}
                material={activePrimaryMat}
                position={[0.37, 0.02, 0.055]}
                rotation={[0, 0, 0.18]}
              />
              <lineSegments
                geometry={geos.headFang}
                material={activePrimaryMat}
                position={[0.37, 0.02, -0.055]}
                rotation={[0, 0, 0.18]}
              />
            </group>

            {/* Cặp mắt 3 tầng (cô lập khỏi materialOverride): hốc vát đen sâu #020305 + bi Fresnel glow + halo cộng sáng */}
            {([1, -1] as const).map((side) => (
              <group
                key={`eye-${side}`}
                position={[0.145, 0.105, side * (0.128 + clampedDispersion * 0.2)]}
                rotation={[side * 0.12, side * -0.18, -0.16]}
              >
                <mesh geometry={geos.eyeSocketMesh} material={materials.eyeSocketMat} />
                <lineSegments geometry={geos.eyeFrame} material={activePrimaryMat} />
                <group position={[0.008, 0.0, side * 0.018]}>
                  <mesh geometry={geos.eyeCoreMesh} material={materials.eyeCore} />
                  <mesh geometry={geos.eyeHaloMesh} material={materials.eyeHaloMat} />
                </group>
              </group>
            ))}

            {/* Cặp sừng phân nhánh (Antler Horns) đối xứng trái/phải */}
            {([1, -1] as const).map((side) => (
              <group
                key={`horn-${side}`}
                position={[-0.08, 0.19 + clampedDispersion * 0.3, side * (0.095 + clampedDispersion * 0.25)]}
                rotation={[side * 0.42, 0, 0.96]}
              >
                <lineSegments geometry={geos.hornMainBeam} material={activePrimaryMat} />
                {opaqueCore && (
                  <mesh geometry={geos.hornMainBeamSolid} material={materials.opaqueCoreMat} />
                )}
                {/* Nhánh sừng trước */}
                {opaqueCore && (
                  <mesh
                    geometry={geos.hornTineSolid}
                    material={materials.opaqueCoreMat}
                    position={[0, 0.20, 0]}
                    rotation={[side * -0.15, 0, -0.78]}
                  />
                )}
                <lineSegments
                  geometry={geos.hornTine}
                  material={activePrimaryMat}
                  position={[0, 0.20, 0]}
                  rotation={[side * -0.15, 0, -0.78]}
                />
                {/* Đoạn giữa & nhánh sừng trên */}
                <group position={[0, 0.33, 0]} rotation={[side * 0.14, 0, -0.24]}>
                  {opaqueCore && (
                    <mesh geometry={geos.hornUpperSegmentSolid} material={materials.opaqueCoreMat} />
                  )}
                  <lineSegments geometry={geos.hornUpperSegment} material={activePrimaryMat} />
                  {opaqueCore && (
                    <mesh
                      geometry={geos.hornTineSolid}
                      material={materials.opaqueCoreMat}
                      position={[0, 0.17, 0]}
                      rotation={[side * 0.28, 0, -0.68]}
                    />
                  )}
                  <lineSegments
                    geometry={geos.hornTine}
                    material={activeSecondaryMat}
                    position={[0, 0.17, 0]}
                    rotation={[side * 0.28, 0, -0.68]}
                  />
                  {/* Đỉnh sừng vút nhọn */}
                  <group position={[0, 0.29, 0]} rotation={[side * -0.12, 0, -0.28]}>
                    {opaqueCore && (
                      <mesh geometry={geos.hornTipSegmentSolid} material={materials.opaqueCoreMat} />
                    )}
                    <lineSegments geometry={geos.hornTipSegment} material={activePrimaryMat} />
                  </group>
                </group>
              </group>
            ))}

            {/* Bờm năng lượng sau hộp sọ */}
            {([-2, -1, 0, 1, 2] as const).map((maneIdx) => {
              const frac = maneIdx / 2;
              return (
                <lineSegments
                  key={`mane-${maneIdx}`}
                  geometry={geos.headManeBlade}
                  material={maneIdx === 0 ? activePrimaryMat : activeSecondaryMat}
                  position={[
                    -0.18 - Math.abs(frac) * 0.04,
                    0.12 - Math.abs(frac) * 0.09,
                    frac * (0.145 + clampedDispersion * 0.3),
                  ]}
                  rotation={[frac * 0.52, -frac * 0.26, 0.18 - Math.abs(frac) * 0.12]}
                />
              );
            })}

            {/* 2 Râu rồng dài uốn lượn mềm theo sóng sin lệch pha + lớp quầng sáng */}
            <lineSegments
              name="DragonWhiskersPrimary"
              geometry={geos.whiskerPrimaryGeo}
              material={activePrimaryMat}
            />
            <lineSegments
              name="DragonWhiskersHalo"
              geometry={geos.whiskerHaloGeo}
              material={activeHaloMat}
            />
          </group>
        </group>

        {/* ============================================================
            2. THÂN RỒNG 20 ĐỐT KHỚP NỐI & HỆ GAI LƯNG PHÁT SÁNG THEO SÓNG
           ============================================================ */}
        <group name="DragonSpineSegments">
          {spineSamples.map((seg, i) => {
            const dorsalMat: THREE.Material =
              materialOverride ?? materials.dorsalPulseLines[i];

            // Độ cao gai lưng phân bố tự nhiên dọc thân
            const finHeightFactor =
              (0.75 + 0.65 * Math.sin(seg.s * Math.PI * 0.92 + 0.18)) *
              (1 - seg.s * 0.42);

            // Vector bung rã CAD hoàn toàn tất định theo chỉ số đốt (không Math.random)
            const dispAngle = i * 1.15;
            const dispOffsetX =
              clampedDispersion * (0.35 - seg.s * 0.7) * 1.4;
            const dispOffsetY =
              clampedDispersion * Math.sin(dispAngle) * 0.85;
            const dispOffsetZ =
              clampedDispersion * Math.cos(dispAngle) * 0.85;
            const dispRotX = clampedDispersion * Math.sin(i * 0.9) * 1.1;

            return (
              <group
                key={`spine-seg-${i}`}
                position={[
                  seg.position.x + dispOffsetX,
                  seg.position.y + dispOffsetY,
                  seg.position.z + dispOffsetZ,
                ]}
                rotation={[
                  seg.rotation.x + dispRotX,
                  seg.rotation.y,
                  seg.rotation.z,
                ]}
              >
                {/* Vỏ giáp ngoài 8 cạnh sắc nét */}
                {opaqueCore && (
                  <mesh
                    geometry={geos.segmentOuterShellSolid}
                    material={materials.opaqueCoreMat}
                    scale={[seg.length, seg.radius, seg.radius]}
                  />
                )}
                <lineSegments
                  geometry={geos.segmentOuterShell}
                  material={activePrimaryMat}
                  scale={[seg.length, seg.radius, seg.radius]}
                />

                {/* Lõi xương khớp lục giác bên trong */}
                {opaqueCore && (
                  <mesh
                    geometry={geos.segmentInnerCoreSolid}
                    material={materials.opaqueCoreMat}
                    scale={[seg.length * 1.05, seg.radius, seg.radius]}
                  />
                )}
                <lineSegments
                  geometry={geos.segmentInnerCore}
                  material={activeSecondaryMat}
                  scale={[seg.length * 1.05, seg.radius, seg.radius]}
                />

                {/* Giáp vảy bụng */}
                {opaqueCore && (
                  <mesh
                    geometry={geos.segmentVentralScuteSolid}
                    material={materials.opaqueCoreMat}
                    position={[0, -clampedDispersion * 0.35, 0]}
                    scale={[seg.length * 0.92, seg.radius, seg.radius]}
                  />
                )}
                <lineSegments
                  geometry={geos.segmentVentralScute}
                  material={activeSecondaryMat}
                  position={[0, -clampedDispersion * 0.35, 0]}
                  scale={[seg.length * 0.92, seg.radius, seg.radius]}
                />

                {/* Gai sống lưng phát sáng lan truyền từ đầu xuống đuôi */}
                <group
                  position={[
                    0,
                    seg.radius * 0.78 + clampedDispersion * 0.45,
                    0,
                  ]}
                  scale={[
                    seg.length * 0.95,
                    seg.radius * 1.45 * finHeightFactor,
                    seg.radius * 0.85,
                  ]}
                >
                  {opaqueCore && (
                    <mesh geometry={geos.dorsalFinPrimarySolid} material={materials.opaqueCoreMat} />
                  )}
                  <lineSegments geometry={geos.dorsalFinPrimary} material={dorsalMat} />
                  <lineSegments geometry={geos.dorsalFinHalo} material={activeHaloMat} />
                </group>
              </group>
            );
          })}
        </group>

        {/* ============================================================
            3. CẶP CÁNH NĂNG LƯỢNG VAI (SHOULDER ENERGY FINS)
           ============================================================ */}
        <group
          name="DragonShoulderEnergyWings"
          position={[
            wingAnchor.position.x,
            wingAnchor.position.y,
            wingAnchor.position.z,
          ]}
          rotation={[
            wingAnchor.rotation.x,
            wingAnchor.rotation.y,
            wingAnchor.rotation.z,
          ]}
          scale={modelUnitScale}
        >
          {([1, -1] as const).map((side) => (
            <group
              key={`wing-${side}`}
              position={[
                0.02,
                0.11 + clampedDispersion * 0.35,
                side * (0.14 + clampedDispersion * 0.4),
              ]}
              rotation={[
                side * (0.58 + wingFlapRad),
                side * -0.34,
                0.14 + wingFlapRad * 0.35,
              ]}
            >
              {/* Màng khung dây năng lượng */}
              <lineSegments geometry={geos.wingWebFrame} material={activeHaloMat} />
              {/* 3 thanh nan cánh CAD quét ngược */}
              {([0, 1, 2] as const).map((ribIdx) => (
                <group
                  key={`wing-rib-${side}-${ribIdx}`}
                  rotation={[side * ribIdx * 0.14, 0, -ribIdx * 0.19]}
                  scale={[1 - ribIdx * 0.16, 1 - ribIdx * 0.14, 1]}
                >
                  <lineSegments geometry={geos.wingSparPrimary} material={activePrimaryMat} />
                  <lineSegments geometry={geos.wingSparHalo} material={activeSecondaryMat} />
                </group>
              ))}
            </group>
          ))}
        </group>

        {/* ============================================================
            4. 4 CỤM CHI & MÓNG VUỐT RỒNG (4 ARTICULATED LIMBS & CLAWS)
           ============================================================ */}
        <group name="DragonLimbsAssembly">
          {limbConfigs.map((cfg) => {
            const anchor = spineSamples[cfg.segmentIndex];
            const gaitWave = phase + cfg.gaitPhaseOffset;
            const upperSwing =
              (cfg.isFront ? 0.36 : -0.28) + Math.sin(gaitWave) * 0.24;
            const forearmBend =
              (cfg.isFront ? 0.68 : 0.56) + Math.cos(gaitWave) * 0.22;
            const clawSpread = 0.08 + 0.1 * Math.sin(gaitWave + 0.5);
            const limbScale = modelUnitScale * (cfg.isFront ? 1.0 : 0.92);

            return (
              <group
                key={cfg.id}
                position={[
                  anchor.position.x,
                  anchor.position.y,
                  anchor.position.z,
                ]}
                rotation={[
                  anchor.rotation.x,
                  anchor.rotation.y,
                  anchor.rotation.z,
                ]}
              >
                <group
                  position={[
                    0,
                    -anchor.radius * 0.45 - clampedDispersion * 0.3,
                    cfg.side * (anchor.radius * 0.88 + clampedDispersion * 0.45),
                  ]}
                  rotation={[cfg.side * -0.34, 0, upperSwing]}
                  scale={limbScale}
                >
                  {/* Khớp vai / hông */}
                  <lineSegments geometry={geos.limbPauldron} material={activePrimaryMat} />
                  {/* Cánh tay trên / đùi */}
                  <lineSegments geometry={geos.limbUpperArm} material={activePrimaryMat} />

                  {/* Khuỷu tay & cẳng chi */}
                  <group position={[0, -0.245, 0]} rotation={[0, 0, forearmBend]}>
                    <lineSegments geometry={geos.limbForearm} material={activePrimaryMat} />
                    <lineSegments
                      geometry={geos.limbElbowFin}
                      material={activeSecondaryMat}
                      position={[-0.02, -0.02, 0]}
                    />

                    {/* Cổ tay & 4 móng vuốt rồng sắc bén */}
                    <group position={[0, -0.235, 0]} rotation={[0, 0, -0.42]}>
                      <lineSegments geometry={geos.clawHub} material={activePrimaryMat} />

                      {/* 3 vuốt trước quạt mở */}
                      {([-1, 0, 1] as const).map((toeIdx) => (
                        <group
                          key={`${cfg.id}-toe-${toeIdx}`}
                          position={[0.032, -0.01, toeIdx * 0.024]}
                          rotation={[0, -toeIdx * (0.34 + clawSpread), -0.16]}
                        >
                          <lineSegments
                            geometry={geos.clawTalonBase}
                            material={activePrimaryMat}
                          />
                          <group position={[0.102, 0, 0]} rotation={[0, 0, -0.58]}>
                            <lineSegments
                              geometry={geos.clawTalonTip}
                              material={activeSecondaryMat}
                            />
                          </group>
                        </group>
                      ))}

                      {/* 1 vuốt sau (dewclaw) */}
                      <group position={[-0.03, -0.01, 0]} rotation={[0, Math.PI, -0.28]}>
                        <lineSegments
                          geometry={geos.clawTalonBase}
                          material={activePrimaryMat}
                          scale={[0.8, 0.85, 0.85]}
                        />
                        <group position={[0.082, 0, 0]} rotation={[0, 0, -0.55]}>
                          <lineSegments
                            geometry={geos.clawTalonTip}
                            material={activeSecondaryMat}
                            scale={[0.8, 0.85, 0.85]}
                          />
                        </group>
                      </group>
                    </group>
                  </group>
                </group>
              </group>
            );
          })}
        </group>

        {/* ============================================================
            5. MŨI ĐUÔI GIÁO NĂNG LƯỢNG (TAIL SPEAR & ENERGY FINS)
           ============================================================ */}
        <group
          name="DragonTailTipAssembly"
          position={[
            tailAnchor.position.x,
            tailAnchor.position.y,
            tailAnchor.position.z,
          ]}
          rotation={[
            tailAnchor.rotation.x,
            tailAnchor.rotation.y,
            tailAnchor.rotation.z,
          ]}
          scale={modelUnitScale}
        >
          <group position={[-0.08 - clampedDispersion * 0.6, 0, 0]}>
            {opaqueCore && (
              <mesh geometry={geos.tailSpearCoreSolid} material={materials.opaqueCoreMat} />
            )}
            <lineSegments geometry={geos.tailSpearCore} material={activePrimaryMat} />
            <lineSegments
              geometry={geos.tailFinBlade}
              material={activeSecondaryMat}
              rotation={[0.25, 0, 0]}
            />
            <lineSegments
              geometry={geos.tailFinBlade}
              material={activeSecondaryMat}
              rotation={[Math.PI - 0.25, 0, 0]}
            />
            <lineSegments
              geometry={geos.tailFinBlade}
              material={activeHaloMat}
              rotation={[Math.PI * 0.5, 0, 0]}
              scale={[1.12, 1.12, 1]}
            />
            <lineSegments
              geometry={geos.tailFinBlade}
              material={activeHaloMat}
              rotation={[-Math.PI * 0.5, 0, 0]}
              scale={[1.12, 1.12, 1]}
            />
          </group>
        </group>
      </group>
    </group>
  );
};

export default BionicDragon3D;