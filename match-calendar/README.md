# Match Calendar

Select one date in a local April–June 2027 sports calendar. Visible unavailable dates are focusable for inspection, but cannot be selected. Sundays and fixture blackouts on 12 April, 1 May, 17 May and 14 June are blocked in this demo.

- Previous/next bounds stop at April and June. Arrows navigate by day/week, Home/End go to the week boundary, Page Up/Down change month and clamp a long day into a shorter month. Space or Enter selects an available date. Dates and ISO values use UTC civil day boundaries, not a live timezone or schedule.
- `element.value` and `FormData(form).get('matchDate')` return the exact selected `YYYY-MM-DD` (or empty). User selection emits `rally-match-date` with `{date}`. Reset clears selection and restores April.
- Month changes move the actual date grid in the navigation direction. Reduced motion skips the page turn. No network or booking is involved.

Serve the folder over HTTP. `node verify.cjs --pack` checks the original `calendar-sideline.webp`, browser behavior, and a clean offline install. `--source-only` skips art and package verification. Registry publication is not implied.
