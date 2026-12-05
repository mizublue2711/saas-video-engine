import React, { forwardRef, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';

export interface BlackRockStageProps {
  progress?: number;                 // 0.0 -> 1.0 (chu kỳ xoay nhẹ hoặc quét ánh sáng)
  rockColor?: string;                // Màu đá (mặc định: #121316)
  roughness?: number;                // Độ nhám bề mặt (mặc định: 0.88)
  floating?: boolean;                // Dao động lơ lửng không trọng lực (mặc định: false)
  floatAmplitude?: number;           // Biên độ lơ lửng (mặc định: 0.04)
  plateauRadius?: number;            // Bán kính vùng phẳng trung tâm (mặc định: 1.9)
  emissiveFissures?: boolean;        // Bật phát quang khe nứt
  fissureColor?: string;             // Màu phát quang khe nứt (mặc định: #00e5ff)
  scale?: number | [number, number, number];
  position?: [number, number, number];
  rotation?: [number, number, number];
  children?: React.ReactNode;        // Cho phép nhúng trực tiếp mockup (laptop, phone) làm con
}

export const BLACK_ROCK_STAGE_SOCKETS = {
  mockupSurfaceAnchor: [0, 0.35, 0] as [number, number, number],
  baseGroundAnchor: [0, -0.35, 0] as [number, number, number],
} as const;

const TOP_SURFACE_Y = 0.35;
const BASE_GROUND_Y = -0.35;

/**
 * Bộ giải mã an toàn biến CSS sang mã màu HEX/RGB hợp lệ cho Three.js
 * Ví dụ: "var(--cap-rock-color, #121316)" -> "#121316" (hoặc giá trị thực trên DOM)
 */
function resolveSafeThreeColor(colorInput: string | undefined, defaultHex: string): string {
  if (!colorInput) return defaultHex;
  const trimmed = colorInput.trim();

  if (!trimmed.startsWith('var(')) {
    return trimmed;
  }

  const varMatch = trimmed.match(/^var\(\s*(--[\w-]+)\s*(?:,\s*([^)]+))?\)$/);
  if (!varMatch) return defaultHex;

  const [, cssVarName, inlineFallback] = varMatch;
  const cleanFallback = inlineFallback ? inlineFallback.trim() : defaultHex;

  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    const computedValue = window
      .getComputedStyle(document.documentElement)
      .getPropertyValue(cssVarName)
      .trim();

    if (computedValue) {
      return resolveSafeThreeColor(computedValue, cleanFallback);
    }
  }

  return cleanFallback;
}

/**
 * Hàm nhiễu lượng giác đa tầng (Deterministic 3D Fractal Noise)
 * Tạo thớ đá bazan gãy khúc sắc cạnh hoàn toàn bằng toán học thuần.
 */
function basaltFractalNoise(x: number, y: number, z: number, seed = 0): number {
  const n1 = Math.sin(x * 2.7 + seed * 1.3) * Math.cos(z * 2.7 - seed * 0.7) * Math.cos(y * 3.1);
  const n2 = Math.sin(x * 6.3 - z * 5.1 + seed * 2.9) * Math.cos(y * 5.7 + x * 2.1) * 0.5;
  const n3 = Math.cos(x * 13.7 + z * 11.9 - y * 9.3 + seed * 4.1) * 0.22;
  // Lượng tử hóa nhẹ để tạo các thềm cắt địa chất kiểu đá cột bazan
  const raw = n1 + n2 + n3;
  const terraced = Math.round(raw * 4.5) / 4.5;
  return raw * 0.65 + terraced * 0.35;
}

/**
 * Sinh khối đế đá chính (Main Basalt Monolith Body)
 * Sử dụng lưới vòng đồng tâm để khóa cứng 100% độ phẳng tại y = +0.35 cho r <= plateauRadius
 */
function createMonolithGeometry(plateauRadius: number): THREE.BufferGeometry {
  const clampedPlateau = THREE.MathUtils.clamp(plateauRadius, 1.1, 2.15);
  const outerTopRadius = Math.max(2.3, clampedPlateau + 0.32);
  const outerBottomRadius = Math.max(2.0, clampedPlateau + 0.08);
  const radialSegments = 48;

  // Cấu trúc hồ sơ mặt cắt dọc từ tâm mặt trên -> mép bên -> tâm mặt đáy
  interface ProfileRing {
    radius: number;
    y: number;
    lockFlat: boolean;
    displacementWeight: number;
  }

  const profile: ProfileRing[] = [
    // Vùng trung tâm mặt trên: Khóa phẳng tuyệt đối ở y = +0.35
    { radius: 0.0, y: TOP_SURFACE_Y, lockFlat: true, displacementWeight: 0.0 },
    { radius: clampedPlateau * 0.38, y: TOP_SURFACE_Y, lockFlat: true, displacementWeight: 0.0 },
    { radius: clampedPlateau * 0.74, y: TOP_SURFACE_Y, lockFlat: true, displacementWeight: 0.0 },
    { radius: clampedPlateau, y: TOP_SURFACE_Y, lockFlat: true, displacementWeight: 0.0 },

    // Vành đai chuyển tiếp & gờ đá vát cạnh rìa ngoài
    {
      radius: THREE.MathUtils.lerp(clampedPlateau, outerTopRadius, 0.45),
      y: TOP_SURFACE_Y - 0.015,
      lockFlat: false,
      displacementWeight: 0.45,
    },
    {
      radius: outerTopRadius,
      y: TOP_SURFACE_Y - 0.04,
      lockFlat: false,
      displacementWeight: 0.9,
    },

    // Thành vách đá bazan phân tầng (8 phân đoạn dọc)
    { radius: outerTopRadius + 0.06, y: 0.22, lockFlat: false, displacementWeight: 1.0 },
    { radius: THREE.MathUtils.lerp(outerTopRadius, outerBottomRadius, 0.2), y: 0.12, lockFlat: false, displacementWeight: 1.0 },
    { radius: THREE.MathUtils.lerp(outerTopRadius, outerBottomRadius, 0.4), y: 0.01, lockFlat: false, displacementWeight: 1.05 },
    { radius: THREE.MathUtils.lerp(outerTopRadius, outerBottomRadius, 0.6), y: -0.1, lockFlat: false, displacementWeight: 1.0 },
    { radius: THREE.MathUtils.lerp(outerTopRadius, outerBottomRadius, 0.8), y: -0.21, lockFlat: false, displacementWeight: 0.95 },
    { radius: outerBottomRadius, y: -0.31, lockFlat: false, displacementWeight: 0.85 },

    // Đáy khối đá (neo quanh cao độ -0.35)
    { radius: outerBottomRadius * 0.72, y: BASE_GROUND_Y, lockFlat: false, displacementWeight: 0.35 },
    { radius: outerBottomRadius * 0.35, y: BASE_GROUND_Y, lockFlat: false, displacementWeight: 0.2 },
    { radius: 0.0, y: BASE_GROUND_Y, lockFlat: false, displacementWeight: 0.0 },
  ];

  const ringCount = profile.length;
  const positions: number[] = [];
  const indices: number[] = [];

  for (let rIdx = 0; rIdx < ringCount; rIdx++) {
    const ring = profile[rIdx];

    for (let sIdx = 0; sIdx <= radialSegments; sIdx++) {
      // Đảm bảo điểm đầu và điểm cuối khép kín hoàn toàn (seam-free)
      const effectiveSeg = sIdx % radialSegments;
      const theta = (effectiveSeg / radialSegments) * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      let x = cosT * ring.radius;
      let y = ring.y;
      let z = sinT * ring.radius;

      if (!ring.lockFlat && ring.displacementWeight > 0) {
        const w = ring.displacementWeight;
        const nRadial = basaltFractalNoise(x * 0.9, y * 2.4, z * 0.9, 1.7);
        const nVertical = basaltFractalNoise(x * 1.4, y * 1.8, z * 1.4, 5.3);
        const angularFacet = Math.cos(theta * 7.0 + Math.sin(theta * 3.0)) * 0.07;

        let displacedRadius = ring.radius + (nRadial * 0.16 + angularFacet) * w;

        // Ngăn không cho các đỉnh thành trên tràn ngược vào khu vực đặt mockup
        if (y > 0.2) {
          displacedRadius = Math.max(displacedRadius, clampedPlateau + 0.03);
        }

        x = cosT * displacedRadius;
        z = sinT * displacedRadius;

        if (rIdx >= ringCount - 3) {
          // Đáy đá gồ ghề nhẹ nhưng không thủng quá sâu dưới chuẩn baseGroundAnchor (-0.35)
          y = BASE_GROUND_Y + Math.abs(nVertical) * 0.045 * w;
        } else {
          y = ring.y + nVertical * 0.065 * w;
        }
      }

      positions.push(x, y, z);
    }
  }

  const stride = radialSegments + 1;
  for (let rIdx = 0; rIdx < ringCount - 1; rIdx++) {
    for (let sIdx = 0; sIdx < radialSegments; sIdx++) {
      const a = rIdx * stride + sIdx;
      const b = (rIdx + 1) * stride + sIdx;
      const c = (rIdx + 1) * stride + (sIdx + 1);
      const d = rIdx * stride + (sIdx + 1);

      indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }

  const indexedGeo = new THREE.BufferGeometry();
  indexedGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  indexedGeo.setIndex(indices);

  // Chuyển sang Non-Indexed để mỗi tam giác có pháp tuyến độc lập cực sắc khi bật flatShading
  const sharpGeo = indexedGeo.toNonIndexed();
  indexedGeo.dispose();
  sharpGeo.computeVertexNormals();

  return sharpGeo;
}

interface CragBlueprint {
  angle: number;
  radialOffset: number;
  protrusionHeight: number;
  widthX: number;
  widthZ: number;
  tiltRadial: number;
  tiltTangent: number;
  seed: number;
}

const CRAG_BLUEPRINTS: CragBlueprint[] = [
  // Bố trí bất đối xứng tự nhiên quanh vành đai, ưu tiên mở thoáng góc nhìn chính diện (+Z)
  { angle: Math.PI * 0.78, radialOffset: 0.18, protrusionHeight: 0.42, widthX: 0.34, widthZ: 0.26, tiltRadial: -0.14, tiltTangent: 0.08, seed: 11.2 },
  { angle: Math.PI * 0.96, radialOffset: 0.22, protrusionHeight: 0.28, widthX: 0.28, widthZ: 0.24, tiltRadial: -0.08, tiltTangent: -0.12, seed: 23.7 },
  { angle: Math.PI * 1.24, radialOffset: 0.19, protrusionHeight: 0.44, widthX: 0.38, widthZ: 0.28, tiltRadial: -0.16, tiltTangent: 0.05, seed: 37.1 },
  { angle: Math.PI * 1.68, radialOffset: 0.21, protrusionHeight: 0.36, widthX: 0.32, widthZ: 0.25, tiltRadial: -0.12, tiltTangent: -0.09, seed: 51.4 },
  { angle: Math.PI * 1.92, radialOffset: 0.17, protrusionHeight: 0.21, widthX: 0.25, widthZ: 0.22, tiltRadial: -0.06, tiltTangent: 0.11, seed: 68.9 },
  { angle: Math.PI * 0.16, radialOffset: 0.20, protrusionHeight: 0.17, widthX: 0.24, widthZ: 0.20, tiltRadial: -0.05, tiltTangent: -0.07, seed: 83.5 },
];

/**
 * Sinh tổ hợp các mỏm đá nhọn rìa ngoài (Perimeter Crags & Rock Spikes)
 * Dựa trên DodecahedronGeometry biến dạng đa diện vát chéo, bảo toàn tuyệt đối vùng đặt laptop.
 */
function createPerimeterCragsGeometry(plateauRadius: number): THREE.BufferGeometry {
  const clampedPlateau = THREE.MathUtils.clamp(plateauRadius, 1.1, 2.15);
  const safeClearanceRadius = clampedPlateau + 0.05;

  const mergedPositions: number[] = [];
  const tempVec = new THREE.Vector3();
  const rotMatrix = new THREE.Matrix4();
  const euler = new THREE.Euler();

  for (let i = 0; i < CRAG_BLUEPRINTS.length; i++) {
    const spec = CRAG_BLUEPRINTS[i];
    const baseDodeca = new THREE.DodecahedronGeometry(1.0, 1);
    const nonIndexed = baseDodeca.toNonIndexed();
    baseDodeca.dispose();

    const posAttr = nonIndexed.getAttribute('position');
    const centerRadius = clampedPlateau + spec.radialOffset;
    const anchorX = Math.cos(spec.angle) * centerRadius;
    const anchorZ = Math.sin(spec.angle) * centerRadius;

    const totalCragHeight = spec.protrusionHeight + 0.36;
    const verticalCenter = TOP_SURFACE_Y + spec.protrusionHeight * 0.5 - 0.14;

    euler.set(spec.tiltRadial, -spec.angle, spec.tiltTangent, 'YXZ');
    rotMatrix.makeRotationFromEuler(euler);

    for (let v = 0; v < posAttr.count; v++) {
      tempVec.fromBufferAttribute(posAttr, v);

      // Vuốt nhọn phần đỉnh để tạo dáng mỏm đá núi lửa sắc bén
      const normalizedY = THREE.MathUtils.clamp((tempVec.y + 1.0) * 0.5, 0, 1);
      const spikeTaper = THREE.MathUtils.lerp(1.15, 0.28, Math.pow(normalizedY, 1.35));

      const facetNoise = basaltFractalNoise(
        tempVec.x * 2.3,
        tempVec.y * 2.3,
        tempVec.z * 2.3,
        spec.seed
      );

      tempVec.x = tempVec.x * spec.widthX * spikeTaper + facetNoise * 0.045;
      tempVec.z = tempVec.z * spec.widthZ * spikeTaper + facetNoise * 0.045;
      tempVec.y = tempVec.y * (totalCragHeight * 0.5) + facetNoise * 0.035;

      tempVec.applyMatrix4(rotMatrix);

      let worldX = tempVec.x + anchorX;
      const worldY = THREE.MathUtils.clamp(
        tempVec.y + verticalCenter,
        BASE_GROUND_Y + 0.04,
        TOP_SURFACE_Y + spec.protrusionHeight
      );
      let worldZ = tempVec.z + anchorZ;

      // Hàng rào hình học: Không đỉnh nhọn nào được phép xâm phạm vùng r <= plateauRadius
      const distFromCenter = Math.hypot(worldX, worldZ);
      if (distFromCenter < safeClearanceRadius) {
        const pushFactor = safeClearanceRadius / Math.max(distFromCenter, 0.0001);
        worldX *= pushFactor;
        worldZ *= pushFactor;
      }

      mergedPositions.push(worldX, worldY, worldZ);
    }

    nonIndexed.dispose();
  }

  const cragsGeo = new THREE.BufferGeometry();
  cragsGeo.setAttribute('position', new THREE.Float32BufferAttribute(mergedPositions, 3));
  cragsGeo.computeVertexNormals();
  return cragsGeo;
}

/**
 * Sinh mạng lưới khe nứt địa chất mảnh trên mặt sàn (Geological Fissures)
 * Nằm phẳng hoàn toàn tại mặt sàn với độ lệch vi mô + polygonOffset để không gây kênh chân laptop.
 */
function createGeologicalFissuresGeometry(plateauRadius: number): THREE.BufferGeometry {
  const clampedPlateau = THREE.MathUtils.clamp(plateauRadius, 1.1, 2.15);
  const maxReach = clampedPlateau * 0.93;
  const fissureY = TOP_SURFACE_Y + 0.0004;
  const positions: number[] = [];

  const appendJaggedRibbon = (
    startX: number,
    startZ: number,
    baseAngle: number,
    length: number,
    segments: number,
    startWidth: number,
    endWidth: number,
    seed: number
  ): Array<{ x: number; z: number; angle: number }> => {
    const spine: Array<{ x: number; z: number; angle: number }> = [];
    let curX = startX;
    let curZ = startZ;
    let curAngle = baseAngle;
    const stepLen = length / segments;

    spine.push({ x: curX, z: curZ, angle: curAngle });

    for (let i = 1; i <= segments; i++) {
      const jitter = Math.sin(i * 3.7 + seed * 2.1) * 0.34 + Math.cos(i * 7.3 - seed) * 0.16;
      curAngle = baseAngle + jitter;
      const nextX = curX + Math.cos(curAngle) * stepLen;
      const nextZ = curZ + Math.sin(curAngle) * stepLen;

      if (Math.hypot(nextX, nextZ) > maxReach) {
        break;
      }

      curX = nextX;
      curZ = nextZ;
      spine.push({ x: curX, z: curZ, angle: curAngle });
    }

    for (let i = 0; i < spine.length - 1; i++) {
      const p0 = spine[i];
      const p1 = spine[i + 1];

      const t0 = i / Math.max(1, spine.length - 1);
      const t1 = (i + 1) / Math.max(1, spine.length - 1);
      const w0 = THREE.MathUtils.lerp(startWidth, endWidth, t0) * 0.5;
      const w1 = THREE.MathUtils.lerp(startWidth, endWidth, t1) * 0.5;

      const dx = p1.x - p0.x;
      const dz = p1.z - p0.z;
      const segLen = Math.max(Math.hypot(dx, dz), 0.0001);
      const nx = -dz / segLen;
      const nz = dx / segLen;

      const ax = p0.x + nx * w0;
      const az = p0.z + nz * w0;
      const bx = p0.x - nx * w0;
      const bz = p0.z - nz * w0;
      const cx = p1.x + nx * w1;
      const cz = p1.z + nz * w1;
      const dxPt = p1.x - nx * w1;
      const dzPt = p1.z - nz * w1;

      positions.push(ax, fissureY, az, bx, fissureY, bz, cx, fissureY, cz);
      positions.push(bx, fissureY, bz, dxPt, fissureY, dzPt, cx, fissureY, cz);
    }

    return spine;
  };

  const primaryFaultAngles = [0.25, 1.32, 2.48, 3.65, 4.82, 5.71];

  primaryFaultAngles.forEach((angle, idx) => {
    const originOffset = 0.14 + (idx % 3) * 0.09;
    const startX = Math.cos(angle + 0.4) * originOffset;
    const startZ = Math.sin(angle + 0.4) * originOffset;

    const mainSpine = appendJaggedRibbon(
      startX,
      startZ,
      angle,
      maxReach * 0.86,
      11,
      0.014,
      0.0025,
      idx * 9.7 + 1.3
    );

    // Nhánh nứt thứ cấp đan xen
    const branchNodeIndex = Math.min(4 + (idx % 3), mainSpine.length - 2);
    if (branchNodeIndex > 0 && mainSpine[branchNodeIndex]) {
      const node = mainSpine[branchNodeIndex];
      const branchSign = idx % 2 === 0 ? 1 : -1;
      appendJaggedRibbon(
        node.x,
        node.z,
        node.angle + branchSign * 0.68,
        maxReach * 0.42,
        6,
        0.009,
        0.0018,
        idx * 15.3 + 4.9
      );
    }
  });

  const fissureGeo = new THREE.BufferGeometry();
  fissureGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  fissureGeo.computeVertexNormals();
  return fissureGeo;
}

export const BlackRockStage = forwardRef<THREE.Group, BlackRockStageProps>(
  function BlackRockStage(
    {
      progress = 0,
      rockColor = '#121316',
      roughness = 0.88,
      floating = false,
      floatAmplitude = 0.04,
      plateauRadius = 1.9,
      emissiveFissures = false,
      fissureColor = '#00e5ff',
      scale,
      position,
      rotation,
      children,
      ...restProps
    },
    forwardedRef
  ) {
    const kineticGroupRef = useRef<THREE.Group>(null);
    const fissureMaterialRef = useRef<THREE.MeshStandardMaterial>(null);

    const safeRockHex = useMemo(
      () => resolveSafeThreeColor(rockColor, '#121316'),
      [rockColor]
    );

    const safeFissureHex = useMemo(
      () => resolveSafeThreeColor(fissureColor, '#00e5ff'),
      [fissureColor]
    );

    const safeRoughness = THREE.MathUtils.clamp(roughness, 0.05, 1.0);
    const clampedProgress = THREE.MathUtils.clamp(progress, 0, 1);

    // Khởi tạo hình học Procedural theo bán kính vùng phẳng trung tâm
    const monolithGeometry = useMemo(
      () => createMonolithGeometry(plateauRadius),
      [plateauRadius]
    );

    const perimeterCragsGeometry = useMemo(
      () => createPerimeterCragsGeometry(plateauRadius),
      [plateauRadius]
    );

    const fissuresGeometry = useMemo(
      () => createGeologicalFissuresGeometry(plateauRadius),
      [plateauRadius]
    );

    // Giải phóng bộ nhớ GPU an toàn khi thay đổi tham số hoặc unmount
    useEffect(() => {
      return () => {
        monolithGeometry.dispose();
        perimeterCragsGeometry.dispose();
        fissuresGeometry.dispose();
      };
    }, [monolithGeometry, perimeterCragsGeometry, fissuresGeometry]);

    // Chuyển động nội bộ Zero-GSAP qua progress & useFrame
    useFrame((state) => {
      const elapsed = state.clock.getElapsedTime();

      if (kineticGroupRef.current) {
        const progressYaw = clampedProgress * Math.PI * 0.25;
        const hoverY = floating ? Math.sin(elapsed * 1.45) * floatAmplitude : 0;
        const hoverPitch = floating ? Math.sin(elapsed * 0.9) * (floatAmplitude * 0.18) : 0;
        const hoverRoll = floating ? Math.cos(elapsed * 1.1) * (floatAmplitude * 0.18) : 0;

        kineticGroupRef.current.position.y = hoverY;
        kineticGroupRef.current.rotation.set(hoverPitch, progressYaw, hoverRoll);
      }

      if (fissureMaterialRef.current) {
        if (emissiveFissures) {
          const pulseWave = 0.85 + Math.sin(elapsed * 2.6 + clampedProgress * Math.PI * 2) * 0.35;
          fissureMaterialRef.current.emissiveIntensity = 1.65 * pulseWave;
        } else {
          fissureMaterialRef.current.emissiveIntensity = 0;
        }
      }
    });

    return (
      <group
        ref={forwardedRef}
        name="BlackRockStage"
        position={position}
        rotation={rotation}
        scale={scale}
        {...restProps}
      >
        <group ref={kineticGroupRef} name="BlackRockKineticCore">
          {/* 1. KHỐI ĐẾ ĐÁ BAZAN CHÍNH (MAIN BASALT MONOLITH BODY) */}
          <mesh
            name="BasaltMonolithBody"
            geometry={monolithGeometry}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial
              color={safeRockHex}
              roughness={safeRoughness}
              metalness={0.12}
              flatShading
            />
          </mesh>

          {/* 2. CÁC MỎM ĐÁ NHỌN RÌA NGOÀI (PERIMETER CRAGS & ROCK SPIKES) */}
          <mesh
            name="PerimeterBasaltCrags"
            geometry={perimeterCragsGeometry}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial
              color={safeRockHex}
              roughness={Math.max(0.05, safeRoughness - 0.04)}
              metalness={0.15}
              flatShading
            />
          </mesh>

          {/* 3. VẾT NỨT ĐỊA CHẤT TÙY CHỌN PHÁT QUANG (GEOLOGICAL FISSURES) */}
          <mesh
            name="GeologicalFissures"
            geometry={fissuresGeometry}
            receiveShadow
          >
            <meshStandardMaterial
              ref={fissureMaterialRef}
              color={emissiveFissures ? safeFissureHex : '#07080a'}
              emissive={emissiveFissures ? safeFissureHex : '#000000'}
              emissiveIntensity={emissiveFissures ? 1.65 : 0.0}
              roughness={emissiveFissures ? 0.25 : 0.95}
              metalness={emissiveFissures ? 0.05 : 0.2}
              polygonOffset
              polygonOffsetFactor={-1}
              polygonOffsetUnits={-1}
              toneMapped={!emissiveFissures}
            />
          </mesh>

          {/* 4. SPATIAL SOCKET: KHÓA TỌA ĐỘ MẶT SÀN PHẲNG CHO MOCKUP [0, 0.35, 0] */}
          <group
            name="MockupSurfaceAnchor"
            position={BLACK_ROCK_STAGE_SOCKETS.mockupSurfaceAnchor}
          >
            {children}
          </group>
        </group>
      </group>
    );
  }
);

BlackRockStage.displayName = 'BlackRockStage';

export default BlackRockStage;