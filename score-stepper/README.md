# Score Stepper

A bounded native quantity input with a split-flap court scoreboard. Buttons and arrows adjust one point. Enter or leaving the field commits a valid whole score. Invalid drafts keep the prior committed value, show an error and block normal form submission. Escape discards the draft.

Import score-stepper.js and load score-stepper.css. Place `<rally-score-stepper name="points" min="0" max="21" value="8"></rally-score-stepper>` inside a form. Bounds are non-negative whole numbers up to 999. FormData includes one exact score string under the supplied name. Reset restores the initial value. A programmatic .value write after connection must be a valid integer; it doesn't emit the bubbling rally-score-change event. User commits include value and source.

The split-flap animates only on committed changes and only on changed digits. Decrement reverses the direction. Reduced motion displays the new number without a flap. Disable states and numeric labels do not depend on color. The sample form is local.

## Original artwork

Original `gym-scoreboard.webp` is included. Run `npm test` for complete illustration and browser verification.

Art brief: wide 2.4:1 original independent sports-manga ink illustration looking up from the scorekeeper's table into a school gym rafters. An unlettered or entirely abstract manual split-flap scoreboard hangs against cool white steel roof beams; foreground hands pull a hinged plate lever from the lower-right. Deep ink navy halftone, bright cobalt court accents, a restrained coral-orange handle, high-contrast brush linework and visible paper grain. Action stays in the middle horizontal band for a narrow crop; no real team branding, type or recognizable figures. Distinct from a game-action panel: focus on mechanical score equipment and hands.

Package name: @brajesh31-dev/rally-score-stepper. No npm publication.
