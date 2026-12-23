JOJO customer-area 3D reconstruction
Source: user-provided tess 3333.obj (SketchUp millimetres).
Original tess 3333.mtl and its texture directory are still unavailable.
The new room bundle preserves source UVs, normals and foreground geometry;
exact coincident and degenerate triangles are removed, and distant/redundant
furniture and the old mango cup are excluded. See room.json for counts and
scripts/rebuild-counter.py for reproducibility.
Independent procedural UV-mapped replacement wall, wood, stone and floor
materials and PBR glass/metal/plastic are assigned at runtime. Original
material colors cannot be verified without the MTL and texture directory.
The reference photo is NOT projected onto the room. Only the existing screen
graphic is cropped; the obscured lower-left portion has a neutral menu note
instead of invented prices. Photo remains the loading/failure fallback.
A single scene renders the room and detailed mango GLB with shared depth,
environment, real fixtures, shadow map and local contact shading.
Camera travels from near the display to medium cup and then front of bar.
The branded readiness gate waits for all parts, model parsing, material
generation, warm rendering and shader compilation before starting the intro.
The splash displays only JOJO mascot logo and actual progress. Automatic fallback at 18s; Escape also dismisses the gate. Motion uses bounded frame intervals, adaptive render resolution, a full-resolution resting frame, and single-pass Fresnel glass rather than an extra room render. The same original UV-mapped geometry is retained.
No original OBJ is deployed. room.json lists the gzip parts in order.
