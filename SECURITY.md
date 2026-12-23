# Security policy

The gallery is a static collection. Components do not need runtime third-party JavaScript, access tokens or backend credentials. Demo data stays local unless a downstream integrator explicitly adds a server. File selection keeps browser File objects locally; export creates a local download.

Report a suspected security issue privately through the repository's GitHub security advisory reporting feature if enabled. If unavailable, contact the repository maintainer without including secrets in a public issue. Include the component/version, reproduction using non-sensitive inputs, impact and any suggested mitigation.

Do not test against other people's data or systems. Avoid submitting tokens, passwords or sensitive files. We verify the supplied files, dependency-free runtime and tests before release; no security guarantee is implied.
