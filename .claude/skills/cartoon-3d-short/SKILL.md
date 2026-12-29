---
name: cartoon-3d-short
description: Make a 55-70 second vertical fully 2D cartoon story short with original bean-head characters, bold plum ink outlines, colourful hand-painted backgrounds, layered parallax, expressive 2D animation, gliding 2D cameras, voice narration, synthesized SFX and original music, rendered with Remotion. This replaces the former 2D-characters-in-3D-world approach: the entire world is now 2D.
---

# Fully 2D cartoon story short (Remotion)

Preserve the original bean-head character identity and story format, but make the entire visual world fully 2D. Characters, props, buildings, scenery, effects, shadows and camera movement must be authored as 2D artwork or 2D animation. Do not use 3D geometry, 3D environments, 3D lighting, 3D camera perspective or 3D-rendered assets.

## Creative identity

- Vertical story short: normally 55-70 seconds, 1080x1920 at 30 fps; final export 1440x2560.
- Style: polished 2D storybook cartoon, bold dark-plum outlines, flat colour with restrained cel shading, rich hand-painted backgrounds and expressive bean-head characters.
- Backgrounds are fully 2D illustrations separated into foreground, middle-ground and background layers. Create depth through overlap, scale, atmospheric colour and parallax, never 3D geometry.
- No captions, labels or decorative text in the video unless explicitly requested.
- Stories, characters, artwork, voices and music must be original. Never copy reference creators' scripts, characters, shots or finished videos.
- English by default; use another language when the user explicitly requests it.
- One steady, natural narration voice. Jokes must be based on researched facts.

## Character design and consistency

- Draw each character as reusable 2D artwork on a 600x1000 transparent design canvas; align the feet to a consistent baseline.
- Keep the established bean-head design: head height/width about 0.94, narrower chin, slightly pointed crown.
- Adults are about 3.5 head-heights tall; legs about 1.4 head-heights; slim stick limbs about 0.055 of head width; ink-dot hands.
- Use a dark-plum variable-width outline (#241726 range), slightly heavier on lower/shadow-facing contours.
- Keep simple expressive eyes, consistent spacing and no blush or glossy highlights unless specifically needed.
- Build reusable expressions: neutral, happy, worried, shocked, angry, confused, determined, embarrassed, tired and speaking.
- Keep clothing, head shape, body proportions, palette and facial placement consistent across every shot.
- Animate with 2D pose changes, limb rotation, blinks and clear anticipation/follow-through. Use squash-and-stretch sparingly. Feet should look planted during walking; avoid sliding.
- Use vector layers, Canvas2D drawings, sprite sheets or transparent PNG layers. Reuse assets rather than redrawing characters inconsistently.

## Backgrounds and props

- Create high-resolution 2D painted backgrounds at or above final output resolution.
- Separate scenes into foreground, middle-ground and background layers for 2D parallax.
- Keep perspective internally consistent within each illustration, without 3D models or volumetric camera movement.
- Simplify distant buildings, trees, crowds and props into readable shapes and silhouettes.
- Use painted or vector contact shadows beneath feet and objects, not real-time 3D shadows.
- Create atmosphere with painted gradients, layered haze and colour shifts, not 3D fog.
- Important props must be recognisable on a phone screen. Avoid ambiguous silhouettes, tiny details and accidental edge-cropped blobs.
- Signs and key story objects must retain readable shapes and colours in every shot.

## Story and script

Choose one surprising true story with a clear physical cause and effect, plus a simple everyday analogy that explains it. Put sourced facts and source URLs at the top of SCRIPT.md. Separate confirmed facts from interpretation.

Target about 3.7 words per second for a 55-70 second narration. Use this beat structure:
1. Hook: the absurd or surprising fact in one line.
2. Setting: year, place and why it matters.
3. Action: escalation across three or four increasingly consequential beats.
4. Snap: the moment the event changes or breaks.
5. Deadpan double line: “Luckily ... / Unluckily ...”.
6. Explanation: one key idea through an everyday analogy.
7. Consequence: what changed because of it.
8. Callback twist: return to the hook in an unexpected way.

Never narrate what the viewer can already see. Let action and visual jokes carry the moment.

## Production pipeline

1. **Research:** verify the story with reliable sources; record source links and factual notes at the top of SCRIPT.md.
2. **Script:** write a 55-70 second script using the beat structure above. Confirm the script before production.
3. **Voice:** record or generate voice.wav. Create words.json with word-level timings and hand-correct errors. Time all visual beats to words.json.
4. **Shot plan:** create story.ts with shot IDs, frame ranges, narration beats, character poses, prop actions, background layers, 2D camera transforms, transitions and effects. Visual reactions should land just before or on their corresponding spoken word.
5. **Artwork:** create reusable character, prop and painted background assets using SVG, Canvas2D, sprite sheets or transparent raster layers. Maintain a shared palette and naming scheme.
6. **Animation:** build scenes in Remotion using 2D transforms and frame-driven animation: position, rotation, scale, opacity, masks, path animation and sprite swaps. Use clear anticipation, action and settling poses. Do not use Three.js, React Three Fiber, WebGL 3D scenes or 3D asset pipelines.
7. **Camera and depth:** use 2D pans, push-ins, pull-backs, reframing and layered parallax. Hard-cut on major story jumps; use smooth 2D glides of roughly 18-40 frames for continuous movement. Avoid static holds of 4 or more frames: add a subtle push-in, character movement, environmental motion or an animated reaction. No handheld float.
8. **Effects and finish:** use 2D impact lines, shape bursts, brief screen shake, painted light accents and restrained colour grading. Do not use 3D outline or depth-of-field passes. Keep faces and key props crisp.
9. **Sound:** create original SFX and an original score. Align an event table to story.ts. Standard mix: music +3 dB, SFX -6 dB, voice unchanged. Duck music under narration. Export mix.wav at 48 kHz with exact timeline length, plus stems and cues.
10. **Look checks:** render stills/contact sheets from the opening, action, climax and ending. Inspect character consistency, line quality, silhouette clarity, background layering, colour contrast, timing and mobile readability.
11. **Final render:** render vertical H.264 at 1440x2560 using the Remotion project's supported scale settings. Mux the final mix explicitly as the audio track; verify that no silent placeholder track replaces it.
12. **QA and delivery:** check every frame for black/white frames, frozen spans, pops, cropping, inconsistent designs, unreadable props, audio clipping and loudness. Fix and re-render. Deliver the final MP4 and update project notes.

## Camera and animation guidelines

- Camera movement is 2D only: translate, scale and optionally rotate the full composition or layered planes.
- For parallax, foreground moves slightly more than middle-ground and background moves least. Keep layers aligned to avoid gaps.
- Use hard cuts for large time/place changes and eased moves for continuous camera movement.
- Keep motion readable and motivated; do not shake continuously.
- Impact shake should be brief, alternate direction and decay over about 7 frames.
- A held composition must still feel alive through a subtle push-in, blink, breathing loop, cloth movement or environmental animation.
- Use 2D motion blur only when it improves fast movement; never blur faces or key story props.
- Use close-ups for reactions, medium shots for interaction and wide shots to establish geography.

## Visual quality checklist

- Every element is visibly 2D: characters, backgrounds, props, effects and shadows.
- Character head shape, proportions, clothing, face placement and outline remain consistent between shots.
- Strong silhouette separation between characters and backgrounds.
- Backgrounds have layered depth without looking like 3D renders.
- Outlines are clean and consistent; avoid jagged edges, doubled contours and accidental intersections.
- Use flat colours and restrained cel shading; avoid plastic 3D materials, photoreal textures and 3D lighting.
- Avoid crushed blacks, muddy shadows and over-saturated highlights.
- Important props are fully visible and recognisable.
- Character movement has clear poses, planted feet and natural timing.
- No unintended frozen frames or static holds.
- Narration, SFX and music are tightly synced.
- No captions or labels unless requested.

## Common mistakes to avoid

- Never mix 2D characters with a 3D environment. The whole world must be 2D.
- Never use 3D camera perspective, 3D models, real-time 3D lighting, volumetric fog or 3D depth-of-field.
- Do not change a character's head shape, height, clothing or facial proportions between scenes.
- Avoid random camera movement that distracts from the story.
- Do not let foreground props become oversized cropped shapes.
- Do not make important signs or props too small to read.
- Do not use a static still for a long beat; add subtle purposeful movement.
- Do not add captions, labels or decorative text without permission.
- Do not copy private reference footage, scripts, characters or shots.

## Suggested project structure

```
src/videos/<story-name>/
  story.ts
  <StoryName>.tsx
  characters/
  backgrounds/
  props/
  effects/
  audio/
  SCRIPT.md
  notes.md
```

Keep the existing Remotion project conventions and composition registration, but use a dedicated 2D composition for each story. Save after every meaningful step. Once the script is approved, proceed through production without repeatedly asking for confirmation.
