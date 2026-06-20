/**
 * NEON AURA AR - AUDIO ENGINE
 * Modulates synthesis parameters in real-time based on hand tracking telemetry.
 */

class AudioEngine {
    constructor() {
        this.ctx = null;
        this.masterGain = null;
        this.humOsc = null;
        this.humFilter = null;
        this.humGain = null;
        this.delayNode = null;
        this.delayFeedback = null;
        this.delayGain = null;
        
        // Settings/State
        this.config = {
            volume: 0.5,
            waveform: 'sine',
            delayEnabled: true
        };
        
        this.isActive = false;
    }

    /**
     * Safe initialization on user interaction
     */
    init() {
        if (this.isActive) return;
        
        try {
            const AudioCtxClass = window.AudioContext || window.webkitAudioContext;
            this.ctx = new AudioCtxClass();
            
            // 1. Master Gain
            this.masterGain = this.ctx.createGain();
            this.masterGain.gain.setValueAtTime(this.config.volume, this.ctx.currentTime);
            this.masterGain.connect(this.ctx.destination);

            // 2. Setup Delay/Echo Send Effect
            this.setupDelayEffect();

            // 3. Continuous Hand Hum Synthesizer
            this.setupHumSynth();

            this.isActive = true;
            console.log("Audio Engine successfully initialized.");
        } catch (e) {
            console.error("Failed to initialize Web Audio API:", e);
        }
    }

    setupDelayEffect() {
        this.delayNode = this.ctx.createDelay(1.0);
        this.delayFeedback = this.ctx.createGain();
        this.delayGain = this.ctx.createGain();

        // 300ms feedback delay
        this.delayNode.delayTime.setValueAtTime(0.3, this.ctx.currentTime);
        this.delayFeedback.gain.setValueAtTime(0.4, this.ctx.currentTime);
        this.delayGain.gain.setValueAtTime(0.25, this.ctx.currentTime);

        // Feedback loop: Delay -> Feedback Gain -> Delay
        this.delayNode.connect(this.delayFeedback);
        this.delayFeedback.connect(this.delayNode);

        // Send Output: Delay Gain -> Master Output
        this.delayGain.connect(this.masterGain);
        this.delayNode.connect(this.delayGain);
    }

    setupHumSynth() {
        this.humOsc = this.ctx.createOscillator();
        this.humFilter = this.ctx.createBiquadFilter();
        this.humGain = this.ctx.createGain();

        // Oscillator settings
        this.humOsc.type = this.config.waveform;
        this.humOsc.frequency.setValueAtTime(100, this.ctx.currentTime); // Low baseline hum

        // Filter settings (Warm Lowpass)
        this.humFilter.type = 'lowpass';
        this.humFilter.frequency.setValueAtTime(400, this.ctx.currentTime);
        this.humFilter.Q.setValueAtTime(4, this.ctx.currentTime);

        // Gain (starts muted)
        this.humGain.gain.setValueAtTime(0, this.ctx.currentTime);

        // Connections: Osc -> Filter -> Gain -> Master Out
        this.humOsc.connect(this.humFilter);
        this.humFilter.connect(this.humGain);
        this.humGain.connect(this.masterGain);

        this.humOsc.start();
    }

    /**
     * Set master volume
     * @param {number} vol - volume between 0 and 1
     */
    setVolume(vol) {
        this.config.volume = Math.max(0, Math.min(1, vol));
        if (this.masterGain && this.ctx) {
            this.masterGain.gain.setTargetAtTime(this.config.volume, this.ctx.currentTime, 0.05);
        }
    }

    /**
     * Change continuous oscillator shape
     * @param {string} type - 'sine', 'triangle', 'sawtooth', 'square'
     */
    setWaveform(type) {
        this.config.waveform = type;
        if (this.humOsc) {
            this.humOsc.type = type;
        }
    }

    /**
     * Toggle echo send
     * @param {boolean} enabled
     */
    setDelayEnabled(enabled) {
        this.config.delayEnabled = enabled;
        if (this.delayGain && this.ctx) {
            const targetGain = enabled ? 0.25 : 0.0;
            this.delayGain.gain.setTargetAtTime(targetGain, this.ctx.currentTime, 0.1);
        }
    }

    /**
     * Modulate ambient hum based on hand distance and relative locations
     */
    updateHum(hands) {
        if (!this.isActive || !this.humGain || !this.humOsc || !this.humFilter) return;

        if (hands.length === 0) {
            // Smoothly fade out hum when no hands are present
            this.humGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.15);
            return;
        }

        // If only 1 hand, modulate volume and filter frequency by its relative position
        if (hands.length === 1) {
            const h = hands[0];
            // Y position (0 at top, 1 at bottom): lower Y = higher pitch/cutoff
            const heightFactor = 1 - h[8].y; // 0 to 1
            const xFactor = h[8].x; // 0 to 1 (left to right)
            
            const targetFreq = 80 + heightFactor * 150; // Pitch range 80Hz - 230Hz
            const targetCutoff = 200 + heightFactor * 800; // Lowpass cutoff 200Hz - 1000Hz
            const targetVol = 0.05 + (1 - Math.abs(xFactor - 0.5) * 2) * 0.05; // Louder in middle

            this.humOsc.frequency.setTargetAtTime(targetFreq, this.ctx.currentTime, 0.1);
            this.humFilter.frequency.setTargetAtTime(targetCutoff, this.ctx.currentTime, 0.1);
            this.humGain.gain.setTargetAtTime(targetVol, this.ctx.currentTime, 0.1);
            return;
        }

        // If 2 hands, base modulation on distance between them
        if (hands.length >= 2) {
            const p1 = hands[0][8]; // Index tip 1
            const p2 = hands[1][8]; // Index tip 2
            
            const dx = p1.x - p2.x;
            const dy = p1.y - p2.y;
            const dist = Math.hypot(dx, dy);

            // Closer hands = Higher frequency and brighter sound (filter cutoff opens)
            const proximity = 1 - Math.min(dist, 0.8); // 0 to 1
            const avgY = 1 - (p1.y + p2.y) / 2; // average height

            const targetFreq = 100 + proximity * 350 + avgY * 100;
            const targetCutoff = 300 + proximity * 1500;
            const targetVol = 0.06 + proximity * 0.14; // Up to 0.2 volume for hum

            this.humOsc.frequency.setTargetAtTime(targetFreq, this.ctx.currentTime, 0.1);
            this.humFilter.frequency.setTargetAtTime(targetCutoff, this.ctx.currentTime, 0.08);
            this.humGain.gain.setTargetAtTime(targetVol, this.ctx.currentTime, 0.1);
        }
    }

    /**
     * Trigger a neon electric discharge sound (Pinch gesture)
     */
    triggerZap() {
        if (!this.isActive || !this.ctx) return;

        const osc = this.ctx.createOscillator();
        const filter = this.ctx.createBiquadFilter();
        const gainNode = this.ctx.createGain();

        // Waveform profile: Sawtooth for buzzy, electric timbre
        osc.type = 'sawtooth';
        
        // Fast pitch decay: 1200Hz down to 60Hz
        osc.frequency.setValueAtTime(1200, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(60, this.ctx.currentTime + 0.12);

        // Resonant high-pass filter to sound sharp and electric
        filter.type = 'highpass';
        filter.frequency.setValueAtTime(300, this.ctx.currentTime);
        filter.Q.setValueAtTime(6, this.ctx.currentTime);

        // Exponential volume decay
        gainNode.gain.setValueAtTime(0.4, this.ctx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.15);

        // Connections: Osc -> Filter -> Gain
        osc.connect(filter);
        filter.connect(gainNode);
        
        // Main Output
        gainNode.connect(this.masterGain);

        // Send to Delay loop if enabled
        if (this.config.delayEnabled && this.delayNode) {
            gainNode.connect(this.delayNode);
        }

        osc.start();
        osc.stop(this.ctx.currentTime + 0.18);
    }

    /**
     * Play a synth pop bubble sound (Aura Pop Game)
     * @param {number} pitchFactor - 0.5 to 1.5 multiplier on baseline bubble pitch
     */
    triggerPop(pitchFactor = 1.0) {
        if (!this.isActive || !this.ctx) return;

        const osc = this.ctx.createOscillator();
        const gainNode = this.ctx.createGain();

        osc.type = 'triangle'; // Pure, warm chirp
        
        // Bubble sound: rapid sweep upwards in pitch
        const startFreq = 400 * pitchFactor;
        const endFreq = 900 * pitchFactor;
        
        osc.frequency.setValueAtTime(startFreq, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(endFreq, this.ctx.currentTime + 0.08);

        gainNode.gain.setValueAtTime(0.3, this.ctx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.08);

        osc.connect(gainNode);
        gainNode.connect(this.masterGain);

        osc.start();
        osc.stop(this.ctx.currentTime + 0.09);
    }
}

export const audio = new AudioEngine();
