import React from "react";
import { Composition, registerRoot } from "remotion";
import { WalkShort, WALK_FRAMES } from "./walk/Walk";
const Root: React.FC = () => React.createElement(Composition, { id: "WalkShort", component: WalkShort, durationInFrames: WALK_FRAMES, fps: 30, width: 1080, height: 1920 });
registerRoot(Root);
