"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { between, type Construction } from "./construction";
import type { Opening } from "./kit";

function paper(size: number) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const context = canvas.getContext("2d")!;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return { context, texture, refresh: () => { texture.needsUpdate = true; } };
}

function grid() {
  const { context: c, texture } = paper(2048);
  const shade = c.createRadialGradient(1024, 1024, 0, 1024, 1024, 790);
  shade.addColorStop(0, "#234355");
  shade.addColorStop(0.55, "#152c3b");
  shade.addColorStop(1, "#101e2a");
  c.fillStyle = shade;
  c.fillRect(0, 0, 2048, 2048);
  for (let i = 0; i < 2048; i += 16) {
    c.fillStyle = i % 64 ? "#97c8df13" : "#a4cee02b";
    c.fillRect(i, 0, 1, 2048);
    c.fillRect(0, i, 2048, 1);
  }
  for (let i = 0; i < 2048; i += 128) {
    for (let j = 0; j < 2048; j += 128) {
      c.fillStyle = "#baddf266";
      c.fillRect(i - 4, j, 9, 1);
      c.fillRect(i, j - 4, 1, 9);
    }
  }
  const edge = c.createRadialGradient(1024, 1024, 435, 1024, 1024, 990);
  edge.addColorStop(0, "#101e2a00");
  edge.addColorStop(1, "#101e2a");
  c.fillStyle = edge;
  c.fillRect(0, 0, 2048, 2048);
  texture.repeat.set(2.5, 2.5);
  texture.offset.set(-0.75, -0.75);
  return texture;
}

type Plan = { width: number; depth: number; front: Opening[]; side: Opening[] };

function feet(m: number) {
  const inches = Math.round(m / 0.0254);
  return Math.floor(inches / 12) + "′ " + inches % 12 + "″";
}

// Local coordinates match the model's X/Z plane, with 100 drawing units per metre.
function plot(c: CanvasRenderingContext2D, plan: Plan, progress: number) {
  const w = plan.width * 50;
  const d = plan.depth * 50;
  const ink = "#e0f5ff";
  const light = "#94c7de";
  const copper = "#ffb375";
  c.clearRect(0, 0, 1400, 1400);
  c.save();
  c.translate(700, 700);
  function line(x: number, y: number, a: number, b: number, start: number, end: number, color = ink, weight = 2) {
    const t = between(progress, start, end);
    c.strokeStyle = color;
    c.lineWidth = weight;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + t * (a - x), y + t * (b - y));
    c.stroke();
  }
  function text(label: string, x: number, y: number, start: number, size = 23, color = light) {
    c.save();
    c.globalAlpha = between(progress, start, start + 2);
    c.fillStyle = color;
    c.font = "500 " + size + "px Menlo, monospace";
    c.textAlign = "center";
    c.fillText(label, x, y);
    c.restore();
  }
  function dimension(half: number, edge: number, start: number) {
    const y = edge + 68;
    line(-half - 20, y, half + 20, y, start, start + 3, copper, 1.6);
    for (const x of [-half, half]) {
      line(x, edge + 10, x, y + 20, start, start + 2, copper, 1.5);
      line(x - 8, y + 8, x + 8, y - 8, start + 2, start + 3, copper, 4);
    }
    text(feet(half / 50), 0, y - 11, start + 1, 31, copper);
  }
  function wall(half: number, edge: number, openings: Opening[]) {
    for (const o of openings.filter((o) => o.y < 2)) {
      const x = (o.x - o.w / 2) * 100;
      const right = x + o.w * 100;
      c.fillStyle = "#142c3c";
      c.fillRect(x, edge - 21, right - x, 26);
      for (const offset of [4, 10, 16]) line(x, edge - offset, right, edge - offset, 6, 9, light, 2);
      for (const i of [x, right]) line(i, edge - 20, i, edge + 1, 6, 8, ink, 5);
    }
    dimension(half, edge, 7);
  }

  // A faint survey of the existing walls stays visible on the first frame.
  for (let i = -365; i < 420; i += 12) {
    line(-w - 25, i + 13, -w, i - 3, -1, 0, "#9ec3d666", 1.5);
  }
  line(-w - 25, -370, -w - 25, 430, -1, 0, light);
  c.setLineDash([10, 6]);
  for (const y of [-370, 430]) line(-700, y, -w, y, -1, 0, light);
  line(-w, -440, -w, 500, -1, 0, light);
  for (let i = 0; i < 11; i++) {
    const x = -w + 30 + i * 40.6;
    line(x, -d + 21, x, d - 21, 4 + i * 0.4, 9 + i * 0.4, "#98d0eb66", 1.6);
  }
  c.setLineDash([]);
  text("EXISTING", -w - 128, -40, -2, 26);
  text("HOUSE", -w - 128, -10, -2, 26);
  for (const inset of [0, 19]) {
    const x = w - inset;
    const z = d - inset;
    const delay = inset / 15;
    line(-x, -z, x, -z, delay - 2, delay + 2, ink, 4);
    line(x, -z, x, z, delay + 1, delay + 4, ink, 4);
    line(x, z, -x, z, delay + 3, delay + 5, ink, 4);
    line(-x, z, -x, -z, delay + 4, delay + 6, ink, 4);
  }
  if (progress > 6) {
    wall(w, d, plan.front);
    c.save();
    c.rotate(-Math.PI / 2);
    wall(d, w, plan.side);
    c.restore();
    // Swing at the tie-in, reference axis and section marks.
    c.fillStyle = "#1e3b4c";
    c.fillRect(-w - 27, 100, 50, 90);
    line(-w, 190, -w + 100, 190, 7, 10);
    c.strokeStyle = light;
    c.lineWidth = 1.4;
    c.beginPath();
    c.arc(-w + 10, 190, 90, -Math.PI / 2, (between(progress, 7, 10) - 1) * Math.PI / 2);
    c.stroke();
    c.setLineDash([25, 6, 4, 6]);
    line(-w - 96, 45, w + 110, 45, 9, 13, copper, 1.5);
    c.setLineDash([]);
    for (const x of [-w - 116, w + 130]) {
      c.beginPath();
      c.arc(x, 45, 20, 0, between(progress, 10, 13) * Math.PI * 2);
      c.stroke();
      text("A", x, 53, 11, 22, copper);
    }
    text("ADDITION", 0, -48, 8, 32, ink);
    text("LEVEL 01", 0, -12, 9, 21);
    text("W–01", plan.front[0].x * 100, d - 48, 10, 20);
    line(-w, -d - 36, w, -d - 36, 9, 12, light, 1);
    for (const x of [-w, w]) {
      line(x, -d - 55, x, -d - 15, 10, 12, light);
      text(x < 0 ? "01" : "02", x, -d - 69, 11, 21);
    }
  }
  c.restore();
}

export function Blueprint({ build, plan }: { build: Construction; plan: Plan }) {
  const gridMap = useMemo(() => grid(), []);
  const sheet = useMemo(() => paper(1400), []);
  const surface = useRef<THREE.MeshBasicMaterial>(null);
  const drawing = useRef<THREE.MeshBasicMaterial>(null);
  const shadow = useRef<THREE.ShadowMaterial>(null);
  const previous = useRef(-1);
  useEffect(() => () => {
    gridMap.dispose();
    sheet.texture.dispose();
  }, [gridMap, sheet]);
  useEffect(() => { previous.current = -1; }, [plan]);

  useFrame(() => {
    const p = build.progress;
    const frame = Math.min(14, Math.floor(p * 10) / 10);
    if (frame !== previous.current) {
      plot(sheet.context, plan, frame);
      sheet.refresh();
      previous.current = frame;
    }
    const opacity = 1 - between(p, 78, 82);
    if (surface.current && drawing.current && shadow.current) {
      surface.current.opacity = opacity;
      drawing.current.opacity = 1 - between(p, 30, 58);
      shadow.current.opacity = opacity * 0.52;
      surface.current.visible = shadow.current.visible = opacity > 0;
      drawing.current.visible = p < 58;
    }
  });

  return (
    <group rotation={[-Math.PI / 2, 0, 0]}>
      <mesh renderOrder={-1} position={[-plan.width / 2, -0.3, 0]}>
        <planeGeometry args={[80, 80]} />
        <meshBasicMaterial ref={surface} transparent fog={false} map={gridMap} toneMapped={false} depthWrite={false} />
      </mesh>
      <mesh position={[0, 0, 0.002]} renderOrder={1}>
        <planeGeometry args={[14, 14]} />
        <meshBasicMaterial ref={drawing} transparent map={sheet.texture} toneMapped={false} depthWrite={false} />
      </mesh>
      <mesh receiveShadow renderOrder={2} position={[0, 0, 0.004]}>
        <planeGeometry args={[32, 32]} />
        <shadowMaterial ref={shadow} transparent depthWrite={false} />
      </mesh>
    </group>
  );
}
