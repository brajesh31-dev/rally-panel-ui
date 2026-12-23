# Contributing to Rally Panel

The library is a collection of independently usable web controls. A good contribution begins with a useful interaction, not a reskin of another component.

1. Describe the control's actual behavior, stored state and native form API.
2. Add a standalone folder containing the demo, module, CSS, original WebP and asset notice, license, README, package manifest and verifier.
3. Establish expected keyboard, touch, cancellation, reverse motion and reduced-motion behavior. Use realistic sample data and label simulations accurately.
4. Test it at 930, 390 and 320 px using the bundled verifier. Then run `node tools/verify-catalog.cjs`, `node tools/verify-gallery.cjs`, `bash tools/verify-standalone.sh` and `bash tools/verify-pack.sh` from the root.
5. Document the useful state changes and accessible labels. Commit only genuine changes and explain the test results in a pull request.

Do not include copied franchise art, real personal records, credentials, or unverified npm publication claims. Each added component requires its own original illustration.
