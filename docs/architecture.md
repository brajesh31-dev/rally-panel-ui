# Architecture

Each component folder contains its own HTML entry point, CSS and JavaScript module, package definition, artwork, documentation and executable verification. The root gallery embeds these actual entry points with same-origin iframe previews. It does not replace them with screenshots or video.

```mermaid
flowchart LR
    A[Native controls and keyboard/touch] --> B[Component state]
    B --> C[Visible scene and animation]
    B --> D[Form values or custom events]
    B --> E[Reset/cancel/undo where applicable]
    F[Original WebP] --> C
    G[Root catalog and manifest] --> H[Standalone checks]
    H --> I[Offline package installs]
    I --> J[Pages Actions artifact]
```

State is determined by user interactions; motion illustrates real state and can be interrupted or skipped. Native inputs are preferred. Accessibility semantics and form payloads are covered by independent expected-value tests. Illustrations are local assets rather than rendered screenshots of controls. Gallery search filters actual component cards by title and job.

The local distribution includes source, demo, art and documentation. No runtime external dependencies or network services are required. GitHub Pages serves static files only; registry publication is a separate operation.
