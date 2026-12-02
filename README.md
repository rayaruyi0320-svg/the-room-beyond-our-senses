# The Room Beyond Our Senses

![Dog Mode in the room](process/dog-mode.jpg)

**[Enter the interactive room](https://rayaruyi.com/room/index.html)** · [Raya's portfolio](https://rayaruyi.com)

A browser-based sensory ecology experiment made for Duke Proseminar II (December 2026). Visitors explore the same Gaussian-splat room as a human or through a research-informed **Dog Mode**. The work asks which traces of passage, contact, food, plants, and sound become meaningful from a different sensory position.

## Experience

- **Human Mode:** human-height viewpoint and original spatial audio mix; hold **C** to crouch.
- **Dog Mode:** lower viewpoint, a dichromatic color analogy, spatially anchored scent marks that reveal with proximity, and a distinct artistic sound mix.
- Move with **WASD**, drag to look, and click **Enable sound** for the positioned recordings.

Dog Mode is an artistic translation for human audiences, **not a validated simulation of canine subjective experience**. The color conversion uses a model of *human* deuteranopia as an analogy. The scent marks are authored categories, not sampled chemicals or measured diffusion. The Dog audio EQ, pitch, levels, and rolloff are authored perceptual cues, not measured canine hearing transfer functions. See [scent design](SCENT_DESIGN.md) and [audio design](AUDIO_DESIGN.md) for research and implementation details.

## Run locally

Node.js and npm are required:

```sh
npm run fetch-assets
npm ci
npm run dev
```

Open the local URL Vite prints. To build for static hosting, run `npm run build` and serve `dist/` over HTTP. Opening `index.html` via `file://` will not load the modules and media correctly. Configure Vite's base path if hosting under `/room/`.

`npm run fetch-assets` downloads the room and nine recordings from the live project site into `public/`; the large media files are kept on the project site instead of the GitHub source tree. Requires an internet connection when first setting up the source. `src/settings.js` defines view heights, color parameters, and scent anchors; `src/scents.js` draws the scent glyphs; `src/audio-sources.json` records the spatial positions and Dog mix; `src/audio.js` implements playback. [One-page overview](docs/overview.docx) describes the research question and process.

## Process and credits

Concept, research framing, calibration, and artistic decisions: Raya Ru. The room was generated in World Labs Marble, exported as SPZ, and rendered with Spark.js and Three.js. The browser application was developed with AI-assisted coding and iteratively tested and directed by Raya. The nine source recordings were downloaded from Freesound; per-recording creator, source URL, and license credits are pending and will be added here.
