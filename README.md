<div align="center">

# 🌌 NEON AURA AR

### Real-Time Hand Tracking AR Visualizer & Interactive Web Audio Synthesizer

[![Live Demo](https://img.shields.io/badge/Live_Demo-GitHub_Pages-00ffcc?style=flat-square&logo=github)](https://b-dinesh9.github.io/neon-aura-ar/)
[![MediaPipe](https://img.shields.io/badge/MediaPipe-Hands-4285F4?style=flat-square&logo=google)](https://developers.google.com/mediapipe)
[![Vite](https://img.shields.io/badge/Vite-5.x-646CFF?style=flat-square&logo=vite)](https://vitejs.dev/)
[![Web Audio API](https://img.shields.io/badge/Audio-Web_Audio_API-ff007f?style=flat-square)](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API)

<br/>

> An interactive, browser-based Augmented Reality experience powered by **MediaPipe Hands**, **HTML5 Canvas**, and the **Web Audio API**. Wave your hands in front of your webcam to trigger neon fingertip connections, fractal lightning bolts, Katakana matrix rain, particle bursts, and spatial synthesizer soundscapes — all processed 100% locally in your browser.

<br/>

**[🚀 Launch Live Experience](https://b-dinesh9.github.io/neon-aura-ar/)**

</div>

---

## ✨ Features

### 🎨 Visual & AR Modes
- **Visualizer Mode** *(Default)* — Renders a glowing 21-landmark hand skeleton with illuminated joint nodes, fingertip spark trails, and **5 color-gradient neon beams** bridging corresponding fingertips between both hands (Thumb-to-Thumb through Pinky-to-Pinky).
- **Aura Pop Mode** — An interactive bubble-popping mini-game where glowing neon orbs float upward and burst into particles, ripples, and rising synth chirps when touched by any fingertip, complete with live `SCORE` and `COMBO` multipliers.
- **Mandala Mode** — Links all 10 fingertips across both hands into a slowly rotating geometric mandala centered between your palms.

### ⚡ Real-Time Physics & FX
- **Inter-Hand Fractal Lightning** — Bring both index fingertips within 25% of the screen width to arc a jagged, midpoint-displacement lightning bolt with midpoint sparks.
- **Pinch Shockwaves** — Pinching your thumb and index finger fires expanding concentric shockwave ripples and white-hot particle bursts.
- **Velocity-Reactive Matrix Rain** — Background Katakana character rain accelerates dynamically based on your hand movement speed.
- **5 Dynamic Color Themes** — Switch instantly between **Rainbow**, **Cyberpunk**, **Lava**, **Ocean**, and **Galaxy**.

### 🔊 Web Audio Synthesizer Engine
- **Spatial Ambient Hum** — Continuous filtered oscillator (`Lowpass BiquadFilter`) whose pitch, filter cutoff, and gain modulate in real time with hand height (1 hand) or inter-hand proximity (2 hands).
- **Pinch Zap & Pop SFX** — Sawtooth electric zap sweeps (`1200 Hz → 60 Hz`) on pinch gestures and pitch-scaling triangle chirps in Aura Pop.
- **Live Sound Controls** — Adjust master volume, switch waveforms (**Sine**, **Triangle**, **Sawtooth**, **Square**), and toggle the 300ms feedback **Echo/Delay** send.

### 📊 Glassmorphic HUD & Controls
- **Telemetry Panel** — Live count of detected **Hands**, **FPS**, and hand **Speed**.
- **Gesture Analysis Panel** — Real-time detected **Gesture**, **Spread %**, and active **Interactive State**.
- **Aura Controls Drawer** — Toggle Experience Mode, Synth Volume, Waveform, Echo/Delay, Particle Emission density, Matrix Rain density, and Inter-hand Lightning.

---

## 🖐️ Supported Gestures

| Gesture | Hand Pose | Visual / Audio Effect |
|---|---|---|
| **Pinch** | Thumb tip touching index tip | Fires electric **Zap** SFX, shockwave ripple, and spark burst |
| **Open Hand** | Index, middle, ring, and pinky extended | Maximum finger spread telemetry & wide fingertip trails |
| **Fist** | All fingers folded toward palm | Compact skeletal glow & low spread % |
| **Peace Sign** | Index and middle fingers extended | Detected in Gesture Analysis HUD |
| **Spider-man** | Index and pinky extended | Detected in Gesture Analysis HUD |
| **L-Sign** | Index finger and thumb extended | Detected in Gesture Analysis HUD |

---

## 📋 Requirements

To run **Neon Aura AR**, you need:
- **Webcam & Audio Output** (speakers or headphones)
- **Modern Browser** with WebGL/WASM, Web Audio API, ES Modules, and `getUserMedia` camera support (Chrome, Edge, Firefox, or Safari)
- **Secure Context** (`https://` such as GitHub Pages, or `http://localhost`) for camera permissions
- **Internet Connection** on load for MediaPipe Hands CDN (`cdn.jsdelivr.net`) and Google Fonts
- **Node.js (v18+) & npm (v9+)** *(only required for local development / Vite builds)*

👉 See **[REQUIREMENTS.md](./REQUIREMENTS.md)** for the full hardware, browser API, CDN, and local development specifications.

---

## 🚀 Getting Started

### Option 1: Use Online (GitHub Pages)
Open **[https://b-dinesh9.github.io/neon-aura-ar/](https://b-dinesh9.github.io/neon-aura-ar/)**, click **Enter Experience**, and grant **Camera** permissions when prompted.

### Option 2: Run Locally with Vite

1. **Clone the repository**
   ```bash
   git clone https://github.com/B-DINESH9/neon-aura-ar.git
   cd neon-aura-ar
   ```

2. **Install development dependencies**
   ```bash
   npm install
   ```

3. **Start the development server**
   ```bash
   npm run dev
   ```
   Vite will serve the app at **`http://localhost:3000/`** (configured in `vite.config.js`).

4. **Build or preview for production**
   ```bash
   npm run build
   npm run preview
   ```

---

## 📁 Project Structure

```text
neon-aura-ar/
├── index.html           # App shell, MediaPipe CDN imports, HUD & control panel DOM
├── package.json         # Project metadata & Vite scripts (dev, build, preview)
├── vite.config.js       # Vite server configuration (port 3000)
├── README.md            # Project overview & usage guide
├── REQUIREMENTS.md      # Hardware, browser, CDN, and dev environment requirements
└── src/
    ├── main.js          # MediaPipe initialization, dual-canvas render loop & UI bindings
    ├── audio.js         # Web Audio API synth engine (hum, zap, pop, filter, delay)
    ├── gestures.js      # 3D landmark distance heuristics & gesture classifier
    ├── physics.js       # Matrix rain, particles, ripples, fractal lightning & Aura Pop game
    └── style.css        # Neon glassmorphic UI styling & theme CSS variables
```

---

## 🔒 Privacy

All webcam frames and hand-tracking inference run **100% locally in your browser** via MediaPipe WebAssembly/WebGL. No video or audio data is recorded or uploaded to any server.

---

## 👨‍💻 Author

**B-DINESH9**  
GitHub: [@B-DINESH9](https://github.com/B-DINESH9)
