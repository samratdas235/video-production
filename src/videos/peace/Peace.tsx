// PeaceShort: 15.0s vertical poetic animated short ("Waiting for You to Breathe").
// Follows References/STYLE_BLUEPRINT.md & cartoon-short-kit post chain:
//   InkPass -> LensBlur (pre + main) -> Bloom (HDR lantern/fireflies/stars) -> ToneMapping (NEUTRAL) -> GradeEffect
import React, { useMemo, useEffect } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, getInputProps, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { InkPass, noInkFallback } from "../bridge/ink";
import { GradeEffect } from "../bridge/grade";
import { TOTAL, SHOTS, layersAt, dofAt, LightMood } from "./story";
import { PEACE_GRADES } from "./moods";
import { PeaceWorld } from "./world";
import { Captions } from "./Captions";

export const PEACE_FRAMES = TOTAL;

const makeBloom = () => {
  const b = new BloomEffect({
    blendFunction: BlendFunction.ADD,
    intensity: 0.62,
    luminanceThreshold: 0.92,
    luminanceSmoothing: 0.24,
    mipmapBlur: true,
    levels: 4,
    radius: 0.64,
  });
  const mip = b.mipmapBlurPass;
  const setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => setSize(Math.round((960 * w) / Math.max(h, 1)), 960);
  return b;
};

const fwd = new THREE.Vector3();
const fpt = new THREE.Vector3();

const Inner: React.FC<{ id: number }> = ({ id }) => {
  const f = useCurrentFrame();
  const { camera, scene } = useThree();
  const world = useMemo(() => new PeaceWorld(), []);
  const target = useMemo(() => new THREE.Vector3(), []);

  const fx = useMemo(
    () => ({
      ink: new InkPass(scene, camera as THREE.PerspectiveCamera),
      bloom: makeBloom(),
      tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
      grade: new GradeEffect(PEACE_GRADES.golden, 1.0),
    }),
    [camera, scene],
  );

  useEffect(() => () => fx.ink.dispose(), [fx]);

  const post = useMemo(
    () => (
      <EffectComposer multisampling={4}>
        <primitive object={fx.ink} dispose={null} />
        <primitive object={fx.bloom} dispose={null} />
        <primitive object={fx.tone} dispose={null} />
        <primitive object={fx.grade} dispose={null} />
      </EffectComposer>
    ),
    [fx],
  );

  const cam = camera as THREE.PerspectiveCamera;
  target.copy(world.update(id, f, cam, scene));
  noInkFallback(world.root);
  void dofAt;
  void fwd;
  void fpt;

  const mood: LightMood = SHOTS[id - 1].light;
  const tag = fx.grade as unknown as { _mood?: LightMood };
  if (tag._mood !== mood) {
    fx.grade.set(PEACE_GRADES[mood]);
    tag._mood = mood;
  }

  return (
    <>
      <primitive object={world.root} dispose={null} />
      {post}
    </>
  );
};

const ShotView: React.FC<{ id: number; alpha: number }> = ({ id, alpha }) => {
  const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill style={{ opacity: alpha }}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows
        gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
        camera={{ fov: 44, near: 0.2, far: 1200 }}
      >
        <Inner id={id} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

export const PeaceShort: React.FC = () => {
  const f = useCurrentFrame();
  const silent = Boolean((getInputProps() as { silent?: boolean }).silent);
  // Gentle tender fade-out into velvet midnight over the last 18 frames (0.6s)
  const endFade = f > TOTAL - 20 ? Math.min(1, (f - (TOTAL - 20)) / 20) * 0.65 : 0;

  return (
    <AbsoluteFill style={{ background: "#0d1329" }}>
      {!silent && <Audio src={staticFile("peace/mix.wav")} />}
      {layersAt(f).map((l, i) => (
        <ShotView key={i ? "over" : "base"} id={l.id} alpha={l.alpha} />
      ))}
      <Captions frame={f} />
      {endFade > 0 && <AbsoluteFill style={{ background: "#090e22", opacity: endFade }} />}
    </AbsoluteFill>
  );
};
