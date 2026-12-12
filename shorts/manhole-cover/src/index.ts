import React from "react";
import { Composition, registerRoot } from "remotion";
import { HoleShort, HOLE_FRAMES } from "./hole/Hole";
const Root: React.FC = () => React.createElement(Composition, { id: "HoleShort", component: HoleShort, durationInFrames: HOLE_FRAMES, fps: 30, width: 1080, height: 1920 });
registerRoot(Root);
