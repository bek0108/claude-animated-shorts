import React from "react";
import { Composition, registerRoot } from "remotion";
import { BearShort, BEAR_FRAMES } from "./bear/Bear";
const Root: React.FC = () => React.createElement(Composition, { id: "BearShort", component: BearShort, durationInFrames: BEAR_FRAMES, fps: 30, width: 1080, height: 1920 });
registerRoot(Root);
