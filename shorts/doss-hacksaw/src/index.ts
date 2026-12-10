import React from "react";
import { Composition, registerRoot } from "remotion";
import { DossShort, DOSS_FRAMES } from "./doss/Doss";
const Root: React.FC = () => React.createElement(Composition, { id: "DossShort", component: DossShort, durationInFrames: DOSS_FRAMES, fps: 30, width: 1080, height: 1920 });
registerRoot(Root);
