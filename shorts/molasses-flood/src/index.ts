import React from "react";
import { Composition, registerRoot } from "remotion";
import { MolassesShort, MOLASSES_FRAMES } from "./molasses/Molasses";
const Root: React.FC = () => React.createElement(Composition, { id: "MolassesShort", component: MolassesShort, durationInFrames: MOLASSES_FRAMES, fps: 30, width: 1080, height: 1920 });
registerRoot(Root);
