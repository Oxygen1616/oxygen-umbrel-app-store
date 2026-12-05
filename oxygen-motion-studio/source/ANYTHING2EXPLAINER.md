# Anything2Explainer adapter — version 0.2.0

## What is integrated

The default `engine: "anything2explainer"` runs a separate Node worker using Remotion. `remotion/index.tsx` imports the upstream `SoftIn`, `Box`, `CText`, `Svg`, `LineArrow`, `Fonts`, `DotFieldBg`, and `SubtitleLine` components. Scene timing comes from the same measured audio used by the API queue. The original SVG renderer remains selectable with `engine: "svg"`.

This is a **storyboard-to-Remotion adapter**, not the complete upstream autonomous coding-agent pipeline. It renders the validated boxes, circles, arrows, SVG paths and text supplied in a storyboard. It does not automatically research sources, generate arbitrary React shots, dispatch coding agents, or run the upstream subjective QC process. The optional existing chat planner produces storyboard data using the app schema. Individual scene preview PNGs are saved before encoding for review; a human still needs to judge their visual quality.

## Options

```json
{
  "engine": "anything2explainer",
  "theme": "monochrome",
  "captions": false,
  "progress_bar": true,
  "narrate": true,
  "fps": 30
}
```

Add these fields to the existing storyboard JSON. The default `reference` theme follows the user's sample: near-black background, white headings and diagrams, charcoal panels and orange accents. See REFERENCE-STYLE.md. The `dark` theme uses upstream dot-field background styling; `monochrome` uses black marks on white. `narrate` requires the configured Kokoro endpoint, or upload audio and provide scene `audio_id` values instead.

Captions are off by default. When enabled they are short blocks spaced across each scene's duration: this is approximate timing, **not word-boundary or forced alignment**. Upstream's full TTS/timeline scripts are included in the vendor source for future alignment work but are not run by this adapter. Captions and the progress bar occupy reserved lower-screen space; the adapter compresses the storyboard content into the upper region.

## Source and license

- Upstream: https://github.com/Vincentwei1021/anything2explainer
- Vendored revision: `8a2bf43cf656ee26b6b5801325f568031524896c`
- Required Notice: Copyright (c) 2026 Vincent Wei (https://github.com/Vincentwei1021/anything2explainer)
- The complete upstream license is retained at `vendor/anything2explainer/LICENSE`.
- Upstream currently specifies PolyForm Noncommercial 1.0.0 and requires prior author authorization for commercial toolkit use. No author permission is bundled or implied by this integration.
- Bundled fonts have their own OFL notices in `vendor/anything2explainer/template/public/fonts`.
- Remotion's separate licensing terms also apply: https://www.remotion.dev/license

Upstream application files are unmodified. The adapter lives in this app's `remotion/` directory. Root Remotion packages use 4.0.548 instead of the template's 4.0.507 to pick up dependency updates. All Remotion packages in the app are kept at the same version.

## Deployment

Build the new image using the Dockerfile and `oxygen-motion-studio:0.2.0` tag. The vendor template and fonts are included; do not omit `vendor/` when copying the app to Umbrel. Docker uses its bundled Playwright Chromium; ARM hosts need a compatible base image/system Chromium and `REMOTION_BROWSER_EXECUTABLE`. The current supplied Dockerfile targets the Playwright image's supported architectures; ARM deployment has not been tested.

Set `RENDER_CONCURRENCY=2` initially. Start with a short job and measure memory and render time on the actual Umbrel host. The local API and render checks do not prove that the image is installed or running on Umbrel.
