# Fastbreak Nav

Responsive same-page navigation for a sports venue site. Links are native fragment links; when enhanced, activation updates the address and current location, folds the small-screen menu, and moves focus to the actual target. Browser back/forward and direct deep links resynchronize the active link. At narrow sizes the Menu button opens an inert-when-closed two-column fold with a reversible diagonal edge. Escape returns focus to Menu; outside clicks close it. There is no hover-only path.

Adapt the `rally-fastbreak-nav` scaffold with a named navigation landmark, real fragment links, stable fold ID, and focusable `tabindex="-1"` targets. The bubbling `rally-nav-visit` event carries `{hash,id}`; `rally-nav-fold` carries `{open}`. Motion respects reduced-motion settings. The sample uses fictional venue details; no external action occurs.

Original `stadium-concourse.webp` is included (see ART-BRIEF.md). Run `node verify.cjs --pack` for full browser, artwork and offline package checks. Planned package: `@brajesh31-dev/rally-fastbreak-nav`.
