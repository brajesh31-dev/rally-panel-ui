# Court Toggle

A real live-notification preference in a native checkbox, styled as a center-court rally. The form includes `liveNotifications=on` only when checked. This standalone example does not send notifications.

Import the module and `/style.css`, and use the demo markup with `<rally-court-toggle>` and a native checkbox marked `data-court-input`. Read `checked` or call `setChecked(boolean)` to set the preference without dispatching a synthetic event. Native user changes keep their normal form events; form reset restores the authored default.

The ball uses one normalized path coordinate: toggling mid-flight reverses motion in place at the same speed, without starting a second animation, and the scoreboard follows the position. The setting itself is committed immediately. Reduced motion skips to the appropriate endpoint, including if the preference changes mid-flight.

The planned package name is `@brajesh31-dev/rally-court-toggle`. Original `center-court.webp` is included; run `node verify.cjs` for full artwork, browser, and offline package checks.
