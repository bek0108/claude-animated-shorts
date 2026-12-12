import React from "react";
import { Composition, registerRoot } from "remotion";
import { PisaShort, PISA_FRAMES } from "./pisa/Pisa";
const Root: React.FC = () => React.createElement(Composition, { id: "PisaShort", component: PisaShort, durationInFrames: PISA_FRAMES, fps: 30, width: 1080, height: 1920 });
registerRoot(Root);
