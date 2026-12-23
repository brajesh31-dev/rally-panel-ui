# Sideline Notice

A local notice queue for real updates. Urgent notices sort ahead of standard notices; equal priorities preserve arrival order. Dismiss advances focus to the next or previous notice (Undo when empty). Undo restores the exact notice node in its original priority/arrival position, including when a new notice was pinned in the meantime. The live region announces each action.

Use the provided custom-element scaffold, script and stylesheet. Each notice has a unique ID, title, and `urgent` or `standard` priority. `enqueue(title, priority)` returns the new ID or null on invalid input. `notices` returns the current ordered records. The bubbling `rally-notices-change` event provides `{action,id,notices}` for actual changes. The clipboard movement follows removal or restoration and is skipped for reduced motion. Nothing is stored or sent.

The original 1440×480 `coach-clipboard.webp` artwork is included. Run `node verify.cjs --pack` to verify the live behavior, image decoding, and clean offline installs. The opt-in `--behavior-only` flag is for behavior development, not final release verification. Planned package: `@brajesh31-dev/rally-sideline-notice`.
