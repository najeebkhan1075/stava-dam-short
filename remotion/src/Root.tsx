import React from "react";
import { Composition } from "remotion";
import { StavaShort, STAVA_FRAMES } from "./videos/stava/Bridge";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="StavaShort" component={StavaShort} durationInFrames={STAVA_FRAMES} fps={30} width={1080} height={1920} />
  </>
);
