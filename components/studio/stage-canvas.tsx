"use client";

import { CameraControls, CameraControlsImpl, Environment, Lightformer } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type MutableRefObject } from "react";
import * as THREE from "three";
import type { ServiceSlug } from "@/lib/content-types";
import type { Selection } from "@/lib/scenes";
import { between, type Construction } from "./construction";
import { filmCamera } from "./film-camera";
import { BuildEnvironment } from "./build-scene";
import { AdditionScene } from "./scene-addition";
import { DeckScene } from "./scene-deck";
import { FramingScene } from "./scene-framing";
import { OutdoorScene } from "./scene-outdoor";
import { RemodelScene } from "./scene-remodel";
import { SidingScene } from "./scene-siding";
import { glassGlow, glassPanes } from "./kit";
import { stageViews, type LightId, type StageApi } from "./views";

type Look = {
  sky: string;
  fov?: number;
  fog?: [number, number];
  interior?: boolean;
  azimuth: number;
  polar: [number, number];
  distance: [number, number];
};

const looks: Record<ServiceSlug, Look> = {
  siding: { sky: "#dce2e5", fog: [34, 80], azimuth: 1.35, polar: [0.25, 1.52], distance: [6, 30] },
  decking: { sky: "#dce2e5", fog: [30, 75], azimuth: 1.3, polar: [0.25, 1.5], distance: [3.5, 20] },
  "outdoor-structures": { sky: "#dce2e5", fog: [30, 75], azimuth: 1.3, polar: [0.3, 1.52], distance: [3, 20] },
  remodels: { sky: "#e8e4dc", fov: 52, interior: true, azimuth: 0.7, polar: [1.0, 1.72], distance: [1.2, 7.5] },
  additions: { sky: "#dce2e5", fog: [36, 85], azimuth: 1.35, polar: [0.25, 1.52], distance: [7, 32] },
  framing: { sky: "#dde2e4", fog: [30, 75], azimuth: 1.4, polar: [0.2, 1.5], distance: [3, 22] },
};

type Mood = {
  top: string;
  horizon: string;
  sun: [number, number, number];
  sunColor: string;
  sunPower: number;
  skyLight: string;
  groundLight: string;
  fill: number;
  env: number;
  exposure: number;
  glow: number;
  lamp: number;
};

/** Outdoor lighting for each time of day. */
const moods: Record<LightId, Mood> = {
  noon: {
    top: "#8db4d8", horizon: "#dce2e5", sun: [9, 13, 11], sunColor: "#fff6ea", sunPower: 2.4,
    skyLight: "#eaf0f4", groundLight: "#7a735f", fill: 0.95, env: 1, exposure: 1, glow: 0, lamp: 4,
  },
  golden: {
    top: "#6c93bd", horizon: "#f3cfa4", sun: [15, 5.2, 9], sunColor: "#ffbe7d", sunPower: 2.9,
    skyLight: "#f3dcc4", groundLight: "#7d6a55", fill: 0.62, env: 0.72, exposure: 1.02, glow: 0.3, lamp: 5,
  },
  dusk: {
    top: "#17233d", horizon: "#d98a63", sun: [16, 2.2, 6], sunColor: "#ff9a6b", sunPower: 0.85,
    skyLight: "#6f83ad", groundLight: "#3b3a44", fill: 0.5, env: 0.3, exposure: 0.95, glow: 1.5, lamp: 10,
  },
};

/** Indoors the sky is out of frame, so only the light through the windows and the lamp change. */
const indoorMoods: Record<LightId, Pick<Mood, "sunColor" | "sunPower" | "fill" | "exposure" | "lamp">> = {
  noon: { sunColor: "#ffffff", sunPower: 1.7, fill: 0.95, exposure: 0.92, lamp: 4 },
  golden: { sunColor: "#ffc98a", sunPower: 2, fill: 0.8, exposure: 0.92, lamp: 5 },
  dusk: { sunColor: "#8fa3c8", sunPower: 0.4, fill: 0.42, exposure: 0.9, lamp: 11 },
};

export default function StageCanvas({
  service,
  build,
  selection,
  viewId,
  light = "noon",
  sway = false,
  interactive = true,
  apiRef,
  onReady,
  onTouch,
}: {
  service: ServiceSlug;
  build?: Construction;
  selection: Selection;
  viewId: string;
  light?: LightId;
  /** Slow idle turn until the visitor takes the camera. */
  sway?: boolean;
  interactive?: boolean;
  apiRef?: MutableRefObject<StageApi | null>;
  onReady?: () => void;
  onTouch?: () => void;
}) {
  const look = looks[service];
  const first = stageViews[service][0];
  return (
    <Canvas
      shadows="percentage"
      dpr={[1, build ? 1.5 : 2]}
      frameloop="demand"
      camera={{ fov: look.fov ?? 34, near: 0.1, far: 220, position: first.position }}
      gl={{ antialias: true, toneMapping: THREE.NeutralToneMapping, toneMappingExposure: look.interior ? 0.92 : 1 }}
      onCreated={() => onReady?.()}
    >
      {look.interior ? <color attach="background" args={[look.sky]} /> : null}
      {look.fog ? <fog attach="fog" args={[look.sky, look.fog[0], look.fog[1]]} /> : null}
      <Atmosphere addition={service === "additions"} build={build} interior={look.interior} light={light} sky={look.sky} />
      <Environment resolution={128} frames={1}>
        <color attach="background" args={[look.interior ? "#efece6" : "#cdd8de"]} />
        <Lightformer form="rect" intensity={2.2} position={[0, 8, 4]} rotation={[-Math.PI / 2.4, 0, 0]} scale={[16, 6, 1]} />
        <Lightformer form="rect" intensity={0.8} position={[-10, 3, 2]} rotation={[0, Math.PI / 2, 0]} scale={[10, 3, 1]} />
        <Lightformer form="rect" intensity={0.6} color="#ffe9cf" position={[10, 2, -2]} rotation={[0, -Math.PI / 2, 0]} scale={[10, 3, 1]} />
      </Environment>
      <FitFov base={look.fov ?? 34} />
      {build && <BuildEnvironment build={build} />}
      <Scene service={service} selection={selection} build={build} />
      <Controls build={build} two={selection.stories === "two"} service={service} viewId={viewId} interactive={interactive} apiRef={apiRef} look={look} sway={sway} onTouch={onTouch} />
    </Canvas>
  );
}

/** On tall, narrow stages (a phone in full view) widen the lens so the whole model still fits. */
function FitFov({ base }: { base: number }) {
  const aspect = useThree((state) => state.size.width / Math.max(1, state.size.height));
  const get = useThree((state) => state.get);
  useEffect(() => {
    const { camera, invalidate } = get();
    if (!(camera instanceof THREE.PerspectiveCamera)) return;
    const half = Math.tan(THREE.MathUtils.degToRad(base / 2));
    const fov = aspect >= 1.3 ? base : THREE.MathUtils.radToDeg(2 * Math.atan((half * 1.3) / aspect));
    camera.fov = Math.min(72, fov);
    camera.updateProjectionMatrix();
    invalidate();
  }, [aspect, base, get]);
  return null;
}

const skyVertex = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const skyFragment = /* glsl */ `
  uniform float mountainSky;
  uniform vec2 filmLight;
  uniform vec3 top;
  uniform vec3 horizon;
  uniform vec3 sunDir;
  uniform vec3 sunColor;
  varying vec3 vDir;
  float hash(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * .1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }
  float noise2d(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
  }
  void main() {
    float h = clamp(vDir.y, 0.0, 1.0);
    vec3 color = mix(horizon, top, pow(h, 0.55));
    float s = max(dot(normalize(vDir), normalize(sunDir)), 0.0);
    color += sunColor * (pow(s, 220.0) * 0.9 + pow(s, 9.0) * 0.22);
    float twilight = filmLight.x;
    if (mountainSky > 0.5 && twilight > 0.0) {
      vec3 ray = normalize(vDir);
      float height = max(0., ray.y);
      vec2 uv = vec2(ray.x - ray.z * 0.32, height * 4.0) * 4.;
      float streak = noise2d(uv) * 0.55 + noise2d(uv*2.2) * 0.28 + noise2d(uv*5.) * 0.12 + noise2d(uv*12.) * 0.05;
      vec3 horizonLight = vec3(1.,0.33,0.115) * (1.0-0.6*twilight);
      vec3 night = mix(horizonLight, vec3(.033,.064,.126), smoothstep(0.0,0.27,height));
      night = mix(night, vec3(.008,.018,.05), smoothstep(.2,.62,height));
      float cloud = smoothstep(0.47,0.74,streak) * smoothstep(.03,.19,height);
      night = mix(night, mix(vec3(.70,.225,.11),vec3(.10,.085,.14),smoothstep(.1,.3,height)), cloud * .72);
      color = mix(color,night,smoothstep(0.,0.84,twilight));
    }
    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
  }
`;

const ease = (t: number) => t * t * (3 - 2 * t);

/**
 * Sky, sun and fill light for the chosen time of day. A change glides over about a second;
 * the canvas only renders on demand, so each frame of the glide asks for the next one.
 */
function Atmosphere({ addition, build, interior, light, sky }: { addition: boolean; build?: Construction; interior?: boolean; light: LightId; sky: string }) {
  const get = useThree((state) => state.get);
  const invalidate = useThree((state) => state.invalidate);
  const sun = useRef<THREE.DirectionalLight>(null);
  const hemi = useRef<THREE.HemisphereLight>(null);
  const lamp = useRef<THREE.PointLight>(null);
  const uniforms = useMemo(
    () => ({
      mountainSky: { value: addition ? 1 : 0 },
      filmLight: { value: new THREE.Vector2() },
      top: { value: new THREE.Color(moods.noon.top) },
      horizon: { value: new THREE.Color(moods.noon.horizon) },
      sunDir: { value: new THREE.Vector3(...moods.noon.sun) },
      sunColor: { value: new THREE.Color(moods.noon.sunColor) },
    }),
    [addition],
  );
  const glide = useRef<{ t: number; from: ReturnType<typeof read> | null }>({ t: 1, from: null });
  const first = useRef(true);

  function read() {
    const { gl, scene } = get();
    return {
      top: uniforms.top.value.clone(),
      horizon: uniforms.horizon.value.clone(),
      sunPos: sun.current ? sun.current.position.clone() : new THREE.Vector3(),
      sunColor: sun.current ? sun.current.color.clone() : new THREE.Color(),
      sunPower: sun.current?.intensity ?? 0,
      skyLight: hemi.current ? hemi.current.color.clone() : new THREE.Color(),
      groundLight: hemi.current ? hemi.current.groundColor.clone() : new THREE.Color(),
      fill: hemi.current?.intensity ?? 0,
      env: scene.environmentIntensity,
      exposure: gl.toneMappingExposure,
      glow: glassGlow.value,
      lamp: lamp.current?.intensity ?? 0,
    };
  }

  function apply(from: ReturnType<typeof read>, k: number) {
    const { gl, scene } = get();
    const mood = moods[light];
    const indoor = indoorMoods[light];
    const mix = (a: number, b: number) => a + (b - a) * k;
    if (sun.current) {
      sun.current.color.copy(from.sunColor).lerp(new THREE.Color(interior ? indoor.sunColor : mood.sunColor), k);
      sun.current.intensity = mix(from.sunPower, interior ? indoor.sunPower : mood.sunPower);
      if (!interior) sun.current.position.copy(from.sunPos).lerp(new THREE.Vector3(...mood.sun), k);
    }
    if (hemi.current) hemi.current.intensity = mix(from.fill, interior ? indoor.fill : mood.fill);
    if (lamp.current) lamp.current.intensity = mix(from.lamp, indoor.lamp);
    gl.toneMappingExposure = mix(from.exposure, interior ? indoor.exposure : mood.exposure);
    if (interior) return;
    if (hemi.current) {
      hemi.current.color.copy(from.skyLight).lerp(new THREE.Color(mood.skyLight), k);
      hemi.current.groundColor.copy(from.groundLight).lerp(new THREE.Color(mood.groundLight), k);
    }
    uniforms.top.value.copy(from.top).lerp(new THREE.Color(mood.top), k);
    uniforms.horizon.value.copy(from.horizon).lerp(new THREE.Color(mood.horizon), k);
    if (sun.current) {
      uniforms.sunDir.value.copy(sun.current.position);
      uniforms.sunColor.value.copy(sun.current.color).multiplyScalar(Math.min(1, sun.current.intensity / 2.4));
    }
    if (scene.background instanceof THREE.Color) scene.background.copy(uniforms.horizon.value);
    if (scene.fog) scene.fog.color.copy(uniforms.horizon.value);
    scene.environmentIntensity = mix(from.env, mood.env);
    glassGlow.value = mix(from.glow, mood.glow);
    uniforms.filmLight.value.setX(glassGlow.value / moods.dusk.glow);
    for (const pane of glassPanes) pane.emissiveIntensity = glassGlow.value;
  }

  useEffect(() => {
    if (first.current) {
      first.current = false;
      apply(read(), 1);
    } else {
      glide.current = { t: 0, from: read() };
    }
    invalidate();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs when the time of day changes
  }, [light]);

  // A re-render (resizing, full view) can hand the lights their starting props again, so once a
  // glide has finished, every render puts the settled mood back.
  useEffect(() => {
    if (glide.current.t < 1) return;
    apply(read(), 1);
    invalidate();
  });

  useEffect(
    () => () => {
      glassGlow.value = 0;
    },
    [],
  );

  const horizonSun = useMemo(() => new THREE.Vector3(...moods[light].sun), [light]);
  const building = useRef(false);
  const timberSun = useMemo(() => new THREE.Color("#ffead0"), []);
  const finishSun = useMemo(() => new THREE.Color(moods[light].sunColor), [light]);
  useFrame(({ scene }, delta) => {
    if (build && build.progress < 100 && sun.current && hemi.current) {
      const k = between(build.progress, 78, 96);
      const lights = between(build.progress, 82, 93);
      const mood = moods[light];
      sun.current.position.set(10, 8, -4).lerp(horizonSun, k);
      sun.current.color.copy(timberSun).lerp(finishSun, k);
      uniforms.filmLight.value.setX(lights * mood.glow / moods.dusk.glow);
      glassGlow.value = lights * mood.glow;
      for (const pane of glassPanes) pane.emissiveIntensity = glassGlow.value;
      sun.current.intensity = THREE.MathUtils.lerp(3.1, mood.sunPower, k);
      hemi.current.intensity = THREE.MathUtils.lerp(0.64, mood.fill, k);
      scene.environmentIntensity = THREE.MathUtils.lerp(0.48, mood.env, k);
      building.current = true;
      return;
    }
    if (building.current) {
      building.current = false;
      apply(read(), 1);
    }
    const state = glide.current;
    if (!state.from || state.t >= 1) return;
    state.t = Math.min(1, state.t + delta / 1.1);
    apply(state.from, ease(state.t));
    if (state.t < 1) invalidate();
  });

  if (interior) {
    return (
      <>
        <hemisphereLight ref={hemi} args={["#ffffff", "#b8a58a", 0.95]} />
        <directionalLight
          ref={sun}
          position={[-7, 8, 6]}
          intensity={1.7}
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-bias={-0.0004}
          shadow-normalBias={0.02}
          shadow-camera-left={-9}
          shadow-camera-right={9}
          shadow-camera-top={9}
          shadow-camera-bottom={-9}
          shadow-camera-near={1}
          shadow-camera-far={30}
        />
        <pointLight ref={lamp} position={[-0.6, 2.4, -4.4]} intensity={4} distance={6} color="#ffe2bd" />
      </>
    );
  }
  return (
    <>
      <mesh scale={190} frustumCulled={false}>
        <sphereGeometry args={[1, 32, 16]} />
        <shaderMaterial uniforms={uniforms} vertexShader={skyVertex} fragmentShader={skyFragment} side={THREE.BackSide} depthWrite={false} fog={false} />
      </mesh>
      <color attach="background" args={[sky]} />
      <hemisphereLight ref={hemi} args={["#eaf0f4", "#7a735f", 0.95]} />
      <directionalLight
        ref={sun}
        position={[9, 13, 11]}
        intensity={2.4}
        color="#fff6ea"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-radius={3}
        shadow-bias={-0.0004}
        shadow-normalBias={0.025}
        shadow-camera-left={-15}
        shadow-camera-right={15}
        shadow-camera-top={15}
        shadow-camera-bottom={-15}
        shadow-camera-near={1}
        shadow-camera-far={70}
      />
    </>
  );
}

function Scene({ service, selection, build }: { service: ServiceSlug; selection: Selection; build?: Construction }) {
  if (service === "additions") return <AdditionScene selection={selection} build={build} />;
  if (service === "siding") return <SidingScene selection={selection} />;
  if (service === "decking") return <DeckScene selection={selection} />;
  if (service === "outdoor-structures") return <OutdoorScene selection={selection} />;
  if (service === "remodels") return <RemodelScene selection={selection} />;
  return <FramingScene selection={selection} />;
}

function Controls({
  build,
  two,
  service,
  viewId,
  interactive,
  apiRef,
  look,
  sway,
  onTouch,
}: {
  build?: Construction;
  two: boolean;
  service: ServiceSlug;
  viewId: string;
  interactive: boolean;
  apiRef?: MutableRefObject<StageApi | null>;
  look: Look;
  sway: boolean;
  onTouch?: () => void;
}) {
  const ref = useRef<CameraControlsImpl>(null);
  const invalidate = useThree((state) => state.invalidate);
  const get = useThree((state) => state.get);
  const placed = useRef(false);
  const swing = useRef<{ base: number; start: number } | null>(null);
  const touch = useRef(onTouch);
  useEffect(() => {
    touch.current = onTouch;
  });

  // The first time someone grabs the camera, the idle turn stops for good.
  useEffect(() => {
    const controls = ref.current;
    if (!controls) return;
    const stop = () => touch.current?.();
    controls.addEventListener("controlstart", stop);
    return () => controls.removeEventListener("controlstart", stop);
  }, []);

  // setLookAt itself invalidates the demand loop, even for an identical pose.
  const lastPose = useRef({ progress: -1, aspect: 0, two: false });
  // Run before drei updates the controls. At 100% the studio takes the same pose.
  useFrame(({ size }) => {
    const controls = ref.current;
    if (!build || !controls || build.progress >= 100) {
      lastPose.current.progress = -1;
      return;
    }
    const p = build.progress;
    const aspect = size.width / size.height;
    const previous = lastPose.current;
    if (previous.progress === p && previous.aspect === aspect && previous.two === two) return;
    lastPose.current = { progress: p, aspect, two };
    void controls.setLookAt(...filmCamera(p, aspect, two, stageViews[service][0]), false);
  }, -2);

  // Idle turn: a slow swing a few degrees either side of where the camera settled.
  useEffect(() => {
    if (!sway) {
      swing.current = null;
      return;
    }
    const timer = window.setTimeout(() => {
      const controls = ref.current;
      if (!controls) return;
      swing.current = { base: controls.azimuthAngle, start: performance.now() };
      invalidate();
    }, 1900);
    return () => window.clearTimeout(timer);
  }, [sway, invalidate]);

  useFrame(() => {
    const controls = ref.current;
    const state = swing.current;
    if (!controls || !state) return;
    const t = (performance.now() - state.start) / 1000;
    void controls.rotateAzimuthTo(state.base + Math.sin(t * 0.32) * 0.2, false);
    invalidate();
  });

  useEffect(() => {
    const controls = ref.current;
    if (!controls) return;
    controls.mouseButtons.wheel = CameraControlsImpl.ACTION.NONE;
    controls.mouseButtons.right = CameraControlsImpl.ACTION.NONE;
    controls.mouseButtons.middle = CameraControlsImpl.ACTION.NONE;
    controls.touches.two = CameraControlsImpl.ACTION.TOUCH_DOLLY;
    controls.touches.three = CameraControlsImpl.ACTION.NONE;
  }, []);

  useEffect(() => {
    const controls = ref.current;
    if (!controls) return;
    const view = stageViews[service].find((item) => item.id === viewId) ?? stageViews[service][0];
    const center = stageViews[service][0].target;
    const azimuthCenter = Math.atan2(stageViews[service][0].position[0] - center[0], stageViews[service][0].position[2] - center[2]);
    controls.minAzimuthAngle = azimuthCenter - look.azimuth;
    controls.maxAzimuthAngle = azimuthCenter + look.azimuth;
    controls.minPolarAngle = build && !interactive ? 0 : look.polar[0];
    controls.maxPolarAngle = build && !interactive ? Math.PI : look.polar[1];
    controls.minDistance = build && !interactive ? 0.2 : look.distance[0];
    controls.maxDistance = look.distance[1];
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (build && !interactive) {
      placed.current = true;
      invalidate();
      return;
    }
    if (!placed.current && !look.interior && !calm) {
      // Opening move: start higher and farther out, then settle into the first view.
      const [px, py, pz] = view.position;
      const [tx, ty, tz] = view.target;
      void controls.setLookAt(tx + (px - tx) * 1.5, py + 3.2, tz + (pz - tz) * 1.5, tx, ty, tz, false);
      controls.smoothTime = 0.9;
      void controls.setLookAt(px, py, pz, tx, ty, tz, true);
      window.setTimeout(() => {
        if (ref.current) ref.current.smoothTime = 0.35;
      }, 2000);
    } else {
      void controls.setLookAt(...view.position, ...view.target, placed.current && !calm);
    }
    placed.current = true;
    invalidate();
  }, [service, viewId, look, invalidate, build, interactive]);

  useEffect(() => {
    if (!apiRef) return;
    apiRef.current = {
      zoom: (amount: number) => {
        void ref.current?.dolly(amount, true);
        invalidate();
      },
      reset: () => {
        const view = stageViews[service].find((item) => item.id === viewId) ?? stageViews[service][0];
        void ref.current?.setLookAt(...view.position, ...view.target, true);
        invalidate();
      },
      snapshot: () => {
        const { gl, scene, camera } = get();
        try {
          gl.render(scene, camera);
          return gl.domElement.toDataURL("image/jpeg", 0.92);
        } catch {
          return null;
        }
      },
    };
    return () => {
      apiRef.current = null;
    };
  }, [apiRef, service, viewId, invalidate, get]);

  return (
    <CameraControls
      ref={ref}
      makeDefault
      enabled={interactive}
      truckSpeed={0}
      smoothTime={0.35}
      draggingSmoothTime={0.12}
      azimuthRotateSpeed={0.6}
      polarRotateSpeed={0.5}
    />
  );
}
