import React from "react";
import { Composition, registerRoot } from "remotion";
import { CelesteShort, CELESTE_FRAMES } from "./celeste/Celeste";
const Root: React.FC = () => React.createElement(Composition, { id: "CelesteShort", component: CelesteShort, durationInFrames: CELESTE_FRAMES, fps: 30, width: 1080, height: 1920 });
registerRoot(Root);
