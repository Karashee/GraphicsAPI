// Simple test file to verify Particle and ParticleSystem functionality
// Run with: node test-particle-system.js

// Mock canvas context for testing
class MockCanvasContext {
    constructor() {
        this.operations = [];
    }
    
    save() { this.operations.push('save'); }
    restore() { this.operations.push('restore'); }
    beginPath() { this.operations.push('beginPath'); }
    arc(x, y, r, start, end) { this.operations.push(`arc(${x},${y},${r})`); }
    fill() { this.operations.push('fill'); }
    set globalAlpha(val) { this.operations.push(`globalAlpha=${val}`); }
    set fillStyle(val) { this.operations.push(`fillStyle=${val}`); }
}

// Copy the Particle class from app.js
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

// Copy the ParticleSystem class from app.js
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

// Test suite
console.log('=== Particle System Tests ===\n');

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

// Test 1: Particle creation
console.log('Test 1: Particle Creation');
const particle = new Particle(100, 100, 'standard');
assert(particle.x === 100, 'Particle x position set correctly');
assert(particle.y === 100, 'Particle y position set correctly');
assert(particle.type === 'standard', 'Particle type set correctly');
assert(particle.life > 0, 'Particle has positive life');
assert(particle.alpha === 1.0, 'Particle starts with full alpha');
console.log();

// Test 2: Particle physics update
console.log('Test 2: Particle Physics Update');
const p2 = new Particle(100, 100, 'standard');
const initialX = p2.x;
const initialY = p2.y;
const initialLife = p2.life;
p2.update(0.016); // ~60 FPS frame
assert(p2.x !== initialX || p2.y !== initialY, 'Particle position changed after update');
assert(p2.life < initialLife, 'Particle life decreased after update');
assert(p2.alpha <= 1.0 && p2.alpha >= 0, 'Particle alpha in valid range');
console.log();

// Test 3: Particle death
console.log('Test 3: Particle Lifecycle');
const p3 = new Particle(100, 100, 'spark'); // Sparks have short life
assert(!p3.isDead(), 'New particle is not dead');
// Update many times to kill the particle
for (let i = 0; i < 100; i++) {
    p3.update(0.1);
}
assert(p3.isDead(), 'Particle dies after life expires');
console.log();

// Test 4: Particle drawing
console.log('Test 4: Particle Drawing');
const p4 = new Particle(100, 100, 'standard');
const mockCtx = new MockCanvasContext();
p4.draw(mockCtx);
assert(mockCtx.operations.includes('save'), 'Drawing saves context');
assert(mockCtx.operations.includes('restore'), 'Drawing restores context');
assert(mockCtx.operations.some(op => op.startsWith('arc')), 'Drawing uses arc method');
assert(mockCtx.operations.includes('fill'), 'Drawing fills the arc');
console.log();

// Test 5: ParticleSystem creation
console.log('Test 5: ParticleSystem Creation');
const system = new ParticleSystem(100);
assert(system.particles.length === 0, 'New system has no particles');
assert(system.maxParticles === 100, 'Max particles set correctly');
console.log();

// Test 6: Adding particles
console.log('Test 6: Adding Particles');
const system2 = new ParticleSystem(10);
system2.addParticle(100, 100, 'standard');
assert(system2.particles.length === 1, 'Particle added to system');
system2.addParticle(200, 200, 'floater');
assert(system2.particles.length === 2, 'Second particle added');
console.log();

// Test 7: Max particle limit
console.log('Test 7: Max Particle Limit');
const system3 = new ParticleSystem(5);
for (let i = 0; i < 10; i++) {
    system3.addParticle(i * 10, i * 10, 'standard');
}
assert(system3.particles.length === 5, 'System respects max particle limit');
console.log();

// Test 8: Particle system update
console.log('Test 8: ParticleSystem Update');
const system4 = new ParticleSystem(100);
system4.addParticle(100, 100, 'spark'); // Short-lived
const initialCount = system4.particles.length;
// Update many times to kill particles
for (let i = 0; i < 100; i++) {
    system4.update(0.1);
}
assert(system4.particles.length === 0, 'Dead particles removed from system');
console.log();

// Test 9: Particle system clear
console.log('Test 9: ParticleSystem Clear');
const system5 = new ParticleSystem(100);
system5.addParticle(100, 100);
system5.addParticle(200, 200);
system5.addParticle(300, 300);
system5.clear();
assert(system5.particles.length === 0, 'Clear removes all particles');
console.log();

// Test 10: Different particle types
console.log('Test 10: Particle Types');
const standard = new Particle(100, 100, 'standard');
const floater = new Particle(100, 100, 'floater');
const spark = new Particle(100, 100, 'spark');
assert(standard.gravity > 0, 'Standard particle has positive gravity');
assert(floater.gravity < 0, 'Floater particle has negative gravity');
assert(spark.life < standard.life, 'Spark particle has shorter life than standard');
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
