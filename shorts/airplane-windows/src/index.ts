import React from "react";
import { Composition, registerRoot } from "remotion";
import { PlaneShort, PLANE_FRAMES } from "./plane/Plane";
const Root: React.FC = () => React.createElement(Composition, { id: "PlaneShort", component: PlaneShort, durationInFrames: PLANE_FRAMES, fps: 30, width: 1080, height: 1920 });
registerRoot(Root);
