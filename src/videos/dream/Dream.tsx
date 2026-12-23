// DreamShort: 21.38s minimalist vertical poetic short ("Unfinished Dream").
// Post chain: InkPass -> Bloom (HDR lanterns & twin companion stars) -> ToneMapping -> GradeEffect (MSAA 4)
import React, { useMemo, useEffect } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, getInputProps, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { InkPass, noInkFallback } from "../bridge/ink";
import { GradeEffect } from "../bridge/grade";
import { TOTAL, SHOTS, layersAt } from "./story";
import { DREAM_GRADES, DreamMood } from "./moods";
import { DreamWorld } from "./world";
import { Captions } from "./Captions";

export const DREAM_FRAMES = TOTAL;

const makeBloom = () => {
  const b = new BloomEffect({
    blendFunction: BlendFunction.ADD,
    intensity: 0.72,
    luminanceThreshold: 0.88,
    luminanceSmoothing: 0.25,
    mipmapBlur: true,
    levels: 4,
    radius: 0.68,
  });
  const mip = b.mipmapBlurPass;
  const setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => setSize(Math.round((960 * w) / Math.max(h, 1)), 960);
  return b;
};

const Inner: React.FC<{ id: number }> = ({ id }) => {
  const f = useCurrentFrame();
  const { camera, scene } = useThree();
  const world = useMemo(() => new DreamWorld(), []);

  const fx = useMemo(
    () => ({
      ink: new InkPass(scene, camera as THREE.PerspectiveCamera),
      bloom: makeBloom(),
      tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
      grade: new GradeEffect(DREAM_GRADES.mist, 1.0),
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

  world.update(id, f, camera as THREE.PerspectiveCamera, scene);
  noInkFallback(world.root);

  const mood: DreamMood = SHOTS[id - 1].light;
  const tag = fx.grade as unknown as { _mood?: DreamMood };
  if (tag._mood !== mood) {
    fx.grade.set(DREAM_GRADES[mood]);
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
        camera={{ fov: 45, near: 0.2, far: 1000 }}
      >
        <Inner id={id} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

export const DreamShort: React.FC = () => {
  const f = useCurrentFrame();
  const silent = Boolean((getInputProps() as { silent?: boolean }).silent);
  // Soft peaceful fade in at start & gentle dim out over final 28 frames
  const startFade = f < 14 ? (1 - f / 14) * 0.45 : 0;
  const endFade = f > TOTAL - 28 ? Math.min(1, (f - (TOTAL - 28)) / 28) * 0.85 : 0;

  return (
    <AbsoluteFill style={{ background: "#090d1f" }}>
      {!silent && <Audio src={staticFile("dream/mix.wav")} />}
      {layersAt(f).map((l, i) => (
        <ShotView key={i ? "over" : "base"} id={l.id} alpha={l.alpha} />
      ))}
      <Captions frame={f} />
      {(startFade > 0 || endFade > 0) && (
        <AbsoluteFill style={{ background: "#070b1a", opacity: Math.max(startFade, endFade) }} />
      )}
    </AbsoluteFill>
  );
};
