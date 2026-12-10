import React from "react";
import { Composition, registerRoot } from "remotion";
import { TireShort, TIRE_FRAMES } from "./tire/Tire";
const Root: React.FC = () => React.createElement(Composition, { id: "TireShort", component: TireShort, durationInFrames: TIRE_FRAMES, fps: 30, width: 1080, height: 1920 });
registerRoot(Root);
