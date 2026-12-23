# Match Review

Enter a fictional team name, division, player count and practice slot. Native validation plus a trimmed, nonblank team rule prevent an incomplete review. The review is a captured payload; Edit brings you back with inputs intact. Confirm produces a proof displayed on this page, not an external booking. Cancel, Clear form, and Start over reset the inputs and captured proof.

Adapt the custom-element scaffold and import its module and stylesheet. The `phase` is `entry`, `review`, or `confirmed`; `payload` returns a fresh copy of `{team,division,players,slot}` or null. The bubbling `rally-match-review` event reports `{action,phase,payload}`. The report opens or folds back with the step transition, without motion for reduced-motion users. Nothing is sent or persisted.

The original 1440×480 `match-report-fold.webp` is included. Run `node verify.cjs --pack` for strict Chromium behavior, original artwork decoding, and a clean offline package install. Use `--behavior-only` for development, not release verification. Planned package: `@brajesh31-dev/rally-match-review`.
