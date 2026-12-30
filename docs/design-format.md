# C60 design format, v1

A UTF-8 JSON file with schema "lirt1218.c60-design", version 1, and model identifier "C60_MASTER/capsule-label-2026-12-30". The name is a display name, not a file path.

- **materials**: object keyed by stable primitive ID from the base GLB node names. Every individual part has all 26 defined material fields. Color strings are six-digit sRGB hex, scalar factors range 0–1 unless the field defines another range. Optical thickness and attenuation distance are in millimeters, iridescence thickness in nanometers, anisotropy angles in degrees. Zero attenuation distance means infinite.
- **artwork**: A and B may be null (factory artwork) or objects with a filename, embedded PNG/JPEG data URL and optional version-1 **editor** document. The editor stores the underlying image/background and editable layers (text, rectangle, ellipse, image); the flattened artwork is what viewers use. Embedded images are validated and decoded locally.
- Source GLB geometry, pivot hierarchy and base UVs are fixed; the exported GLB deduplicates equivalent materials, embeds replacement textures and appends deterministic tangent data for parts using anisotropy if required. A design file is intentionally not a GLB replacement; it is the source needed to edit or regenerate compatible cassettes.

See studio-core.mjs (catalog, newDesign, validateDesign, makeGLB) and label-document.mjs. Existing v1 designs without an editor document remain compatible. Run node --test tests/core.test.mjs to exercise validation and assembly geometry invariants.
