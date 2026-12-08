import React from "react";
import { Composition, registerRoot } from "remotion";
import { ColaShort, COLA_FRAMES } from "./cola/Cola";
const Root: React.FC = () => React.createElement(Composition, { id: "ColaShort", component: ColaShort, durationInFrames: COLA_FRAMES, fps: 30, width: 1080, height: 1920 });
registerRoot(Root);
