# Fixture Filter

Filter a list of illustrated sample matches by sport and team/court words. Sort the actual DOM list by time ascending, descending, or home team A–Z. No external schedule is consulted.

- Native search and select controls retain normal keyboard/touch behavior and appear in `FormData`. Results and empty state are labeled. Reset restores all sports, an empty query and chronological order.
- The fixture cards share one dedicated original sprite containing three equal sport illustrations; each sport selects its own crop.
- Only cards moving to new positions animate. Sorting in the other direction moves them back, and reduced motion skips the animation. Source and focus remain unchanged.
- `element.visibleFixtures` lists visible fixture IDs in display order. `rally-fixtures` emits `{sport, query, order, visible, reason}` for actual control actions.

Serve `index.html` over HTTP. Run `node verify.cjs --pack` to verify the original `fixture-triptych.webp`, live interaction and a clean offline install. Use `--source-only` only to check behavior without artwork. Registry publication is not implied.
