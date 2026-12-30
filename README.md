# C60 Studio

**[Launch C60 Studio](https://c60-studio.iwebsite.workers.dev/)** · [Gallery](https://c60-studio.iwebsite.workers.dev/editions) · [简体中文](README.zh-CN.md) · [Asset license](LICENSE-ASSETS.md) · [Design format](docs/design-format.md)

**A browser-based, 1:1 compact cassette design studio.** Create a digital collectible, customize every mechanical part, draw your own labels and export a real glTF model. No account, backend, dependency installation or tracking is required to use the editor.

![Original C60 master render](C60_Hero.png)

## Features

- **138 independent meshes**, 26 physically based material parameters, and 12 surface material presets.
- Accurate nominal dimensions: 100.4 × 63.8 × 12.1 mm, including reels, tape path, pressure pad, screws, molded ribs and separate A/B labels. Orbit, zoom, explode, select or isolate parts.
- **Six complete collectible designs**, each with original A/B artwork and independently editable part materials.
- Layer-based 2D label editor: text, rectangles, ellipses, local images, gradients, layer ordering and a physical cutout guide. The editable label document is embedded in the design JSON.
- Undo/redo, local drafts and a named design library; lighting, exposure, and backdrop controls. English and Simplified Chinese interface.
- Portable **.c60.json** design files and **GLB** exports: assembled geometry, node transforms and original UVs retained; new tangent attributes are generated when needed for anisotropic materials. All custom textures are embedded.
- Local-first: your imported images and drafts stay in your browser unless you export or share a file.

## Run locally

No build needed. Clone this repository, open the project directory, then run:

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [http://127.0.0.1:8000/](http://127.0.0.1:8000/). Open `editions.html` for the gallery. A local HTTP server is needed for ES modules and model assets; opening the HTML with file:// is not supported.

### Test and build

Node.js 20+ is sufficient for the core test suite; no npm install is needed.

```sh
npm test
npm run build
```

The static site is written to `dist/`. Deploy that directory to any static host. `wrangler.jsonc` is included as an optional Cloudflare Workers Static Assets configuration; run `npx wrangler deploy` only after checking the target account and Worker name. This build excludes source CAD files, tests, Git metadata, logs and references that are not needed at runtime.

### Model & art source

`C60_MASTER.glb` is the web master. `C60_MASTER.blend` contains the editable original assembly with packed label textures (local path metadata sanitized; the binary block structure and all other bytes verified; Blender reopen of the sanitized copy is not part of automated testing), and `generate_cassette.py` reconstructs the parametric model in Blender 4.5 LTS. In the project folder:

```sh
blender -b --python generate_cassette.py -- --skip-render
```

The SVG labels are editable design sources. To rebuild the six editions, install librsvg (`rsvg-convert` on PATH) and run `node editions/build-editions.mjs`. The optional environment variable `RSVG_CONVERT` can select another binary. Generated PNG labels and JSON designs are committed, so users do not need librsvg.

### Accuracy and limitations

This is a visual digital model, **not certified manufacturing CAD**. The nominal dimensions and principal openings are based on published engineering references; some internal details, tolerances and shell structure are inferred. See [dimensions.json](dimensions.json) and [references](docs/references.md). The source standard PDFs are not redistributed.

WebGL 2 is required. The desktop editor and reference renders have been exercised in a Chromium-based browser, with unit tests for design validation, GLB structure, geometry preservation and all six presets. Other browsers and mobile devices may differ in their support for advanced material effects; broader real-device testing is welcome. Draft storage is origin-specific, and browser data can be cleared; export your work as a backup. V0.1 is a first public preview.

## License

- **Code**: [MIT](LICENSE), copyright Lirt1218. The vendored Three.js retains its own MIT notice.
- **Original model and included artwork/preset assets**: [CC BY 4.0](LICENSE-ASSETS.md), attribution Lirt1218 / C60 Studio. User-imported content is not covered by this license.

Contributions and bug reports are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).
