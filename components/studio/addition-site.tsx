"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Block, Boxes, DoorUnit, glassGlow, rng, type Box, type V3 } from "./kit";
import type { Construction } from "./construction";

function texture(width: number, height: number, draw: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext("2d")!);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

// Vary the apparent room depth and curtain placement behind the glazing.
export function useWindowLight(seed: number) {
  const map = useMemo(() => texture(256, 256, (c) => {
    const random = rng(seed);
    const light = c.createRadialGradient(48 + random() * 160, 62, 5, 115, 70, 255);
    light.addColorStop(0, "#fff7dc");
    light.addColorStop(0.48, "#d7ba9d");
    light.addColorStop(1, "#503e36");
    c.fillStyle = light;
    c.fillRect(0, 0, 256, 256);
    c.fillStyle = "#21191488";
    c.fillRect(0, 0, 256, 14);
    c.fillRect(0, 226, 256, 30);
    const edge = 28 + random() * 48;
    for (let i = 0; i < 256; i++) {
      if (i > edge && i < 214) continue;
      c.fillStyle = `rgba(20,16,22,${0.41 + Math.sin(i * 0.39) * 0.19 + random() * 0.07})`;
      c.fillRect(i, 0, 1, 256);
    }
    if (seed % 3 === 0) {
      c.fillStyle = "#30221875";
      for (let y = 0; y < 108; y += 13) c.fillRect(0, y, 256, 6);
    }
    if (seed % 4 !== 0) return;
    c.fillStyle = "#271d1cb0";
    c.fillRect(62, 212, 118, 44);
    c.fillRect(144, 181, 34, 42);
    for (let n = 0; n < 20; n++) {
      c.beginPath();
      c.ellipse(160 + random() * 42 - 21, 176 - random() * 26, 4, 13, random() * 3, 0, 7);
      c.fill();
    }
  }), [seed]);
  useEffect(() => () => map.dispose(), [map]);
  return map;
}

function ridges() {
  const random = rng(126);
  return texture(4096, 512, (c) => {
    for (let layer = 0; layer < 4; layer++) {
      c.fillStyle = ["#918c9d", "#62657a", "#424f5c", "#263436"][layer];
      let drift = 0;
      for (let i = 0; i < 4096; i++) {
        const theta = i * Math.PI / 2048;
        drift = drift * 0.95 + (random() - 0.5) * 6;
        const profile = Math.sin(13 * theta + layer) * 26 + Math.sin(31 * theta) * 11 + Math.sin(89 * theta) * 5;
        const y = 205 + layer * 60 + drift + profile;
        c.fillRect(i, y, 1, 512 - y);
        if (layer === 3) {
          const h = 5 + random() * 40;
          c.beginPath();
          c.moveTo(i - h * 0.12, y + 3);
          c.lineTo(i, y - h);
          c.lineTo(i + h * 0.12, y + 3);
          c.fill();
        }
      }
    }
    for (let i = 0; i < 1200; i++) {
      c.fillStyle = random() > 0.35 ? "#ffc682" : "#ffe1ba";
      c.fillRect(random() * 4096, 410 + random() * 95, 0.8 + random() * 1.4, 1);
    }
  });
}

// A single batched canopy. Branch fans grow around each trunk in staggered whorls.
function evergreens() {
  const random = rng(362);
  const points: number[] = [];
  const colors: number[] = [];
  const tint = new THREE.Color();
  const trees = [[-10.8, 3.5, 7.8], [-12, 6, 5], [7.9, -6.6, 8.5], [9.5, -7.7, 5.2]];
  for (let n = 0; n < 70; n++) {
    const a = random() * Math.PI * 2;
    const r = 18 + random() * 13;
    const x = r * Math.cos(a);
    const z = r * Math.sin(a);
    if (x > -10 && z > -10) continue; // Keep the lens path and studio orbit clear.
    trees.push([x, z, 2.2 + random() * 6]);
  }
  trees.forEach(([x, z, h], index) => {
    const tiers = index < 4 ? 45 : 18;
    for (let tier = 0; tier < tiers; tier++) {
      const level = tier / tiers;
      const y = h * (0.16 + level * 0.84);
      const radius = h * (0.21 - level * 0.2);
      for (let i = 0; i < 14; i++) {
        const a = i * 0.45 + tier * 1.41 + random() * 0.24;
        const length = radius * (0.6 + random() * 0.5);
        const dx = Math.cos(a) * length, dz = Math.sin(a) * length;
        const fall = length * (0.23 + random() * 0.36);
        tint.set(index % 2 ? "#44533b" : "#2a433d").multiplyScalar(0.58 + random() * 0.67);
        const count = index < 4 ? 7 : 2;
        for (let j = 0; j < count; j++) {
          const t = j / count;
          const w = (0.25 - t * 0.16) * (j % 2 ? 1 : -1);
          points.push(x + dx * t, y - fall * t + 0.09, z + dz * t,
            x + dx * (t + 0.23) + dz * w, y - fall * (t + 0.35), z + dz * (t + 0.23) - dx * w,
            x + dx, y - fall + random() * 0.16, z + dz);
          for (let k = 0; k < 3; k++) colors.push(tint.r, tint.g, tint.b);
        }
      }
    }
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return { geometry, trunks: trees.map(([x, z, h]): Box => ({ p: [x, h / 2, z], s: [h * 0.019, h, h * 0.019] })) };
}

function garden() {
  const random = rng(714);
  const blades: Box[] = [];
  for (let i = 0; i < 140; i++) {
    let x = -8 + 13 * random(), z = (x < 0 ? 4.25 : 3.3) + random() * 0.74;
    if (Math.abs(x + 4.1) < 1.5) continue;
    if (i < 60) {
      x = 4.95 + random() * 0.8;
      z = -3 + random() * 6.6;
    }
    const size = 0.17 + random() * 0.46;
    for (let j = 0; j < 28; j++) {
      const a = random() * 6.28;
      const lean = random() * 0.97;
      const h = size * (random() * 0.6 + 0.45);
      blades.push({
        p: [x + Math.cos(a) * lean * 0.18, 0.06 + h * 0.36, z + Math.sin(a) * lean * 0.18],
        s: [0.014, h, 0.014], r: [Math.sin(a) * lean, 0, -Math.cos(a) * lean], tint: random() > 0.89 ? 0.24 : 0,
      });
    }
  }
  return blades;
}

export function Site({ build }: { build?: Construction }) {
  const horizon = useMemo(() => ridges(), []);
  const contact = useMemo(() => texture(768, 768, (c) => {
    c.translate(384, 384);
    c.scale(24, 24);
    for (const blur of [12, 32, 58]) {
      c.shadowBlur = blur;
      c.shadowColor = "#080906";
      c.fillStyle = "#080906";
      c.fillRect(-8.4, -4, 8.5, 9.4);
      c.fillRect(0, -3.7, 5.8, 8.1);
      c.fillRect(-5.4, 4, 2.6, 2.2);
      for (const [x, z] of [[7.9, -6.6], [9.5, -7.7], [-10.8, 3.5], [-12, 6]]) {
        c.beginPath();
        c.ellipse(x, z, 1.2, 1.1, 0, 0, 7);
        c.fill();
      }
    }
  }), []);
  const forest = useMemo(() => evergreens(), []);
  const grass = useMemo(() => garden(), []);
  const paving = useMemo(() => Array.from({ length: 13 }, (_, i): Box => ({
    p: [-4.1, 0.02, 6.6 + i * 0.75], s: [1.76, 0.06, 0.69],
  })), []);
  const group = useRef<THREE.Group>(null);
  const mountain = useRef<THREE.MeshBasicMaterial>(null);
  useEffect(() => () => {
    horizon.dispose();
    contact.dispose();
    forest.geometry.dispose();
  }, [forest, horizon, contact]);
  useFrame(() => {
    if (group.current) group.current.visible = !build || build.progress >= 82;
    if (mountain.current) mountain.current.color.setScalar(0.85 - glassGlow.value * 0.36);
  });
  return (
    <group ref={group}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, 0]}>
        <planeGeometry args={[32, 32]} />
        <meshBasicMaterial transparent map={contact} depthWrite={false} opacity={0.67} />
      </mesh>
      <mesh position={[0, 6, 0]}>
        <cylinderGeometry args={[47, 47, 18, 96, 1, true]} />
        <meshBasicMaterial ref={mountain} side={THREE.BackSide} map={horizon} alphaTest={0.45} toneMapped={false} fog={false} />
      </mesh>
      <mesh geometry={forest.geometry} receiveShadow>
        <meshStandardMaterial vertexColors side={THREE.DoubleSide} roughness={1} />
      </mesh>
      <Boxes items={forest.trunks} color="#443225" cast={false} />
      <Boxes items={paving} color="#aaa496" jitter={0.045} />
      <Block size={[8.6, 0.1, 1.5]} position={[-4.25, 0.014, 4.73]} color="#40332a" />
      <Block size={[5.9, 0.1, 1.5]} position={[2.9, 0.014, 3.72]} color="#40332a" />
      <Block size={[1.35, 0.1, 6.7]} position={[5.25, 0.014, -0.34]} color="#40332a" />
      <Boxes items={grass} color="#777642" jitter={0.09} cast={false} />
    </group>
  );
}

export function Lantern({ position }: { position: V3 }) {
  const bulb = useRef<THREE.PointLight>(null);
  useFrame(() => {
    if (bulb.current) bulb.current.intensity = glassGlow.value * 2.5;
  });
  return (
    <group position={position}>
      <Block size={[0.15, 0.41, 0.14]} position={[0, 0, 0.1]} color="#231d17" />
      <mesh position={[0, 0, 0.175]}>
        <boxGeometry args={[0.09, 0.28, 0.014]} />
        <meshBasicMaterial color="#ffdfac" toneMapped={false} />
      </mesh>
      <pointLight ref={bulb} position={[0, 0, 0.4]} distance={3.1} color="#ffab53" decay={2} />
    </group>
  );
}

export function Porch() {
  return (
    <group position={[-4.1, 0, 4]}>
      <Block size={[1.26, 2.34, 0.09]} position={[0, 1.62, 0.05]} color="#ddd5c3" />
      <group position={[0, 0, 0.17]}>
        <DoorUnit opening={{ x: 0, y: 0.45, w: 1.06, h: 2.24 }} color="#213638" />
      </group>
      <Block size={[2.7, 0.45, 1.68]} position={[0, 0.225, 0.84]} texture="concrete" />
      <Block size={[2.1, 0.30, 0.34]} position={[0, 0.15, 1.85]} texture="concrete" />
      <Block size={[2.1, 0.15, 0.34]} position={[0, 0.075, 2.19]} texture="concrete" />
      <Block size={[2.96, 0.16, 1.95]} position={[0, 2.92, 0.95]} color="#252828" />
      <Block size={[2.82, 0.16, 1.82]} position={[0, 2.77, 0.91]} color="#96633c" texture="grainH" />
      {[-1, 1].map((sign) => (
        <group key={sign}>
          <Block size={[0.15, 2.3, 0.15]} position={[sign * 1.21, 1.56, 1.46]} color="#936345" texture="grainV" />
          <Block size={[0.19, 0.21, 0.19]} position={[sign * 1.21, 0.55, 1.46]} color="#292824" />
          <Lantern position={[sign * 0.9, 1.96, 0]} />
        </group>
      ))}
    </group>
  );
}
