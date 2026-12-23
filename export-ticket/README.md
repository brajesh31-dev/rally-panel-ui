# Export Ticket

Choose fixture records, preview a CSV or JSON file, then download precisely that preview from a local Blob. Notes are excluded by default. Any settings change invalidates the previous export. Reset returns to the initial selections without leaving a stale download enabled. No network or server submission occurs.

Load export-ticket.js and export-ticket.css. Configure a rally-export-ticket with records and optional default fixture IDs. Each record supplies unique id, date, home, away, nonnegative integer homeScore and awayScore, and optional notes. The preview getter returns a copy of the freshly generated file metadata and text or null. The exported serializeFixtures helper retains exactly supplied text and numeric scores. CSV uses comma delimiters, CRLF record boundaries, quoting for commas/quotes/newlines and doubled quotes within quoted fields. Pass trusted data for CSV destined for spreadsheet software; serialization is exact, not a policy for imported spreadsheet content.

Native checkboxes, radios and buttons are keyboard and touch accessible. The actual visible ticket feeds out only when generating preview text and skips motion for reduced-motion users. Download status does not claim the file was saved by the operating system.

## Verification and artwork

The dedicated original 1440 × 600 WebP shows a hand moving a blank ticket strip at the courtside printer’s tear bar. It illustrates the local export without supplying any of its data. Strict verification decodes the artwork, exercises both real downloads, and checks keyboard and touch on desktop and narrow screens. SKIP_ART_CHECK=1 is only for source-only development, not release verification. No npm publication is implied.
