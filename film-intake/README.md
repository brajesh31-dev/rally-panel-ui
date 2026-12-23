# Film Intake

Collect real local match attachments from the native file picker or by dropping files on the caddy. The browser-reported MIME type is checked, along with a nonempty payload, a 15 MiB per-file maximum, and room for eight attachments. This is a convenience check, not file-content inspection or a substitute for server-side validation. Rejected filenames and reasons are shown as plain text. Nothing is uploaded, read for preview, or persisted.

**Remove** removes an actual selected file. **Undo remove** restores it to its original source-order position, even after later files have been added. The caddy does not silently discard an attachment to make room. **Clear attachments** clears the model, rejections, and removal history.

```html
<link rel="stylesheet" href="./film-intake.css">
<script type="module" src="./film-intake.js"></script>
<rally-film-intake></rally-film-intake>
```

The component exposes `files` as a fresh array of the actual File objects. `new FormData(intake.form).getAll('attachments')` returns the same files in display order, including their bytes. Changed selections emit `rally-film-intake` with `{action,count}` only, without forwarding files automatically. The demo prevents normal form submission. Native browse, remove, undo and clear are keyboard/touch accessible; drop is optional.

## Artwork and testing

The dedicated original OpenAI ImageGen `film-caddy.webp` is 1080×450 and 187,832 bytes (verification cap: 650 KiB). The cool-white, ink-navy and cobalt sports-manga caddy features anonymous video cartridges, a coiled cable and coral-orange capture hardware. No borrowed marks or actual match footage are included.

Run `node verify.cjs` for strict art and browser verification, or `node verify.cjs --pack` to include an offline install and byte checks. The explicit `--source-only` diagnostic excludes art and archive checks. Planned npm name `@brajesh31-dev/rally-film-intake` is not staged or published.
