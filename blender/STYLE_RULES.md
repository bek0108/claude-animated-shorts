# Video style rules (Blender pipeline) — follow for EVERY scene, never change

Set by the user on 2026-12-11. Change only if the user explicitly says so.

## Engine
- Build scenes in real 3D (Blender Python / bpy, Eevee renderer). Never draw flat 2D shapes.
- Output: 1080x1920 vertical, 30 fps.

## Camera
- 3/4 view, angled about 25° down from above. Never straight-on.
- Depth of field ON: focus on the main character, background slightly blurred.
- Slow camera movement in every shot (push-in or pan). Never fully static.

## Lighting
- Soft warm sun light from upper left + soft fill light. Soft shadows ON.
- Every character and prop casts a shadow on the ground.

## Characters
- Stickmen: white sphere head, thin dark cylinder arms and legs, small simple body.
- Characters fill only 30–40% of the frame height.
- Same character = same model, colors and clothes in every scene. Always 2 arms and 2 legs visible.
- Simple cartoon eyes (black ovals) and eyebrows for emotion.

## Environment
- Detailed sets: textured ground, buildings, fences, crates, poles, plants.
- Bright, clean, colorful colors (changed 2026-12-12 at the user's request: "more color, shiny and soft").
- Shiny: glossy plastic-toy finish on characters and props (satin on thin limbs); soft, wide-sun shadows.
- Applied centrally by `kit.stylize()` (saturation boost, gloss, clear coat) + AgX "Punchy" view.
- One clear focal object or action in the center of each shot.

## Text
- NO text in the render. Captions are added later in editing.

## Workflow
- Build and render ONE scene at a time. Show a still frame before animating.

## Setup notes (cloud container)
- `uv venv bl && uv pip install bpy` (Blender 5.3 as a Python module).
- Eevee needs EGL: `apt-get install -y libegl1 libegl-mesa0 libgl1-mesa-dri` (software GL works, just slower).
