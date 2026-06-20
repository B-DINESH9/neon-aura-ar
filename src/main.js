/**
 * NEON AURA AR - MAIN COORDINATOR
 * Manages event bindings, MediaPipe tracking, physics updates, and HUD telemetry.
 */

import { audio } from './audio.js';
import { analyzeHand } from './gestures.js';
import { 
    fxConfig, 
    ParticleSystem, 
    RippleSystem, 
    MatrixRain, 
    LightningRenderer, 
    AuraPopGame, 
    getThemeColor 
} from './physics.js';

// Elements
const videoElement = document.querySelector('.input_video');
const bgCanvas = document.getElementById('bgCanvas');
const mainCanvas = document.getElementById('mainCanvas');
const bgCtx = bgCanvas.getContext('2d');
const ctx = mainCanvas.getContext('2d');

const startOverlay = document.getElementById('startOverlay');
const startBtn = document.getElementById('startBtn');
const hud = document.getElementById('hud');
const controlPanel = document.getElementById('controlPanel');
const themesPanel = document.getElementById('themes');

// HUD indicators
const uiHands = document.getElementById('ui-hands');
const uiFps = document.getElementById('ui-fps');
const uiSpeed = document.getElementById('ui-speed');
const uiGesture = document.getElementById('ui-gesture');
const uiSpread = document.getElementById('ui-spread');
const uiState = document.getElementById('ui-state');

// Input Controls
const selectModeBtns = document.querySelectorAll('.segment-btn');
const inputVolume = document.getElementById('synthVolume');
const inputWaveform = document.getElementById('synthWaveform');
const inputDelay = document.getElementById('audioDelayToggle');
const inputParticles = document.getElementById('particleDensity');
const inputMatrix = document.getElementById('matrixDensity');
const inputLightning = document.getElementById('lightningToggle');

// Indicators labels values
const valVolume = document.getElementById('val-synthVolume');
const valParticles = document.getElementById('val-particleDensity');
const valMatrix = document.getElementById('val-matrixDensity');

// Frame Tracking
let width = window.innerWidth;
let height = window.innerHeight;
let time = 0;
let lastTime = performance.now();
let frameCount = 0;
let lastFpsUpdate = performance.now();
let fpsVal = 0;

// State data
let currentHandsData = [];
let handVelocity = 0.0;
let lastPinchState = [false, false];

// Instantiate Engines
const particles = new ParticleSystem();
const ripples = new RippleSystem();
const matrixRain = new MatrixRain(width, height);
const popGame = new AuraPopGame(width, height);

const FINGER_TIPS = [4, 8, 12, 16, 20];

/**
 * Handle Window Resize
 */
function handleResize() {
    width = window.innerWidth;
    height = window.innerHeight;
    
    bgCanvas.width = width;
    bgCanvas.height = height;
    
    mainCanvas.width = width;
    mainCanvas.height = height;
    
    matrixRain.resize(width, height);
    popGame.resize(width, height);
}
window.addEventListener('resize', handleResize);
handleResize();

/**
 * Hook up UI control events
 */
function setupUIControls() {
    // 1. Enter Experience Start Button
    startBtn.addEventListener('click', () => {
        startOverlay.classList.add('hidden');
        hud.classList.remove('hidden');
        controlPanel.classList.remove('hidden');
        themesPanel.classList.remove('hidden');
        
        // Start audio context (browsers require user click first)
        audio.init();
        
        // Start tracking
        initMediaPipe();
        
        // Begin loop
        requestAnimationFrame(renderLoop);
    });

    // 2. Theme Buttons
    document.querySelectorAll('.theme-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('.theme-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            
            fxConfig.theme = btn.getAttribute('data-theme');
            
            // Set CSS accent variable to match theme color
            const currentAccentColor = getThemeColor(0, 1, 2);
            document.documentElement.style.setProperty('--accent', currentAccentColor);
            document.documentElement.style.setProperty('--accent-rgb', hexToRgb(currentAccentColor));
        });
    });

    // 3. Mode Selection Buttons (Visualizer / AuraPop / Mandala)
    selectModeBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            selectModeBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            
            fxConfig.mode = btn.getAttribute('data-mode');
            uiState.innerText = fxConfig.mode.toUpperCase();
            
            if (fxConfig.mode === 'aurapop') {
                popGame.score = 0; // Reset score
                popGame.combo = 0;
            }
        });
    });

    // 4. Volume Slider
    inputVolume.addEventListener('input', (e) => {
        const val = parseInt(e.target.value);
        valVolume.innerText = `${val}%`;
        audio.setVolume(val / 100);
    });

    // 5. Synth Waveform Select
    inputWaveform.addEventListener('change', (e) => {
        audio.setWaveform(e.target.value);
    });

    // 6. Delay Toggle
    inputDelay.addEventListener('change', (e) => {
        audio.setDelayEnabled(e.target.checked);
    });

    // 7. Particle Emission Slider
    inputParticles.addEventListener('input', (e) => {
        const val = parseInt(e.target.value);
        let desc = 'Normal';
        if (val < 4) desc = 'Sparse';
        if (val > 7) desc = 'Intense';
        valParticles.innerText = desc;
        fxConfig.particleDensity = val;
    });

    // 8. Matrix Rain Density Slider
    inputMatrix.addEventListener('input', (e) => {
        const val = parseInt(e.target.value);
        let desc = 'Medium';
        if (val < 20) desc = 'None/Low';
        if (val > 75) desc = 'Heavy';
        valMatrix.innerText = desc;
        fxConfig.matrixDensity = val;
    });

    // 9. Lightning Toggle
    inputLightning.addEventListener('change', (e) => {
        fxConfig.lightningEnabled = e.target.checked;
    });
}

// Helper to convert hex to rgb triplet
function hexToRgb(hex) {
    // If it is HSL (from Themes) we can approximate or parse
    if (hex.startsWith('hsl')) {
        // Just extract numbers or return default
        return '0, 255, 204';
    }
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? `${parseInt(result[1], 16)}, ${parseInt(result[2], 16)}, ${parseInt(result[3], 16)}` : '0, 255, 204';
}

/**
 * Main Frame Rendering Loop
 */
function renderLoop(timestamp) {
    requestAnimationFrame(renderLoop);

    const dt = (timestamp - lastTime) / 1000;
    lastTime = timestamp;
    time += dt;

    // Calculate FPS
    frameCount++;
    if (timestamp - lastFpsUpdate > 1000) {
        fpsVal = Math.round(frameCount * 1000 / (timestamp - lastFpsUpdate));
        uiFps.innerText = fpsVal;
        frameCount = 0;
        lastFpsUpdate = timestamp;
    }

    // 1. Render Matrix Background
    matrixRain.update(bgCtx, time, handVelocity);

    // 2. Clear & Fade Main Canvas for fingertips trail effect
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.fillRect(0, 0, width, height);

    // 3. Set blend mode to screen for neon overlap glowing
    ctx.globalCompositeOperation = 'screen';

    // 4. Update Physics Particle & Ripple overlays
    particles.update(ctx);
    ripples.update(ctx);

    // 5. Handle Experience Modes
    if (fxConfig.mode === 'aurapop') {
        popGame.update(ctx, time, currentHandsData, (popEvent) => {
            // Callback when bubble popped
            // Play popup synth sound
            audio.triggerPop(0.8 + popEvent.combo * 0.1);
            
            // Spawn pop explosion ripples & particles
            ripples.spawn({ x: popEvent.x, y: popEvent.y }, popEvent.color);
            particles.spawn({ x: popEvent.x, y: popEvent.y }, popEvent.color, 12);
        });
    }

    // 6. Draw skeleton & interactive sparks if hands are present
    if (currentHandsData.length > 0) {
        let avgGesture = 'None';
        let maxSpread = 0;

        currentHandsData.forEach((hand, handIndex) => {
            const glowColor = getThemeColor(time, handIndex, 2);
            
            // Classify hand state
            const handState = analyzeHand(hand);
            if (handIndex === 0) {
                avgGesture = handState.gesture;
                maxSpread = handState.spread;
            } else {
                if (handState.gesture !== 'None') {
                    avgGesture += ' + ' + handState.gesture;
                }
                maxSpread = Math.max(maxSpread, handState.spread);
            }

            // Pinch state transition trigger
            if (handState.isPinching && !lastPinchState[handIndex]) {
                const thumbTip = hand[4];
                const indexTip = hand[8];
                const midpoint = {
                    x: (thumbTip.x + indexTip.x) / 2 * width,
                    y: (thumbTip.y + indexTip.y) / 2 * height
                };
                
                // Audio zap & visual ripples
                audio.triggerZap();
                ripples.spawn(midpoint, glowColor);
                particles.spawn(midpoint, '#ffffff', 18);
            }
            lastPinchState[handIndex] = handState.isPinching;

            // Draw skeleton lines
            // HAND_CONNECTIONS and drawConnectors are exposed globally by MediaPipe drawing_utils
            if (typeof drawConnectors !== 'undefined' && typeof HAND_CONNECTIONS !== 'undefined') {
                drawConnectors(ctx, hand, HAND_CONNECTIONS, {
                    color: glowColor,
                    lineWidth: 2.2
                });
            }

            // Draw neon points and sparks for all landmarks
            ctx.shadowBlur = 18;
            ctx.shadowColor = glowColor;

            for (let i = 0; i < 21; i++) {
                const pt = {
                    x: hand[i].x * width,
                    y: hand[i].y * height
                };
                
                // Draw small white dots at every joint
                ctx.beginPath();
                ctx.arc(pt.x, pt.y, 2.5, 0, Math.PI * 2);
                ctx.fillStyle = '#ffffff';
                ctx.fill();

                if (FINGER_TIPS.includes(i)) {
                    // Larger dot for fingertips
                    ctx.beginPath();
                    ctx.arc(pt.x, pt.y, 4.5, 0, Math.PI * 2);
                    ctx.fill();

                    // Spark trails emitter
                    const tipColor = getThemeColor(time, FINGER_TIPS.indexOf(i), FINGER_TIPS.length);
                    const emissionProb = fxConfig.particleDensity / 10;
                    if (Math.random() < emissionProb * 0.75) {
                        particles.spawn(pt, tipColor, 1);
                    }
                }
            }
            ctx.shadowBlur = 0; // reset
        });

        // Update telemetry
        uiGesture.innerText = avgGesture;
        uiSpread.innerText = `${maxSpread}%`;

        // 7. Multi-hand interactive cross-connectors
        if (currentHandsData.length >= 2) {
            const h1 = currentHandsData[0];
            const h2 = currentHandsData[1];

            // Connect corresponding fingertips if in visualizer mode
            if (fxConfig.mode === 'visualizer') {
                FINGER_TIPS.forEach((tipIdx, index) => {
                    const pt1 = { x: h1[tipIdx].x * width, y: h1[tipIdx].y * height };
                    const pt2 = { x: h2[tipIdx].x * width, y: h2[tipIdx].y * height };

                    const col1 = getThemeColor(time, index, FINGER_TIPS.length);
                    const col2 = getThemeColor(time, (index + 2) % FINGER_TIPS.length, FINGER_TIPS.length);

                    const grad = ctx.createLinearGradient(pt1.x, pt1.y, pt2.x, pt2.y);
                    grad.addColorStop(0, col1);
                    grad.addColorStop(1, col2);

                    ctx.beginPath();
                    ctx.moveTo(pt1.x, pt1.y);
                    ctx.lineTo(pt2.x, pt2.y);

                    ctx.strokeStyle = grad;
                    ctx.lineWidth = 1.8; // Slightly thicker for visibility
                    ctx.shadowBlur = 12;
                    ctx.shadowColor = col1;
                    ctx.stroke();
                });
                ctx.shadowBlur = 0;
            }

            // Electric jagged lightning connecting tips of index fingers
            if (fxConfig.lightningEnabled) {
                const idx1 = { x: h1[8].x * width, y: h1[8].y * height };
                const idx2 = { x: h2[8].x * width, y: h2[8].y * height };
                const dist = Math.hypot(idx1.x - idx2.x, idx1.y - idx2.y);
                const thunderColor = getThemeColor(time, 3, 5);

                // Jagged lightning triggers when hands are close (closer than 25% screen width)
                if (dist < width * 0.25) {
                    LightningRenderer.draw(ctx, idx1, idx2, 0.15, 12, thunderColor);
                    
                    // Sparsely emit lightning spark particles at midpoint
                    if (Math.random() > 0.7) {
                        const mid = { x: (idx1.x + idx2.x)/2, y: (idx1.y + idx2.y)/2 };
                        particles.spawn(mid, '#ffffff', 2);
                    }
                }
            }

            // Mandala Pattern Mode: links fingers symmetrically with geometry
            if (fxConfig.mode === 'mandala') {
                const tips1 = FINGER_TIPS.map(t => ({ x: h1[t].x * width, y: h1[t].y * height }));
                const tips2 = FINGER_TIPS.map(t => ({ x: h2[t].x * width, y: h2[t].y * height }));
                const allTips = tips1.concat(tips2);

                const cx = allTips.reduce((sum, p) => sum + p.x, 0) / 10;
                const cy = allTips.reduce((sum, p) => sum + p.y, 0) / 10;

                ctx.save();
                ctx.translate(cx, cy);
                ctx.rotate(time * 0.35); // Slow rotation

                ctx.beginPath();
                ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
                ctx.lineWidth = 1.0;

                for (let i = 0; i < 10; i++) {
                    const t1 = { x: allTips[i].x - cx, y: allTips[i].y - cy };
                    const t2 = { x: allTips[(i + 3) % 10].x - cx, y: allTips[(i + 3) % 10].y - cy };
                    ctx.moveTo(t1.x, t1.y);
                    ctx.lineTo(t2.x, t2.y);
                }
                ctx.stroke();
                ctx.restore();
            }
        }
    } else {
        uiGesture.innerText = 'None';
        uiSpread.innerText = '0%';
    }

    // Reset composite operation
    ctx.globalCompositeOperation = 'source-over';
}

/**
 * Initialize MediaPipe Hands
 */
function initMediaPipe() {
    const hands = new Hands({
        locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
    });

    hands.setOptions({
        maxNumHands: 2,
        modelComplexity: 1,
        minDetectionConfidence: 0.72,
        minTrackingConfidence: 0.72
    });

    hands.onResults((results) => {
        // Hands count
        const count = results.multiHandLandmarks ? results.multiHandLandmarks.length : 0;
        uiHands.innerText = count;

        // Calculate hand velocity vector
        if (currentHandsData.length > 0 && results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
            const oldP = currentHandsData[0][8];
            const newP = results.multiHandLandmarks[0][8];
            if (oldP && newP) {
                const dist = Math.hypot(newP.x - oldP.x, newP.y - oldP.y);
                // Lowpass filter for smooth velocity readings
                handVelocity = handVelocity * 0.8 + dist * 0.2;
                uiSpeed.innerText = (handVelocity * 100).toFixed(1);
            }
        } else {
            handVelocity = 0.0;
            uiSpeed.innerText = '0.0';
        }

        // Save current data
        currentHandsData = results.multiHandLandmarks || [];
        
        // Update synthesizer values
        audio.updateHum(currentHandsData);
    });

    // Start Webcam camera capture via CameraUtils
    const camera = new Camera(videoElement, {
        onFrame: async () => {
            await hands.send({ image: videoElement });
        },
        width: 1280,
        height: 720
    });
    camera.start();
}

// Run UI setups on script load
setupUIControls();
