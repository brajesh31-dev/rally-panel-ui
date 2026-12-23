# Team Roster

Edit a starting lineup without assigning one player to multiple positions. Picking a player already assigned to another role swaps the two players. Picking a reserve replaces the current starter. Native selects remain usable with the keyboard or touch.

Use `<rally-roster-lineup>` with the demo's role markup and import the module and `/style.css`. Each role has a unique key, a named hidden input, a player plate, and a select with the same available-player options. Initial choices must be unique. Draft changes update the plates immediately; **Apply lineup** commits to the form, **Cancel draft** restores confirmed values, and **Undo apply** restores the preceding committed lineup. Reset restores original starters. `lineup` returns a snapshot of the confirmed values. The `rally-lineup` event includes an `action` and confirmed `lineup` on apply, undo, or a changed reset.

Player plates move between actual roles; rapidly reversing captures the current rendered position, while reduced motion applies changes immediately. No lineup is submitted or saved by the demo. The planned npm package name is `@brajesh31-dev/rally-roster-lineup`.

Original `roster-lineup.webp` (1600×840) is bundled; see NOTICE. The default verifier checks the artwork and compares the offline installed package byte for byte. Pass `--browser` with Playwright installed or set `PLAYWRIGHT_MODULE` to include end-to-end behavior tests.
