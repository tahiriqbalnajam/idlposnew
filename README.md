# IDLPOS

Offline-first desktop Point of Sale (POS) application for small to medium retail businesses.

## Tech Stack

- **Desktop Framework:** Electron 30+
- **Build Tool:** Vite 5+ with `vite-plugin-electron` and `vite-plugin-electron-renderer`
- **Frontend Framework:** Vue 3 (Composition API, `<script setup>`)
- **Language:** TypeScript 5+ (strict mode)
- **UI Library:** Element Plus v2.5+
- **State Management:** Pinia 2+
- **Router:** Vue Router 4
- **Database:** better-sqlite3
- **Charts:** ECharts 5+ via `vue-echarts`
- **Barcode Labels:** jsbarcode
- **PDF Receipts:** jspdf
- **CSV Import:** papaparse
- **Icons:** @element-plus/icons-vue

## Prerequisites

- Node.js 18+ (LTS recommended)
- npm 9+ or compatible package manager
- macOS / Windows / Linux development environment

## Installation

```bash
npm install
```

The `postinstall` script rebuilds native modules (`bcrypt`, `better-sqlite3`) for Electron.

## Development

Start the Electron app with hot module reload:

```bash
npm run electron:dev
```

Default login:

- **Username:** `admin`
- **PIN:** `1234`

## Build

```bash
# Type-check and build renderer + main/preload
npm run build

# Build full installer for current OS
npm run electron:build

# Platform-specific installers (must run on the target OS/arch)
npm run build:win
npm run build:mac
npm run build:linux
```

### Windows builds

Because the app uses native Node.js modules (`better-sqlite3`, `bcrypt`, `escpos-usb`), a working Windows installer must be built on a **Windows x64** machine so those modules are compiled for Windows.

- **GitHub Actions:** push to `main` or manually trigger `.github/workflows/build-windows.yml` to produce a Windows x64 installer.
- **Local Windows machine:** run `npm install` followed by `npm run build:win`. The resulting installer will be in `release/IDLPOS Setup 1.0.0.exe` and the portable unpacked app in `release/win-unpacked/IDLPOS.exe`.

> Building `build:win` from macOS or Linux will produce an installer, but the packaged native modules will be for the build host and the app will not run correctly on Windows.

## Scripts

| Script | Description |
|--------|-------------|
| `dev` | Start Vite dev server only |
| `build` | Type-check and build production bundles |
| `electron:dev` | Start Electron with HMR |
| `electron:build` | Build and package installer for current OS |
| `type-check` | Run `vue-tsc --noEmit` |
| `lint` | Run ESLint |
| `format` | Format code with Prettier |

## Architecture Highlights

- **Security:** `contextIsolation: true`, `nodeIntegration: false`, preload script built as CJS.
- **IPC:** All DB and system operations go through `ipcMain.handle` / `ipcRenderer.invoke`.
- **Offline:** better-sqlite3 runs synchronously in the main process; no internet required.
- **Auto-import:** Vue APIs, Vue Router, Pinia, Element Plus components, and local components are auto-imported via `unplugin-auto-import` and `unplugin-vue-components`.

## License

MIT
