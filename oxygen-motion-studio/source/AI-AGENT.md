# Skill-guided script and storyboard agents

## Connections

Open **AI and narration connections** to select OmniRoute, FreeLLMAPI, or a custom OpenAI-compatible provider. Save its base URL (including `/v1`), model, and optional key. Use **Load models** after saving. FreeLLMAPI requires its API key before discovery. Settings persist in `/data/ai-settings.json`, written with owner-only permissions; API responses expose only whether keys are set. App data backups include saved credentials.

Umbrel defaults:

| Service | API base | Default |
|---|---|---|
| OmniRoute | `http://host.docker.internal:20128/v1` | `auto/best-coding-fast` |
| Kokoro | `http://host.docker.internal:8877/v1` | `am_onyx`, speed 1.0 |
| FreeLLMAPI preset | `http://host.docker.internal:3001/v1` | Select a model after saving a key |
| Custom | User-supplied HTTP(S) base URL | User-supplied model |

These names address the Docker host. For Windows local testing use the actual Umbrel LAN IP instead. Narration uses `/audio/speech`, voice discovery `/audio/voices`, model discovery `/models` and planning `/chat/completions`. A non-compatible provider needs a gateway adapter.

## Use

1. Select **A topic or article** or **An existing script**.
2. Paste source text and choose target runtime. Target runtime guides new scripts; supplied scripts retain all words and use estimated speaking time.
3. Click **Create script and editable storyboard**.
4. Topic mode runs a script writer. Script mode splits the supplied words into visual beats locally without model rewriting.
5. The storyboard director loads `skills/motion-pipeline/SKILL.md`, visual guidance, and the actual scene schema. It builds visuals in batches of four scenes and repairs invalid JSON or schema output up to three times.
6. Review the readable script and edit its storyboard JSON.
7. Render with Kokoro enabled. Measured audio duration controls final scene timing.

The agent does not execute generated code. It uses renderer primitives: boxes, circles, arrows, paths and text. Validation preserves scene count, narration, safe-area bounds and reveal timing. It does not prove that the visual metaphor is correct, prevent every overlap, or verify factual claims. Visual review is still required. Captions are approximate scene blocks, not forced word alignment.

## n8n API

- `GET /api/ai/settings`: masked provider and narration configuration and presets.
- `POST /api/ai/settings`: save `base_url`, `model`, optional `api_key`, `kokoro_base_url`, `kokoro_voice`, `kokoro_speed`, and optional `kokoro_api_key`. Blank keys retain the current key. Use `clear_api_key` or `clear_kokoro_api_key` to remove one.
- `GET /api/ai/models`: models from the saved provider.
- `GET /api/ai/voices`: voices from the saved Kokoro provider.
- `GET /api/skills`: inspect the exact pipeline skill.
- `POST /api/agent`: enqueue planning and receive an ID and `status_url`.
- `GET /api/agent/:id`: poll queued/running/done/failed; completed plans include `storyboard`, `script`, validation notes and stage trace.
- `POST /api/jobs`: submit the completed or edited `storyboard` for rendering.

```json
{"input_type":"topic","text":"How a battery lights a bulb","duration_seconds":45,"mode":"diagram","theme":"reference","narrate":true}
```

For script input, set `input_type` to `script` and supply text in `text` or `script`. Render submission is separate so it can be reviewed or automated by n8n. `/api/plan` remains as a synchronous compatibility endpoint returning only the storyboard; use the queued endpoint for long plans. App authentication covers all endpoints if API_TOKEN is set.
