"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { between, type Construction } from "./construction";
import { rng, useTexture, type Box, type Opening } from "./kit";

type Part = Box & { start: number; grow?: boolean };
type Frame = { width: number; depth: number; height: number; rise: number; front: Opening[]; side: Opening[] };

// Concept framing, in metres. Window bounds come directly from the finish model.
function frameParts({ width, depth, height, rise, front, side }: Frame) {
  // Hold the studs just behind the sheathing on all four faces.
  width -= 0.032;
  depth -= 0.032;
  const parts: Part[] = [];
  const t = 0.045;
  const d = 0.14;
  const two = height > 4;
  const floor = 2.8;
  const half = depth / 2;
  const levels = two ? [[0, floor - 0.24, 30, 40], [floor, height, 45, 55]] : [[0, height, 30, 52]];
  function wall(span: number, offset: number, angle: number, windows: Opening[], delay: number) {
    const horizontal = angle === 0;
    for (const [base, top, start, end] of levels) {
      const openings = windows.filter((o) => o.y >= base && o.y < top);
      const at = (fraction: number) => start + (end - start) * fraction + delay;
      function board(x: number, y: number, w: number, h: number, time: number, grow = false) {
        if (h <= 0) return;
        parts.push({
          p: horizontal ? [x, y + h / 2, offset] : [offset, y + h / 2, -x],
          s: [w, h, d], r: [0, angle, 0], start: time, grow,
        });
      }
      const sill = base + t;
      const cap = top - 2 * t;
      const doorway = openings.find((o) => o.y === base);
      if (doorway) {
        const left = doorway.x - doorway.w / 2;
        const right = doorway.x + doorway.w / 2;
        board((left - span / 2) / 2, base, span / 2 + left, t, at(0));
        board((right + span / 2) / 2, base, span / 2 - right, t, at(0));
      } else board(0, base, span, t, at(0));
      for (let i = 0; i <= Math.ceil((span - t) / 0.406); i++) {
        const x = Math.min(-span / 2 + t / 2 + i * 0.406, (span - t) / 2);
        const time = at(0.12 + (x / span + 0.5) * 0.36);
        const opening = openings.find((o) => Math.abs(o.x - x) < o.w / 2 + 2.5 * t);
        if (!opening) board(x, sill, t, cap - sill, time, true);
        else if (Math.abs(opening.x - x) < opening.w / 2 - t / 2) {
          board(x, sill, t, opening.y - t - sill, time, true);
          const above = opening.y + opening.h + 0.16;
          board(x, above, t, cap - above, at(0.7), true);
        }
      }
      for (const o of openings) {
        for (const sign of [-1, 1]) {
          board(o.x + sign * (o.w / 2 + 1.5 * t), sill, t, cap - sill, at(0.28), true);
          board(o.x + sign * (o.w / 2 + t / 2), sill, t, o.y + o.h - sill, at(0.36), true);
        }
        if (o.y > base) board(o.x, o.y - t, o.w, t, at(0.55));
        board(o.x, o.y + o.h, o.w + 2 * t, 0.16, at(0.59));
      }
      board(0, cap, span, t, at(0.8));
      board(0, cap + t, span, t, at(0.86));
    }
  }

  wall(width, -half + d / 2, 0, [], 0);
  wall(depth - d * 2, -width / 2 + d / 2, Math.PI / 2, [{ x: -1.45, y: 0, w: 0.9, h: 2.1 }], 0.3);
  wall(width, half - d / 2, 0, front, 0.65);
  wall(depth - d * 2, width / 2 - d / 2, Math.PI / 2, side, 1);
  if (two) {
    for (const sign of [-1, 1]) {
      parts.push({ p: [sign * (width - t) / 2, floor - 0.13, 0], s: [t, 0.22, depth], start: 40.5 });
    }
    const count = Math.ceil(depth / 0.406);
    for (let i = 0; i <= count; i++) {
      parts.push({ p: [0, floor - 0.13, (depth - t) * (i / count - 0.5)], s: [width - 2 * t, 0.22, t], start: 41 + i / count * 2 });
    }
    parts.push({ p: [0, floor - 0.01, 0], s: [width, 0.02, depth], start: 43.9 });
  }
  const slope = Math.atan2(rise, half);
  for (const sign of [-1, 1]) {
    for (let z = -half + 0.406; z < half; z += 0.406) {
      const h = rise * (1 - Math.abs(z) / half) - 0.17;
      if (h > 0) parts.push({ p: [sign * (width - d) / 2, height + h / 2, z], s: [d, h, t], start: 55 + Math.abs(z) * 0.35, grow: true });
    }
  }
  parts.push({ p: [0, height + rise - 0.13, 0], s: [width, 0.26, 0.07], start: 56.8 });
  for (let i = 0; i <= 10; i++) {
    const x = (width - t) * (i / 10 - 0.5);
    parts.push({ p: [x, height + 0.07, 0], s: [t, 0.14, depth], start: 56.5 + i * 0.36 });
    for (const sign of [-1, 1]) {
      parts.push({
        p: [x, height + rise / 2 - 0.095, sign * half / 2],
        s: [t, 0.16, Math.hypot(half, rise)], r: [sign * slope, 0, 0], start: 58 + i * 0.4,
      });
    }
  }
  return parts.sort((a, b) => a.start - b.start);
}

/** Sorted instances let us hide every future piece with a single draw count. */
export function AdditionFrame({ build, model }: { build: Construction; model: Frame }) {
  const parts = useMemo(() => frameParts(model), [model]);
  const notes = useMemo(() => {
    const { width, depth, height, rise, front } = model;
    const two = height > 4;
    const z = depth / 2;
    const left = -width / 2;
    const window = front[0];
    return [
      { start: 23, end: 30, x: left + 0.35, y: -0.1, z, label: "Concrete base" },
      { start: two ? 33 : 36, end: two ? 38 : 45, x: left + 0.45, y: 1, z, label: "Wall studs" },
      { start: two ? 38 : 45, end: two ? 41 : 54, x: window.x - 0.6, y: window.y + window.h + 0.09, z, label: "Window header" },
      ...(two ? [
        { start: 41.5, end: 45.5, x: left + 0.03, y: 2.67, z: 1, label: "Floor joists" },
        { start: 48.5, end: 55.5, x: left + 0.05, y: 3.35, z, label: "Upper walls" },
      ] : []),
      { start: 59.5, end: 65, x: left + 0.48, y: height + rise * 0.5 - 0.1, z: z / 2, label: "Roof rafters" },
      { start: 67, end: 73, x: left + 0.5, y: 1.7, z, label: "Sheathing" },
      { start: 77, end: 82, x: left + 0.6, y: 1.25, z, label: "Fiber cement" },
    ];
  }, [model]);
  const point = useMemo(() => new THREE.Vector3(), []);
  const wood = useTexture("grainV");
  const ref = useRef<THREE.InstancedMesh>(null);
  const scratch = useMemo(() => new THREE.Object3D(), []);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const random = rng(708);
    const color = new THREE.Color();
    parts.forEach((part, i) => {
      const v = 0.7 + random() * 0.32;
      mesh.setColorAt(i, color.setRGB(v, v * (part.grow ? 0.93 : 1), v * 0.87));
    });
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [parts]);
  const previous = useRef<{ parts: Part[]; progress: number } | null>(null);
  useFrame(({ camera, size }) => {
    const mesh = ref.current;
    if (!mesh) return;
    const p = build.progress;
    const note = notes.find((n) => p >= n.start && p < n.end);
    if (note && (p < 30 || (p > 51 && p < 69))) {
      mesh.updateWorldMatrix(true, false);
      camera.updateMatrixWorld();
      point.set(note.x, note.y, note.z).applyMatrix4(mesh.matrixWorld).project(camera);
      const opacity = between(p, note.start, note.start + 0.7) * (1 - between(p, note.end - 0.7, note.end));
      const x = size.width < 660 ? 0 : (point.x + 1) * size.width / 2;
      build.point(x, (1 - point.y) * size.height / 2, note.label, point.y < -0.38 && x > 0 ? 0 : opacity);
    } else build.point(0, 0, "", 0);

    mesh.visible = p > 30 && (p < 86 || build.split !== null);
    if (!mesh.visible) return;
    if (previous.current?.parts === parts && previous.current.progress === p) return;
    previous.current = { parts, progress: p };
    let count = 0;
    for (const { p: [x, y, z], s: [w, h, d], r, start, grow } of parts) {
      if (p <= start) break;
      const amount = between(p, start, start + 1.25);
      const shift = (1 - amount) * (grow ? -h / 2 : 0.27);
      scratch.position.set(x, y + shift, z);
      scratch.rotation.set(...(r ?? [0, 0, 0] as const));
      scratch.scale.set(w, h * amount, d);
      scratch.updateMatrix();
      mesh.setMatrixAt(count++, scratch.matrix);
    }
    mesh.count = count;
    mesh.instanceMatrix.needsUpdate = true;
  });
  return (
    <>
    <Tracing build={build} parts={parts} />
    <instancedMesh ref={ref} args={[undefined, undefined, parts.length]} castShadow receiveShadow frustumCulled={false}>
      <boxGeometry />
      <meshStandardMaterial color="#edbd8b" map={wood} bumpMap={wood} bumpScale={0.008} roughness={0.72} />
    </instancedMesh>
    </>
  );
}

// Derive every stroke from the timber transforms, including angled rafters.
// Each outgoing piece of linework hands its position to a solid instance.
function Tracing({ build, parts }: { build: Construction; parts: Part[] }) {
  const lines = useRef<THREE.LineSegments<THREE.BufferGeometry, THREE.LineBasicMaterial>>(null);
  const vertices = useMemo(() => {
    const box = new THREE.BoxGeometry();
    const edges = new THREE.EdgesGeometry(box);
    const source = edges.getAttribute("position");
    const positions = new Float32Array(parts.length * source.count * 3);
    const member = new THREE.Object3D();
    const point = new THREE.Vector3();
    parts.forEach(({ p, r, s }, index) => {
      member.position.set(...p);
      member.scale.set(...s);
      member.rotation.set(...(r ?? [0, 0, 0] as const));
      member.updateMatrix();
      for (let i = 0; i < source.count; i++) {
        point.fromBufferAttribute(source, i).applyMatrix4(member.matrix).toArray(positions, (index * source.count + i) * 3);
      }
    });
    edges.dispose();
    box.dispose();
    return positions;
  }, [parts]);
  useFrame(() => {
    const mesh = lines.current;
    if (!mesh) return;
    const p = build.progress;
    mesh.visible = p > 13 && p < 64;
    if (!mesh.visible) return;
    mesh.scale.y = 0.001 + 0.999 * between(p, 15, 28);
    mesh.position.y = -0.43 * (1 - between(p, 16, 26));
    mesh.material.opacity = between(p, 13, 19) * (0.57 - 0.46 * between(p, 26, 30)) * (1 - between(p, 55, 64));
    const first = parts.findIndex((part) => part.start + 0.8 > p);
    const perPart = vertices.length / (parts.length * 3);
    const start = first === -1 ? vertices.length / 3 : first * perPart;
    const end = Math.floor(vertices.length / 6 * between(p, 13, 25)) * 2;
    mesh.geometry.setDrawRange(start, Math.max(0, end - start));
  });
  return (
    <lineSegments ref={lines} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[vertices, 3]} />
      </bufferGeometry>
      <lineBasicMaterial color="#a4ddfd" toneMapped={false} transparent depthWrite={false} />
    </lineSegments>
  );
}
