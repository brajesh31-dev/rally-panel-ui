# Warmup Range

Set a real local warmup interval in a 15:00–17:00 practice window. Two labeled native range inputs keep the handles in order, enforce 15–60 minute duration, and step in five-minute increments. The shared cobalt court lane and orange markers reflect the exact selected times.

- Native arrows, Home and End, pointer and touch edit each handle within its current legal range. The named inputs return exact minute-of-day values in `FormData`.
- `element.interval` returns `{start, end, duration}` in minutes. The **Set local block** event `rally-warmup-set` uses the same shape. Nothing is booked, sent, or persisted.
- Cancel restores the last locally set range or initial defaults. Reset restores the initial 15:20–15:50 range even after changing constraints, and clears the local set state. Reduced motion removes the lane marker transitions.

Original `warmup-track.webp` is included. Run `node verify.cjs --pack` for full browser, artwork and offline install checks. Registry publication is not implied.

## Original art brief
Landscape 1536×1024 original sports manga: a fast low-angle shot of a blue indoor running lane across a gym with two athletes warming up in the distant background, hard crosshatched ink-navy silhouettes, graphite shoe marks, angular cobalt stripes and a few coral-orange cones. Cool paper-white and crisp motion hatching. Keep action near the image centerline for the opening banner crop; no logos, words, recognizable IP or photoreal sheen.
