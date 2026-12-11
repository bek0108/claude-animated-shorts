import React from "react";
import { Composition, registerRoot } from "remotion";
import { TowerShort, TOWER_FRAMES } from "./tower/Tower";
const Root: React.FC = () => React.createElement(Composition, { id: "TowerShort", component: TowerShort, durationInFrames: TOWER_FRAMES, fps: 30, width: 1080, height: 1920 });
registerRoot(Root);
