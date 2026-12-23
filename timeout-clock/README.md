# Timeout Clock

Set a local 5–120 second countdown. Start, Pause, Resume and Reset are native buttons. The displayed seconds and progress bar come from a monotonic elapsed-time calculation rather than a count of delayed callbacks. A brief hidden/background period does not reset the deadline.

- Enter a whole number of seconds. Reset stops the clock and retains the selected duration. Change the duration when the clock is stopped, then start again.
- `element.state` is `ready`, `running`, `paused`, or `complete`. `element.remainingMs` is precise monotonic remaining time. `rally-timeout-complete` emits once per completed countdown with `{durationSeconds}`.
- Audio is off by default. The optional, user-enabled completion cue uses two short synthesized Web Audio notes; the timer stays functional when audio is unavailable. The status announces state changes, not every tick. Reduced motion changes the progress bar in one-second increments. No requests, notification or persisted state is created.

Serve the folder over HTTP. `node verify.cjs --pack` checks local browser behavior, decodes the original `sideline-stopwatch.webp`, and verifies a clean offline install. `--source-only` skips image and package verification. Registry publication is not implied.
