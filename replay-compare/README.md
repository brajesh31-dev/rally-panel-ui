# Replay Compare

A real two-frame comparison, not video playback. A native range thumb reveals the left-hand image from 0–100% and the right-hand image fills the remainder. Both views come from aligned 800×600 tiles within the same original 1600×600 sprite. **Swap sides** swaps actual frames and captions without changing the divider; **Reset comparison** restores the 50/50 gather-left starting state.

The label and `aria-valuetext` name both comparisons and their visible percentages. Arrow/Home/End reach all slider values. Pointer/touch and keyboard controls act on the same range; there is no autoplay, delayed graphic, or motion with reduced motion. No recorded athlete, video, tracking, network service, or live coaching result is implied.

Use the demo markup and its CSS/JS over HTTP. `mountReplayCompare(root)` mounts a new root and returns a controller with `value`, `update()`, and `destroy()`. `FormData(form).get('reveal')` returns the real percentage string; `rally-replay-change` carries `{action,reveal,left,right}` for changed user state.

## Artwork and testing

The original `set-shot-sprite.webp` is 1600×600 and 437,344 bytes (verification cap: 850 KiB). Two equally sized tiles depict the same locked-off set-shot court: gather on the left, ball at chest; release on the right, arms extended and ball airborne. Both shots use the same camera, court geometry, and original anonymous player, with navy ink, cool white, cobalt, and coral-orange accents. This illustration was generated for Replay Compare with OpenAI ImageGen.

Run `node verify.cjs` for strict browser and artwork checks and `node verify.cjs --pack` for byte-identical offline package verification. `--source-only` explicitly skips pending artwork and archives, never the behavior tests. Planned npm name `@brajesh31-dev/rally-replay-compare`, not staged or published.
