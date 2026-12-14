import React from "react";
import { Composition, registerRoot } from "remotion";
import { OakShort, OAK_FRAMES } from "./oak/Oak";
const Root: React.FC = () => React.createElement(Composition, { id: "OakShort", component: OakShort, durationInFrames: OAK_FRAMES, fps: 30, width: 1080, height: 1920 });
registerRoot(Root);
