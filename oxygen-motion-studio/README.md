# Motion Studio for Umbrel

Version 0.3.1 adds **Create script and editable storyboard** and **AI and narration connections** in the browser. OmniRoute on port 20128 and Kokoro on port 8877 are preconfigured. Select FreeLLMAPI or Custom when needed. See `source/AI-AGENT.md` and import `source/n8n/Motion Studio - AI Agent to Narrated Video.json` for the full automation.

Install Motion Studio from the Oxygen app store after the container publication succeeds. The app runs on port 8010 behind Umbrel's app proxy. The image is published at `ghcr.io/oxygen1616/oxygen-motion-studio:0.2.0` by `.github/workflows/motion-studio.yml`.

Initial build: **linux/amd64 only**. ARM images are not published by this workflow.

1. Open Motion Studio from Umbrel.
2. Select Anything2Explainer / Remotion, Reference style, and 720p preview.
3. Load an example and click Render video. Leave narration unchecked until a provider is configured.
4. When the job is done, play or download the MP4.

Source, setup instructions and API docs are in `source/`. The example n8n workflow is `source/n8n/Motion Studio - Render Example.json`. Its internal base URL is `http://oxygen-motion-studio_server_1:8010`; n8n must share a Docker network with the service for that name to resolve. If it does not, use the app's accessible proxy/LAN URL and appropriate authentication.

The app does not ship provider credentials. Configure `MOTION_STUDIO_LLM_BASE_URL`, `MOTION_STUDIO_LLM_MODEL`, `MOTION_STUDIO_LLM_API_KEY`, and `MOTION_STUDIO_KOKORO_BASE_URL` as needed in the app environment. Kokoro expects the OpenAI-compatible `/v1/audio/speech` interface. Uploaded audio is also supported through `/api/assets`.

Persistent projects and videos live in this app's `data` directory. The background worker processes one job at a time with Remotion render concurrency set to two.

The anything2explainer source and fonts retain their upstream license and notices in `source/vendor/anything2explainer`. Its toolkit license requires prior author authorization for commercial use. See `source/ANYTHING2EXPLAINER.md` for precise scope: this is a storyboard-to-Remotion adapter, not the complete autonomous coding-agent pipeline.

The GHCR package must be public so Umbrel can pull it without registry credentials.
