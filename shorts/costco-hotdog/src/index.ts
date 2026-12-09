import React from "react";
import { Composition, registerRoot } from "remotion";
import { CostcoShort, COSTCO_FRAMES } from "./costco/Costco";
const Root: React.FC = () => React.createElement(Composition, { id: "CostcoShort", component: CostcoShort, durationInFrames: COSTCO_FRAMES, fps: 30, width: 1080, height: 1920 });
registerRoot(Root);
