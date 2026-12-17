# Root files

The root directory contains the files required by the build and development tools.

| File | Purpose |
| --- | --- |
| `index.html` | Vite entry page; React mounts into this document. |
| `package.json` | npm scripts and dependency definitions. |
| `package-lock.json` | Locked dependency versions for repeatable builds. |
| `tsconfig.json` | TypeScript project references. |
| `tsconfig.app.json` | React application TypeScript settings. |
| `tsconfig.node.json` | TypeScript settings for Vite configuration. |
| `vite.config.ts` | Vite and GitHub Pages base path configuration. |
| `.oxlintrc.json` | Linter configuration. |
| `.gitignore` | Files excluded from Git, including `.env`. |
| `README.md` | GitHub project overview. |

Architecture and installation guides are stored under `docs/`. The source files
are grouped by feature and responsibility under `src/`.
