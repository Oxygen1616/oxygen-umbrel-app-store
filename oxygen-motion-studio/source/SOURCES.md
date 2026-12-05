# Sources and scope

Version 0.2.0 additionally vendors and imports anything2explainer components. See ANYTHING2EXPLAINER.md for the pinned revision, license, attribution and exact integration scope. The description below refers to the original SVG engine.

This app is an independent implementation informed by:

- https://github.com/iart-ai/motion-skills — pack catalog (MIT).
- https://github.com/iart-ai/explainer-video-skills/blob/main/skills/explainer-video/SKILL.md
- https://github.com/iart-ai/explainer-video-skills/blob/main/skills/whiteboard-animation/SKILL.md
- https://github.com/iart-ai/explainer-video-skills/blob/main/skills/diagram-animation/SKILL.md
- https://github.com/iart-ai/kinetic-typography-skills/blob/main/skills/kinetic-typography/SKILL.md

The upstream catalog includes many more skills. They are not all implemented here. This app's first renderer supports ordered SVG strokes, boxes, circles, arrows, and text entrances, encoded by Playwright and FFmpeg. It does not claim to implement Remotion, Manim, WebGL, image generation, photographic hands, or the iart.ai hosted agent.

Upstream skill text is not bundled. The planner uses summarized principles in skills/planning.md; it does not install or execute all upstream packs. Future engines can extend the validated storyboard format.
