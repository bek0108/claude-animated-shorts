import React from "react";
import { Composition, registerRoot } from "remotion";
import { LisaShort, LISA_FRAMES } from "./lisa/Lisa";
const Root: React.FC = () => React.createElement(Composition, { id: "LisaShort", component: LisaShort, durationInFrames: LISA_FRAMES, fps: 30, width: 1080, height: 1920 });
registerRoot(Root);
