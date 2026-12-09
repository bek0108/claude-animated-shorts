import React from "react";
import { Composition, registerRoot } from "remotion";
import { EiffelShort, EIFFEL_FRAMES } from "./eiffel/Eiffel";
const Root: React.FC = () => React.createElement(Composition, { id: "EiffelShort", component: EiffelShort, durationInFrames: EIFFEL_FRAMES, fps: 30, width: 1080, height: 1920 });
registerRoot(Root);
