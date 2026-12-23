# Playbook Tabs

Three actual volleyball play sheets under a native button tablist. Each sheet contains a different play description and cues. Navigation changes the visible panel only; it never changes the URL.

## Integrate

Load playbook-tabs.css and import playbook-tabs.js. Add a rally-playbook-tabs root with a data-tablist container, button[data-tab] elements with unique IDs and aria-controls referring to sibling section[data-sheet] IDs. Give one button aria-selected="true" for the default. Content remains readable as ordinary sections without JavaScript.

The tablist adapts to horizontal or vertical layout based on its container. Use Right/Left horizontally or Down/Up vertically to move tab focus, and Home/End to move to the first/last tab. Press Enter or Space to activate, then Tab to the open panel. Pointer and touch activate directly. Only one panel is visible. A user activation emits rally-playbook-change with tabId and panelId when the active tab changes. Programmatically use selectedId and select(id); unknown IDs return false. A directional paper fold follows an actual activation and does not run in reduced-motion mode.

## Verification and artwork

The original 1440 × 600 WebP shows a coach’s hands unfolding scouting sheets at a courtside bench. The abstract ink marks and cobalt lines are decorative; the real play content is available as text in the three panels. The strict verifier decodes the dedicated art and exercises the actual demo. SKIP_ART_CHECK=1 is for source-only development, not release verification. No publishing is implied.
