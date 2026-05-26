// Simple test file to verify Game class functionality
// Run with: node test-game-class.js

// Mock DOM elements for testing
class MockCanvas {
    constructor() {
        this.width = 800;
        this.height = 600;
        this.eventListeners = {};
    }
    
    getContext(type) {
        if (type === '2d') {
            return new MockCanvasContext();
        }
        return null;
    }
    
    addEventListener(event, handler) {
        if (!this.eventListeners[event]) {
            this.eventListeners[event] = [];
        }
        this.eventListeners[event].push(handler);
    }
}

class MockCanvasContext {
    constructor() {
        this.operations = [];
    }
    
    save() { this.operations.push('save'); }
    restore() { this.operations.push('restore'); }
    beginPath() { this.operations.push('beginPath'); }
    arc(x, y, r, start, end) { this.operations.push(`arc(${x},${y},${r})`); }
    fill() { this.operations.push('fill'); }
    fillRect(x, y, w, h) { this.operations.push(`fillRect(${x},${y},${w},${h})`); }
    set globalAlpha(val) { this.operations.push(`globalAlpha=${val}`); }
    set fillStyle(val) { this.fillStyleValue = val; this.operations.push(`fillStyle=${val}`); }
}

class MockButton {
    constructor() {
        this.eventListeners = {};
    }
    
    addEventListener(event, handler) {
        if (!this.eventListeners[event]) {
            this.eventListeners[event] = [];
        }
        this.eventListeners[event].push(handler);
    }
    
    click() {
        if (this.eventListeners['click']) {
            this.eventListeners['click'].forEach(handler => handler());
        }
    }
}

// Mock document
global.document = {
    getElementById: (id) => {
        if (id === 'canvas') {
            return new MockCanvas();
        } else if (id === 'clearBtn') {
            return new MockButton();
        }
        return null;
    }
};

// Mock performance
global.performance = {
    now: () => Date.now()
};

// Mock requestAnimationFrame
global.requestAnimationFrame = (callback) => {
    setTimeout(() => callback(performance.now()), 16);
    return 1;
};

// Copy classes from app.js
class Particle {
    constructor(x, y, type = 'standard') {
        this.x = x;
        this.y = y;
        this.type = type;
        
        if (type === 'floater') {
            this.vx = (Math.random() - 0.5) * 30;
            this.vy = -20 - Math.random() * 30;
            this.radius = 2 + Math.random() * 2;
            this.life = 2.0 + Math.random() * 1.0;
            this.gravity = -10;
        } else if (type === 'spark') {
            const angle = Math.random() * Math.PI * 2;
            const speed = 100 + Math.random() * 100;
            this.vx = Math.cos(angle) * speed;
            this.vy = Math.sin(angle) * speed;
            this.radius = 1 + Math.random();
            this.life = 0.3 + Math.random() * 0.3;
            this.gravity = 50;
        } else {
            this.vx = (Math.random() - 0.5) * 50;
            this.vy = -10 - Math.random() * 20;
            this.radius = 3 + Math.random() * 3;
            this.life = 1.5 + Math.random() * 1.0;
            this.gravity = 80;
        }
        
        this.color = 'rgb(255, 255, 255)';
        this.alpha = 1.0;
        this.maxLife = this.life;
    }

    update(deltaTime) {
        this.vy += this.gravity * deltaTime;
        this.x += this.vx * deltaTime;
        this.y += this.vy * deltaTime;
        this.vx *= 0.99;
        this.vy *= 0.99;
        this.life -= deltaTime;
        this.alpha = Math.max(0, this.life / this.maxLife);
    }

    draw(ctx) {
        ctx.save();
        ctx.globalAlpha = this.alpha;
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fill();
        
        if (this.alpha > 0.5) {
            ctx.globalAlpha = this.alpha * 0.3;
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.radius * 1.5, 0, Math.PI * 2);
            ctx.fill();
        }
        
        ctx.restore();
    }

    isDead() {
        return this.life <= 0;
    }
}

class ParticleSystem {
    constructor(maxParticles = 1000) {
        this.particles = [];
        this.maxParticles = maxParticles;
        this.emissionRate = 5;
    }

    addParticle(x, y, type = 'standard', canvasWidth = 800, canvasHeight = 600) {
        if (this.particles.length >= this.maxParticles) {
            this.particles.shift();
        }
        
        const particle = new Particle(x, y, type);
        const hueFromX = (x / canvasWidth) * 360;
        const hueShift = (y / canvasHeight) * 60;
        const hue = (hueFromX + hueShift) % 360;
        
        let saturation = 80;
        let lightness = 60;
        
        if (type === 'floater') {
            saturation = 70;
            lightness = 70;
        } else if (type === 'spark') {
            saturation = 90;
            lightness = 65;
        }
        
        particle.color = `hsl(${hue}, ${saturation}%, ${lightness}%)`;
        this.particles.push(particle);
    }

    update(deltaTime) {
        for (let i = 0; i < this.particles.length; i++) {
            this.particles[i].update(deltaTime);
        }
        this.particles = this.particles.filter(particle => !particle.isDead());
    }

    draw(ctx) {
        for (let i = 0; i < this.particles.length; i++) {
            this.particles[i].draw(ctx);
        }
    }

    clear() {
        this.particles = [];
    }
}

class InputManager {
    constructor() {
        this.mouseX = 0;
        this.mouseY = 0;
        this.isMouseDown = false;
        this.mouseInCanvas = false;
    }

    setupListeners(canvas) {
        canvas.addEventListener('mousemove', (e) => {
            const rect = { left: 0, top: 0 };
            this.mouseX = (e.clientX || 0) - rect.left;
            this.mouseY = (e.clientY || 0) - rect.top;
        });

        canvas.addEventListener('mousedown', (e) => {
            this.isMouseDown = true;
        });

        canvas.addEventListener('mouseup', (e) => {
            this.isMouseDown = false;
        });

        canvas.addEventListener('mouseenter', (e) => {
            this.mouseInCanvas = true;
        });

        canvas.addEventListener('mouseleave', (e) => {
            this.mouseInCanvas = false;
            this.isMouseDown = false;
        });
    }

    getMousePosition() {
        return { x: this.mouseX, y: this.mouseY };
    }

    isEmitting() {
        return this.isMouseDown && this.mouseInCanvas;
    }
}

class Game {
    constructor() {
        this.canvas = null;
        this.ctx = null;
        this.particleSystem = null;
        this.inputManager = null;
        this.lastTime = 0;
        this.isRunning = false;
    }

    init() {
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

        this.particleSystem = new ParticleSystem(1000);
        this.inputManager = new InputManager();
        this.inputManager.setupListeners(this.canvas);

        const clearBtn = document.getElementById('clearBtn');
        if (clearBtn) {
            clearBtn.addEventListener('click', () => this.reset());
        }

        return true;
    }

    gameLoop(currentTime) {
        if (!this.isRunning) return;

        const deltaTime = (currentTime - this.lastTime) / 1000;
        this.lastTime = currentTime;

        this.applicationStage(deltaTime);
        this.geometryStage(deltaTime);
        this.rasterizationStage();

        requestAnimationFrame((time) => this.gameLoop(time));
    }

    applicationStage(deltaTime) {
        if (this.inputManager.isEmitting()) {
            const pos = this.inputManager.getMousePosition();
            
            for (let i = 0; i < this.particleSystem.emissionRate; i++) {
                const offsetX = (Math.random() - 0.5) * 10;
                const offsetY = (Math.random() - 0.5) * 10;
                
                const rand = Math.random();
                let type = 'standard';
                if (rand > 0.85) {
                    type = 'spark';
                } else if (rand > 0.60) {
                    type = 'floater';
                }
                
                this.particleSystem.addParticle(
                    pos.x + offsetX,
                    pos.y + offsetY,
                    type,
                    this.canvas.width,
                    this.canvas.height
                );
            }
        }
        
        this.particleSystem.update(deltaTime);
    }

    geometryStage(deltaTime) {
        // Geometry calculations happen in Particle.update()
    }

    rasterizationStage() {
        this.ctx.fillStyle = '#0f0f1e';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        this.particleSystem.draw(this.ctx);
    }

    start() {
        if (this.isRunning) return;
        
        this.isRunning = true;
        this.lastTime = performance.now();
        requestAnimationFrame((time) => this.gameLoop(time));
    }

    stop() {
        this.isRunning = false;
    }

    reset() {
        this.particleSystem.clear();
        this.ctx.fillStyle = '#0f0f1e';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    }
}

// Test suite
console.log('=== Game Class Tests ===\n');

let testsPassed = 0;
let testsFailed = 0;

function assert(condition, message) {
    if (condition) {
        console.log('✓', message);
        testsPassed++;
    } else {
        console.log('✗', message);
        testsFailed++;
    }
}

// Test 1: Game initialization
console.log('Test 1: Game Initialization');
const game = new Game();
assert(game.canvas === null, 'Game starts with null canvas');
assert(game.ctx === null, 'Game starts with null context');
assert(game.isRunning === false, 'Game starts not running');
const initResult = game.init();
assert(initResult === true, 'Game initializes successfully');
assert(game.canvas !== null, 'Canvas is set after init');
assert(game.ctx !== null, 'Context is set after init');
assert(game.particleSystem !== null, 'ParticleSystem is created');
assert(game.inputManager !== null, 'InputManager is created');
console.log();

// Test 2: Game start/stop
console.log('Test 2: Game Start/Stop');
const game2 = new Game();
game2.init();
assert(game2.isRunning === false, 'Game not running initially');
game2.start();
assert(game2.isRunning === true, 'Game running after start');
game2.stop();
assert(game2.isRunning === false, 'Game stopped after stop');
console.log();

// Test 3: Game reset
console.log('Test 3: Game Reset');
const game3 = new Game();
game3.init();
game3.particleSystem.addParticle(100, 100);
game3.particleSystem.addParticle(200, 200);
assert(game3.particleSystem.particles.length === 2, 'Particles added');
game3.reset();
assert(game3.particleSystem.particles.length === 0, 'Particles cleared after reset');
console.log();

// Test 4: Application stage with input
console.log('Test 4: Application Stage');
const game4 = new Game();
game4.init();
game4.inputManager.isMouseDown = true;
game4.inputManager.mouseInCanvas = true;
game4.inputManager.mouseX = 400;
game4.inputManager.mouseY = 300;
const initialCount = game4.particleSystem.particles.length;
game4.applicationStage(0.016);
assert(game4.particleSystem.particles.length > initialCount, 'Particles created when emitting');
console.log();

// Test 5: Rasterization stage
console.log('Test 5: Rasterization Stage');
const game5 = new Game();
game5.init();
game5.particleSystem.addParticle(100, 100);
game5.rasterizationStage();
assert(game5.ctx.operations.some(op => op.includes('fillRect')), 'Canvas cleared in rasterization');
console.log();

// Test 6: Clear button functionality
console.log('Test 6: Clear Button');
const game6 = new Game();
game6.init();
game6.particleSystem.addParticle(100, 100);
game6.particleSystem.addParticle(200, 200);
assert(game6.particleSystem.particles.length === 2, 'Particles added before clear');
// Directly call reset to test the functionality
game6.reset();
assert(game6.particleSystem.particles.length === 0, 'Reset method clears particles');
console.log();

// Test 7: Pipeline stages execute in order
console.log('Test 7: Pipeline Stages');
const game7 = new Game();
game7.init();
game7.inputManager.isMouseDown = true;
game7.inputManager.mouseInCanvas = true;
game7.inputManager.mouseX = 400;
game7.inputManager.mouseY = 300;

// Add a particle and run through pipeline
game7.applicationStage(0.016);
const particleCount = game7.particleSystem.particles.length;
assert(particleCount > 0, 'Application stage creates particles');

game7.geometryStage(0.016);
// Geometry stage doesn't change particle count, just positions

game7.rasterizationStage();
assert(game7.ctx.operations.length > 0, 'Rasterization stage draws to canvas');
console.log();

// Summary
console.log('=== Test Summary ===');
console.log(`Passed: ${testsPassed}`);
console.log(`Failed: ${testsFailed}`);
console.log(`Total: ${testsPassed + testsFailed}`);

if (testsFailed === 0) {
    console.log('\n✓ All tests passed!');
    process.exit(0);
} else {
    console.log('\n✗ Some tests failed!');
    process.exit(1);
}
