import React from "react";
import { Composition, registerRoot } from "remotion";
import { RailShort, RAIL_FRAMES } from "./rail/Rail";
const Root: React.FC = () => React.createElement(Composition, { id: "RailShort", component: RailShort, durationInFrames: RAIL_FRAMES, fps: 30, width: 1080, height: 1920 });
registerRoot(Root);
