# Accessibility

The current controls use native form elements where possible, labeled controls, keyboard operation, touch targets and visible focus. Dialogs restore focus; custom tabs describe their selected state; date selection respects disabled dates; drag ordering includes keyboard movement and cancellation. Status updates communicate real operations rather than decorative animation.

With `prefers-reduced-motion: reduce`, nonessential motion resolves immediately; numerical timer progress continues to reflect true time. Sound is disabled unless the user deliberately opts in. The contrast checker estimates WCAG text contrast from sRGB values; it does not certify an entire website.

Browser coverage: official Chromium at 930, 390 and 320 px for each component and gallery at 1100, 390 and 320 px. Screen readers and additional browser/OS combinations have not been independently certified. Recheck input semantics and focus when integrating into another site.
