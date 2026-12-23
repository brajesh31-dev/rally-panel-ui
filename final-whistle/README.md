# Final Whistle

A native confirmation dialog for removing a selected local practice lineup. Review names the exact lineup and clearly explains the consequence. Keep lineup or Escape closes the modal and returns focus without deleting anything. Explicit confirmation removes only that option and chooses the nearest remaining lineup. Undo restores the original option in its exact original slot and makes it selected again. No match is canceled, no notification is sent, and nothing is persisted.

Use the custom-element scaffold and load the module and stylesheet. Supply uniquely valued select options and a labelled native dialog. `fixtureIds` exposes the ordered option IDs; `selected` is the selected ID or null. Each removal and undo emits a `rally-lineup-change` event with `{action,id,selected,fixtureIds}`. The card flap folds over on removal and opens back on undo; reduced-motion users get immediate state feedback.

The original 1440×480 `final-whistle.webp` is included. Run `node verify.cjs --pack` to verify the modal in Chromium, decode the original artwork, and check a clean offline install. The opt-in `--behavior-only` flag is for development, not release verification. Planned package: `@brajesh31-dev/rally-final-whistle`.
