# Oxygen Motion Studio — Anything2Explainer integration

**Version 0.3.1:** The app now includes a script writer and a storyboard director with the runtime pipeline skill. Configure OmniRoute, FreeLLMAPI, custom providers, and Kokoro from the browser. The Umbrel defaults connect to OmniRoute 20128 and Kokoro 8877. See **AI-AGENT.md** for the current interface, endpoint settings and n8n automation. That document supersedes the older environment-only planner instructions below.

Version 0.2.0 defaults to a separate Remotion worker using vendored anything2explainer components. The same browser editor, API queue and n8n contract support both renderers. Read **ANYTHING2EXPLAINER.md** for integration scope and the upstream noncommercial license. The sections below originally described the SVG renderer; Remotion additionally supports an optional dark theme, approximate captions and a progress bar.

A separate local app for generating black-and-white animated explainers with n8n. Three working templates: whiteboard path drawing, diagram reveals, and kinetic text. A browser editor submits the same storyboard JSON as the API.

## Run

Copy `.env.example` to `.env`, edit optional provider settings, then:

```powershell
npm ci
npx playwright install chromium
npm start
```

FFmpeg and FFprobe must be on PATH. Open http://localhost:8010. Alternatively:

On Windows, if browser installation is unavailable, set `CHROMIUM_EXECUTABLE` to an installed Chrome executable. It runs with a separate temporary profile. The app loads `.env` automatically.

```sh
docker compose up -d --build
```

Docker includes Chromium, FFmpeg and fonts. The first build needs internet. CPU rendering is sequential and can take longer than the video duration. Default output is 1280×720. Use 12 fps for quick previews and 24 fps for final renders.

## AI and audio

- `LLM_BASE_URL`, `LLM_MODEL`, `LLM_API_KEY`: optional OpenAI-compatible chat-completions provider. The topic planner reads `skills/planning.md` and returns validated storyboard JSON. The app never executes model-generated JavaScript or HTML.
- `KOKORO_BASE_URL`: optional OpenAI-compatible `/v1` base URL exposing `/audio/speech`. This is **not** the toolkit's `/api/v1/media/audio-tools/tts/kokoro` contract; use a compatible Kokoro server or supply audio from n8n.
- To use existing toolkit audio, n8n should generate/download it, POST its bytes as base64 to `/api/assets`, then assign the returned `audio_id` to its scene. With uploaded audio, set `narrate` to false; uploaded audio still takes precedence.
- Audio is probed before rendering. Scene duration becomes audio duration plus 0.3 seconds. Element timings scale proportionally, and the final visual completes at least 0.2 seconds before the cut.
- Silent jobs use the explicit scene durations. Captions, music mixing and images are not implemented in this initial build.

## n8n API

If `API_TOKEN` is configured, send `Authorization: Bearer <token>` on every `/api` request. Enter the same token in the web interface. Do not expose this service publicly without authentication.

| Request | Purpose |
|---|---|
| `GET /health` | Health check |
| `GET /api/presets` | Example storyboards for all three templates |
| `POST /api/plan` `{ "topic": "How a battery lights a bulb", "mode": "diagram" }` | AI storyboard, requires a configured LLM |
| `POST /api/assets` `{ "base64": "..." }` | Upload valid audio, returns `audio_id` |
| `POST /api/jobs` with storyboard JSON | Queue render, returns `id` and `status_url` |
| `GET /api/jobs/:id` | Poll `queued`, `running`, `done`, or `failed`; includes progress/error |
| `GET /api/jobs/:id/video` | Download completed MP4 |
| `GET /api/jobs` | Recent jobs |

Import `n8n/Motion Studio - Render Example.json`. Set the base URL and token in its Configuration node. It renders a silent built-in example, polls progress, fails clearly on render errors, and downloads the finished video as binary. Add your RSS/scriptwriting and Kokoro steps before submission for production automation. A job that was running at service restart is marked failed; resubmit its saved storyboard from the job response. Videos and storyboards are retained in the data directory until manually removed.

## Umbrel installation

An app definition is supplied in `deploy/umbrel` and in the workspace custom store at `oxygen-motion-studio`. Its image is a **local image**, not a published registry image. Build it on the Umbrel host (copy this directory there first, including `vendor/`):

```sh
docker build -t oxygen-motion-studio:0.2.0 .
```

Then install the app through your custom store after making its definition available there. Configure the provider environment in the app's compose definition. No app installation, registry publication, or remote deployment is performed by this source package.

## Upstream skills

See SOURCES.md. This initial implementation applies selected principles from the iart-ai packs. It does not install all 56 skills or reproduce the hosted iArt agent. Additional modes such as charts, isometric scenes, Manim and WebGL need explicit render adapters. The whiteboard uses a moving pen-tip dot, not a photographic hand. The renderer uses SVG frame capture plus FFmpeg rather than Remotion.
