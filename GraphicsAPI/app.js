// ============================================================================
// Particle Painter - Graphics Pipeline Demo
// ============================================================================
// An interactive particle painting app that shows off the three stages of
// the graphics pipeline: application, geometry, and rasterization.
// ============================================================================

// ============================================================================
// PARTICLE CLASS
// ============================================================================
// Each particle is its own little object with position, velocity, and color

class Particle {
    constructor(x, y, type = 'standard') {
        // Starting position
        this.x = x;
        this.y = y;
        
        // Set up the particle based on what type it is
        this.type = type;
        
        // Different types behave differently
        if (type === 'floater') {
            // Floaters rise up slowly and stick around longer
            this.vx = (Math.random() - 0.5) * 30;
            this.vy = -20 - Math.random() * 30; // negative means up
            this.radius = 2 + Math.random() * 2;
            this.life = 2.0 + Math.random() * 1.0;
            this.gravity = -10; // negative gravity = floats up
        } else if (type === 'spark') {
            // Sparks shoot out fast in random directions and fade quickly
            const angle = Math.random() * Math.PI * 2;
            const speed = 100 + Math.random() * 100;
            this.vx = Math.cos(angle) * speed;
            this.vy = Math.sin(angle) * speed;
            this.radius = 1 + Math.random();
            this.life = 0.3 + Math.random() * 0.3;
            this.gravity = 50;
        } else {
            // Standard particles fall down with normal gravity
            this.vx = (Math.random() - 0.5) * 50;
            this.vy = -10 - Math.random() * 20;
            this.radius = 3 + Math.random() * 3;
            this.life = 1.5 + Math.random() * 1.0;
            this.gravity = 80;
        }
        
        // Color and transparency
        this.color = 'rgb(255, 255, 255)'; // gets set later by the particle system
        this.alpha = 1.0;
        
        // Track how long this particle lives
        this.maxLife = this.life;
    }

    // Update the particle's position and properties (Geometry Stage stuff)
    update(deltaTime) {
        // Gravity pulls the particle down (or up for floaters)
        this.vy += this.gravity * deltaTime;
        
        // Move the particle based on its velocity
        this.x += this.vx * deltaTime;
        this.y += this.vy * deltaTime;
        
        // Slow down a bit over time (air resistance)
        this.vx *= 0.99;
        this.vy *= 0.99;
        
        // Particle gets older
        this.life -= deltaTime;
        
        // Fade out as it dies
        this.alpha = Math.max(0, this.life / this.maxLife);
    }

    // Draw the particle to the canvas (Rasterization Stage)
    draw(ctx) {
        // Save current canvas state so we don't mess up other drawings
        ctx.save();
        
        // Make it transparent based on how much life is left
        ctx.globalAlpha = this.alpha;
        
        // Add a glow effect - looks way cooler
        ctx.shadowBlur = this.radius * 3;
        ctx.shadowColor = this.color;
        
        // Draw the main particle circle
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fill();
        
        // Add a bright center if the particle is still pretty alive
        if (this.alpha > 0.3) {
            ctx.shadowBlur = this.radius * 5;
            ctx.globalAlpha = this.alpha * 0.6;
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.radius * 0.5, 0, Math.PI * 2);
            ctx.fill();
        }
        
        // Put the canvas state back to normal
        ctx.restore();
    }

    // Check if this particle is done for
    isDead() {
        return this.life <= 0;
    }
}

// ============================================================================
// PARTICLE SYSTEM CLASS
// ============================================================================
// Keeps track of all the particles and manages them

class ParticleSystem {
    constructor(maxParticles = 1000) {
        this.particles = [];
        this.maxParticles = maxParticles;
        this.emissionRate = 5; // how many particles to spawn per frame
    }

    // Make a new particle and add it to the list
    addParticle(x, y, type = 'standard', canvasWidth = 800, canvasHeight = 600) {
        // If we're at the limit, remove the oldest one first
        if (this.particles.length >= this.maxParticles) {
            this.particles.shift();
        }
        
        // Create the new particle
        const particle = new Particle(x, y, type);
        
        // Pick a color based on where the mouse is - creates a rainbow effect
        const hueFromX = (x / canvasWidth) * 360;
        const hueShift = (y / canvasHeight) * 60; // Y position adds some variation
        const hue = (hueFromX + hueShift) % 360;
        
        // Tweak the color a bit depending on particle type
        let saturation = 80;
        let lightness = 60;
        
        if (type === 'floater') {
            saturation = 70;
            lightness = 70; // floaters are a bit lighter
        } else if (type === 'spark') {
            saturation = 90;
            lightness = 65; // sparks are brighter
        }
        
        particle.color = `hsl(${hue}, ${saturation}%, ${lightness}%)`;
        
        // Add it to our collection
        this.particles.push(particle);
    }

    // Update all particles (happens in Application Stage)
    update(deltaTime) {
        // Update each particle
        for (let i = 0; i < this.particles.length; i++) {
            this.particles[i].update(deltaTime);
        }
        
        // Get rid of dead particles
        this.particles = this.particles.filter(particle => !particle.isDead());
    }

    // Draw all particles (happens in Rasterization Stage)
    draw(ctx) {
        // Render each one
        for (let i = 0; i < this.particles.length; i++) {
            this.particles[i].draw(ctx);
        }
    }

    // Clear out all particles
    clear() {
        this.particles = [];
    }
}

// ============================================================================
// INPUT MANAGER CLASS
// ============================================================================
// Handles mouse input from the user

class InputManager {
    constructor() {
        this.mouseX = 0;
        this.mouseY = 0;
        this.isMouseDown = false;
        this.mouseInCanvas = false;
    }

    // Set up all the mouse event listeners
    setupListeners(canvas) {
        // Track where the mouse is
        canvas.addEventListener('mousemove', (e) => {
            const rect = canvas.getBoundingClientRect();
            this.mouseX = e.clientX - rect.left;
            this.mouseY = e.clientY - rect.top;
        });

        // Mouse button pressed - start painting
        canvas.addEventListener('mousedown', () => {
            this.isMouseDown = true;
        });

        // Mouse button released - stop painting
        canvas.addEventListener('mouseup', () => {
            this.isMouseDown = false;
        });

        // Mouse entered the canvas
        canvas.addEventListener('mouseenter', () => {
            this.mouseInCanvas = true;
        });

        // Mouse left the canvas - stop painting
        canvas.addEventListener('mouseleave', () => {
            this.mouseInCanvas = false;
            this.isMouseDown = false;
        });
    }

    // Get the current mouse position
    getMousePosition() {
        return { x: this.mouseX, y: this.mouseY };
    }

    // Check if we should be creating particles right now
    isEmitting() {
        return this.isMouseDown && this.mouseInCanvas;
    }
}

// ============================================================================
// GAME CLASS
// ============================================================================
// The main controller that runs everything

class Game {
    constructor() {
        this.canvas = null;
        this.ctx = null;
        this.particleSystem = null;
        this.inputManager = null;
        this.lastTime = 0;
        this.isRunning = false;
    }

    // Set everything up
    init() {
        // Grab the canvas element
        this.canvas = document.getElementById('canvas');
        if (!this.canvas) {
            console.error('Canvas element not found!');
            return false;
        }

        this.ctx = this.canvas.getContext('2d');
        if (!this.ctx) {
            console.error('Could not get 2D context!');
            return false;
        }

        // Create our game systems
        this.particleSystem = new ParticleSystem(1000);
        this.inputManager = new InputManager();
        this.inputManager.setupListeners(this.canvas);

        // Hook up the clear button
        const clearBtn = document.getElementById('clearBtn');
        if (clearBtn) {
            clearBtn.addEventListener('click', () => {
                // Quick visual feedback
                clearBtn.classList.add('clearing');
                
                // Clear everything
                this.reset();
                
                // Remove the feedback after the animation
                setTimeout(() => {
                    clearBtn.classList.remove('clearing');
                }, 300);
            });
        }

        console.log('Game initialized successfully');
        return true;
    }

    // The main game loop - runs continuously
    gameLoop(currentTime) {
        if (!this.isRunning) return;

        // Figure out how much time has passed since last frame
        let deltaTime = (currentTime - this.lastTime) / 1000; // convert to seconds
        
        // Cap the delta time so we don't get huge jumps if the tab was inactive
        if (deltaTime > 0.1) {
            deltaTime = 0.016; // about 60 FPS
        }
        
        this.lastTime = currentTime;

        // Run through all three pipeline stages
        this.applicationStage(deltaTime);
        this.geometryStage(deltaTime);
        this.rasterizationStage();

        // Keep it going
        requestAnimationFrame((time) => this.gameLoop(time));
    }

    // ========================================================================
    // APPLICATION STAGE
    // ========================================================================
    // This is where we handle input and decide what needs to happen.
    // Basically the "brain" of the app - it figures out what the user wants
    // and updates the game state accordingly.
    
    applicationStage(deltaTime) {
        // If the user is holding down the mouse button, create particles
        if (this.inputManager.isEmitting()) {
            const pos = this.inputManager.getMousePosition();
            
            // Spawn several particles per frame to make a nice brush effect
            for (let i = 0; i < this.particleSystem.emissionRate; i++) {
                // Add a bit of randomness so they don't all spawn in the exact same spot
                const offsetX = (Math.random() - 0.5) * 10;
                const offsetY = (Math.random() - 0.5) * 10;
                
                // Pick a random particle type - mostly standard, some floaters, few sparks
                const rand = Math.random();
                let type = 'standard';
                if (rand > 0.85) {
                    type = 'spark';
                } else if (rand > 0.60) {
                    type = 'floater';
                }
                
                // Create the particle at the mouse position
                this.particleSystem.addParticle(
                    pos.x + offsetX,
                    pos.y + offsetY,
                    type,
                    this.canvas.width,
                    this.canvas.height
                );
            }
        }
        
        // Update all particles and remove the dead ones
        this.particleSystem.update(deltaTime);
    }

    // ========================================================================
    // GEOMETRY STAGE
    // ========================================================================
    // This is where all the math happens - calculating positions, applying
    // physics like gravity and velocity, figuring out where things should be.
    // No actual drawing here, just number crunching.
    
    geometryStage(deltaTime) {
        // The geometry calculations actually happen inside each particle's
        // update() method (which gets called by particleSystem.update() above).
        // In a bigger game engine you might separate the state management from
        // the position calculations, but for this demo they're combined for
        // simplicity.
        // 
        // The key thing is that the pipeline stages are conceptually separate
        // even if the code overlaps a bit in implementation.
    }

    // ========================================================================
    // RASTERIZATION STAGE
    // ========================================================================
    // This is where we actually put pixels on the screen. We take all the
    // positions we calculated in the geometry stage and draw them using
    // Canvas API calls.
    
    rasterizationStage() {
        // Draw a nice gradient background
        const gradient = this.ctx.createRadialGradient(
            this.canvas.width / 2, 
            this.canvas.height / 2, 
            0,
            this.canvas.width / 2, 
            this.canvas.height / 2, 
            this.canvas.width * 0.7
        );
        gradient.addColorStop(0, '#1a1a2e');
        gradient.addColorStop(1, '#0f0f1e');
        
        // Clear the canvas with the gradient
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        // Draw all the particles
        this.particleSystem.draw(this.ctx);
    }

    // Start the game loop
    start() {
        if (this.isRunning) return;
        
        this.isRunning = true;
        this.lastTime = performance.now();
        requestAnimationFrame((time) => this.gameLoop(time));
        console.log('Game loop started');
    }

    // Stop the game loop
    stop() {
        this.isRunning = false;
        console.log('Game loop stopped');
    }

    // Clear everything and start fresh
    reset() {
        this.particleSystem.clear();
        
        // Redraw the background
        const gradient = this.ctx.createRadialGradient(
            this.canvas.width / 2, 
            this.canvas.height / 2, 
            0,
            this.canvas.width / 2, 
            this.canvas.height / 2, 
            this.canvas.width * 0.7
        );
        gradient.addColorStop(0, '#1a1a2e');
        gradient.addColorStop(1, '#0f0f1e');
        
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        console.log('Canvas cleared');
    }
}

// ============================================================================
// APPLICATION ENTRY POINT
// ============================================================================
// Start everything up when the page loads

let game;

window.addEventListener('DOMContentLoaded', () => {
    game = new Game();
    
    if (game.init()) {
        game.start();
    } else {
        console.error('Failed to initialize game');
    }
});
