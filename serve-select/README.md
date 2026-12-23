# Serve Select

A single-choice drill setup for a tennis baseline. **Ad side** moves the server marker to the left; **Deuce side** moves it to the right. Choose between them with native radio keys or touch. The closed ball-machine lane is a real disabled option, not a reservation that can be selected. This demo never books a court.

The native radio group is named `serve-mode`; `new FormData(form).get('serve-mode')` returns the current enabled choice. A real reset restores the default. The visual position is shown both by the moving marker and by accessible text; reduced-motion preference makes the change immediate.

Use the demo markup with the JS and CSS, or call `mountServeSelect(root)`. It finds the nested form, status and court inside `[data-serve-select]`, returns `{value,update,destroy}`, and announces changed user/reset choices in `rally-serve-change` events with `{action,value}`.

## Original artwork

Dedicated original `serve-court.webp` is included. Brief: a sharp overhead sports-manga tennis serve court with dynamic chalk marks and an orange ball, ink navy and crisp cool whites, cobalt court, vermilion-orange accent, no tan paper, wood, borrowed assets, text or branding. The interactive CSS court diagram is the actual state display, not substitute artwork.

Run `node verify.cjs --pack` for full browser, artwork and offline package verification. Planned npm name `@brajesh31-dev/rally-serve-select`; not staged or published.
