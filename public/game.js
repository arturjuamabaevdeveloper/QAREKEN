(() => {
  const canvas = document.getElementById("arena");
  const ctx = canvas.getContext("2d");

  const ARENA_W = canvas.width;
  const ARENA_H = canvas.height;
  const WALL_THICKNESS = 16;
  const WIN_ROUNDS = 5;
  const POWERUP_INTERVAL = 10;
  const SUMO_INITIAL_RADIUS = 285;
  const SUMO_MIN_RADIUS = 95;
  const SUMO_SHRINK_RATE = 7.5;
  const TRACK_LENGTH = 5200;

  // UI Elements
  const startScreen = document.getElementById("start-screen");
  const victoryScreen = document.getElementById("victory-screen");
  const pauseScreen = document.getElementById("pause-screen");
  const creditsScreen = document.getElementById("credits-screen");
  const countdownOverlay = document.getElementById("countdown-overlay");
  const countdownText = document.getElementById("countdown-text");
  const roundBanner = document.getElementById("round-banner");
  const roundBannerTitle = document.getElementById("round-banner-title");
  const roundBannerSub = document.getElementById("round-banner-sub");
  const roundIndicator = document.getElementById("round-indicator");
  const victoryTitle = document.getElementById("victory-title");
  const victorySub = document.getElementById("victory-sub");
  const finalScoresEl = document.getElementById("final-scores");

  const offlinePanel = document.getElementById("offline-panel");
  const onlinePanel = document.getElementById("online-panel");
  const onlineAuthBox = document.getElementById("online-auth-box");
  const onlineLobbyBox = document.getElementById("online-lobby-box");
  const onlineStatus = document.getElementById("online-status");
  const lobbyCodeEl = document.getElementById("lobby-code");
  const lobbyPlayersEl = document.getElementById("lobby-players");
  const lobbyStatusEl = document.getElementById("lobby-status");

  const startBtn = document.getElementById("start-btn");
  const playAgainBtn = document.getElementById("play-again-btn");
  const victoryMenuBtn = document.getElementById("victory-menu-btn");
  const muteBtn = document.getElementById("mute-btn");
  const resetBtn = document.getElementById("reset-btn");
  const pauseBtn = document.getElementById("pause-btn");
  const resumeBtn = document.getElementById("resume-btn");
  const pauseMenuBtn = document.getElementById("pause-menu-btn");
  const creditsBtn = document.getElementById("credits-btn");
  const closeCreditsBtn = document.getElementById("close-credits-btn");

  const menuThemeBtn = document.getElementById("menu-theme-btn");
  const hudThemeBtn = document.getElementById("hud-theme-btn");
  const pauseThemeBtn = document.getElementById("pause-theme-btn");

  const nicknameInput = document.getElementById("nickname-input");
  const createRoomBtn = document.getElementById("create-room-btn");
  const joinRoomBtn = document.getElementById("join-room-btn");
  const roomCodeInput = document.getElementById("room-code-input");
  const copyInviteBtn = document.getElementById("copy-invite-btn");
  const onlineStartBtn = document.getElementById("online-start-btn");
  const leaveRoomBtn = document.getElementById("leave-room-btn");

  const hudP4 = document.getElementById("hud-p4");
  const cardP4 = document.getElementById("card-p4");
  const modeTip = document.getElementById("mode-tip");
  const powerupLegend = document.getElementById("powerup-legend");
  const touchControlsEl = document.getElementById("touch-controls");
  const touchJoystick = document.getElementById("touch-joystick");
  const joystickKnob = document.getElementById("joystick-knob");
  const touchActionBtn = document.getElementById("touch-action-btn");

  let isTouchDevice =
    (window.matchMedia && window.matchMedia("(pointer: coarse)").matches) ||
    ("ontouchstart" in window && navigator.maxTouchPoints > 0 && window.innerWidth <= 1024);
  const touchMove = { x: 0, y: 0, active: false, pointerId: null };

  window.addEventListener(
    "touchstart",
    () => {
      isTouchDevice = true;
    },
    { passive: true, once: true }
  );
  const puLegendTriple = document.getElementById("pu-legend-triple");
  const puLegendBurst = document.getElementById("pu-legend-burst");

  const PLAYER_CONFIGS = [
    {
      id: 1,
      name: "1-oyınshı",
      short: "KÓK",
      color: "#38bdf8",
      dark: "#0284c7",
      keys: { up: ["KeyW"], down: ["KeyS"], left: ["KeyA"], right: ["KeyD"], action: ["Space"] },
    },
    {
      id: 2,
      name: "2-oyınshı",
      short: "QIZIL",
      color: "#f43f5e",
      dark: "#be123c",
      keys: {
        up: ["ArrowUp"],
        down: ["ArrowDown"],
        left: ["ArrowLeft"],
        right: ["ArrowRight"],
        action: ["Enter", "NumpadEnter"],
      },
    },
    {
      id: 3,
      name: "3-oyınshı",
      short: "JASIL",
      color: "#22c55e",
      dark: "#15803d",
      keys: { up: ["KeyI"], down: ["KeyK"], left: ["KeyJ"], right: ["KeyL"], action: ["KeyP", "KeyM"] },
    },
    {
      id: 4,
      name: "4-oyınshı",
      short: "SARI",
      color: "#f59e0b",
      dark: "#b45309",
      keys: {
        up: ["KeyT", "Numpad8"],
        down: ["KeyG", "Numpad5"],
        left: ["KeyF", "Numpad4"],
        right: ["KeyH", "Numpad6"],
        action: ["KeyB", "Numpad0"],
      },
    },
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

  const keysDown = new Set();
  const botFlags = [false, false, false, false];

  let theme = localStorage.getItem("qareken_theme") === "day" ? "day" : "night";
  let connMode = "offline";
  let gameMode = "shooter"; // "shooter" | "sumo" | "race"
  let playerCount = 3;
  let gameState = "menu"; // "menu" | "countdown" | "playing" | "paused" | "roundOver" | "matchOver"
  let roundNumber = 1;
  let roundTimer = 0;
  let countdownVal = 0;
  let countdownStep = 4;
  let powerupTimer = POWERUP_INTERVAL;
  let sumoRadius = SUMO_INITIAL_RADIUS;
  let cameraX = 0;
  let shakeTime = 0;
  let shakeMagnitude = 0;
  let slowMoTimer = 0;
  let animTime = 0;

  let players = [];
  let projectiles = [];
  let obstacles = [];
  let raceObstacles = [];
  let powerups = [];
  let particles = [];
  let shockwaves = [];
  let tracks = [];
  let floatingTexts = [];
  let ambientParticles = [];

  let myOnlineId = null;
  let lastNetInputStr = "";
  let lastOnlineActionTap = 0;

  // Ambient twinkling night particles
  for (let i = 0; i < 45; i++) {
    ambientParticles.push({
      x: Math.random() * ARENA_W,
      y: Math.random() * ARENA_H,
      r: 0.8 + Math.random() * 1.6,
      phase: Math.random() * Math.PI * 2,
    });
  }

  // --- Theme System ---
  function applyTheme(newTheme) {
    theme = newTheme === "day" ? "day" : "night";
    localStorage.setItem("qareken_theme", theme);
    document.body.classList.toggle("theme-day", theme === "day");
    document.body.classList.toggle("theme-night", theme === "night");

    const label = theme === "day" ? "☀️ Kúndizgi tema" : "🌙 Túngi tema";
    const icon = theme === "day" ? "☀️" : "🌙";
    menuThemeBtn.textContent = label;
    pauseThemeBtn.textContent = label;
    hudThemeBtn.textContent = icon;
  }

  function toggleTheme() {
    applyTheme(theme === "day" ? "night" : "day");
  }

  menuThemeBtn.addEventListener("click", toggleTheme);
  hudThemeBtn.addEventListener("click", toggleTheme);
  pauseThemeBtn.addEventListener("click", toggleTheme);
  applyTheme(theme);

  // --- Setup Controls ---
  function refreshSetupUI() {
    document.querySelectorAll("#conn-mode-group .seg-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.conn === connMode);
    });
    document.querySelectorAll("#game-mode-group .seg-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.mode === gameMode);
    });
    document.querySelectorAll("#player-count-group .seg-btn").forEach((b) => {
      b.classList.toggle("active", Number(b.dataset.count) === playerCount);
    });

    offlinePanel.classList.toggle("hidden", connMode !== "offline");
    onlinePanel.classList.toggle("hidden", connMode !== "online");
    hudP4.classList.toggle("hidden", playerCount < 4);
    cardP4.classList.toggle("hidden", playerCount < 4);

    if (gameMode === "sumo") {
      modeTip.innerHTML =
        "<strong>Sheńberden shıǵarıw:</strong> Sheńber kishireyip baradı &bull; Qarsılaslardı shetten itelip shıǵarıń! <strong>Iteliw</strong> ushın háreket túymesin basıń.";
      powerupLegend.classList.add("hidden");
    } else if (gameMode === "race") {
      modeTip.innerHTML =
        "<strong>Júgiriw jarısı:</strong> Alǵa júgiriń, batpaqlardan qashıń, tosıqlardan <strong>Sekiriw</strong> ushın háreket túymesin basıń!";
      powerupLegend.classList.remove("hidden");
      puLegendTriple.classList.add("hidden");
      puLegendBurst.classList.remove("hidden");
    } else {
      modeTip.innerHTML =
        "<strong>Basqarıw:</strong> Atıw ushın bir ret basıń &bull; Tez sekiriw ushın eki ret tez basıń &bull; Bos orınlarǵa <strong>Bot qosıw</strong> múmkin";
      powerupLegend.classList.remove("hidden");
      puLegendTriple.classList.remove("hidden");
      puLegendBurst.classList.add("hidden");
    }
  }

  document.querySelectorAll("#conn-mode-group .seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      connMode = btn.dataset.conn;
      refreshSetupUI();
    });
  });

  document.querySelectorAll("#game-mode-group .seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      gameMode = btn.dataset.mode;
      refreshSetupUI();
      if (gameState === "menu") resetRound();
    });
  });

  document.querySelectorAll("#player-count-group .seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      playerCount = Number(btn.dataset.count);
      refreshSetupUI();
      if (gameState === "menu") {
        initPlayers(false);
        resetRound();
      }
    });
  });

  document.querySelectorAll(".bot-toggle").forEach((btn) => {
    btn.addEventListener("click", () => {
      const slot = Number(btn.dataset.slot);
      botFlags[slot] = !botFlags[slot];
      btn.classList.toggle("is-bot", botFlags[slot]);
      btn.textContent = botFlags[slot] ? "Bot ✓" : "Adam";
    });
  });

  // Check URL invite parameter ?room=XXXX
  const urlParams = new URLSearchParams(window.location.search);
  const invitedRoom = urlParams.get("room");
  if (invitedRoom) {
    connMode = "online";
    roomCodeInput.value = invitedRoom.trim().toUpperCase().slice(0, 4);
    onlineStatus.className = "online-status ok";
    onlineStatus.textContent = `Xana kodı (${roomCodeInput.value}) tabıldı! Laqabınızdı kiritip qosılıń.`;
  }

  // --- Spawns & Obstacles ---
  function getSpawns(count, mode) {
    if (mode === "race") {
      const list = [];
      const top = 140;
      const step = (ARENA_H - 280) / Math.max(1, count - 1);
      for (let i = 0; i < count; i++) {
        list.push({ x: 140, y: top + i * step, angle: 0 });
      }
      return list;
    }
    if (mode === "sumo") {
      const cx = ARENA_W / 2;
      const cy = ARENA_H / 2;
      const r = 175;
      const list = [];
      for (let i = 0; i < count; i++) {
        const a = (i * Math.PI * 2) / count - Math.PI / 2;
        list.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r, angle: a + Math.PI });
      }
      return list;
    }
    if (count === 3) {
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

  function initPlayers(preserveScores = false) {
    const oldScores = players.map((p) => p.score);
    const spawns = getSpawns(playerCount, gameMode);
    players = PLAYER_CONFIGS.slice(0, playerCount).map((cfg, idx) => ({
      ...cfg,
      x: spawns[idx].x,
      y: spawns[idx].y,
      vx: 0,
      vy: 0,
      radius: 18,
      angle: spawns[idx].angle,
      hp: 3,
      maxHp: 3,
      alive: true,
      isBot: connMode === "offline" && botFlags[idx],
      botAiTimer: 0,
      botStrafeDir: Math.random() < 0.5 ? 1 : -1,
      score: preserveScores ? oldScores[idx] || 0 : 0,
      stamina: 100,
      jumpTime: 0,
      slowTime: 0,
      recoil: 0,
      stepTimer: 0,
      shootCooldown: 0,
      dashCooldown: 0,
      dashTime: 0,
      dashDirX: 0,
      dashDirY: 0,
      invulnTime: 0,
      lastActionTap: 0,
      powerup: null,
      shieldActive: false,
      moving: false,
    }));
  }

  function buildObstacles() {
    obstacles = [];
    raceObstacles = [];
    if (gameMode === "sumo") return;

    if (gameMode === "race") {
      for (let x = 520; x < TRACK_LENGTH - 350; x += 260) {
        const roll = Math.random();
        if (roll < 0.36) {
          raceObstacles.push({
            kind: "mud",
            x,
            y: 110 + Math.random() * (ARENA_H - 290),
            w: 90,
            h: 75,
          });
        } else if (roll < 0.72) {
          raceObstacles.push({
            kind: "hurdle",
            x,
            y: 100 + Math.random() * (ARENA_H - 260),
            w: 22,
            h: 95,
          });
        } else {
          raceObstacles.push({
            kind: "barrier",
            x,
            y: 140 + Math.random() * 240,
            w: 26,
            h: 90,
            dir: Math.random() < 0.5 ? 1 : -1,
            speed: 130 + Math.random() * 70,
          });
        }

        if (Math.random() < 0.65) {
          const tpl = RACE_PICKUPS[Math.floor(Math.random() * RACE_PICKUPS.length)];
          powerups.push({
            x: x + 130,
            y: 110 + Math.random() * (ARENA_H - 220),
            radius: 16,
            ...tpl,
          });
        }
      }
      return;
    }

    const cx = ARENA_W / 2;
    const cy = ARENA_H / 2;

    obstacles.push(
      { x: 0, y: 0, w: ARENA_W, h: WALL_THICKNESS, destructible: false },
      { x: 0, y: ARENA_H - WALL_THICKNESS, w: ARENA_W, h: WALL_THICKNESS, destructible: false },
      { x: 0, y: 0, w: WALL_THICKNESS, h: ARENA_H, destructible: false },
      { x: ARENA_W - WALL_THICKNESS, y: 0, w: WALL_THICKNESS, h: ARENA_H, destructible: false }
    );

    const pillarSize = 44;
    [
      [-230, -140],
      [230 - pillarSize, -140],
      [-230, 140 - pillarSize],
      [230 - pillarSize, 140 - pillarSize],
    ].forEach(([ox, oy]) => {
      obstacles.push({ x: cx + ox, y: cy + oy, w: pillarSize, h: pillarSize, destructible: false });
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
      obstacles.push({
        x: cx + ox,
        y: cy + oy,
        w: blockSize,
        h: blockSize,
        destructible: true,
        hp: 3,
        maxHp: 3,
      });
    });
  }

  function resetRound() {
    projectiles = [];
    powerups = [];
    particles = [];
    shockwaves = [];
    tracks = [];
    floatingTexts = [];
    cameraX = 0;
    slowMoTimer = 0;
    powerupTimer = POWERUP_INTERVAL;
    sumoRadius = SUMO_INITIAL_RADIUS;
    buildObstacles();

    const spawns = getSpawns(playerCount, gameMode);
    players.forEach((p, idx) => {
      const sp = spawns[idx] || spawns[0];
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
      p.recoil = 0;
      p.shootCooldown = 0;
      p.dashCooldown = 0;
      p.dashTime = 0;
      p.invulnTime = 0;
      p.lastActionTap = 0;
      p.powerup = null;
      p.shieldActive = false;
      p.moving = false;
    });

    updateHUD();
  }

  function startCountdown() {
    gameState = "countdown";
    countdownVal = 2.4;
    countdownStep = 4;
    countdownOverlay.classList.remove("hidden");
    countdownText.textContent = "3";
    window.soundFX.playCountdown(false);
  }

  function startOfflineMatch() {
    window.soundFX.ensureContext();
    roundNumber = 1;
    initPlayers(false);
    resetRound();
    startScreen.classList.add("hidden");
    victoryScreen.classList.add("hidden");
    pauseScreen.classList.add("hidden");
    roundBanner.classList.add("hidden");
    startCountdown();
    updateHUD();
  }

  function returnToMenu() {
    if (connMode === "online") {
      window.netClient.disconnect();
      onlineAuthBox.classList.remove("hidden");
      onlineLobbyBox.classList.add("hidden");
      onlineStatus.textContent = "";
    }
    roundNumber = 1;
    gameState = "menu";
    countdownOverlay.classList.add("hidden");
    pauseScreen.classList.add("hidden");
    roundBanner.classList.add("hidden");
    victoryScreen.classList.add("hidden");
    startScreen.classList.remove("hidden");
    initPlayers(false);
    resetRound();
  }

  // --- Effects Helpers ---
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

  function spawnParticles(x, y, color, count = 12, speed = 190, size = 4) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const spd = (0.3 + Math.random() * 0.7) * speed;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        life: 0.25 + Math.random() * 0.35,
        maxLife: 0.6,
        size: size * (0.6 + Math.random() * 0.7),
        color,
      });
    }
  }

  function spawnConfetti(x, y) {
    const colors = ["#38bdf8", "#f43f5e", "#22c55e", "#facc15", "#e879f9"];
    for (let i = 0; i < 65; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 120 + Math.random() * 320;
      particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0.8 + Math.random() * 0.9,
        maxLife: 1.7,
        size: 5 + Math.random() * 4,
        color: colors[i % colors.length],
      });
    }
  }

  function addShockwave(x, y, color, maxRadius = 60) {
    shockwaves.push({ x, y, color, r: 8, maxRadius, life: 0.3, maxLife: 0.3 });
  }

  function addFloatingText(x, y, text, color) {
    floatingTexts.push({ x, y, text, color, life: 0.9, maxLife: 0.9 });
  }

  function addShake(mag, time) {
    shakeMagnitude = Math.max(shakeMagnitude, mag);
    shakeTime = Math.max(shakeTime, time);
  }

  function spawnPowerup() {
    if (gameMode !== "shooter" || powerups.length >= 3) return;
    const template = SHOOTER_POWERUPS[Math.floor(Math.random() * SHOOTER_POWERUPS.length)];
    for (let attempt = 0; attempt < 30; attempt++) {
      const px = 70 + Math.random() * (ARENA_W - 140);
      const py = 70 + Math.random() * (ARENA_H - 140);
      const blocked = obstacles.some((o) => circleRectCollide(px, py, 24, o));
      const nearPlayer = players.some((p) => p.alive && Math.hypot(p.x - px, p.y - py) < 55);
      if (!blocked && !nearPlayer) {
        powerups.push({ x: px, y: py, radius: 16, ...template });
        addShockwave(px, py, template.color, 45);
        spawnParticles(px, py, template.color, 12, 130, 4);
        return;
      }
    }
  }

  function fireWeapon(player) {
    if (!player.alive) return;

    if (gameMode === "race") {
      if (player.stamina >= 28 && player.jumpTime <= 0) {
        player.stamina -= 28;
        player.jumpTime = 0.44;
        player.dashTime = 0.22;
        player.dashDirX = 1;
        player.dashDirY = 0;
        player.recoil = 5;
        addShockwave(player.x, player.y, player.color, 40);
        spawnParticles(player.x, player.y, player.color, 10, 140, 4);
        window.soundFX.playDash();
      }
      return;
    }

    if (gameMode === "sumo") {
      triggerDash(player);
      return;
    }

    if (player.shootCooldown > 0) return;
    const isTriple = player.powerup && player.powerup.type === "triple";
    const angles = isTriple ? [-0.2, 0, 0.2] : [0];
    const speed = 560;

    for (const offset of angles) {
      const a = player.angle + offset;
      projectiles.push({
        ownerId: player.id,
        color: player.color,
        x: player.x + Math.cos(a) * (player.radius + 10),
        y: player.y + Math.sin(a) * (player.radius + 10),
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed,
        radius: 5,
        life: 2.2,
      });
    }

    player.recoil = 6;
    player.shootCooldown = isTriple ? 0.3 : 0.22;
    spawnParticles(
      player.x + Math.cos(player.angle) * (player.radius + 7),
      player.y + Math.sin(player.angle) * (player.radius + 7),
      player.color,
      6,
      120,
      3
    );
    window.soundFX.playShoot(isTriple);
  }

  function triggerDash(player) {
    if (!player.alive || player.dashCooldown > 0 || player.dashTime > 0) return;
    const hasSpeed = player.powerup && player.powerup.type === "speed";
    player.dashTime = 0.17;
    player.recoil = 5;
    player.invulnTime = Math.max(player.invulnTime, 0.17);
    player.dashCooldown = gameMode === "sumo" ? 1.15 : hasSpeed ? 0.85 : 1.35;
    player.dashDirX = Math.cos(player.angle);
    player.dashDirY = Math.sin(player.angle);
    addShockwave(player.x, player.y, player.color, 45);
    spawnParticles(player.x, player.y, player.color, 12, 160, 4);
    window.soundFX.playDash();
  }

  // --- AI Bot Logic ---
  function updateBot(p, dt) {
    p.botAiTimer -= dt;
    if (p.botAiTimer <= 0) {
      p.botAiTimer = 0.55 + Math.random() * 0.65;
      if (Math.random() < 0.35) p.botStrafeDir *= -1;
    }

    if (gameMode === "race") {
      let my = 0;
      // Avoid upcoming obstacles
      for (const obs of raceObstacles) {
        if (obs.x > p.x - 10 && obs.x < p.x + 125 && Math.abs(obs.y + obs.h / 2 - p.y) < obs.h / 2 + 24) {
          if (obs.kind === "hurdle" && p.stamina >= 35 && p.jumpTime <= 0) {
            fireWeapon(p);
          } else {
            my = p.y > obs.y + obs.h / 2 ? 1 : -1;
          }
          break;
        }
      }
      if (p.stamina > 75 && Math.random() < 0.03) fireWeapon(p);
      return { mx: 1, my };
    }

    const opponents = players.filter((o) => o.alive && o.id !== p.id);
    if (opponents.length === 0) return { mx: 0, my: 0 };

    let nearest = opponents[0];
    let bestDist = Math.hypot(nearest.x - p.x, nearest.y - p.y);
    for (const o of opponents) {
      const d = Math.hypot(o.x - p.x, o.y - p.y);
      if (d < bestDist) {
        bestDist = d;
        nearest = o;
      }
    }

    if (gameMode === "sumo") {
      const cx = ARENA_W / 2;
      const cy = ARENA_H / 2;
      const distFromCenter = Math.hypot(p.x - cx, p.y - cy);
      if (distFromCenter > sumoRadius - 45) {
        const toCenter = Math.atan2(cy - p.y, cx - p.x);
        return { mx: Math.cos(toCenter), my: Math.sin(toCenter) };
      }
      const toOpp = Math.atan2(nearest.y - p.y, nearest.x - p.x);
      p.angle = toOpp;
      if (bestDist < 95 && p.dashCooldown <= 0) triggerDash(p);
      return { mx: Math.cos(toOpp), my: Math.sin(toOpp) };
    }

    let targetX = nearest.x;
    let targetY = nearest.y;
    if (powerups.length > 0 && !p.powerup) {
      const pu = powerups[0];
      if (Math.hypot(pu.x - p.x, pu.y - p.y) < bestDist * 0.85) {
        targetX = pu.x;
        targetY = pu.y;
      }
    }

    const toTarget = Math.atan2(targetY - p.y, targetX - p.x);
    const toOpp = Math.atan2(nearest.y - p.y, nearest.x - p.x);
    let mx = Math.cos(toTarget);
    let my = Math.sin(toTarget);

    if (bestDist < 170) {
      mx = Math.cos(toOpp + (Math.PI / 2) * p.botStrafeDir);
      my = Math.sin(toOpp + (Math.PI / 2) * p.botStrafeDir);
    }

    p.angle = toOpp;
    if (p.shootCooldown <= 0 && bestDist < 480) fireWeapon(p);

    if (p.dashCooldown <= 0) {
      for (const b of projectiles) {
        if (b.ownerId !== p.id && Math.hypot(b.x - p.x, b.y - p.y) < 75) {
          triggerDash(p);
          break;
        }
      }
    }
    return { mx, my };
  }

  // --- Input Handling ---
  window.addEventListener("keydown", (e) => {
    const blocked = ["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Enter"];
    if (blocked.includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    keysDown.add(e.code);

    if (e.code === "Escape") {
      if (gameState === "playing") togglePause(true);
      else if (gameState === "paused") togglePause(false);
      return;
    }

    if (gameState !== "playing") return;
    const now = performance.now();

    if (connMode === "online") {
      if (e.code === "Space") {
        if (gameMode === "sumo" || gameMode === "race" || now - lastOnlineActionTap < 240) {
          window.netClient.sendAction("dash");
          lastOnlineActionTap = 0;
        } else {
          window.netClient.sendAction("shoot");
          lastOnlineActionTap = now;
        }
      }
      return;
    }

    for (const p of players) {
      if (!p.alive || p.isBot) continue;
      if (p.keys.action.includes(e.code)) {
        if (gameMode === "sumo" || gameMode === "race") {
          fireWeapon(p);
        } else if (now - p.lastActionTap < 240 && p.dashCooldown <= 0) {
          triggerDash(p);
          p.lastActionTap = 0;
        } else {
          fireWeapon(p);
          p.lastActionTap = now;
        }
      }
    }
  });

  window.addEventListener("keyup", (e) => keysDown.delete(e.code));
  window.addEventListener("blur", () => keysDown.clear());

  canvas.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "touch" || connMode !== "online" || gameState !== "playing") return;
    const me = players.find((p) => p.id === myOnlineId);
    if (!me || !me.alive) return;

    const rect = canvas.getBoundingClientRect();
    const cx = ((e.clientX - rect.left) / rect.width) * ARENA_W + cameraX;
    const cy = ((e.clientY - rect.top) / rect.height) * ARENA_H;
    const aimAngle = Math.atan2(cy - me.y, cx - me.x);
    window.netClient.sendAction(gameMode === "shooter" ? "shoot" : "dash", aimAngle);
  });

  // --- Virtual Joystick & Touch Action Button ---
  function updateJoystick(clientX, clientY) {
    const rect = touchJoystick.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.38;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    joystickKnob.style.transform = `translate(${dx}px, ${dy}px)`;
    touchMove.x = Math.abs(dx) < 6 ? 0 : dx / maxR;
    touchMove.y = Math.abs(dy) < 6 ? 0 : dy / maxR;
  }

  function resetJoystick() {
    touchMove.x = 0;
    touchMove.y = 0;
    touchMove.active = false;
    touchMove.pointerId = null;
    joystickKnob.style.transform = "translate(0px, 0px)";
  }

  touchJoystick.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    touchMove.active = true;
    touchMove.pointerId = e.pointerId;
    touchJoystick.setPointerCapture(e.pointerId);
    updateJoystick(e.clientX, e.clientY);
  });

  touchJoystick.addEventListener("pointermove", (e) => {
    if (!touchMove.active || e.pointerId !== touchMove.pointerId) return;
    e.preventDefault();
    updateJoystick(e.clientX, e.clientY);
  });

  touchJoystick.addEventListener("pointerup", (e) => {
    if (e.pointerId === touchMove.pointerId) resetJoystick();
  });
  touchJoystick.addEventListener("pointercancel", resetJoystick);

  let lastTouchActionTap = 0;
  touchActionBtn.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    window.soundFX.ensureContext();
    if (gameState !== "playing") return;
    const now = performance.now();

    if (connMode === "online") {
      if (gameMode === "sumo" || gameMode === "race" || now - lastTouchActionTap < 260) {
        window.netClient.sendAction("dash");
        lastTouchActionTap = 0;
      } else {
        window.netClient.sendAction("shoot");
        lastTouchActionTap = now;
      }
      return;
    }

    const p1 = players[0];
    if (!p1 || !p1.alive || p1.isBot) return;
    if (gameMode === "sumo" || gameMode === "race") {
      fireWeapon(p1);
    } else if (now - lastTouchActionTap < 260 && p1.dashCooldown <= 0) {
      triggerDash(p1);
      lastTouchActionTap = 0;
    } else {
      fireWeapon(p1);
      lastTouchActionTap = now;
    }
  });

  function togglePause(pause) {
    if (connMode === "online") return;
    if (pause && gameState === "playing") {
      resetJoystick();
      gameState = "paused";
      pauseScreen.classList.remove("hidden");
    } else if (!pause && gameState === "paused") {
      gameState = "playing";
      pauseScreen.classList.add("hidden");
    }
  }

  pauseBtn.addEventListener("click", () => togglePause(gameState === "playing"));
  resumeBtn.addEventListener("click", () => togglePause(false));
  pauseMenuBtn.addEventListener("click", returnToMenu);
  creditsBtn.addEventListener("click", () => creditsScreen.classList.remove("hidden"));
  closeCreditsBtn.addEventListener("click", () => creditsScreen.classList.add("hidden"));

  startBtn.addEventListener("click", startOfflineMatch);
  playAgainBtn.addEventListener("click", () => {
    if (connMode === "online") window.netClient.startMatch();
    else startOfflineMatch();
  });
  victoryMenuBtn.addEventListener("click", returnToMenu);
  resetBtn.addEventListener("click", returnToMenu);
  muteBtn.addEventListener("click", () => {
    const muted = window.soundFX.toggleMute();
    muteBtn.textContent = muted ? "🔇" : "🔊";
  });

  // --- Online Lobby & Invite Link ---
  createRoomBtn.addEventListener("click", () => {
    window.soundFX.ensureContext();
    onlineStatus.className = "online-status";
    onlineStatus.textContent = "Serverge jalǵanbaqta...";
    window.netClient.createRoom(playerCount, gameMode, nicknameInput.value);
  });

  joinRoomBtn.addEventListener("click", () => {
    const code = roomCodeInput.value.trim().toUpperCase();
    if (code.length < 4) {
      onlineStatus.className = "online-status";
      onlineStatus.textContent = "4 háripli xana kodın kiritiń!";
      return;
    }
    window.soundFX.ensureContext();
    onlineStatus.className = "online-status";
    onlineStatus.textContent = "Xanaǵa qosılmaqta...";
    window.netClient.joinRoom(code, nicknameInput.value);
  });

  copyInviteBtn.addEventListener("click", () => {
    const code = lobbyCodeEl.textContent.trim();
    const url = `${window.location.origin}/?room=${code}`;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).catch(() => {});
    }
    copyInviteBtn.textContent = "✓ Kóshirildi!";
    setTimeout(() => {
      copyInviteBtn.textContent = "🔗 Siltemeni kóshiriw";
    }, 2000);
  });

  onlineStartBtn.addEventListener("click", () => window.netClient.startMatch());
  leaveRoomBtn.addEventListener("click", () => {
    window.netClient.disconnect();
    onlineAuthBox.classList.remove("hidden");
    onlineLobbyBox.classList.add("hidden");
    onlineStatus.textContent = "";
  });

  window.netClient.on("joined", (msg) => {
    myOnlineId = msg.playerId;
    onlineAuthBox.classList.add("hidden");
    onlineLobbyBox.classList.remove("hidden");
    lobbyCodeEl.textContent = msg.code;
  });

  window.netClient.on("lobby", (msg) => {
    playerCount = msg.maxPlayers;
    gameMode = msg.gameMode;
    refreshSetupUI();

    lobbyPlayersEl.innerHTML = msg.players
      .map(
        (p) =>
          `<div class="lobby-slot" style="border-color:${p.color}; color:${p.color}">${p.name} (${p.short})${
            p.id === myOnlineId ? " • SIZ" : ""
          }</div>`
      )
      .join("");

    const isHost = myOnlineId === msg.hostId;
    onlineStartBtn.classList.toggle("hidden", !isHost);
    lobbyStatusEl.textContent = isHost
      ? `Oyınshılar: ${msg.players.length}/${msg.maxPlayers} — Baslawǵa tayın!`
      : `Oyınshılar: ${msg.players.length}/${msg.maxPlayers} — Baslawshını kútiwde...`;
  });

  window.netClient.on("matchStart", (msg) => {
    gameMode = msg.gameMode;
    playerCount = msg.maxPlayers;
    roundNumber = msg.roundNumber;
    refreshSetupUI();
    startScreen.classList.add("hidden");
    victoryScreen.classList.add("hidden");
    roundBanner.classList.add("hidden");
    gameState = "playing";
  });

  window.netClient.on("roundStart", (msg) => {
    roundNumber = msg.roundNumber;
    roundBanner.classList.add("hidden");
    gameState = "playing";
  });

  window.netClient.on("roundEnd", (msg) => {
    const winner = players.find((p) => p.id === msg.winnerId);
    if (msg.isMatchWin && winner) {
      gameState = "matchOver";
      victoryTitle.textContent = `Oyın jeńimpazı: ${winner.name}`;
      victoryTitle.style.color = winner.color;
      victorySub.textContent = `${WIN_ROUNDS} raund jeńisi menen chempion boldı!`;
      const sorted = [...players].sort((a, b) => b.score - a.score);
      finalScoresEl.innerHTML = sorted
        .map(
          (p, i) =>
            `<div class="final-score-pill" style="border-color:${p.color}; color:${p.color}">${i + 1}-orın: ${p.name} (${p.score}/${WIN_ROUNDS})</div>`
        )
        .join("");
      victoryScreen.classList.remove("hidden");
    } else {
      gameState = "roundOver";
      if (winner) {
        roundBanner.style.borderColor = winner.color;
        roundBannerTitle.style.color = winner.color;
        roundBannerTitle.textContent = `Raund jeńimpazı: ${winner.name}`;
        roundBannerSub.textContent = `Esap: ${winner.score} / ${WIN_ROUNDS} — Kelesi raund baslanbaqta...`;
      } else {
        roundBanner.style.borderColor = "#94a3b8";
        roundBannerTitle.style.color = "var(--text)";
        roundBannerTitle.textContent = `${msg.roundNumber}-raund: Teńbe-teń!`;
        roundBannerSub.textContent = "Kelesi raund baslanbaqta...";
      }
      roundBanner.classList.remove("hidden");
    }
  });

  window.netClient.on("state", (msg) => {
    roundNumber = msg.roundNumber;
    sumoRadius = msg.sumoRadius;
    players = msg.players;
    projectiles = msg.projectiles;
    obstacles = msg.obstacles || [];
    raceObstacles = msg.raceObstacles || [];
    powerups = msg.powerups || [];

    if (gameMode === "race" && players.length > 0) {
      const me = players.find((p) => p.id === myOnlineId) || players[0];
      cameraX = Math.max(0, Math.min(TRACK_LENGTH - ARENA_W + 180, me.x - 260));
    } else {
      cameraX = 0;
    }

    for (const ev of msg.events || []) {
      if (ev.kind === "sound") window.soundFX.playByName(ev.name);
      else if (ev.kind === "particle") spawnParticles(ev.x, ev.y, ev.color, ev.count, 210, 4);
      else if (ev.kind === "shake") addShake(ev.mag, ev.time);
    }
    updateHUD();
  });

  window.netClient.on("error", (msg) => {
    onlineStatus.className = "online-status";
    onlineStatus.textContent = msg.message;
  });

  window.netClient.on("netError", (text) => {
    onlineStatus.className = "online-status";
    onlineStatus.textContent = text;
  });

  // --- HUD & Round End ---
  function updateHUD() {
    roundIndicator.textContent = `${roundNumber}-RAUND`;

    players.forEach((p) => {
      const hudEl = document.getElementById(`hud-p${p.id}`);
      const nameEl = document.getElementById(`name-p${p.id}`);
      const scoreEl = document.getElementById(`score-p${p.id}`);
      const hpEl = document.getElementById(`hp-p${p.id}`);
      const puEl = document.getElementById(`pu-p${p.id}`);
      if (!hudEl) return;

      nameEl.textContent = p.name;
      scoreEl.textContent = p.score;
      hudEl.classList.toggle("eliminated", !p.alive && gameState === "playing");

      let pipsHtml = "";
      if (gameMode === "sumo" || gameMode === "race") {
        pipsHtml = `<span class="hp-pip ${p.alive ? "active" : ""}"></span>`;
      } else {
        for (let i = 0; i < p.maxHp; i++) {
          pipsHtml += `<span class="hp-pip ${i < p.hp ? "active" : ""}"></span>`;
        }
      }
      hpEl.innerHTML = pipsHtml;

      if (p.powerup && p.alive) {
        puEl.textContent = `${p.powerup.label} ${Math.ceil(p.powerup.timeLeft)}s`;
        puEl.className = `powerup-badge visible ${p.powerup.type}`;
      } else {
        puEl.className = "powerup-badge";
        puEl.textContent = "";
      }
    });
  }

  function finishOfflineRound(winner) {
    gameState = "roundOver";
    roundTimer = 2.4;
    slowMoTimer = 0.9;

    if (winner) {
      winner.score += 1;
      const isMatchWin = winner.score >= WIN_ROUNDS;
      window.soundFX.playRoundWin(isMatchWin);
      spawnConfetti(winner.x, winner.y);
      updateHUD();

      if (isMatchWin) {
        gameState = "matchOver";
        victoryTitle.textContent = `Oyın jeńimpazı: ${winner.name} (${winner.short})`;
        victoryTitle.style.color = winner.color;
        victorySub.textContent = `${roundNumber} raund ishinde ${WIN_ROUNDS} jeńis penen chempion boldı!`;
        const sorted = [...players].sort((a, b) => b.score - a.score);
        finalScoresEl.innerHTML = sorted
          .map(
            (p, i) =>
              `<div class="final-score-pill" style="border-color:${p.color}; color:${p.color}">${i + 1}-orın: ${p.name} (${p.score}/${WIN_ROUNDS})</div>`
          )
          .join("");
        victoryScreen.classList.remove("hidden");
        return;
      }

      roundBanner.style.borderColor = winner.color;
      roundBannerTitle.style.color = winner.color;
      if (gameMode === "race") {
        const podium = [...players].sort((a, b) => b.x - a.x);
        roundBannerTitle.textContent = `1-orın: ${winner.name} (${winner.short})`;
        roundBannerSub.textContent = podium.map((p, i) => `${i + 1}-orın: ${p.short}`).join(" • ");
      } else {
        roundBannerTitle.textContent = `Raund jeńimpazı: ${winner.name} (${winner.short})`;
        roundBannerSub.textContent = `Esap: ${winner.score} / ${WIN_ROUNDS} — Kelesi raund baslanbaqta...`;
      }
    } else {
      window.soundFX.playRoundWin(false);
      roundBanner.style.borderColor = "#94a3b8";
      roundBannerTitle.style.color = "var(--text)";
      roundBannerTitle.textContent = `${roundNumber}-raund: Teńbe-teń!`;
      roundBannerSub.textContent = "Kelesi raund baslanbaqta...";
    }

    roundBanner.classList.remove("hidden");
  }

  function checkOfflineRoundEnd() {
    const alivePlayers = players.filter((p) => p.alive);
    if (alivePlayers.length <= 1) {
      finishOfflineRound(alivePlayers[0] || null);
    }
  }

  // --- Simulation Update ---
  function update(rawDt) {
    animTime += rawDt;

    if (gameState === "paused") return;

    if (gameState === "countdown") {
      countdownVal -= rawDt;
      const step = countdownVal > 1.6 ? 3 : countdownVal > 0.8 ? 2 : countdownVal > 0 ? 1 : 0;
      if (step !== countdownStep) {
        countdownStep = step;
        if (step > 0) {
          countdownText.textContent = String(step);
          window.soundFX.playCountdown(false);
        } else {
          countdownText.textContent = "KETTI!";
          window.soundFX.playCountdown(true);
        }
      }
      if (countdownVal <= -0.45) {
        countdownOverlay.classList.add("hidden");
        gameState = "playing";
      }
      return;
    }

    const timeScale = slowMoTimer > 0 ? 0.35 : 1;
    if (slowMoTimer > 0) slowMoTimer = Math.max(0, slowMoTimer - rawDt);
    const dt = rawDt * timeScale;

    if (shakeTime > 0) {
      shakeTime = Math.max(0, shakeTime - rawDt);
      if (shakeTime === 0) shakeMagnitude = 0;
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.93;
      pt.vy *= 0.93;
      pt.life -= dt;
      if (pt.life <= 0) particles.splice(i, 1);
    }

    for (let i = shockwaves.length - 1; i >= 0; i--) {
      const sw = shockwaves[i];
      sw.life -= rawDt;
      sw.r += (sw.maxRadius - sw.r) * 10 * rawDt;
      if (sw.life <= 0) shockwaves.splice(i, 1);
    }

    for (let i = tracks.length - 1; i >= 0; i--) {
      tracks[i].life -= rawDt;
      if (tracks[i].life <= 0) tracks.splice(i, 1);
    }

    for (let i = floatingTexts.length - 1; i >= 0; i--) {
      const ft = floatingTexts[i];
      ft.y -= 28 * rawDt;
      ft.life -= rawDt;
      if (ft.life <= 0) floatingTexts.splice(i, 1);
    }

    if (connMode === "online") {
      if (gameState === "playing") {
        const input = {
          up: keysDown.has("KeyW") || keysDown.has("ArrowUp") || touchMove.y < -0.25,
          down: keysDown.has("KeyS") || keysDown.has("ArrowDown") || touchMove.y > 0.25,
          left: keysDown.has("KeyA") || keysDown.has("ArrowLeft") || touchMove.x < -0.25,
          right: keysDown.has("KeyD") || keysDown.has("ArrowRight") || touchMove.x > 0.25,
        };
        const str = JSON.stringify(input);
        if (str !== lastNetInputStr) {
          lastNetInputStr = str;
          window.netClient.sendInput(input);
        }
      }
      return;
    }

    if (gameState === "roundOver") {
      roundTimer -= rawDt;
      if (roundTimer <= 0) {
        roundNumber += 1;
        roundBanner.classList.add("hidden");
        resetRound();
        startCountdown();
      }
      return;
    }

    if (gameState !== "playing") return;

    // --- Race Mode Simulation ---
    if (gameMode === "race") {
      for (const obs of raceObstacles) {
        if (obs.kind === "barrier") {
          obs.y += obs.dir * obs.speed * dt;
          if (obs.y < 85 || obs.y + obs.h > ARENA_H - 85) obs.dir *= -1;
        }
      }

      let leaderX = 0;
      for (const p of players) {
        if (p.jumpTime > 0) p.jumpTime -= dt;
        if (p.slowTime > 0) p.slowTime -= dt;
        if (p.dashTime > 0) p.dashTime -= dt;
        if (p.recoil > 0) p.recoil = Math.max(0, p.recoil - 24 * dt);
        if (p.powerup) {
          p.powerup.timeLeft -= dt;
          if (p.powerup.timeLeft <= 0) {
            if (p.powerup.type === "shield") p.shieldActive = false;
            p.powerup = null;
            updateHUD();
          }
        }
        p.stamina = Math.min(100, p.stamina + 18 * dt);

        let mx = 0;
        let my = 0;
        if (p.isBot) {
          const res = updateBot(p, dt);
          mx = res.mx;
          my = res.my;
        } else {
          const r = p.keys.right.some((k) => keysDown.has(k)) || (p.id === 1 && touchMove.x > 0.25);
          const l = p.keys.left.some((k) => keysDown.has(k)) || (p.id === 1 && touchMove.x < -0.25);
          mx = r ? 1 : l ? -0.55 : 0.45;
          if (p.keys.up.some((k) => keysDown.has(k))) my -= 1;
          if (p.keys.down.some((k) => keysDown.has(k))) my += 1;
          if (p.id === 1 && Math.abs(touchMove.y) > 0.15) my += touchMove.y;
        }

        const speedMult =
          (p.powerup && p.powerup.type === "speed" ? 1.48 : 1) *
          (p.slowTime > 0 ? 0.52 : 1) *
          (p.dashTime > 0 ? 1.55 : 1);
        const baseSpeed = 290 * speedMult;

        p.x = Math.max(40, p.x + mx * baseSpeed * dt);
        p.y = Math.max(85, Math.min(ARENA_H - 85, p.y + my * 240 * dt));
        p.angle = Math.atan2(my * 0.45, Math.max(0.4, mx));
        p.moving = true;
        leaderX = Math.max(leaderX, p.x);

        p.stepTimer -= dt;
        if (p.stepTimer <= 0 && p.jumpTime <= 0) {
          p.stepTimer = 0.14;
          tracks.push({ x: p.x - 10, y: p.y, color: p.color, life: 0.7, maxLife: 0.7 });
        }

        for (let i = powerups.length - 1; i >= 0; i--) {
          const pu = powerups[i];
          if (Math.hypot(p.x - pu.x, p.y - pu.y) < p.radius + pu.radius) {
            if (pu.type === "burst") {
              p.stamina = 100;
              p.dashTime = 0.25;
              addFloatingText(p.x, p.y - 24, "💨 +Shabılıw!", pu.color);
            } else {
              p.powerup = { type: pu.type, label: pu.label, color: pu.color, timeLeft: pu.duration };
              p.shieldActive = pu.type === "shield";
              addFloatingText(p.x, p.y - 24, pu.label, pu.color);
            }
            window.soundFX.playPowerup();
            spawnParticles(pu.x, pu.y, pu.color, 14, 170, 4);
            powerups.splice(i, 1);
            updateHUD();
          }
        }

        for (const obs of raceObstacles) {
          if (circleRectCollide(p.x, p.y, p.radius, obs)) {
            if (obs.kind === "hurdle" && p.jumpTime > 0) continue;
            if (p.shieldActive) {
              p.shieldActive = false;
              if (p.powerup && p.powerup.type === "shield") p.powerup = null;
              window.soundFX.playShield();
              addFloatingText(p.x, p.y - 24, "🛡 Qalqan!", "#22d3ee");
              p.x += 24;
              updateHUD();
              continue;
            }
            if (obs.kind === "mud") {
              p.slowTime = Math.max(p.slowTime, 0.35);
            } else if (obs.kind === "hurdle" || obs.kind === "barrier") {
              if (p.slowTime <= 0) {
                p.slowTime = 0.7;
                p.x -= 22;
                window.soundFX.playHit();
                addShake(5, 0.14);
                addFloatingText(p.x, p.y - 24, "Tosıq!", "#f43f5e");
              }
            }
          }
        }

        if (p.x >= TRACK_LENGTH) {
          finishOfflineRound(p);
          return;
        }
      }
      cameraX = Math.max(0, Math.min(TRACK_LENGTH - ARENA_W + 180, leaderX - ARENA_W * 0.68));
      return;
    }

    // --- Shooter & Sumo Simulation ---
    if (gameMode === "sumo") {
      sumoRadius = Math.max(SUMO_MIN_RADIUS, sumoRadius - SUMO_SHRINK_RATE * dt);
    } else {
      powerupTimer -= dt;
      if (powerupTimer <= 0) {
        powerupTimer = POWERUP_INTERVAL;
        spawnPowerup();
      }
    }

    for (const p of players) {
      if (!p.alive) continue;
      if (p.shootCooldown > 0) p.shootCooldown -= dt;
      if (p.dashCooldown > 0) p.dashCooldown -= dt;
      if (p.invulnTime > 0) p.invulnTime -= dt;
      if (p.recoil > 0) p.recoil = Math.max(0, p.recoil - 26 * dt);

      if (p.powerup) {
        p.powerup.timeLeft -= dt;
        if (p.powerup.timeLeft <= 0) {
          if (p.powerup.type === "shield") p.shieldActive = false;
          p.powerup = null;
          updateHUD();
        }
      }

      if (p.dashTime > 0) {
        p.dashTime -= dt;
        const dashSpd = gameMode === "sumo" ? 680 : 650;
        p.vx = p.dashDirX * dashSpd;
        p.vy = p.dashDirY * dashSpd;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.moving = true;
        spawnParticles(p.x, p.y, p.color, 1, 45, 5);
      } else {
        let mx = 0;
        let my = 0;
        if (p.isBot) {
          const res = updateBot(p, dt);
          mx = res.mx;
          my = res.my;
        } else {
          if (p.keys.up.some((k) => keysDown.has(k))) my -= 1;
          if (p.keys.down.some((k) => keysDown.has(k))) my += 1;
          if (p.keys.left.some((k) => keysDown.has(k))) mx -= 1;
          if (p.keys.right.some((k) => keysDown.has(k))) mx += 1;
          if (p.id === 1 && touchMove.active) {
            mx += touchMove.x;
            my += touchMove.y;
          }
          if (mx !== 0 || my !== 0) {
            const len = Math.hypot(mx, my);
            mx /= len;
            my /= len;
            p.angle = Math.atan2(my, mx);
          }
        }

        p.moving = mx !== 0 || my !== 0;
        const spd = 235 * (p.powerup && p.powerup.type === "speed" ? 1.55 : 1);
        p.vx = p.vx * 0.8 + mx * spd * 0.2;
        p.vy = p.vy * 0.8 + my * spd * 0.2;
        p.x += p.vx * dt;
        p.y += p.vy * dt;

        if (p.moving) {
          p.stepTimer -= dt;
          if (p.stepTimer <= 0) {
            p.stepTimer = 0.16;
            tracks.push({ x: p.x, y: p.y, color: p.color, life: 0.65, maxLife: 0.65 });
          }
        }
      }

      if (gameMode === "shooter") {
        for (const obs of obstacles) resolveCircleRect(p, obs);
      }
    }

    for (let i = 0; i < players.length; i++) {
      for (let j = i + 1; j < players.length; j++) {
        const a = players[i];
        const b = players[j];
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

          if (gameMode === "sumo") {
            const aForce = a.dashTime > 0 ? 530 : 195;
            const bForce = b.dashTime > 0 ? 530 : 195;
            b.vx += nx * aForce;
            b.vy += ny * aForce;
            a.vx -= nx * bForce;
            a.vy -= ny * bForce;
            window.soundFX.playHit();
            addShockwave((a.x + b.x) / 2, (a.y + b.y) / 2, "#ffffff", 35);
            spawnParticles((a.x + b.x) / 2, (a.y + b.y) / 2, "#ffffff", 8, 170, 3);
          }
        }
      }
    }

    if (gameMode === "sumo") {
      const cx = ARENA_W / 2;
      const cy = ARENA_H / 2;
      for (const p of players) {
        if (!p.alive) continue;
        if (Math.hypot(p.x - cx, p.y - cy) > sumoRadius) {
          p.alive = false;
          window.soundFX.playExplode();
          addShockwave(p.x, p.y, p.color, 75);
          spawnParticles(p.x, p.y, p.color, 34, 280, 6);
          addShake(9, 0.24);
          updateHUD();
          checkOfflineRoundEnd();
        }
      }
      return;
    }

    for (let i = powerups.length - 1; i >= 0; i--) {
      const pu = powerups[i];
      for (const p of players) {
        if (!p.alive) continue;
        if (Math.hypot(p.x - pu.x, p.y - pu.y) < p.radius + pu.radius) {
          p.powerup = { type: pu.type, label: pu.label, color: pu.color, timeLeft: pu.duration };
          p.shieldActive = pu.type === "shield";
          addFloatingText(p.x, p.y - 24, pu.label, pu.color);
          addShockwave(pu.x, pu.y, pu.color, 45);
          spawnParticles(pu.x, pu.y, pu.color, 16, 170, 4);
          window.soundFX.playPowerup();
          powerups.splice(i, 1);
          updateHUD();
          break;
        }
      }
    }

    for (let i = projectiles.length - 1; i >= 0; i--) {
      const b = projectiles[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      if (b.life <= 0) {
        projectiles.splice(i, 1);
        continue;
      }

      let hitWall = false;
      for (let j = obstacles.length - 1; j >= 0; j--) {
        const obs = obstacles[j];
        if (circleRectCollide(b.x, b.y, b.radius, obs)) {
          hitWall = true;
          if (obs.destructible) {
            obs.hp -= 1;
            spawnParticles(b.x, b.y, "#f59e0b", 8, 150, 3);
            window.soundFX.playHit();
            if (obs.hp <= 0) {
              addShockwave(obs.x + obs.w / 2, obs.y + obs.h / 2, "#fbbf24", 55);
              spawnParticles(obs.x + obs.w / 2, obs.y + obs.h / 2, "#fbbf24", 22, 230, 5);
              window.soundFX.playCrateBreak();
              addShake(4, 0.12);
              obstacles.splice(j, 1);
            }
          } else {
            spawnParticles(b.x, b.y, "#94a3b8", 5, 110, 2.5);
          }
          break;
        }
      }
      if (hitWall) {
        projectiles.splice(i, 1);
        continue;
      }

      for (const p of players) {
        if (!p.alive || p.id === b.ownerId) continue;
        if (Math.hypot(p.x - b.x, p.y - b.y) < p.radius + b.radius) {
          projectiles.splice(i, 1);
          if (p.invulnTime > 0) {
            spawnParticles(b.x, b.y, "#ffffff", 6, 120, 3);
            break;
          }
          if (p.shieldActive) {
            p.shieldActive = false;
            if (p.powerup && p.powerup.type === "shield") p.powerup = null;
            p.invulnTime = 0.2;
            addShockwave(p.x, p.y, "#22d3ee", 48);
            addFloatingText(p.x, p.y - 24, "🛡 Qalqan!", "#22d3ee");
            spawnParticles(p.x, p.y, "#22d3ee", 18, 200, 4);
            window.soundFX.playShield();
            updateHUD();
            break;
          }

          p.hp -= 1;
          p.invulnTime = 0.16;
          addShake(6, 0.16);
          addFloatingText(p.x, p.y - 24, "-1 HP", p.color);
          spawnParticles(p.x, p.y, p.color, 14, 210, 4);

          if (p.hp <= 0) {
            p.alive = false;
            window.soundFX.playExplode();
            addShockwave(p.x, p.y, p.color, 78);
            spawnParticles(p.x, p.y, p.color, 36, 300, 6);
            addShake(10, 0.26);
            checkOfflineRoundEnd();
          } else {
            window.soundFX.playHit();
          }
          updateHUD();
          break;
        }
      }
    }
  }

  // --- High-Fidelity Procedural Renderer ---
  function drawBackground() {
    const isDay = theme === "day";

    if (gameMode === "race") {
      // Track surface
      ctx.fillStyle = isDay ? "#86efac" : "#070b14";
      ctx.fillRect(0, 0, ARENA_W, ARENA_H);

      // Asphalt track band
      ctx.fillStyle = isDay ? "#475569" : "#111827";
      ctx.fillRect(0, 75, ARENA_W, ARENA_H - 150);

      // Lane dividers (world scrolled)
      ctx.strokeStyle = isDay ? "rgba(255,255,255,0.4)" : "rgba(56, 189, 248, 0.22)";
      ctx.lineWidth = 2;
      ctx.setLineDash([28, 22]);
      const offset = -(cameraX % 50);
      for (let y = 180; y < ARENA_H - 100; y += 110) {
        ctx.beginPath();
        ctx.moveTo(offset, y);
        ctx.lineTo(ARENA_W, y);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      // Start line
      const startScreenX = 180 - cameraX;
      if (startScreenX > -40 && startScreenX < ARENA_W + 40) {
        ctx.fillStyle = "#38bdf8";
        ctx.fillRect(startScreenX, 75, 6, ARENA_H - 150);
      }

      // Checkered Finish Line
      const finX = TRACK_LENGTH - cameraX;
      if (finX > -60 && finX < ARENA_W + 60) {
        const sq = 20;
        for (let row = 0; row < (ARENA_H - 150) / sq; row++) {
          for (let col = 0; col < 2; col++) {
            ctx.fillStyle = (row + col) % 2 === 0 ? "#ffffff" : "#0f172a";
            ctx.fillRect(finX + col * sq, 75 + row * sq, sq, sq);
          }
        }
      }
      return;
    }

    // Arena floor with procedural beveled tiles
    ctx.fillStyle = isDay ? "#e2e8f0" : "#080c15";
    ctx.fillRect(0, 0, ARENA_W, ARENA_H);

    const step = 50;
    for (let x = 0; x < ARENA_W; x += step) {
      for (let y = 0; y < ARENA_H; y += step) {
        const alt = ((x / step) + (y / step)) % 2 === 0;
        ctx.fillStyle = isDay
          ? alt ? "#f1f5f9" : "#e2e8f0"
          : alt ? "#0b101d" : "#090d18";
        ctx.fillRect(x + 1, y + 1, step - 2, step - 2);
      }
    }

    if (!isDay) {
      // Twinkling ambient particles at night
      for (const ap of ambientParticles) {
        const alpha = 0.15 + 0.25 * Math.sin(animTime * 2 + ap.phase);
        ctx.fillStyle = `rgba(148, 163, 184, ${alpha})`;
        ctx.beginPath();
        ctx.arc(ap.x, ap.y, ap.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (gameMode === "sumo") {
      const cx = ARENA_W / 2;
      const cy = ARENA_H / 2;
      const grad = ctx.createRadialGradient(cx, cy, 20, cx, cy, sumoRadius);
      if (isDay) {
        grad.addColorStop(0, "#fef3c7");
        grad.addColorStop(0.85, "#fde68a");
        grad.addColorStop(1, "#fca5a5");
      } else {
        grad.addColorStop(0, "rgba(30, 41, 59, 0.95)");
        grad.addColorStop(0.85, "rgba(15, 23, 42, 0.97)");
        grad.addColorStop(1, "rgba(244, 63, 94, 0.32)");
      }

      ctx.save();
      if (isDay) {
        ctx.shadowColor = "rgba(15, 23, 42, 0.25)";
        ctx.shadowBlur = 18;
        ctx.shadowOffsetY = 8;
      }
      ctx.beginPath();
      ctx.arc(cx, cy, sumoRadius, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.restore();

      ctx.strokeStyle = isDay ? "rgba(180, 83, 9, 0.25)" : "rgba(148, 163, 184, 0.16)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, sumoRadius * 0.55, 0, Math.PI * 2);
      ctx.stroke();

      ctx.save();
      ctx.shadowColor = "#f43f5e";
      ctx.shadowBlur = isDay ? 6 : 18;
      ctx.strokeStyle = "#f43f5e";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, cy, sumoRadius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawTracks() {
    for (const tr of tracks) {
      const alpha = Math.max(0, (tr.life / tr.maxLife) * 0.3);
      ctx.fillStyle = tr.color;
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.arc(tr.x - cameraX, tr.y, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawRaceObstacles() {
    if (gameMode !== "race") return;
    for (const obs of raceObstacles) {
      const sx = obs.x - cameraX;
      if (sx + obs.w < -40 || sx > ARENA_W + 40) continue;

      if (obs.kind === "mud") {
        ctx.fillStyle = "#78350f";
        ctx.beginPath();
        ctx.roundRect(sx, obs.y, obs.w, obs.h, 18);
        ctx.fill();
        ctx.strokeStyle = "#92400e";
        ctx.lineWidth = 2;
        ctx.stroke();
      } else if (obs.kind === "hurdle") {
        ctx.fillStyle = "#f59e0b";
        ctx.fillRect(sx, obs.y, obs.w, obs.h);
        ctx.fillStyle = "#fef3c7";
        for (let yy = obs.y + 8; yy < obs.y + obs.h - 8; yy += 22) {
          ctx.fillRect(sx + 4, yy, obs.w - 8, 10);
        }
      } else {
        ctx.fillStyle = "#dc2626";
        ctx.fillRect(sx, obs.y, obs.w, obs.h);
        ctx.strokeStyle = "#fca5a5";
        ctx.lineWidth = 2;
        ctx.strokeRect(sx, obs.y, obs.w, obs.h);
      }
    }
  }

  function drawObstacles() {
    const isDay = theme === "day";
    for (const obs of obstacles) {
      ctx.save();
      if (isDay) {
        ctx.shadowColor = "rgba(15, 23, 42, 0.22)";
        ctx.shadowBlur = 8;
        ctx.shadowOffsetX = 3;
        ctx.shadowOffsetY = 4;
      }

      if (!obs.destructible) {
        ctx.fillStyle = isDay ? "#64748b" : "#172033";
        ctx.fillRect(obs.x, obs.y, obs.w, obs.h);
        ctx.strokeStyle = isDay ? "#475569" : "#334155";
        ctx.lineWidth = 2;
        ctx.strokeRect(obs.x + 1, obs.y + 1, obs.w - 2, obs.h - 2);
      } else {
        const ratio = obs.hp / obs.maxHp;
        ctx.fillStyle = ratio > 0.66 ? "#d97706" : ratio > 0.33 ? "#b45309" : "#78350f";
        ctx.fillRect(obs.x, obs.y, obs.w, obs.h);
        ctx.strokeStyle = "#fbbf24";
        ctx.lineWidth = 2;
        ctx.strokeRect(obs.x + 1, obs.y + 1, obs.w - 2, obs.h - 2);

        // Bevel inner square
        ctx.fillStyle = "rgba(254, 243, 199, 0.16)";
        ctx.fillRect(obs.x + 7, obs.y + 7, obs.w - 14, obs.h - 14);

        if (obs.hp < obs.maxHp) {
          ctx.strokeStyle = "#fef3c7";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(obs.x + 6, obs.y + 6);
          ctx.lineTo(obs.x + obs.w / 2, obs.y + obs.h / 2);
          if (obs.hp === 1) {
            ctx.lineTo(obs.x + obs.w - 6, obs.y + 10);
            ctx.moveTo(obs.x + obs.w / 2, obs.y + obs.h / 2);
            ctx.lineTo(obs.x + 10, obs.y + obs.h - 6);
          }
          ctx.stroke();
        }
      }
      ctx.restore();
    }
  }

  function drawPowerups() {
    for (const pu of powerups) {
      const sx = pu.x - cameraX;
      if (sx < -40 || sx > ARENA_W + 40) continue;
      const scale = 1 + Math.sin(animTime * 5) * 0.1;
      ctx.save();
      ctx.translate(sx, pu.y);
      ctx.scale(scale, scale);

      ctx.shadowColor = pu.color;
      ctx.shadowBlur = theme === "night" ? 16 : 6;
      ctx.beginPath();
      ctx.arc(0, 0, pu.radius, 0, Math.PI * 2);
      ctx.fillStyle = theme === "day" ? "#ffffff" : "rgba(10, 15, 28, 0.92)";
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = pu.color;
      ctx.stroke();

      ctx.shadowBlur = 0;
      ctx.fillStyle = pu.color;
      ctx.font = "bold 14px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const glyph = pu.type === "speed" ? "⚡" : pu.type === "triple" ? "✦" : pu.type === "burst" ? "💨" : "🛡";
      ctx.fillText(glyph, 0, 1);
      ctx.restore();
    }
  }

  function drawPlayers() {
    const isDay = theme === "day";

    for (const p of players) {
      if (!p.alive) continue;
      const sx = p.x - cameraX;
      if (sx < -60 || sx > ARENA_W + 60) continue;

      const jumpScale = p.jumpTime > 0 ? 1 + Math.sin((p.jumpTime / 0.44) * Math.PI) * 0.42 : 1;

      ctx.save();
      ctx.translate(sx, p.y);

      // Night headlight cone
      if (!isDay) {
        ctx.save();
        ctx.rotate(p.angle);
        const coneGrad = ctx.createRadialGradient(10, 0, 4, 70, 0, 110);
        coneGrad.addColorStop(0, "rgba(255, 255, 255, 0.16)");
        coneGrad.addColorStop(1, "rgba(255, 255, 255, 0)");
        ctx.fillStyle = coneGrad;
        ctx.beginPath();
        ctx.moveTo(6, 0);
        ctx.arc(6, 0, 110, -0.45, 0.45);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // Drop shadow
      ctx.fillStyle = "rgba(0, 0, 0, 0.25)";
      ctx.beginPath();
      ctx.ellipse(3, 6 + (jumpScale - 1) * 16, p.radius * 0.9, p.radius * 0.65, 0, 0, Math.PI * 2);
      ctx.fill();

      // Floating Stamina / HP bar above player
      if (gameMode === "race") {
        const bw = 34;
        ctx.fillStyle = "rgba(15, 23, 42, 0.7)";
        ctx.fillRect(-bw / 2, -p.radius - 13, bw, 5);
        ctx.fillStyle = "#38bdf8";
        ctx.fillRect(-bw / 2, -p.radius - 13, (bw * p.stamina) / 100, 5);
      } else if (gameMode === "shooter") {
        const bw = 32;
        ctx.fillStyle = "rgba(15, 23, 42, 0.7)";
        ctx.fillRect(-bw / 2, -p.radius - 13, bw, 5);
        ctx.fillStyle = p.color;
        ctx.fillRect(-bw / 2, -p.radius - 13, (bw * p.hp) / p.maxHp, 5);
      }

      if (p.shieldActive) {
        ctx.save();
        ctx.rotate(animTime * 2.5);
        ctx.beginPath();
        ctx.arc(0, 0, p.radius + 8, 0, Math.PI * 2);
        ctx.strokeStyle = "#22d3ee";
        ctx.lineWidth = 2.5;
        ctx.setLineDash([8, 5]);
        ctx.stroke();
        ctx.restore();
      }

      ctx.scale(jumpScale, jumpScale);
      ctx.rotate(p.angle);

      const recoilX = -(p.recoil || 0);

      // Thruster flame
      if (p.moving || p.dashTime > 0) {
        const flameLen = p.dashTime > 0 ? 18 : 9 + Math.sin(animTime * 36) * 3;
        ctx.fillStyle = p.dashTime > 0 ? "#ffffff" : "#facc15";
        ctx.beginPath();
        ctx.moveTo(recoilX - p.radius * 0.6, -5);
        ctx.lineTo(recoilX - p.radius * 0.6 - flameLen, 0);
        ctx.lineTo(recoilX - p.radius * 0.6, 5);
        ctx.closePath();
        ctx.fill();
      }

      ctx.shadowColor = p.color;
      ctx.shadowBlur = isDay ? 4 : 14;

      if (gameMode === "shooter") {
        ctx.fillStyle = "#94a3b8";
        ctx.fillRect(recoilX + 4, -3.5, p.radius + 4, 7);
      }

      // Layered armor hull
      ctx.fillStyle = p.invulnTime > 0 ? "#ffffff" : p.color;
      ctx.beginPath();
      ctx.moveTo(recoilX + p.radius + 3, 0);
      ctx.lineTo(recoilX - p.radius * 0.75, -p.radius * 0.88);
      ctx.lineTo(recoilX - p.radius * 0.35, 0);
      ctx.lineTo(recoilX - p.radius * 0.75, p.radius * 0.88);
      ctx.closePath();
      ctx.fill();

      // Armor trim & visor
      ctx.shadowBlur = 0;
      ctx.fillStyle = p.dark || "#0f172a";
      ctx.beginPath();
      ctx.arc(recoilX - 2, 0, 7, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#e0f2fe";
      ctx.beginPath();
      ctx.arc(recoilX + 2, 0, 3.2, -Math.PI / 2, Math.PI / 2);
      ctx.fill();

      ctx.restore();
    }
  }

  function drawProjectiles() {
    for (const b of projectiles) {
      ctx.save();
      ctx.fillStyle = b.color;
      ctx.shadowColor = b.color;
      ctx.shadowBlur = theme === "night" ? 14 : 4;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius * 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawEffects() {
    for (const sw of shockwaves) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, sw.life / sw.maxLife);
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(sw.x - cameraX, sw.y, sw.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    for (const pt of particles) {
      const alpha = Math.max(0, pt.life / pt.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x - cameraX - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
    }
    ctx.globalAlpha = 1;

    for (const ft of floatingTexts) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
      ctx.fillStyle = ft.color;
      ctx.font = "bold 14px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(ft.text, ft.x - cameraX, ft.y);
      ctx.restore();
    }

    // Race Distance Progress Bar at top of canvas
    if (gameMode === "race" && (gameState === "playing" || gameState === "countdown" || gameState === "roundOver")) {
      const barW = 460;
      const barX = (ARENA_W - barW) / 2;
      const barY = 18;
      ctx.fillStyle = "rgba(15, 23, 42, 0.78)";
      ctx.beginPath();
      ctx.roundRect(barX, barY, barW, 12, 6);
      ctx.fill();

      for (const p of players) {
        const pct = Math.max(0, Math.min(1, p.x / TRACK_LENGTH));
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(barX + pct * barW, barY + 6, 6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function render() {
    ctx.clearRect(0, 0, ARENA_W, ARENA_H);
    ctx.save();

    if (shakeTime > 0) {
      const sx = (Math.random() - 0.5) * shakeMagnitude * 2;
      const sy = (Math.random() - 0.5) * shakeMagnitude * 2;
      ctx.translate(sx, sy);
    }

    drawBackground();
    drawTracks();
    drawRaceObstacles();
    drawObstacles();
    drawPowerups();
    drawProjectiles();
    drawPlayers();
    drawEffects();

    ctx.restore();
  }

  let lastTime = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    const showTouch = isTouchDevice && (gameState === "playing" || gameState === "countdown");
    touchControlsEl.classList.toggle("hidden", !showTouch);

    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  refreshSetupUI();
  initPlayers(false);
  resetRound();
  requestAnimationFrame(loop);
})();
