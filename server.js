const http = require("http");
const fs = require("fs");
const path = require("path");
const { WebSocketServer } = require("ws");

const PORT = process.env.PORT || 8125;
const PUBLIC_DIR = path.join(__dirname, "public");

const ARENA_W = 1000;
const ARENA_H = 650;
const WALL_THICKNESS = 16;
const WIN_ROUNDS = 5;
const POWERUP_INTERVAL = 10;
const SUMO_INITIAL_RADIUS = 285;
const SUMO_MIN_RADIUS = 95;
const SUMO_SHRINK_RATE = 7.5;
const TRACK_LENGTH = 5200;

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
};

const PLAYER_TEMPLATES = [
  { id: 1, name: "1-oyınshı", short: "KÓK", color: "#38bdf8" },
  { id: 2, name: "2-oyınshı", short: "QIZIL", color: "#f43f5e" },
  { id: 3, name: "3-oyınshı", short: "JASIL", color: "#22c55e" },
  { id: 4, name: "4-oyınshı", short: "SARI", color: "#f59e0b" },
];

const SHOOTER_POWERUPS = [
  { type: "speed", label: "⚡ Tezlik", color: "#facc15", duration: 7 },
  { type: "triple", label: "✦ Úsh oq", color: "#e879f9", duration: 8 },
  { type: "shield", label: "🛡 Qalqan", color: "#22d3ee", duration: 10 },
];

const RACE_PICKUPS = [
  { type: "speed", label: "⚡ Tezlik", color: "#facc15", duration: 4.5 },
  { type: "shield", label: "🛡 Qalqan", color: "#22d3ee", duration: 8 },
  { type: "burst", label: "💨 Shabılıw", color: "#a855f7", duration: 2 },
];

const server = http.createServer((req, res) => {
  const cleanUrl = (req.url || "/").split("?")[0];
  const relPath = cleanUrl === "/" ? "index.html" : cleanUrl.replace(/^\/+/, "");
  const safePath = path.normalize(relPath).replace(/^(\.\.[/\\])+/, "");
  const filePath = path.join(PUBLIC_DIR, safePath);

  if (!filePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    res.end("Ruxsat joq");
    return;
  }

  fs.readFile(filePath, (err, data) => {
    if (err) {
      // Fallback to index.html for root/SPA links
      fs.readFile(path.join(PUBLIC_DIR, "index.html"), (err2, html) => {
        if (err2) {
          res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
          res.end("Tabılmadı");
          return;
        }
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
        res.end(html);
      });
      return;
    }
    const ext = path.extname(filePath);
    res.writeHead(200, { "Content-Type": MIME_TYPES[ext] || "application/octet-stream" });
    res.end(data);
  });
});

const wss = new WebSocketServer({ server });
const rooms = new Map();

function generateRoomCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return rooms.has(code) ? generateRoomCode() : code;
}

function getSpawns(maxPlayers, gameMode) {
  if (gameMode === "race") {
    const list = [];
    const top = 140;
    const step = (ARENA_H - 280) / Math.max(1, maxPlayers - 1);
    for (let i = 0; i < maxPlayers; i++) {
      list.push({ x: 140, y: top + i * step, angle: 0 });
    }
    return list;
  }
  if (gameMode === "sumo") {
    const cx = ARENA_W / 2;
    const cy = ARENA_H / 2;
    const r = 175;
    const spawns = [];
    for (let i = 0; i < maxPlayers; i++) {
      const a = (i * Math.PI * 2) / maxPlayers - Math.PI / 2;
      spawns.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r, angle: a + Math.PI });
    }
    return spawns;
  }
  if (maxPlayers === 3) {
    return [
      { x: 110, y: 110, angle: Math.PI / 4 },
      { x: ARENA_W - 110, y: 110, angle: (3 * Math.PI) / 4 },
      { x: ARENA_W / 2, y: ARENA_H - 95, angle: -Math.PI / 2 },
    ];
  }
  return [
    { x: 110, y: 110, angle: Math.PI / 4 },
    { x: ARENA_W - 110, y: 110, angle: (3 * Math.PI) / 4 },
    { x: 110, y: ARENA_H - 110, angle: -Math.PI / 4 },
    { x: ARENA_W - 110, y: ARENA_H - 110, angle: (-3 * Math.PI) / 4 },
  ];
}

function buildObstacles(gameMode) {
  if (gameMode !== "shooter") return [];
  const obs = [
    { x: 0, y: 0, w: ARENA_W, h: WALL_THICKNESS, destructible: false },
    { x: 0, y: ARENA_H - WALL_THICKNESS, w: ARENA_W, h: WALL_THICKNESS, destructible: false },
    { x: 0, y: 0, w: WALL_THICKNESS, h: ARENA_H, destructible: false },
    { x: ARENA_W - WALL_THICKNESS, y: 0, w: WALL_THICKNESS, h: ARENA_H, destructible: false },
  ];

  const cx = ARENA_W / 2;
  const cy = ARENA_H / 2;
  const pillarSize = 44;
  [
    [-230, -140],
    [230 - pillarSize, -140],
    [-230, 140 - pillarSize],
    [230 - pillarSize, 140 - pillarSize],
  ].forEach(([ox, oy]) => {
    obs.push({ x: cx + ox, y: cy + oy, w: pillarSize, h: pillarSize, destructible: false });
  });

  const blockSize = 42;
  [
    [-blockSize / 2, -blockSize / 2],
    [-blockSize * 1.7, -blockSize / 2],
    [blockSize * 0.7, -blockSize / 2],
    [-blockSize / 2, -blockSize * 1.7],
    [-blockSize / 2, blockSize * 0.7],
    [-130, -130],
    [88, -130],
    [-130, 88],
    [88, 88],
  ].forEach(([ox, oy]) => {
    obs.push({
      x: cx + ox,
      y: cy + oy,
      w: blockSize,
      h: blockSize,
      destructible: true,
      hp: 3,
      maxHp: 3,
    });
  });
  return obs;
}

function buildRaceTrack() {
  const obstacles = [];
  const pickups = [];
  for (let x = 520; x < TRACK_LENGTH - 350; x += 260) {
    const kindRoll = Math.random();
    if (kindRoll < 0.36) {
      // Mud zone
      obstacles.push({
        kind: "mud",
        x,
        y: 110 + Math.random() * (ARENA_H - 290),
        w: 90,
        h: 75,
      });
    } else if (kindRoll < 0.72) {
      // Jumpable hurdle
      obstacles.push({
        kind: "hurdle",
        x,
        y: 100 + Math.random() * (ARENA_H - 260),
        w: 22,
        h: 95,
      });
    } else {
      // Moving barrier
      obstacles.push({
        kind: "barrier",
        x,
        y: 140 + Math.random() * 240,
        baseY: 140,
        w: 26,
        h: 90,
        dir: Math.random() < 0.5 ? 1 : -1,
        speed: 130 + Math.random() * 70,
      });
    }

    if (Math.random() < 0.65) {
      const tpl = RACE_PICKUPS[Math.floor(Math.random() * RACE_PICKUPS.length)];
      pickups.push({
        x: x + 130,
        y: 110 + Math.random() * (ARENA_H - 220),
        radius: 16,
        ...tpl,
      });
    }
  }
  return { obstacles, pickups };
}

function circleRectCollide(cx, cy, cr, rect) {
  const closestX = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
  const closestY = Math.max(rect.y, Math.min(cy, rect.y + rect.h));
  const dx = cx - closestX;
  const dy = cy - closestY;
  return dx * dx + dy * dy < cr * cr;
}

function resolveCircleRect(entity, rect) {
  const closestX = Math.max(rect.x, Math.min(entity.x, rect.x + rect.w));
  const closestY = Math.max(rect.y, Math.min(entity.y, rect.y + rect.h));
  const dx = entity.x - closestX;
  const dy = entity.y - closestY;
  const distSq = dx * dx + dy * dy;
  if (distSq >= entity.radius * entity.radius) return;
  const dist = Math.sqrt(distSq);
  if (dist === 0) {
    entity.x += entity.radius;
    return;
  }
  const overlap = entity.radius - dist;
  entity.x += (dx / dist) * overlap;
  entity.y += (dy / dist) * overlap;
}

function createRoom(maxPlayers, gameMode, nickname, hostWs) {
  const code = generateRoomCode();
  const room = {
    code,
    maxPlayers,
    gameMode, // "shooter" | "sumo" | "race"
    hostId: 1,
    state: "lobby",
    roundNumber: 1,
    roundTimer: 0,
    powerupTimer: POWERUP_INTERVAL,
    sumoRadius: SUMO_INITIAL_RADIUS,
    players: [],
    projectiles: [],
    obstacles: [],
    powerups: [],
    raceObstacles: [],
    events: [],
    tickCount: 0,
  };
  addPlayerToRoom(room, hostWs, nickname);
  rooms.set(code, room);
  return room;
}

function addPlayerToRoom(room, ws, nickname) {
  const usedIds = new Set(room.players.map((p) => p.id));
  let slotId = null;
  for (let i = 1; i <= room.maxPlayers; i++) {
    if (!usedIds.has(i)) {
      slotId = i;
      break;
    }
  }
  if (!slotId) return null;

  const tpl = PLAYER_TEMPLATES[slotId - 1];
  const cleanName = String(nickname || "").trim().slice(0, 14) || tpl.name;
  const player = {
    ...tpl,
    name: cleanName,
    ws,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    radius: 18,
    angle: 0,
    hp: 3,
    maxHp: 3,
    alive: true,
    score: 0,
    stamina: 100,
    jumpTime: 0,
    slowTime: 0,
    finishedOrder: 0,
    shootCooldown: 0,
    dashCooldown: 0,
    dashTime: 0,
    dashDirX: 0,
    dashDirY: 0,
    invulnTime: 0,
    powerup: null,
    shieldActive: false,
    input: { up: false, down: false, left: false, right: false },
  };
  room.players.push(player);
  room.players.sort((a, b) => a.id - b.id);
  ws.roomCode = room.code;
  ws.playerId = slotId;
  return player;
}

function resetRoomRound(room) {
  room.projectiles = [];
  room.powerups = [];
  room.raceObstacles = [];
  room.powerupTimer = POWERUP_INTERVAL;
  room.sumoRadius = SUMO_INITIAL_RADIUS;
  room.obstacles = buildObstacles(room.gameMode);

  if (room.gameMode === "race") {
    const track = buildRaceTrack();
    room.raceObstacles = track.obstacles;
    room.powerups = track.pickups;
  }

  const spawns = getSpawns(room.maxPlayers, room.gameMode);
  room.players.forEach((p) => {
    const sp = spawns[p.id - 1] || spawns[0];
    p.x = sp.x;
    p.y = sp.y;
    p.vx = 0;
    p.vy = 0;
    p.angle = sp.angle;
    p.hp = p.maxHp;
    p.alive = true;
    p.stamina = 100;
    p.jumpTime = 0;
    p.slowTime = 0;
    p.finishedOrder = 0;
    p.shootCooldown = 0;
    p.dashCooldown = 0;
    p.dashTime = 0;
    p.invulnTime = 0;
    p.powerup = null;
    p.shieldActive = false;
  });
}

function broadcastRoom(room, payload) {
  const msg = JSON.stringify(payload);
  for (const p of room.players) {
    if (p.ws && p.ws.readyState === 1) p.ws.send(msg);
  }
}

function broadcastLobby(room) {
  broadcastRoom(room, {
    type: "lobby",
    code: room.code,
    maxPlayers: room.maxPlayers,
    gameMode: room.gameMode,
    hostId: room.hostId,
    players: room.players.map((p) => ({ id: p.id, name: p.name, short: p.short, color: p.color })),
  });
}

function spawnPowerup(room) {
  if (room.gameMode !== "shooter" || room.powerups.length >= 3) return;
  const tpl = SHOOTER_POWERUPS[Math.floor(Math.random() * SHOOTER_POWERUPS.length)];
  for (let attempt = 0; attempt < 30; attempt++) {
    const px = 70 + Math.random() * (ARENA_W - 140);
    const py = 70 + Math.random() * (ARENA_H - 140);
    const blocked = room.obstacles.some((o) => circleRectCollide(px, py, 24, o));
    const near = room.players.some((p) => p.alive && Math.hypot(p.x - px, p.y - py) < 55);
    if (!blocked && !near) {
      room.powerups.push({ x: px, y: py, radius: 16, ...tpl });
      room.events.push({ kind: "particle", x: px, y: py, color: tpl.color, count: 14 });
      return;
    }
  }
}

function triggerPlayerAction(room, p, mode, aimAngle) {
  if (!p.alive || room.state !== "playing") return;
  if (typeof aimAngle === "number" && !Number.isNaN(aimAngle)) p.angle = aimAngle;

  if (room.gameMode === "race") {
    if (p.stamina >= 28 && p.jumpTime <= 0) {
      p.stamina -= 28;
      p.jumpTime = 0.42;
      p.dashTime = 0.2;
      p.dashDirX = 1;
      p.dashDirY = 0;
      room.events.push({ kind: "sound", name: "dash" });
      room.events.push({ kind: "particle", x: p.x, y: p.y, color: p.color, count: 10 });
    }
    return;
  }

  if (room.gameMode === "sumo" || mode === "dash") {
    if (p.dashCooldown > 0 || p.dashTime > 0) return;
    const hasSpeed = p.powerup && p.powerup.type === "speed";
    p.dashTime = 0.17;
    p.invulnTime = Math.max(p.invulnTime, 0.16);
    p.dashCooldown = room.gameMode === "sumo" ? 1.15 : hasSpeed ? 0.85 : 1.35;
    p.dashDirX = Math.cos(p.angle);
    p.dashDirY = Math.sin(p.angle);
    room.events.push({ kind: "sound", name: "dash" });
    room.events.push({ kind: "particle", x: p.x, y: p.y, color: p.color, count: 10 });
    return;
  }

  if (p.shootCooldown > 0) return;
  const isTriple = p.powerup && p.powerup.type === "triple";
  const offsets = isTriple ? [-0.2, 0, 0.2] : [0];
  for (const off of offsets) {
    const a = p.angle + off;
    room.projectiles.push({
      ownerId: p.id,
      color: p.color,
      x: p.x + Math.cos(a) * (p.radius + 9),
      y: p.y + Math.sin(a) * (p.radius + 9),
      vx: Math.cos(a) * 560,
      vy: Math.sin(a) * 560,
      radius: 5,
      life: 2.2,
    });
  }
  p.shootCooldown = isTriple ? 0.3 : 0.22;
  room.events.push({ kind: "sound", name: isTriple ? "triple" : "shoot" });
}

function endRoundWithWinner(room, winner) {
  room.state = "roundOver";
  room.roundTimer = 2.6;
  let isMatchWin = false;

  if (winner) {
    winner.score += 1;
    isMatchWin = winner.score >= WIN_ROUNDS;
    room.events.push({ kind: "sound", name: isMatchWin ? "matchWin" : "roundWin" });
    room.events.push({ kind: "particle", x: winner.x, y: winner.y, color: winner.color, count: 36 });
    if (isMatchWin) room.state = "matchOver";
  } else {
    room.events.push({ kind: "sound", name: "roundWin" });
  }

  broadcastRoom(room, {
    type: "roundEnd",
    roundNumber: room.roundNumber,
    winnerId: winner ? winner.id : null,
    isMatchWin,
    scores: room.players.map((p) => ({ id: p.id, score: p.score })),
    podium:
      room.gameMode === "race"
        ? [...room.players].sort((a, b) => b.x - a.x).map((p) => ({ id: p.id, name: p.name, color: p.color }))
        : null,
  });
}

function checkRoundEnd(room) {
  const alive = room.players.filter((p) => p.alive);
  if (alive.length <= 1) {
    endRoundWithWinner(room, alive[0] || null);
  }
}

function stepRoom(room, dt) {
  if (room.state === "roundOver") {
    room.roundTimer -= dt;
    if (room.roundTimer <= 0) {
      room.roundNumber += 1;
      resetRoomRound(room);
      room.state = "playing";
      broadcastRoom(room, { type: "roundStart", roundNumber: room.roundNumber });
    }
    return;
  }

  if (room.state !== "playing") return;

  if (room.gameMode === "race") {
    // Move barriers
    for (const obs of room.raceObstacles) {
      if (obs.kind === "barrier") {
        obs.y += obs.dir * obs.speed * dt;
        if (obs.y < 85 || obs.y + obs.h > ARENA_H - 85) obs.dir *= -1;
      }
    }

    for (const p of room.players) {
      if (p.jumpTime > 0) p.jumpTime -= dt;
      if (p.slowTime > 0) p.slowTime -= dt;
      if (p.dashTime > 0) p.dashTime -= dt;
      if (p.powerup) {
        p.powerup.timeLeft -= dt;
        if (p.powerup.timeLeft <= 0) {
          if (p.powerup.type === "shield") p.shieldActive = false;
          p.powerup = null;
        }
      }
      p.stamina = Math.min(100, p.stamina + 18 * dt);

      let mx = p.input.right ? 1 : p.input.left ? -0.55 : 0.45;
      let my = (p.input.down ? 1 : 0) - (p.input.up ? 1 : 0);
      const speedMult =
        (p.powerup && p.powerup.type === "speed" ? 1.48 : 1) *
        (p.slowTime > 0 ? 0.52 : 1) *
        (p.dashTime > 0 ? 1.55 : 1);
      const baseSpeed = 290 * speedMult;

      p.x = Math.max(40, p.x + mx * baseSpeed * dt);
      p.y = Math.max(85, Math.min(ARENA_H - 85, p.y + my * 240 * dt));
      p.angle = Math.atan2(my * 0.5, Math.max(0.4, mx));

      // Pickups
      for (let i = room.powerups.length - 1; i >= 0; i--) {
        const pu = room.powerups[i];
        if (Math.hypot(p.x - pu.x, p.y - pu.y) < p.radius + pu.radius) {
          if (pu.type === "burst") {
            p.stamina = 100;
            p.dashTime = 0.25;
          } else {
            p.powerup = { type: pu.type, label: pu.label, color: pu.color, timeLeft: pu.duration };
            p.shieldActive = pu.type === "shield";
          }
          room.events.push({ kind: "sound", name: "powerup" });
          room.events.push({ kind: "particle", x: pu.x, y: pu.y, color: pu.color, count: 14 });
          room.powerups.splice(i, 1);
        }
      }

      // Race obstacles
      for (const obs of room.raceObstacles) {
        if (circleRectCollide(p.x, p.y, p.radius, obs)) {
          if (obs.kind === "hurdle" && p.jumpTime > 0) continue;
          if (p.shieldActive) {
            p.shieldActive = false;
            if (p.powerup && p.powerup.type === "shield") p.powerup = null;
            room.events.push({ kind: "sound", name: "shield" });
            p.x += 24;
            continue;
          }
          if (obs.kind === "mud") {
            p.slowTime = Math.max(p.slowTime, 0.35);
          } else if (obs.kind === "hurdle" || obs.kind === "barrier") {
            if (p.slowTime <= 0) {
              p.slowTime = 0.7;
              p.x -= 22;
              room.events.push({ kind: "sound", name: "hit" });
              room.events.push({ kind: "shake", mag: 5, time: 0.14 });
            }
          }
        }
      }

      if (p.x >= TRACK_LENGTH) {
        endRoundWithWinner(room, p);
        return;
      }
    }
    return;
  }

  if (room.gameMode === "sumo") {
    room.sumoRadius = Math.max(SUMO_MIN_RADIUS, room.sumoRadius - SUMO_SHRINK_RATE * dt);
  } else {
    room.powerupTimer -= dt;
    if (room.powerupTimer <= 0) {
      room.powerupTimer = POWERUP_INTERVAL;
      spawnPowerup(room);
    }
  }

  for (const p of room.players) {
    if (!p.alive) continue;
    if (p.shootCooldown > 0) p.shootCooldown -= dt;
    if (p.dashCooldown > 0) p.dashCooldown -= dt;
    if (p.invulnTime > 0) p.invulnTime -= dt;

    if (p.powerup) {
      p.powerup.timeLeft -= dt;
      if (p.powerup.timeLeft <= 0) {
        if (p.powerup.type === "shield") p.shieldActive = false;
        p.powerup = null;
      }
    }

    if (p.dashTime > 0) {
      p.dashTime -= dt;
      const dashSpd = room.gameMode === "sumo" ? 680 : 650;
      p.vx = p.dashDirX * dashSpd;
      p.vy = p.dashDirY * dashSpd;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    } else {
      let mx = (p.input.right ? 1 : 0) - (p.input.left ? 1 : 0);
      let my = (p.input.down ? 1 : 0) - (p.input.up ? 1 : 0);
      if (mx !== 0 || my !== 0) {
        const len = Math.hypot(mx, my);
        mx /= len;
        my /= len;
        p.angle = Math.atan2(my, mx);
      }
      const spd = 235 * (p.powerup && p.powerup.type === "speed" ? 1.55 : 1);
      p.vx = p.vx * 0.8 + mx * spd * 0.2;
      p.vy = p.vy * 0.8 + my * spd * 0.2;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }

    if (room.gameMode === "shooter") {
      for (const obs of room.obstacles) resolveCircleRect(p, obs);
    }
  }

  for (let i = 0; i < room.players.length; i++) {
    for (let j = i + 1; j < room.players.length; j++) {
      const a = room.players[i];
      const b = room.players[j];
      if (!a.alive || !b.alive) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      const minDist = a.radius + b.radius;
      if (dist > 0 && dist < minDist) {
        const nx = dx / dist;
        const ny = dy / dist;
        const push = (minDist - dist) * 0.5;
        a.x -= nx * push;
        a.y -= ny * push;
        b.x += nx * push;
        b.y += ny * push;

        if (room.gameMode === "sumo") {
          const aDashing = a.dashTime > 0 ? 520 : 190;
          const bDashing = b.dashTime > 0 ? 520 : 190;
          b.vx += nx * aDashing;
          b.vy += ny * aDashing;
          a.vx -= nx * bDashing;
          a.vy -= ny * bDashing;
          room.events.push({ kind: "sound", name: "hit" });
          room.events.push({ kind: "particle", x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, color: "#ffffff", count: 8 });
        }
      }
    }
  }

  if (room.gameMode === "sumo") {
    const cx = ARENA_W / 2;
    const cy = ARENA_H / 2;
    for (const p of room.players) {
      if (!p.alive) continue;
      if (Math.hypot(p.x - cx, p.y - cy) > room.sumoRadius) {
        p.alive = false;
        room.events.push({ kind: "sound", name: "explode" });
        room.events.push({ kind: "particle", x: p.x, y: p.y, color: p.color, count: 28 });
        room.events.push({ kind: "shake", mag: 9, time: 0.22 });
        checkRoundEnd(room);
      }
    }
  } else {
    for (let i = room.powerups.length - 1; i >= 0; i--) {
      const pu = room.powerups[i];
      for (const p of room.players) {
        if (!p.alive) continue;
        if (Math.hypot(p.x - pu.x, p.y - pu.y) < p.radius + pu.radius) {
          p.powerup = { type: pu.type, label: pu.label, color: pu.color, timeLeft: pu.duration };
          p.shieldActive = pu.type === "shield";
          room.events.push({ kind: "sound", name: "powerup" });
          room.events.push({ kind: "particle", x: pu.x, y: pu.y, color: pu.color, count: 14 });
          room.powerups.splice(i, 1);
          break;
        }
      }
    }

    for (let i = room.projectiles.length - 1; i >= 0; i--) {
      const b = room.projectiles[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      if (b.life <= 0) {
        room.projectiles.splice(i, 1);
        continue;
      }

      let hit = false;
      for (let j = room.obstacles.length - 1; j >= 0; j--) {
        const obs = room.obstacles[j];
        if (circleRectCollide(b.x, b.y, b.radius, obs)) {
          hit = true;
          if (obs.destructible) {
            obs.hp -= 1;
            room.events.push({ kind: "sound", name: "hit" });
            room.events.push({ kind: "particle", x: b.x, y: b.y, color: "#f59e0b", count: 8 });
            if (obs.hp <= 0) {
              room.events.push({ kind: "sound", name: "crate" });
              room.events.push({
                kind: "particle",
                x: obs.x + obs.w / 2,
                y: obs.y + obs.h / 2,
                color: "#fbbf24",
                count: 18,
              });
              room.obstacles.splice(j, 1);
            }
          }
          break;
        }
      }
      if (hit) {
        room.projectiles.splice(i, 1);
        continue;
      }

      for (const p of room.players) {
        if (!p.alive || p.id === b.ownerId) continue;
        if (Math.hypot(p.x - b.x, p.y - b.y) < p.radius + b.radius) {
          room.projectiles.splice(i, 1);
          if (p.invulnTime > 0) break;
          if (p.shieldActive) {
            p.shieldActive = false;
            if (p.powerup && p.powerup.type === "shield") p.powerup = null;
            p.invulnTime = 0.2;
            room.events.push({ kind: "sound", name: "shield" });
            room.events.push({ kind: "particle", x: p.x, y: p.y, color: "#22d3ee", count: 16 });
            break;
          }
          p.hp -= 1;
          p.invulnTime = 0.15;
          room.events.push({ kind: "particle", x: p.x, y: p.y, color: p.color, count: 14 });
          room.events.push({ kind: "shake", mag: 6, time: 0.15 });
          if (p.hp <= 0) {
            p.alive = false;
            room.events.push({ kind: "sound", name: "explode" });
            room.events.push({ kind: "particle", x: p.x, y: p.y, color: p.color, count: 32 });
            room.events.push({ kind: "shake", mag: 10, time: 0.25 });
            checkRoundEnd(room);
          } else {
            room.events.push({ kind: "sound", name: "hit" });
          }
          break;
        }
      }
    }
  }
}

wss.on("connection", (ws) => {
  ws.on("message", (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw);
    } catch {
      return;
    }

    if (msg.type === "create") {
      const maxPlayers = msg.maxPlayers === 4 ? 4 : 3;
      const gameMode = ["sumo", "race"].includes(msg.gameMode) ? msg.gameMode : "shooter";
      const room = createRoom(maxPlayers, gameMode, msg.nickname, ws);
      ws.send(JSON.stringify({ type: "joined", code: room.code, playerId: ws.playerId }));
      broadcastLobby(room);
    } else if (msg.type === "join") {
      const code = String(msg.code || "").trim().toUpperCase();
      const room = rooms.get(code);
      if (!room) {
        ws.send(JSON.stringify({ type: "error", message: "Bunday xana tabılmadı!" }));
        return;
      }
      if (room.state !== "lobby") {
        ws.send(JSON.stringify({ type: "error", message: "Oyın álleqashan baslanǵan!" }));
        return;
      }
      const added = addPlayerToRoom(room, ws, msg.nickname);
      if (!added) {
        ws.send(JSON.stringify({ type: "error", message: "Xana tolǵan!" }));
        return;
      }
      ws.send(JSON.stringify({ type: "joined", code: room.code, playerId: ws.playerId }));
      broadcastLobby(room);
    } else if (msg.type === "start") {
      const room = rooms.get(ws.roomCode);
      if (!room || ws.playerId !== room.hostId) return;
      if (room.players.length < 2) {
        ws.send(JSON.stringify({ type: "error", message: "Keminde 2 oyınshı kerek!" }));
        return;
      }
      room.roundNumber = 1;
      room.players.forEach((p) => (p.score = 0));
      resetRoomRound(room);
      room.state = "playing";
      broadcastRoom(room, {
        type: "matchStart",
        gameMode: room.gameMode,
        maxPlayers: room.maxPlayers,
        roundNumber: 1,
      });
    } else if (msg.type === "input") {
      const room = rooms.get(ws.roomCode);
      if (!room) return;
      const p = room.players.find((pl) => pl.id === ws.playerId);
      if (!p) return;
      p.input = {
        up: Boolean(msg.up),
        down: Boolean(msg.down),
        left: Boolean(msg.left),
        right: Boolean(msg.right),
      };
    } else if (msg.type === "action") {
      const room = rooms.get(ws.roomCode);
      if (!room) return;
      const p = room.players.find((pl) => pl.id === ws.playerId);
      if (!p) return;
      triggerPlayerAction(room, p, msg.mode, msg.aimAngle);
    }
  });

  ws.on("close", () => {
    const room = rooms.get(ws.roomCode);
    if (!room) return;
    room.players = room.players.filter((p) => p.id !== ws.playerId);
    if (room.players.length === 0) {
      rooms.delete(room.code);
      return;
    }
    if (room.hostId === ws.playerId) room.hostId = room.players[0].id;
    if (room.state === "lobby") broadcastLobby(room);
    else checkRoundEnd(room);
  });
});

const DT = 1 / 60;
setInterval(() => {
  for (const room of rooms.values()) {
    stepRoom(room, DT);
    room.tickCount += 1;
    if ((room.state === "playing" || room.state === "roundOver") && room.tickCount % 2 === 0) {
      broadcastRoom(room, {
        type: "state",
        roundNumber: room.roundNumber,
        sumoRadius: room.sumoRadius,
        players: room.players.map((p) => ({
          id: p.id,
          name: p.name,
          short: p.short,
          color: p.color,
          x: Math.round(p.x * 10) / 10,
          y: Math.round(p.y * 10) / 10,
          angle: Math.round(p.angle * 100) / 100,
          hp: p.hp,
          maxHp: p.maxHp,
          alive: p.alive,
          score: p.score,
          stamina: Math.round(p.stamina),
          jumpTime: p.jumpTime,
          slowTime: p.slowTime,
          invulnTime: p.invulnTime,
          dashTime: p.dashTime,
          dashCooldown: p.dashCooldown,
          shieldActive: p.shieldActive,
          powerup: p.powerup,
        })),
        projectiles: room.projectiles.map((b) => ({
          x: Math.round(b.x),
          y: Math.round(b.y),
          color: b.color,
          radius: b.radius,
        })),
        obstacles: room.obstacles,
        raceObstacles: room.raceObstacles,
        powerups: room.powerups,
        events: room.events,
      });
      room.events = [];
    }
  }
}, 1000 / 60);

server.listen(PORT, "0.0.0.0", () => {
  console.log(`QAREKEN serveri iske tústi: http://0.0.0.0:${PORT}`);
});
