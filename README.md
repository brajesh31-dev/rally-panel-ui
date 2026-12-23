# Rally Panel UI

**Version 0.1.0 — twenty controls.** An original sports-manga component collection, built around useful interaction rather than decorative repetition.

![Original Rally Panel volleyball illustration](court-toggle/center-court.webp)

**20 components · 20 original WebPs · Native interaction · No runtime dependencies**

## Contents

- [Design direction](#design-direction)
- [Release plan](#release-plan)
- [Component catalog](#component-catalog)
- [Local installation](#local-installation)
- [Design and verification](#design-and-verification)

## Design direction

Ink-black court lines, cool white, electric cobalt and a restrained coral-orange action cue. Original authored illustration, deliberate motion and responsive native controls. Each component has its own HTML, JavaScript, CSS, artwork, documentation and tested local package.

## Release plan

1. Establish a tested flagship interaction and original art.
2. Build distinct navigation, input, selection, feedback and utility controls.
3. Verify keyboard, touch, responsive layout and reduced motion.
4. Document the motion and component APIs; deploy the gallery through GitHub Actions.

**Status:** Twenty controls have original artwork and local browser verification. The gallery is prepared for GitHub Actions deployment; verify the hosted workflow and live gallery before declaring release. No npm registry publication is implied.

MIT covers the original source code. Dedicated generated asset provenance is documented in each component NOTICE.


## Component catalog

| Component | Actual control | Demo | Planned install name |
|---|---|---|---|
| Court Toggle | Native live-notification switch; ball follows actual reversible motion. | [Demo](./court-toggle/index.html) | `npm i @brajesh31-dev/rally-court-toggle` |
| Serve Select | Native serving-position radios; court marker reverses and respects disabled lane. | [Demo](./serve-select/index.html) | `npm i @brajesh31-dev/rally-serve-select` |
| Warmup Range | Two constrained range endpoints and real allowed practice interval; cancel/reset. | [Demo](./warmup-range/index.html) | `npm i @brajesh31-dev/rally-warmup-range` |
| Fastbreak Nav | Responsive navigation with real hash destinations, focus and reversible menu. | [Demo](./fastbreak-nav/index.html) | `npm i @brajesh31-dev/rally-fastbreak-nav` |
| Score Stepper | Bounded quantity input with reversible split-flap scoreboard. | [Demo](./score-stepper/index.html) | `npm i @brajesh31-dev/rally-score-stepper` |
| Team Roster | Assign unique starters; swap occupied positions and apply, cancel or undo. | [Demo](./roster-lineup/index.html) | `npm i @brajesh31-dev/rally-roster-lineup` |
| Kit Contrast | Check live jersey text contrast with accurate WCAG ratios, swap and reset. | [Demo](./kit-contrast/index.html) | `npm i @brajesh31-dev/rally-kit-contrast` |
| Fixture Filter | Find real sample fixtures by sport and team; change actual sorting and reset. | [Demo](./fixture-filter/index.html) | `npm i @brajesh31-dev/rally-fixture-filter` |
| Sideline Notice | Prioritize, dismiss and restore local notices in the correct order. | [Demo](./sideline-notice/index.html) | `npm i @brajesh31-dev/rally-sideline-notice` |
| Practice Slot | Choose open practice times with capacity and unavailable states. | [Demo](./practice-slot/index.html) | `npm i @brajesh31-dev/rally-practice-slot` |
| Budget Bench | Allocate a finite match-day budget with exact conservation, undo and reset. | [Demo](./budget-bench/index.html) | `npm i @brajesh31-dev/rally-budget-bench` |
| Replay Compare | Compare two illustrative shot states with reversible split and side swap. | [Demo](./replay-compare/index.html) | `npm i @brajesh31-dev/rally-replay-compare` |
| Match Calendar | Select a date with known blackout dates, month boundaries and real keyboard navigation. | [Demo](./match-calendar/index.html) | `npm i @brajesh31-dev/rally-match-calendar` |
| Final Whistle | Review a local saved lineup removal in an accessible confirmation dialog with undo. | [Demo](./final-whistle/index.html) | `npm i @brajesh31-dev/rally-final-whistle` |
| Playbook Tabs | Navigate distinct scouting panels with responsive accessible tabs and reversible motion. | [Demo](./playbook-tabs/index.html) | `npm i @brajesh31-dev/rally-playbook-tabs` |
| Drill Order | Reorder drills with mouse, touch and keyboard; cancel, undo and reset actual order. | [Demo](./drill-order/index.html) | `npm i @brajesh31-dev/rally-drill-order` |
| Film Intake | Select or drop local files with real validation, removal and undo. | [Demo](./film-intake/index.html) | `npm i @brajesh31-dev/rally-film-intake` |
| Timeout Clock | Local countdown with monotonic timing, pause/resume/reset and optional chime. | [Demo](./timeout-clock/index.html) | `npm i @brajesh31-dev/rally-timeout-clock` |
| Match Review | Validate and review a local registration while Back preserves fields. | [Demo](./match-review/index.html) | `npm i @brajesh31-dev/rally-match-review` |
| Export Ticket | Preview and download actual selected fixture data as CSV or JSON. | [Demo](./export-ticket/index.html) | `npm i @brajesh31-dev/rally-export-ticket` |

## Local installation

Install a locally packed archive before npm publishing. Run `npm pack ./court-toggle` and `npm install ./brajesh31-dev-rally-court-toggle-0.1.0.tgz`, or `npm pack` for the complete included kit. Package names shown in the gallery are planned, not registry-verified. When the umbrella is published, the intended registry command is `npm install @brajesh31-dev/rally-panel-ui`. Until then, local archives are the verified distribution path.

## Design and verification

[Design system](docs/design.md) · [Roadmap](docs/roadmap.md) · [Architecture](docs/architecture.md) · [Choreography](docs/choreography.md) · [Accessibility](docs/accessibility.md) · [Package integration](docs/npm.md) · [Testing](docs/testing.md) · [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md) · [Code of conduct](CODE_OF_CONDUCT.md)
