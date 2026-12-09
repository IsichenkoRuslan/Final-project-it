const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const menuBox = document.getElementById('menu-box');
const hudBar = document.getElementById('hud-bar');
const distLabel = document.getElementById('dist-label');
const statusText = document.getElementById('status-text');
const hintText = document.getElementById('hint-text');

const W = canvas.width;
const H = canvas.height;
const floorY = 420;
const ceilY = 100;
const cW = 36, cH = 32;

const bgImg = new Image();
bgImg.src = 'bg-sky.jpg';
let bgLoaded = false;
bgImg.onload = () => { bgLoaded = true; };

let mode = 'bot';
let playing = false;
let speed = 420, dist = 0, bgX = 0, last = 0;
let floors = [], ceils = [], players = [];

document.getElementById('mode-bot').onclick = () => {
    mode = 'bot';
    document.getElementById('mode-bot').classList.add('active-mode');
    document.getElementById('mode-pvp').classList.remove('active-mode');
    hintText.textContent = 'Керування: W, Пробіл, Enter, ↑ або клік';
};

document.getElementById('mode-pvp').onclick = () => {
    mode = 'pvp';
    document.getElementById('mode-pvp').classList.add('active-mode');
    document.getElementById('mode-bot').classList.remove('active-mode');
    hintText.textContent = 'Біла: W / Пробіл (ліво) | Руда: Enter / ↑ (право)';
};

function fillTrack() {
    while (floors.at(-1).x + floors.at(-1).w < W * 2) {
        const list = floors.at(-1).x + floors.at(-1).w <= ceils.at(-1).x + ceils.at(-1).w ? floors : ceils;
        const prev = list.at(-1);
        list.push({ x: prev.x + prev.w + 135 + Math.random() * 65, w: 220 + Math.random() * 180 });
    }
}

function startGame() {
    speed = 420;
    dist = 0;
    bgX = 0;
    floors = [{ x: -20, w: 520 }];
    ceils = [{ x: -20, w: 520 }];
    fillTrack();

    players = [
        { id: 1, name: 'Біла курочка', color: '#ffffff', x: 150, y: floorY - cH, vy: 0, dir: 1, g: true, bot: false },
        { id: 2, name: mode === 'bot' ? 'Бот' : 'Руда курочка', color: '#d97736', x: 100, y: floorY - cH, vy: 0, dir: 1, g: true, bot: mode === 'bot' }
    ];

    playing = true;
    menuBox.classList.add('hidden');
    canvas.classList.remove('hidden');
    hudBar.classList.remove('hidden');
    last = performance.now();
}

function showMenu(msg) {
    playing = false;
    canvas.classList.add('hidden');
    hudBar.classList.add('hidden');
    menuBox.classList.remove('hidden');
    if (msg) statusText.textContent = msg;
}

function flip(p) {
    if (playing && p && p.g) {
        p.dir *= -1;
        p.g = false;
        p.vy = p.dir * 150;
    }
}

const hasGround = (x, list) => list.some(s => x + cW - 5 > s.x && x + 5 < s.x + s.w);

function update(dt) {
    speed = Math.min(720, speed + dt * 8);
    dist += (speed * dt) / 35;
    distLabel.textContent = `${Math.floor(dist)} м`;

    bgX -= speed * 0.25 * dt;
    if (bgX <= -W) bgX += W;

    [floors, ceils].forEach(list => {
        list.forEach(s => s.x -= speed * dt);
        while (list[0] && list[0].x + list[0].w < -60) list.shift();
    });
    fillTrack();

    for (const p of players) {
        if (p.bot && p.g && !hasGround(p.x + speed * 0.24, p.dir === 1 ? floors : ceils)) {
            flip(p);
        }

        const py = p.y;
        p.vy += 2400 * p.dir * dt;
        p.y += p.vy * dt;
        p.g = false;

        if (p.dir === 1 && p.vy >= 0 && py + cH <= floorY + 12 && p.y + cH >= floorY && hasGround(p.x, floors)) {
            p.y = floorY - cH; p.vy = 0; p.g = true;
        } else if (p.dir === -1 && p.vy <= 0 && py >= ceilY - 12 && p.y <= ceilY && hasGround(p.x, ceils)) {
            p.y = ceilY; p.vy = 0; p.g = true;
        }

        if (p.y > H + 40 || p.y + cH < -40) {
            const win = players.find(pl => pl.id !== p.id);
            const text = mode === 'bot'
                ? (p.id === 1 ? `Програш (${Math.floor(dist)} м)` : `Перемога! (${Math.floor(dist)} м)`)
                : `Перемогла ${win.name.toLowerCase()}! (${Math.floor(dist)} м)`;
            showMenu(text);
            return;
        }
    }
}

function drawBackground() {
    if (bgLoaded) {
        ctx.drawImage(bgImg, bgX, 0, W, H);
        ctx.drawImage(bgImg, bgX + W, 0, W, H);
    } else {
        ctx.fillStyle = '#29a3e8';
        ctx.fillRect(0, 0, W, H);
    }
}

function draw() {
    drawBackground();

    floors.forEach(s => {
        ctx.fillStyle = '#7a4b26';
        ctx.fillRect(s.x, floorY, s.w, 16);
        ctx.fillStyle = '#5ca83e';
        ctx.fillRect(s.x, floorY, s.w, 6);
        ctx.strokeStyle = '#2b190c';
        ctx.lineWidth = 2;
        ctx.strokeRect(s.x, floorY, s.w, 16);
    });

    ceils.forEach(s => {
        ctx.fillStyle = '#9c6234';
        ctx.fillRect(s.x, ceilY - 16, s.w, 16);
        ctx.fillStyle = '#6e4220';
        ctx.fillRect(s.x, ceilY - 6, s.w, 6);
        ctx.strokeStyle = '#2b190c';
        ctx.lineWidth = 2;
        ctx.strokeRect(s.x, ceilY - 16, s.w, 16);
    });

    players.forEach(p => {
        ctx.save();
        ctx.translate(p.x + cW / 2, p.y + cH / 2);
        if (p.dir === -1) ctx.scale(1, -1);

        ctx.fillStyle = p.color; ctx.strokeStyle = '#000'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.roundRect(-16, -13, 32, 26, 9); ctx.fill(); ctx.stroke();

        ctx.fillStyle = '#e74c3c'; ctx.fillRect(2, -18, 9, 5);
        ctx.fillStyle = '#f39c12';
        ctx.beginPath(); ctx.moveTo(16, -4); ctx.lineTo(23, 0); ctx.lineTo(16, 4); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#000'; ctx.fillRect(9, -6, 3.5, 3.5);
        ctx.restore();
    });
}

function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (playing) update(dt);
    draw();
    requestAnimationFrame(loop);
}

addEventListener('keydown', e => {
    if (!playing) return;
    if (mode === 'bot' && ['Space', 'KeyW', 'Enter', 'ArrowUp'].includes(e.code)) {
        e.preventDefault(); flip(players[0]);
    } else if (mode === 'pvp') {
        if (['Space', 'KeyW'].includes(e.code)) { e.preventDefault(); flip(players[0]); }
        if (['Enter', 'ArrowUp'].includes(e.code)) { e.preventDefault(); flip(players[1]); }
    }
});

canvas.addEventListener('pointerdown', e => {
    if (!playing) return;
    const rect = canvas.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    flip(mode === 'bot' || clickX < W / 2 ? players[0] : players[1]);
});

document.getElementById('play-btn').onclick = startGame;
document.getElementById('menu-btn').onclick = () => showMenu('Обери режим та натисни почати');

floors = [{ x: -20, w: 520 }];
ceils = [{ x: -20, w: 520 }];
fillTrack();
last = performance.now();
requestAnimationFrame(loop);