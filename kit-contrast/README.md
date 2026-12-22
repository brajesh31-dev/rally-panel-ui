# Kit Contrast

Check the actual foreground ink against the fabric of a sports kit. The native color pickers set solid sRGB colors directly on the live jersey and its number. Swap reverses the real colors without changing the ratio; native reset restores the examples.

The ratio follows [WCAG relative luminance and contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html), with 4.5:1 for normal AA text and 3:1 for large AA text. Pass/fail uses the unrounded ratio; the displayed value is rounded to two decimals. These are contrast checks, not a complete accessibility certification, physical ink measurement, or approval for a print run.

Use the demo markup with the module and CSS. `FormData(form)` includes `ink` and `fabric`. The module exports `relativeLuminance(hex)`, `contrastRatio(ink, fabric)`, and `mountKitContrast(root)`. The mounted controller exposes the current value and can be updated or destroyed. The component emits `rally-contrast-change` on real changes with `{action,ink,fabric,ratio,aaNormal,aaLarge}`. Reduced motion makes the transfer immediate.

## Artwork and testing

The independent sports-manga header uses the original `kit-number-proof.webp`; a dedicated 1080×450 WebP (168,060 bytes) of a cool-white, cobalt and coral locker-room print desk. The interactive jersey shape is rendered separately in CSS.

Run `node verify.cjs --pack` to verify the WebP format, byte limit and exact decoded dimensions, plus browser behavior and a byte-identical offline install. The explicit `--source-only` diagnostic excludes the art and package checks. Set `PLAYWRIGHT_MODULE` or `CHROMIUM_DIR` if needed. The planned npm package `@brajesh31-dev/rally-kit-contrast` is not staged or published.
