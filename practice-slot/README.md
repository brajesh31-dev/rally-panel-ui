# Practice Slot

An appointment-like practice selector with real capacity states. Open times can be chosen; full and explicitly closed times cannot. A directional card slide follows an actual choice change and reverses for an earlier time. The motion is skipped under reduced motion. No appointment is reserved.

Load practice-slot.js and practice-slot.css. Place a rally-practice-slot element inside a form using a distinct name. Call configure(slots, initialId) with records containing id, label, court, capacity, used, and optional closed. Only an open initial ID is accepted; pass null for no initial choice. Radio inputs provide the exact named FormData string and block normal submission with no choice when an open slot exists. Native reset restores the configured initial choice. The value getter reflects the selected ID; select(id) rejects unavailable or unknown values. User choices emit rally-practice-choice with value. This demo only reproduces locally supplied capacity, not live availability.

## Artwork and verification

The dedicated 1440 × 600 original WebP portrays a hand moving a time card into a courtside signup rack. The blank labels, cobalt court lines and coral tab are part of this component’s sports-manga scene, not actual live availability. Normal verification decodes the artwork and exercises native choices at desktop and narrow widths. SKIP_ART_CHECK=1 is only for source-only checks; it does not verify a distributable package. No publication is implied.
