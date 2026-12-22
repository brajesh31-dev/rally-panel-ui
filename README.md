# Rally Panel UI

**Version 0.1.0 — first five controls.** An original sports-manga component collection, built around useful interaction rather than decorative repetition.

## Design direction

Ink-black court lines, cool white, electric cobalt and a restrained coral-orange action cue. Original authored illustration, deliberate motion and responsive native controls. Each component will have its own HTML, JavaScript, CSS, artwork, documentation and tested local package.

## Release plan

1. Establish a tested flagship interaction and original art.
2. Build distinct navigation, input, selection, feedback and utility controls.
3. Verify keyboard, touch, responsive layout and reduced motion.
4. Document the motion and component APIs; deploy the gallery through GitHub Actions.

**Status:** Five controls have original artwork and local browser verification. The gallery is prepared for GitHub Actions deployment; verify the hosted workflow and live gallery before declaring release. No npm registry publication is implied.

MIT covers the original source code. Dedicated generated asset provenance is documented in each component NOTICE.


## Component catalog

| Component | Actual control | Demo | Planned install name |
|---|---|---|---|
| Court Toggle | Native live-notification switch; ball follows actual reversible motion. | [Demo](./court-toggle/index.html) | `npm i @brajesh31-dev/rally-court-toggle` |
| Serve Select | Native serving-position radios; court marker reverses and respects disabled lane. | [Demo](./serve-select/index.html) | `npm i @brajesh31-dev/rally-serve-select` |
| Warmup Range | Two constrained range endpoints and real allowed practice interval; cancel/reset. | [Demo](./warmup-range/index.html) | `npm i @brajesh31-dev/rally-warmup-range` |
| Fastbreak Nav | Responsive navigation with real hash destinations, focus and reversible menu. | [Demo](./fastbreak-nav/index.html) | `npm i @brajesh31-dev/rally-fastbreak-nav` |
| Score Stepper | Bounded quantity input with reversible split-flap scoreboard. | [Demo](./score-stepper/index.html) | `npm i @brajesh31-dev/rally-score-stepper` |

## Local installation

Install a locally packed archive before npm publishing. Run `npm pack ./court-toggle` and `npm install ./brajesh31-dev-rally-court-toggle-0.1.0.tgz`, or `npm pack` for the complete included kit. Package names shown in the gallery are planned, not registry-verified.

## Design and verification

[Design system](docs/design.md) · [Roadmap](docs/roadmap.md) · [Package integration](docs/npm.md) · [Testing](docs/testing.md)
