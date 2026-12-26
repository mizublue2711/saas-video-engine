/**
 * useRemotionVideoTexture.ts
 * Race-free dual-texture loader for Beat 4 R3F devices.
 *
 * How it eliminates ALL blank/dark screen races in Remotion renderStill & renderMedia:
 *   1. Starts ONE delayRender() handle when (macUrl, phoneUrl) changes.
 *   2. Loads BOTH JPEG images via THREE.TextureLoader in parallel.
 *   3. Calls setTextures({ mac, phone, version }) ONLY when both resolve.
 *   4. Releases continueRender(handle) inside a separate useEffect([textures])
 *      AFTER React has committed the new `map`/`emissiveMap` props to Three.js
 *      and gl.render(scene, camera) + gl.getContext().finish() complete.
 */

import { useEffect, useRef, useState } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { continueRender, delayRender, staticFile } from "remotion";

export interface FrameSeqSpec {
  folder: string;
  frame: number;
  totalFrames: number;
}

function buildFrameUrl(spec: FrameSeqSpec): string {
  const safeTotal = Math.max(1, spec.totalFrames);
  const idx =
    (((Math.floor(Math.max(0, spec.frame)) % safeTotal) + safeTotal) %
      safeTotal) +
    1;
  const padded = String(idx).padStart(3, "0");
  return staticFile(`${spec.folder}/frame_${padded}.jpg`);
}

function loadThreeTexture(url: string): Promise<THREE.Texture | null> {
  return new Promise((resolve) => {
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin("anonymous");
    loader.load(
      url,
      (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.minFilter = THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.generateMipmaps = false;
        tex.needsUpdate = true;
        resolve(tex);
      },
      undefined,
      () => resolve(null),
    );
  });
}

export function useDualFrameSequenceTextures(
  macSpec: FrameSeqSpec,
  phoneSpec: FrameSeqSpec,
): { macTexture: THREE.Texture | null; phoneTexture: THREE.Texture | null } {
  const { gl, scene, camera } = useThree();
  const macUrl = buildFrameUrl(macSpec);
  const phoneUrl = buildFrameUrl(phoneSpec);

  const handleRef = useRef<number | null>(null);
  const [state, setState] = useState<{
    mac: THREE.Texture | null;
    phone: THREE.Texture | null;
    committedFor: string;
  }>({ mac: null, phone: null, committedFor: "" });

  const key = `${macUrl}|${phoneUrl}`;

  useEffect(() => {
    let cancelled = false;
    const handle = delayRender(`Loading Beat4 textures ${key}`);
    handleRef.current = handle;

    Promise.all([loadThreeTexture(macUrl), loadThreeTexture(phoneUrl)]).then(
      ([mac, phone]) => {
        if (cancelled) {
          mac?.dispose();
          phone?.dispose();
          if (handleRef.current === handle) {
            handleRef.current = null;
            continueRender(handle);
          }
          return;
        }
        setState((prev) => {
          if (prev.mac && prev.mac !== mac) prev.mac.dispose();
          if (prev.phone && prev.phone !== phone) prev.phone.dispose();
          return { mac, phone, committedFor: key };
        });
      },
    );

    return () => {
      cancelled = true;
      if (handleRef.current === handle) {
        handleRef.current = null;
        continueRender(handle);
      }
    };
  }, [key, macUrl, phoneUrl]);

  // Release delayRender ONLY after React commits the loaded textures to Three.js meshes
  useEffect(() => {
    if (state.committedFor !== key) return;
    gl.render(scene, camera);
    gl.getContext().finish();
    if (handleRef.current !== null) {
      const h = handleRef.current;
      handleRef.current = null;
      continueRender(h);
    }
  }, [state.committedFor, state.mac, state.phone, key, gl, scene, camera]);

  return {
    macTexture: state.mac,
    phoneTexture: state.phone,
  };
}
