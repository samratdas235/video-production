import React from "react";
import { Composition } from "remotion";
import { BridgeShort, BRIDGE_FRAMES } from "./videos/bridge/Bridge";
import { SampleShort, SAMPLE_FRAMES } from "./videos/sample/Sample";
import { StationShort, STATION_FRAMES } from "./videos/station/Station";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="StationShort"
        component={StationShort}
        durationInFrames={STATION_FRAMES}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="BridgeShort"
        component={BridgeShort}
        durationInFrames={BRIDGE_FRAMES}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="SampleShort"
        component={SampleShort}
        durationInFrames={SAMPLE_FRAMES}
        fps={30}
        width={1080}
        height={1920}
      />
    </>
  );
};
