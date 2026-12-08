import React from "react";
import { Composition, registerRoot } from "remotion";
import { DecoyShort, DECOY_FRAMES } from "./decoy/Decoy";
const Root: React.FC = () => React.createElement(Composition, { id: "DecoyShort", component: DecoyShort, durationInFrames: DECOY_FRAMES, fps: 30, width: 1080, height: 1920 });
registerRoot(Root);
