# 📋 Project Requirements — Neon Aura AR

This document details the hardware, browser, network, permission, and local development requirements for **Neon Aura AR**.

> **Note:** Neon Aura AR is a pure client-side JavaScript/Vite web application (no Python backend or pip packages are required; `vite` is the only local dev dependency in `package.json`).

---

## 1. Hardware Requirements

| Component | Requirement | Notes |
|---|---|---|
| **Camera** | Built-in or USB Webcam | Configured by MediaPipe `CameraUtils` at `1280×720` resolution (`facingMode` / default user camera) |
| **Audio Output** | Speakers or Headphones | Required for real-time Web Audio API synthesizer feedback (ambient hum, pinch zap, bubble pop) |
| **CPU / GPU** | Modern multi-core CPU with hardware-accelerated WebGL | MediaPipe Hands runs with `modelComplexity: 1` and `maxNumHands: 2` alongside dual 60 FPS HTML5 canvases |
| **Lighting** | Even front/ambient lighting | Improves MediaPipe detection and tracking confidence (`minDetectionConfidence: 0.72`, `minTrackingConfidence: 0.72`) |

---

## 2. Browser & Web API Requirements

A modern desktop or mobile browser (Google Chrome, Microsoft Edge, Mozilla Firefox, or Apple Safari) with support for:

- **HTML5 Media Capture (`navigator.mediaDevices.getUserMedia`)** — Webcam video stream access
- **WebGL & WebAssembly (WASM)** — Required by `@mediapipe/hands` for on-device ML landmark inference
- **Web Audio API (`AudioContext` / `webkitAudioContext`)** — Oscillator, `BiquadFilterNode`, `DelayNode`, and `GainNode` audio graph
- **HTML5 2D Canvas** — Support for composite modes (`screen`, `destination-out`) and shadows
- **Native ES Modules (`<script type="module">`)** — Directly loads `./src/main.js` and modular JS engines
- **CSS `backdrop-filter`** — Used for glassmorphic HUD and control panels

### Secure Context Requirement
- Browsers **require HTTPS** (e.g., GitHub Pages at `https://b-dinesh9.github.io/neon-aura-ar/`) or **`http://localhost`** to grant webcam permissions and load ES modules.
- Opening `index.html` directly via `file://` is not supported due to browser CORS and camera security restrictions.

---

## 3. Runtime Permissions

1. **Camera Permission**: Prompted by the browser when clicking **Enter Experience**.
2. **Audio Playback Activation**: Clicking **Enter Experience** provides the required user gesture to initialize and resume the browser `AudioContext`.

---

## 4. External CDN & Network Dependencies

When loading the application, an active internet connection is required to fetch the following client-side libraries and fonts:

| Dependency | Source | Purpose |
|---|---|---|
| `@mediapipe/hands` | `https://cdn.jsdelivr.net/npm/@mediapipe/hands/hands.js` (+ WASM/model files) | 21-point 3D hand landmark detection |
| `@mediapipe/camera_utils` | `https://cdn.jsdelivr.net/npm/@mediapipe/camera_utils/camera_utils.js` | Webcam frame capture loop |
| `@mediapipe/control_utils` | `https://cdn.jsdelivr.net/npm/@mediapipe/control_utils/control_utils.js` | MediaPipe utility runtime |
| `@mediapipe/drawing_utils` | `https://cdn.jsdelivr.net/npm/@mediapipe/drawing_utils/drawing_utils.js` | `drawConnectors` & `HAND_CONNECTIONS` skeletal rendering |
| **Google Fonts** (`Outfit`, `Space Mono`) | `https://fonts.googleapis.com` | HUD and UI typography |

---

## 5. Local Development & Build Requirements

If you want to run, modify, or bundle the project locally (instead of using the live GitHub Pages deployment):

### Software Prerequisites
- **Node.js**: `v18.0.0` or higher recommended *(verified with `v24.18.0`)*
- **npm**: `v9.0.0` or higher recommended *(verified with `11.6.2`)*
- **Git**: Any modern version for cloning and pushing changes

### `package.json` Dependencies

| Package | Version Spec | Type | Purpose |
|---|---|---|---|
| `vite` | `^5.0.0` *(lockfile: `5.4.21`)* | `devDependency` | Local dev server (`port: 3000`), HMR, and production bundler |

### Available npm Scripts

```bash
# Install devDependencies (Vite)
npm install

# Start Vite dev server at http://localhost:3000/
npm run dev

# Create production bundle in dist/
npm run build

# Preview production bundle locally
npm run preview
```

---

## 6. Deployment Compatibility (GitHub Pages)

- `index.html` uses relative module and asset paths (`./src/style.css`, `./src/main.js`), allowing the repository root on the `main` branch to be served directly by **GitHub Pages** without requiring a separate build step.
