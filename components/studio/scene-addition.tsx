"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { Lantern, Porch, Site, useWindowLight } from "./addition-site";
import { AdditionFrame } from "./addition-frame";
import { Blueprint } from "./blueprint";
import { BuildLayer, Rise } from "./build-scene";
import type { Construction } from "./construction";
import { hex, type Selection } from "@/lib/scenes";
import {
  Block,
  Boxes,
  Casing,
  Cladding,
  GableRoof,
  Glass,
  Ground,
  ShapeMesh,
  WindowUnit,
  outlineShape,
  useTexture,
  type Box,
  type Opening,
  type Outline,
  type Profile,
} from "./kit";

const F = 0.45;
const HOUSE_W = 8.2;
const HOUSE_D = 8;
const HOUSE_H = 3.0;
const HOUSE_RISE = 2.25;
const AW = 4.6;
const AZ0 = -3.6;
const AZ1 = 3.0;
const AD = AZ1 - AZ0;
const HOUSE_WINDOWS: Opening[] = [
  { x: -2.2, y: F + 0.9, w: 1.2, h: 1.5 },
  { x: -6.0, y: F + 0.9, w: 1.2, h: 1.5 },
];

export function AdditionScene({ selection, build }: { selection: Selection; build?: Construction }) {
  const two = selection.stories === "two";
  const color = hex(selection.color);
  const trim = hex(selection.trimColor);
  const profile = selection.design as Profile;
  const H = two ? 5.6 : 2.9;
  const rise = two ? 1.9 : 1.55;

  const frontOutline = useMemo<Outline>(() => ({ width: AW, height: H }), [H]);
  const sideOutline = useMemo<Outline>(() => ({ width: AD, height: H, peak: H + rise }), [H, rise]);
  const frontOpenings = useMemo<Opening[]>(
    () =>
      two
        ? [
            { x: 0, y: 0.85, w: 1.8, h: 1.45 },
            { x: -1, y: 3.65, w: 0.9, h: 1.25 },
            { x: 1, y: 3.65, w: 0.9, h: 1.25 },
          ]
        : [{ x: 0.1, y: 0.85, w: 1.8, h: 1.4 }],
    [two],
  );
  const sideOpenings = useMemo<Opening[]>(
    () =>
      two
        ? [
            { x: -1.5, y: 0.85, w: 1.2, h: 1.4 },
            { x: 1.5, y: 0.85, w: 1.2, h: 1.4 },
            { x: 0, y: 3.65, w: 1.2, h: 1.25 },
          ]
        : [{ x: 0, y: 0.85, w: 1.3, h: 1.4 }],
    [two],
  );

  const trimItems = useMemo<Box[]>(
    () => [
      { p: [AW + 0.015, F + H / 2, AZ1 + 0.015], s: [0.13, H, 0.13] },
      { p: [0.05, F + H / 2, AZ1 + 0.015], s: [0.1, H, 0.12] },
      { p: [AW + 0.015, F + H / 2, AZ0 - 0.015], s: [0.13, H, 0.13] },
      { p: [AW / 2, F + H - 0.11, AZ1 + 0.03], s: [AW, 0.22, 0.03] },
      { p: [AW / 2, F + 0.08, AZ1 + 0.03], s: [AW, 0.16, 0.03] },
      { p: [AW + 0.03, F + 0.08, (AZ0 + AZ1) / 2], s: [0.03, 0.16, AD] },
    ],
    [H],
  );

  const model = useMemo(() => ({
    width: AW, depth: AD, height: H, rise, front: frontOpenings, side: sideOpenings,
  }), [H, rise, frontOpenings, sideOpenings]);
  const center = (AZ0 + AZ1) / 2;
  const peak = F + H + rise;

  return (
    <group>
      <Ground />
      <Site build={build} />
      {build && (
        <group position={[AW / 2, 0.012, center]}>
          <Blueprint build={build} plan={model} />
          <group position={[0, F - 0.012, 0]}>
            <AdditionFrame build={build} model={model} />
          </group>
        </group>
      )}
      <BuildLayer build={build} interval={[77, 82]} height={HOUSE_W + 1} horizontal cut={false}>
        <ExistingHouse />
      </BuildLayer>
      <Rise build={build} interval={[18, 28]}>
        <Block size={[AW + 0.06, F, AD + 0.06]} position={[AW / 2, F / 2, center]} texture="concrete" tile={2} />
      </Rise>
      <group position={[AW / 2, F, AZ1]}>
        <Facade build={build} outline={frontOutline} openings={frontOpenings} profile={profile} color={color} trim={trim} />
      </group>
      <group position={[AW, F, center]} rotation={[0, Math.PI / 2, 0]}>
        <Facade build={build} outline={sideOutline} openings={sideOpenings} profile={profile} color={color} trim={trim} />
      </group>
      <BuildLayer build={build} interval={[80, 85]} height={F + H + 0.1}>
        <Boxes items={trimItems} color={trim} roughness={0.7} />
      </BuildLayer>
      <BuildLayer build={build} interval={[67, 75]} base={F + H - 0.4} height={peak + 0.4}>
        <group position={[AW / 2 - 0.15, 0, center]} rotation={[0, Math.PI / 2, 0]}>
          <GableRoof width={AD} depth={AW + 0.3} eave={F + H} peak={peak} gableOverhang={0.3} trim={trim} />
        </group>
      </BuildLayer>
      <BuildLayer build={build} interval={[79, 82]} height={peak}>
        <Lantern position={[0.53, 2.16, AZ1 + 0.03]} />
        <Lantern position={[AW - 0.53, 2.16, AZ1 + 0.03]} />
        <Block size={[0.08, H - 0.26, 0.09]} position={[AW - 0.16, F + H / 2 - 0.14, AZ1 + 0.11]} color={trim} />
        <Block size={[AW + 0.32, 0.1, 0.11]} position={[AW / 2 + 0.13, F + H - 0.24, AZ1 + 0.49]} color={trim} />
      </BuildLayer>
    </group>
  );
}

function Facade({ build, outline, openings, profile, color, trim }: {
  build?: Construction; outline: Outline; openings: Opening[]; profile: Profile; color: string; trim: string;
}) {
  const height = F + (outline.peak ?? outline.height) + 0.1;
  const sheathing = useMemo(() => outlineShape(outline, openings), [outline, openings]);
  const osb = useTexture("osb");
  const glow = useWindowLight(outline.peak ? 6 : 4);
  const second = useWindowLight(outline.peak ? 13 : 39);
  const third = useWindowLight(outline.peak ? 34 : 11);
  return (
    <>
      {build && (
        <BuildLayer build={build} interval={[64, 71]} height={height}>
          <ShapeMesh shape={sheathing} color="#ffdfba" map={osb} z={-0.004} side={THREE.DoubleSide} />
        </BuildLayer>
      )}
      <BuildLayer build={build} interval={[70, 76]} height={height}>
        {openings.map((opening, i) => (
          <WindowUnit key={`${opening.x}-${opening.y}`} opening={opening} glow={[glow, second, third][i]} split={opening.w > 1.4 ? "grid" : "double"} />
        ))}
      </BuildLayer>
      <BuildLayer build={build} interval={[74, 83]} height={height}>
        <Cladding outline={outline} openings={openings} profile={profile} color={color} seed={outline.peak ? 6 : 3} />
      </BuildLayer>
      <BuildLayer build={build} interval={[80, 85]} height={height}>
        <Casing openings={openings} color={trim} />
      </BuildLayer>
    </>
  );
}

function ExistingHouse() {
  const brick = useTexture("brick");
  const glow = useWindowLight(823);
  const gable = useMemo(() => outlineShape({ width: HOUSE_D, height: 0, peak: HOUSE_RISE }, []), []);
  const trim = "#ece8df";
  const frames = useMemo<Box[]>(() => {
    const items: Box[] = [];
    for (const o of HOUSE_WINDOWS) {
      items.push({ p: [o.x, o.y + o.h + 0.05, HOUSE_D / 2 + 0.03], s: [o.w + 0.2, 0.1, 0.06] });
      items.push({ p: [o.x - o.w / 2 - 0.05, o.y + o.h / 2, HOUSE_D / 2 + 0.03], s: [0.1, o.h, 0.06] });
      items.push({ p: [o.x + o.w / 2 + 0.05, o.y + o.h / 2, HOUSE_D / 2 + 0.03], s: [0.1, o.h, 0.06] });
      items.push({ p: [o.x, o.y - 0.04, HOUSE_D / 2 + 0.05], s: [o.w + 0.3, 0.07, 0.1] });
      items.push({ p: [o.x, o.y + o.h / 2, HOUSE_D / 2 + 0.02], s: [0.04, o.h, 0.03] });
    }
    return items;
  }, []);
  return (
    <group>
      <Porch />
      <Block size={[HOUSE_W, F + HOUSE_H, HOUSE_D]} position={[-HOUSE_W / 2, (F + HOUSE_H) / 2, 0]} texture="brick" roughness={0.95} />
      {[0, -HOUSE_W].map((x) => (
        <group key={x} position={[x, F + HOUSE_H, 0]} rotation={[0, x === 0 ? Math.PI / 2 : -Math.PI / 2, 0]}>
          <ShapeMesh shape={gable} color="#ffffff" map={brick} roughness={0.95} side={THREE.DoubleSide} />
        </group>
      ))}
      {HOUSE_WINDOWS.map((o) => (
        <group key={o.x} position={[o.x, o.y, HOUSE_D / 2 + 0.012]}>
          <Glass w={o.w} h={o.h} glow={glow} />
        </group>
      ))}
      <Boxes items={frames} color={trim} roughness={0.6} />
      {/* Keep the free gable overhang and terminate the other end at the new wall. */}
      <group position={[-HOUSE_W / 2 - 0.17, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
        <GableRoof width={HOUSE_D} depth={HOUSE_W - 0.34} eave={F + HOUSE_H} peak={F + HOUSE_H + HOUSE_RISE} trim={trim} />
      </group>
      <Block size={[0.75, 2.4, 0.75]} position={[-6.3, F + HOUSE_H + HOUSE_RISE, -1.4]} texture="brick" roughness={0.95} />
    </group>
  );
}
