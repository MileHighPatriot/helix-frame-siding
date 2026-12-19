"use client";

import { useLayoutEffect, useMemo, useRef, type ReactNode } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { between, type Construction } from "./construction";

type Interval = [number, number];

/** One clipping plane for an entire finish, including instanced boards and their shadows. */
export function BuildLayer({ build, interval, height, base = 0, children, cut = true, horizontal = false }: {
  build?: Construction;
  interval: Interval;
  height: number;
  base?: number;
  children: ReactNode;
  cut?: boolean;
  horizontal?: boolean;
}) {
  const group = useRef<THREE.Group>(null);
  const plane = useMemo(() => new THREE.Plane(), []);
  const projection = useMemo(() => new THREE.Matrix4(), []);
  useLayoutEffect(() => {
    if (!build) return;
    const materials = new Set<THREE.Material>();
    group.current?.traverse((node) => {
      if (!(node instanceof THREE.Mesh)) return;
      for (const material of [node.material].flat()) materials.add(material);
    });
    for (const material of materials) {
      material.clippingPlanes = [plane];
      material.clipShadows = true;
    }
    return () => {
      for (const material of materials) {
        material.clippingPlanes = null;
        material.clipShadows = false;
      }
    };
  }, [build, children, plane]);

  useFrame(({ camera }) => {
    if (!group.current) return;
    const amount = build ? between(build.progress, ...interval) : 1;
    group.current.visible = amount > 0;
    if (!build || !amount) return;
    if (cut && build.split !== null) {
      // x_clip >= split * w_clip. Extract the plane in world space so its edge
      // stays under the handle through orbit, zoom and viewport changes.
      camera.updateMatrixWorld();
      const e = projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).elements;
      const x = build.split * 2 - 1;
      plane.setComponents(e[0] - x * e[3], e[4] - x * e[7], e[8] - x * e[11], e[12] - x * e[15]).normalize();
    } else if (horizontal) {
      plane.setComponents(1, 0, 0, height * amount);
    } else {
      plane.setComponents(0, -1, 0, base + (height - base) * amount);
    }
  });
  return <group ref={group}>{children}</group>;
}

export function BuildEnvironment({ build }: { build: Construction }) {
  const get = useThree((state) => state.get);
  const invalidate = useThree((state) => state.invalidate);
  const backdrop = useRef<THREE.MeshBasicMaterial>(null);
  useLayoutEffect(() => {
    const { gl } = get();
    build.connect(invalidate);
    gl.localClippingEnabled = true;
    return () => {
      build.connect();
      gl.localClippingEnabled = false;
    };
  }, [get, build, invalidate]);

  useFrame(() => {
    const amount = 1 - between(build.progress, 77, 82);
    if (backdrop.current) {
      backdrop.current.opacity = amount;
      backdrop.current.visible = amount > 0;
    }
  });

  return (
    <mesh renderOrder={-3}>
      <sphereGeometry args={[90, 24, 16]} />
      <meshBasicMaterial ref={backdrop} side={THREE.BackSide} transparent depthWrite={false} color="#101e2a" fog={false} toneMapped={false} />
    </mesh>
  );
}

export function Rise({ build, interval, children }: { build?: Construction; interval: Interval; children: ReactNode }) {
  const group = useRef<THREE.Group>(null);
  useFrame(() => {
    if (!group.current) return;
    const t = build ? between(build.progress, ...interval) : 1;
    group.current.visible = t > 0;
    group.current.scale.y = t;
  });
  return <group ref={group}>{children}</group>;
}
