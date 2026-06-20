/**
 * NEON AURA AR - PHYSICS & FX ENGINE
 * Manages background effects (Matrix Rain), particles, shockwaves,
 * electric lightning arcs, and the interactive "Aura Pop" mini-game.
 */

// Global config reference
export const fxConfig = {
    particleDensity: 5,
    matrixDensity: 40, // percentage of screen width columns
    lightningEnabled: true,
    mode: 'visualizer', // visualizer, aurapop, mandala
    theme: 'Rainbow'
};

// Curated colors for themes
export const themes = {
    'Rainbow':   (t, idx, total) => `hsl(${(t * 120 + idx * (360/total)) % 360}, 100%, 65%)`,
    'Cyberpunk': (t, idx, total) => (idx % 2 === 0) ? '#ff0055' : '#00f0ff',
    'Lava':      (t, idx, total) => `hsl(${(15 + Math.sin(t * 0.5) * 10 + idx * 8) % 360}, 100%, ${50 + Math.sin(t * 3 + idx) * 15}%)`,
    'Ocean':     (t, idx, total) => `hsl(${(185 + idx * 15 + Math.sin(t) * 10) % 360}, 100%, 55%)`,
    'Galaxy':    (t, idx, total) => `hsl(${(270 + Math.sin(t * 0.8 + idx) * 40) % 360}, 95%, 60%)`
};

export function getThemeColor(t, idx, total) {
    const fn = themes[fxConfig.theme] || themes['Rainbow'];
    return fn(t, idx, total);
}

/**
 * 1. PARTICLE SYSTEM
 */
export class ParticleSystem {
    constructor() {
        this.particles = [];
    }

    spawn(pos, color, count = 1) {
        for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = 1 + Math.random() * 5;
            this.particles.push({
                x: pos.x,
                y: pos.y,
                vx: Math.cos(angle) * speed + (Math.random() - 0.5) * 2,
                vy: Math.sin(angle) * speed - 1.5, // slightly upwards
                life: 1.0,
                decay: 0.015 + Math.random() * 0.02,
                size: 2 + Math.random() * 3,
                color: color
            });
        }
    }

    update(ctx) {
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.x += p.vx;
            p.y += p.vy;
            p.vy += 0.12; // weak gravity
            p.life -= p.decay;

            if (p.life <= 0) {
                this.particles.splice(i, 1);
            } else {
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
                ctx.fillStyle = p.color;
                ctx.globalAlpha = p.life;
                ctx.fill();
            }
        }
        ctx.globalAlpha = 1.0;
    }
}

/**
 * 2. RIPPLE SYSTEM (SHOCKWAVES)
 */
export class RippleSystem {
    constructor() {
        this.ripples = [];
    }

    spawn(pos, color) {
        this.ripples.push({
            x: pos.x,
            y: pos.y,
            radius: 0,
            maxRadius: 100 + Math.random() * 120,
            life: 1.0,
            color: color
        });
    }

    update(ctx) {
        for (let i = this.ripples.length - 1; i >= 0; i--) {
            const r = this.ripples[i];
            r.radius += (r.maxRadius - r.radius) * 0.12;
            r.life -= 0.025;

            if (r.life <= 0) {
                this.ripples.splice(i, 1);
            } else {
                ctx.beginPath();
                ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
                ctx.strokeStyle = r.color;
                ctx.lineWidth = 3.5 * r.life;
                ctx.globalAlpha = r.life;
                ctx.stroke();
            }
        }
        ctx.globalAlpha = 1.0;
    }
}

/**
 * 3. MATRIX BACKGROUND RAIN
 */
export class MatrixRain {
    constructor(width, height) {
        this.columns = [];
        this.fontSize = 15;
        this.resize(width, height);
    }

    resize(width, height) {
        this.width = width;
        this.height = height;
        const totalCols = Math.floor(width / this.fontSize);
        this.columns = new Array(totalCols).fill(1).map(() => Math.random() * (height / this.fontSize));
    }

    update(bgCtx, time, handSpeed) {
        // Fade trails leaving background slightly transparent
        bgCtx.globalCompositeOperation = 'destination-out';
        bgCtx.fillStyle = `rgba(0, 0, 0, ${0.12 + Math.min(handSpeed * 8, 0.45)})`;
        bgCtx.fillRect(0, 0, this.width, this.height);
        bgCtx.globalCompositeOperation = 'source-over';

        // Draw active columns based on density config
        const color = getThemeColor(time, 1, 1);
        bgCtx.fillStyle = color;
        bgCtx.font = `${this.fontSize}px monospace`;

        const speedMultiplier = 1.0 + (handSpeed * 75); // fast hand movement speeds up matrix
        const densityStep = Math.max(1, Math.round(100 / Math.max(1, fxConfig.matrixDensity)));

        for (let i = 0; i < this.columns.length; i++) {
            // Skip columns based on density parameter
            if (i % densityStep !== 0) continue;

            if (Math.random() > 0.94) {
                // Katakana characters range
                const char = String.fromCharCode(0x30A0 + Math.random() * 96);
                bgCtx.fillText(char, i * this.fontSize, this.columns[i] * this.fontSize);
            }

            this.columns[i] += (0.4 + Math.random() * 0.6) * speedMultiplier;

            // Reset when column falls off bottom
            if (this.columns[i] * this.fontSize > this.height && Math.random() > 0.94) {
                this.columns[i] = 0;
            }
        }
    }
}

/**
 * 4. FRACTAL LIGHTNING GENERATOR
 */
export class LightningRenderer {
    static draw(ctx, start, end, displace, minLength, color) {
        ctx.shadowBlur = 15;
        ctx.shadowColor = color;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.5;
        
        ctx.beginPath();
        this._subdivide(ctx, start, end, displace, minLength);
        ctx.stroke();
        
        ctx.shadowBlur = 0; // reset
    }

    static _subdivide(ctx, p1, p2, displace, minLength) {
        const dx = p2.x - p1.x;
        const dy = p2.y - p1.y;
        const dist = Math.hypot(dx, dy);

        if (dist < minLength) {
            if (ctx.moveTo) {
                ctx.lineTo(p2.x, p2.y);
            }
        } else {
            const midX = (p1.x + p2.x) / 2;
            const midY = (p1.y + p2.y) / 2;

            // Perpendicular displacement vector
            const px = -dy / dist;
            const py = dx / dist;

            // Shift midpoint perpendicular to vector
            const offset = (Math.random() - 0.5) * displace * dist;
            const mid = {
                x: midX + px * offset,
                y: midY + py * offset
            };

            this._subdivide(ctx, p1, mid, displace, minLength);
            this._subdivide(ctx, mid, p2, displace, minLength);
        }
    }
}

/**
 * 5. AURA POP MINI-GAME ENGINE
 */
export class AuraPopGame {
    constructor(width, height) {
        this.width = width;
        this.height = height;
        this.bubbles = [];
        this.score = 0;
        this.lastSpawnTime = 0;
        this.combo = 0;
        this.lastPopTime = 0;
    }

    resize(width, height) {
        this.width = width;
        this.height = height;
    }

    spawnBubble(time) {
        const size = 35 + Math.random() * 25;
        const margin = 100;
        
        this.bubbles.push({
            id: Math.random().toString(),
            x: margin + Math.random() * (this.width - margin * 2),
            y: this.height + size, // start below screen
            vy: -(1.5 + Math.random() * 2.5), // float up
            radius: size,
            pulseScale: 1.0,
            pulseDir: 1,
            color: `hsl(${Math.random() * 360}, 100%, 60%)`,
            life: 1.0
        });
        
        this.lastSpawnTime = time;
    }

    update(ctx, time, handLandmarks, onPop) {
        // Spawn bubbles every 2.0 seconds if count < 4
        if (time - this.lastSpawnTime > 2.0 && this.bubbles.length < 5) {
            this.spawnBubble(time);
        }

        // Draw and update bubbles
        for (let i = this.bubbles.length - 1; i >= 0; i--) {
            const b = this.bubbles[i];
            b.y += b.vy;
            
            // Pulse effect
            b.pulseScale += 0.005 * b.pulseDir;
            if (b.pulseScale > 1.15) b.pulseDir = -1;
            if (b.pulseScale < 0.85) b.pulseDir = 1;

            // Remove if floated off top of screen
            if (b.y + b.radius < 0) {
                this.bubbles.splice(i, 1);
                this.combo = 0; // break combo
                continue;
            }

            // Check collision with hand fingertips (Landmarks 4, 8, 12, 16, 20)
            let popped = false;
            if (handLandmarks && handLandmarks.length > 0) {
                const tips = [4, 8, 12, 16, 20];
                for (const hand of handLandmarks) {
                    for (const tipIdx of tips) {
                        const tip = hand[tipIdx];
                        // Map tip to screen coordinates (flipped X coordinate mapping done in main)
                        const tipX = tip.x * this.width;
                        const tipY = tip.y * this.height;

                        const dist = Math.hypot(b.x - tipX, b.y - tipY);
                        if (dist < b.radius * b.pulseScale + 12) {
                            popped = true;
                            break;
                        }
                    }
                    if (popped) break;
                }
            }

            if (popped) {
                // Pop Bubble!
                const now = performance.now();
                if (now - this.lastPopTime < 800) {
                    this.combo++;
                } else {
                    this.combo = 1;
                }
                this.lastPopTime = now;

                const points = 10 * this.combo;
                this.score += points;

                // Fire callback (for triggering sound pop)
                onPop({
                    x: b.x,
                    y: b.y,
                    color: b.color,
                    points: points,
                    combo: this.combo
                });

                this.bubbles.splice(i, 1);
                continue;
            }

            // Draw bubble with glassmorphic neon style
            ctx.save();
            ctx.shadowBlur = 20;
            ctx.shadowColor = b.color;
            ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
            ctx.strokeStyle = b.color;
            ctx.lineWidth = 3.5;

            ctx.beginPath();
            ctx.arc(b.x, b.y, b.radius * b.pulseScale, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            // Bubble sheen/highlight
            ctx.beginPath();
            ctx.ellipse(b.x - b.radius*0.35, b.y - b.radius*0.35, b.radius * 0.2, b.radius * 0.1, Math.PI / 4, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
            ctx.fill();

            // Display combo pop score indicator
            ctx.shadowBlur = 0;
            ctx.restore();
        }

        // Draw Score UI overlay directly on screen
        ctx.save();
        ctx.fillStyle = '#ffffff';
        ctx.font = '800 20px "Outfit", sans-serif';
        ctx.fillText(`SCORE: ${this.score}`, 30, this.height - 30);
        if (this.combo > 1) {
            ctx.fillStyle = getThemeColor(time, 1, 1);
            ctx.fillText(`${this.combo}x COMBO!`, 30, this.height - 60);
        }
        ctx.restore();
    }
}
