# Verification

`node tools/verify-catalog.cjs` requires distinct original WebPs and exact gallery/manifest membership. `node tools/verify-gallery.cjs` tests real search and desktop/mobile layout. `bash tools/verify-standalone.sh` exercises the actual component entry points. `bash tools/verify-pack.sh` checks clean local archives and umbrella install. Use official Playwright 1.56.0 and Chromium headless shell; the GitHub Actions workflow installs these, runs all tests, and only main can deploy. No tests in this pipeline skip original artwork.
