JOJO customer-side counter preview
Source geometry: user-provided SketchUp OBJ tess 3333.obj (millimeter scale).
Original MTL and texture directory were not supplied. The interactive renderer
projects the approved counter photograph onto the visible geometry and uses
approximate neutral materials in occluded areas. This is a limited-angle preview,
not a complete textured room model. The opening uses three real camera shots (menu, detailed mango GLB, front bar);
the photo is a static loading/failure fallback only. Rotation is restricted to 5 degrees each way.
Four sequential gzip parts reconstruct a standard glTF binary; decompressed in
the browser. The source OBJ is not deployed. scripts/build-counter.py documents
the optimization recipe. Retain the photo fallback for WebGL or load failures.

Camera calibrated using 13 reference points; depth rejection prevents ghost
projection on hidden surfaces. Wall tube is restored as emissive geometry.

The detailed separate Mango GLB replaces the low-resolution SketchUp drink;
foreground focus uses a 3D environment blur pass during the opening.

Opening reframed as a close menu optical shot, then a medium drink shot, then
the original front-bar view. Camera positions retreat throughout the intro;
lens widening supplies most of the apparent pullback to avoid exposing large
untextured surfaces. Directional exploration preserves a small physical
parallax while panning the camera. Dark appliances and the menu have
material-specific occlusion fallbacks rather than generic pale silhouettes.
