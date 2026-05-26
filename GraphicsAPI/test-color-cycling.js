// Test file to verify enhanced color cycling based on mouse position
// Run with: node test-color-cycling.js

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

// Helper function to parse HSL color string
function parseHSL(hslString) {
    const match = hslString.match(/hsl\((\d+(?:\.\d+)?),\s*(\d+)%,\s*(\d+)%\)/);
    if (!match) return null;
    return {
        hue: parseFloat(match[1]),
        saturation: parseInt(match[2]),
        lightness: parseInt(match[3])
    };
}

// Test suite
console.log('=== Color Cycling Tests ===\n');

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

// Test 1: Color varies with X position
console.log('Test 1: Color Varies with X Position');
const system1 = new ParticleSystem(100);
system1.addParticle(0, 300, 'standard', 800, 600);
system1.addParticle(400, 300, 'standard', 800, 600);
system1.addParticle(800, 300, 'standard', 800, 600);

const color1 = parseHSL(system1.particles[0].color);
const color2 = parseHSL(system1.particles[1].color);
const color3 = parseHSL(system1.particles[2].color);

assert(color1.hue !== color2.hue, 'Colors differ at different X positions');
assert(color2.hue !== color3.hue, 'Colors continue to differ across X axis');
console.log(`  Left (x=0): hue=${color1.hue}`);
console.log(`  Center (x=400): hue=${color2.hue}`);
console.log(`  Right (x=800): hue=${color3.hue}`);
console.log();

// Test 2: Color varies with Y position
console.log('Test 2: Color Varies with Y Position');
const system2 = new ParticleSystem(100);
system2.addParticle(400, 0, 'standard', 800, 600);
system2.addParticle(400, 300, 'standard', 800, 600);
system2.addParticle(400, 600, 'standard', 800, 600);

const colorTop = parseHSL(system2.particles[0].color);
const colorMiddle = parseHSL(system2.particles[1].color);
const colorBottom = parseHSL(system2.particles[2].color);

assert(colorTop.hue !== colorMiddle.hue, 'Colors differ at different Y positions');
assert(colorMiddle.hue !== colorBottom.hue, 'Colors continue to differ across Y axis');
console.log(`  Top (y=0): hue=${colorTop.hue}`);
console.log(`  Middle (y=300): hue=${colorMiddle.hue}`);
console.log(`  Bottom (y=600): hue=${colorBottom.hue}`);
console.log();

// Test 3: Different particle types have different saturation/lightness
console.log('Test 3: Particle Type Color Variations');
const system3 = new ParticleSystem(100);
system3.addParticle(400, 300, 'standard', 800, 600);
system3.addParticle(400, 300, 'floater', 800, 600);
system3.addParticle(400, 300, 'spark', 800, 600);

const standardColor = parseHSL(system3.particles[0].color);
const floaterColor = parseHSL(system3.particles[1].color);
const sparkColor = parseHSL(system3.particles[2].color);

assert(standardColor.saturation === 80 && standardColor.lightness === 60, 
    'Standard particle has correct saturation and lightness');
assert(floaterColor.saturation === 70 && floaterColor.lightness === 70, 
    'Floater particle has lighter appearance');
assert(sparkColor.saturation === 90 && sparkColor.lightness === 65, 
    'Spark particle has higher saturation');
console.log(`  Standard: sat=${standardColor.saturation}%, light=${standardColor.lightness}%`);
console.log(`  Floater: sat=${floaterColor.saturation}%, light=${floaterColor.lightness}%`);
console.log(`  Spark: sat=${sparkColor.saturation}%, light=${sparkColor.lightness}%`);
console.log();

// Test 4: Hue wraps around correctly
console.log('Test 4: Hue Wrapping');
const system4 = new ParticleSystem(100);
system4.addParticle(800, 600, 'standard', 800, 600);
const wrappedColor = parseHSL(system4.particles[0].color);
assert(wrappedColor.hue >= 0 && wrappedColor.hue < 360, 
    'Hue stays within valid range (0-360)');
console.log(`  Hue at max position: ${wrappedColor.hue}`);
console.log();

// Test 5: Color palette creates visual variety
console.log('Test 5: Visual Variety Across Canvas');
const system5 = new ParticleSystem(100);
const positions = [
    [100, 100], [200, 150], [300, 200], [400, 250],
    [500, 300], [600, 350], [700, 400], [750, 500]
];

positions.forEach(([x, y]) => {
    system5.addParticle(x, y, 'standard', 800, 600);
});

const hues = system5.particles.map(p => parseHSL(p.color).hue);
const uniqueHues = new Set(hues);

assert(uniqueHues.size === positions.length, 
    'Each position generates a unique hue');
assert(Math.max(...hues) - Math.min(...hues) > 100, 
    'Hue range spans significant portion of color spectrum');
console.log(`  Unique hues generated: ${uniqueHues.size}`);
console.log(`  Hue range: ${Math.min(...hues).toFixed(1)} - ${Math.max(...hues).toFixed(1)}`);
console.log();

// Summary
console.log('=== Test Summary ===');
console.log(`Passed: ${testsPassed}`);
console.log(`Failed: ${testsFailed}`);
console.log(`Total: ${testsPassed + testsFailed}`);

if (testsFailed === 0) {
    console.log('\n✓ All color cycling tests passed!');
    console.log('Enhanced color palette successfully cycles based on mouse position.');
    process.exit(0);
} else {
    console.log('\n✗ Some tests failed!');
    process.exit(1);
}
