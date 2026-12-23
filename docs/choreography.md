# Interaction and motion catalog

Motion is attached to actual state. Reduced-motion mode removes nonessential transitions and direct manipulation still works. Individual READMEs and verifiers describe each API and its behavior.

| Control | Action and physical cue | Reversal / cancellation |
|---|---|---|
| Court Toggle | Ball crosses the court when the native notification state changes; scoreboard follows ball position | The current RAF position reverses on the next toggle; reset restores off |
| Serve Select | The serving marker slides to the chosen native radio, 250 ms | Opposite available radio moves it back; unavailable lane cannot be selected |
| Warmup Range | 120 ms marker/fill updates represent both actual time endpoints | Move either endpoint back within bounds; cancel/restores selected interval |
| Fastbreak Nav | Mobile menu folds on diagonal clip and row expansion, up to 240 ms | Escape and outside closure return focus where appropriate |
| Score Stepper | Only actually changed digits flip forward or backward | Opposite step reverses; typed draft commits after validation |
| Team Roster | 210 ms player-plate move between real roles | Swap occupied positions; cancel draft, undo applied lineup |
| Kit Contrast | 220 ms transfer accompanies actual garment ink/fabric swap | Swap reverses exact colors; ratio unchanged; reset |
| Fixture Filter | 240 ms FLIP movement tracks changed DOM order | Alternate sort order moves same cards back; reset filters |
| Sideline Notice | 230 ms queue movement represents actual priority and dismissal | Undo restores exact item/order; focus advances safely |
| Practice Slot | 230 ms card slide accompanies real selected slot | Reverse toward earlier slot; unavailable choices stay disabled |
| Budget Bench | 215 ms disc motion changes committed allocation | The real finite budget is conserved; undo/reset |
| Replay Compare | Actual split boundary follows native range; two static illustrations | Swap sides, drag either direction, reset; not video |
| Match Calendar | 210 ms directed month page movement | Prev/next reverse; blackout dates disabled |
| Final Whistle | A physical report fold accompanies actual native confirmation | Cancel preserves selected lineup; undo restores removed option |
| Playbook Tabs | 220 ms directional transition to selected panel | Opposite tab navigates back; keyboard remains native |
| Drill Order | 185 ms FLIP tracks actual order and pointer/keyboard moves | Cancel draft/drag and undo committed order |
| Film Intake | The local file caddy represents accepted and rejected file states | Remove, undo, reset; nothing uploaded |
| Timeout Clock | Real monotonic deadline drives the elapsed readout | Pause, resume, reset; optional original two-note completion chime |
| Match Review | 245 ms page fold displays the exact reviewed form snapshot | Back keeps entries; cancel/reset keeps actions local |
| Export Ticket | 230 ms motion reveals a genuine local export preview | Changing selection invalidates preview; reset; download bytes match preview |

These are the implementation timings where the transition is fixed. Variable-duration motion follows actual state or user input, rather than a fake timer replay.
