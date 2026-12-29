(() => {
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");
  const beltControlsEl = document.getElementById("belt-controls");
  const hudLevel = document.getElementById("hud-level");
  const hudScore = document.getElementById("hud-score");
  const hudStatus = document.getElementById("hud-status");
  const hudTimer = document.getElementById("hud-timer");

  // Overlays
  const screens = {
    menu: document.getElementById("screen-menu"),
    instructions: document.getElementById("screen-instructions"),
    levels: document.getElementById("screen-levels"),
    pause: document.getElementById("screen-pause"),
    victory: document.getElementById("screen-victory"),
    gameover: document.getElementById("screen-gameover")
  };

  // Procedural Web Audio API sound effects & ambient horror drone
  let audioCtx = null;
  let ambientStarted = false;
  function startAmbientDrone() {
    if (ambientStarted) return;
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(55, audioCtx.currentTime);
      gain.gain.setValueAtTime(0.025, audioCtx.currentTime);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      ambientStarted = true;
    } catch (_) {
      // Ignore audio errors if blocked
    }
  }
  function playTone(freq, duration, type = "sine", vol = 0.08) {
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      gain.gain.setValueAtTime(vol, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + duration);
    } catch (_) {
      // Ignore audio errors if blocked
    }
  }

  const LEVELS = [
    {
      name: "1. Apprentice's Rail",
      description: "One conveyor belt: adjust speed to deliver the mosaic node safely.",
      plasterTime: 40,
      belts: [{ id: 0, name: "Main Belt", x1: 100, x2: 840, y: 290, speed: 45, minSpeed: 20, maxSpeed: 200 }],
      nodes: [{ id: "N1", beltId: 0, x: 130, radius: 18, charge: "+", targetX: 810, delivered: false }]
    },
    {
      name: "2. Twin Scaffolding",
      description: "Multiple conveyors: balance different belt speeds to keep nodes apart.",
      plasterTime: 34,
      belts: [
        { id: 0, name: "Upper Belt", x1: 100, x2: 840, y: 205, speed: 55, minSpeed: 15, maxSpeed: 210 },
        { id: 1, name: "Lower Belt", x1: 100, x2: 840, y: 375, speed: 125, minSpeed: 15, maxSpeed: 210 }
      ],
      nodes: [
        { id: "N1", beltId: 0, x: 140, radius: 18, charge: "+", targetX: 810, delivered: false },
        { id: "N2", beltId: 1, x: 140, radius: 18, charge: "-", targetX: 810, delivered: false }
      ]
    },
    {
      name: "3. Polarity Corridor",
      description: "Positive (+) and negative (-) nodes with clear charge indicators.",
      plasterTime: 30,
      belts: [
        { id: 0, name: "North Belt", x1: 100, x2: 840, y: 200, speed: 85, minSpeed: 15, maxSpeed: 220 },
        { id: 1, name: "South Belt", x1: 100, x2: 840, y: 242, speed: 85, minSpeed: 15, maxSpeed: 220 }
      ],
      nodes: [
        { id: "N1", beltId: 0, x: 130, radius: 18, charge: "+", targetX: 810, delivered: false },
        { id: "N2", beltId: 1, x: 240, radius: 18, charge: "-", targetX: 810, delivered: false }
      ]
    },
    {
      name: "4. Threefold Nave",
      description: "Rail validation: prevent identical charges from sharing the same rail.",
      plasterTime: 28,
      belts: [
        { id: 0, name: "Upper", x1: 100, x2: 840, y: 170, speed: 95, minSpeed: 15, maxSpeed: 220 },
        { id: 1, name: "Middle", x1: 100, x2: 840, y: 290, speed: 65, minSpeed: 15, maxSpeed: 220 },
        { id: 2, name: "Lower", x1: 100, x2: 840, y: 410, speed: 120, minSpeed: 15, maxSpeed: 220 }
      ],
      nodes: [
        { id: "N1", beltId: 0, x: 130, radius: 18, charge: "+", targetX: 810, delivered: false },
        { id: "N2", beltId: 1, x: 210, radius: 18, charge: "-", targetX: 810, delivered: false },
        { id: "N3", beltId: 2, x: 150, radius: 18, charge: "+", targetX: 810, delivered: false }
      ]
    },
    {
      name: "5. Tight Plaster",
      description: "Drying plaster timer: complete your adjustments before time runs out.",
      plasterTime: 24,
      belts: [
        { id: 0, name: "Upper", x1: 100, x2: 840, y: 190, speed: 55, minSpeed: 20, maxSpeed: 230 },
        { id: 1, name: "Center", x1: 100, x2: 840, y: 234, speed: 130, minSpeed: 20, maxSpeed: 230 },
        { id: 2, name: "Lower", x1: 100, x2: 840, y: 380, speed: 75, minSpeed: 20, maxSpeed: 230 }
      ],
      nodes: [
        { id: "N1", beltId: 0, x: 120, radius: 18, charge: "-", targetX: 810, delivered: false },
        { id: "N2", beltId: 1, x: 190, radius: 18, charge: "-", targetX: 810, delivered: false },
        { id: "N3", beltId: 2, x: 140, radius: 18, charge: "+", targetX: 810, delivered: false }
      ]
    },
    {
      name: "6. The Grand Cupola",
      description: "Final challenge: combine multiple conveyors, electrical rail rules, and the drying timer.",
      plasterTime: 22,
      belts: [
        { id: 0, name: "Belt I", x1: 100, x2: 840, y: 155, speed: 110, minSpeed: 20, maxSpeed: 240 },
        { id: 1, name: "Belt II", x1: 100, x2: 840, y: 200, speed: 70, minSpeed: 20, maxSpeed: 240 },
        { id: 2, name: "Belt III", x1: 100, x2: 840, y: 330, speed: 135, minSpeed: 20, maxSpeed: 240 },
        { id: 3, name: "Belt IV", x1: 100, x2: 840, y: 376, speed: 80, minSpeed: 20, maxSpeed: 240 }
      ],
      nodes: [
        { id: "N1", beltId: 0, x: 130, radius: 18, charge: "+", targetX: 810, delivered: false },
        { id: "N2", beltId: 1, x: 210, radius: 18, charge: "+", targetX: 810, delivered: false },
        { id: "N3", beltId: 2, x: 140, radius: 18, charge: "-", targetX: 810, delivered: false },
        { id: "N4", beltId: 3, x: 230, radius: 18, charge: "-", targetX: 810, delivered: false }
      ]
    }
  ];

  const STORAGE_KEY = "fresco_rheostat_save";
  function loadProgress() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    return { highScore: 0, unlockedLevel: 0 };
  }
  function saveProgress() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ highScore: state.highScore, unlockedLevel: state.unlockedLevel })
      );
    } catch (_) {}
  }

  const saved = loadProgress();
  const state = {
    levelIndex: 0,
    score: 0,
    highScore: saved.highScore || 0,
    unlockedLevel: saved.unlockedLevel || 0,
    belts: [],
    nodes: [],
    plasterTime: 35,
    warningText: "",
    status: "menu", // menu | active | paused | won | lost
    treadOffset: 0,
    flicker: 1,
    motes: Array.from({ length: 28 }, () => ({
      x: Math.random() * 960,
      y: Math.random() * 580,
      r: 1 + Math.random() * 2,
      vy: -8 - Math.random() * 14
    })),
    lastTime: 0
  };

  function showScreen(name) {
    Object.values(screens).forEach((el) => el.classList.add("hidden"));
    if (name && screens[name]) screens[name].classList.remove("hidden");
  }

  function buildLevelGrid() {
    const grid = document.getElementById("level-grid");
    grid.innerHTML = "";
    LEVELS.forEach((lvl, idx) => {
      const btn = document.createElement("button");
      const locked = idx > state.unlockedLevel;
      btn.textContent = locked ? `${lvl.name} (Locked)` : lvl.name;
      btn.disabled = locked;
      btn.onclick = () => {
        playTone(320, 0.08, "triangle");
        initLevel(idx);
      };
      grid.appendChild(btn);
    });
  }

  function initLevel(index = state.levelIndex) {
    selectedBelt = 0;
    state.levelIndex = Math.max(0, Math.min(LEVELS.length - 1, index));
    const lvl = LEVELS[state.levelIndex];
    state.belts = lvl.belts.map((b) => ({ ...b }));
    state.nodes = lvl.nodes.map((n) => ({ ...n }));
    state.plasterTime = lvl.plasterTime;
    state.warningText = "";
    state.status = "active";
    hudLevel.textContent = lvl.name;
    hudScore.textContent = `Score: ${state.score} (Best: ${state.highScore})`;
    hudStatus.textContent = "Active";
    showScreen(null);
    buildControls();
  }

  function buildControls() {
    beltControlsEl.innerHTML = "";
    state.belts.forEach((belt) => {
      const group = document.createElement("div");
      group.className = "belt-control-group";

      const label = document.createElement("span");
      label.className = "belt-label";
      label.id = `belt-readout-${belt.id}`;
      label.textContent = `${belt.name}: ${Math.round(belt.speed)}`;

      const dec = document.createElement("button");
      dec.textContent = "-";
      dec.onclick = () => {
        if (state.status !== "active") return;
        belt.speed = Math.max(belt.minSpeed, belt.speed - 20);
        playTone(220, 0.06, "square", 0.05);
        updateReadout(belt);
      };

      const inc = document.createElement("button");
      inc.textContent = "+";
      inc.onclick = () => {
        if (state.status !== "active") return;
        belt.speed = Math.min(belt.maxSpeed, belt.speed + 20);
        playTone(360, 0.06, "square", 0.05);
        updateReadout(belt);
      };

      group.append(label, dec, inc);
      beltControlsEl.appendChild(group);
    });
  }

  function updateReadout(belt) {
    const el = document.getElementById(`belt-readout-${belt.id}`);
    if (el) el.textContent = `${belt.name}: ${Math.round(belt.speed)}`;
  }

  // Button wiring
  document.getElementById("btn-play").onclick = () => {
    startAmbientDrone();
    playTone(340, 0.1, "triangle");
    state.score = 0;
    initLevel(0);
  };
  document.getElementById("btn-levels").onclick = () => {
    playTone(280, 0.06);
    buildLevelGrid();
    showScreen("levels");
  };
  document.getElementById("btn-instructions").onclick = () => {
    playTone(280, 0.06);
    showScreen("instructions");
  };
  document.getElementById("btn-exit").onclick = () => {
    playTone(180, 0.12, "sawtooth", 0.06);
    state.status = "menu";
    hudStatus.textContent = "Exited";
    // Keyboard controls: P/Esc = Pause/Resume, R = Restart, 1-4 = select belt, Left/Right = adjust speed
  let selectedBelt = 0;
  window.addEventListener("keydown", (e) => {
    const key = e.key.toLowerCase();
    if (key === "p" || e.key === "Escape") {
      if (state.status === "active") {
        state.status = "paused";
        hudStatus.textContent = "Paused";
        showScreen("pause");
      } else if (state.status === "paused") {
        state.status = "active";
        hudStatus.textContent = "Active";
        showScreen(null);
      }
      return;
    }
    if (key === "r" && state.status !== "menu") {
      initLevel(state.levelIndex);
      return;
    }
    if (state.status !== "active") return;
    if (key >= "1" && key <= "4") {
      const idx = parseInt(key, 10) - 1;
      if (idx < state.belts.length) selectedBelt = idx;
      return;
    }
    const belt = state.belts[selectedBelt] || state.belts[0];
    if (!belt) return;
    if (e.key === "ArrowRight" || e.key === "+" || e.key === "=") {
      belt.speed = Math.min(belt.maxSpeed, belt.speed + 20);
      playTone(360, 0.06, "square", 0.05);
      updateReadout(belt);
    } else if (e.key === "ArrowLeft" || e.key === "-") {
      belt.speed = Math.max(belt.minSpeed, belt.speed - 20);
      playTone(220, 0.06, "square", 0.05);
      updateReadout(belt);
    }
  });

  showScreen("menu");
  };
  document.getElementById("btn-inst-back").onclick = () => showScreen("menu");
  document.getElementById("btn-levels-back").onclick = () => showScreen("menu");

  document.getElementById("btn-pause").onclick = () => {
    if (state.status === "active") {
      state.status = "paused";
      hudStatus.textContent = "Paused";
      showScreen("pause");
    }
  };
  document.getElementById("btn-resume").onclick = () => {
    if (state.status === "paused") {
      state.status = "active";
      hudStatus.textContent = "Active";
      showScreen(null);
    }
  };
  document.getElementById("btn-pause-restart").onclick = () => initLevel(state.levelIndex);
  document.getElementById("btn-pause-menu").onclick = () => {
    state.status = "menu";
    hudStatus.textContent = "Menu";
    // Keyboard controls: P/Esc = Pause/Resume, R = Restart, 1-4 = select belt, Left/Right = adjust speed
  let selectedBelt = 0;
  window.addEventListener("keydown", (e) => {
    const key = e.key.toLowerCase();
    if (key === "p" || e.key === "Escape") {
      if (state.status === "active") {
        state.status = "paused";
        hudStatus.textContent = "Paused";
        showScreen("pause");
      } else if (state.status === "paused") {
        state.status = "active";
        hudStatus.textContent = "Active";
        showScreen(null);
      }
      return;
    }
    if (key === "r" && state.status !== "menu") {
      initLevel(state.levelIndex);
      return;
    }
    if (state.status !== "active") return;
    if (key >= "1" && key <= "4") {
      const idx = parseInt(key, 10) - 1;
      if (idx < state.belts.length) selectedBelt = idx;
      return;
    }
    const belt = state.belts[selectedBelt] || state.belts[0];
    if (!belt) return;
    if (e.key === "ArrowRight" || e.key === "+" || e.key === "=") {
      belt.speed = Math.min(belt.maxSpeed, belt.speed + 20);
      playTone(360, 0.06, "square", 0.05);
      updateReadout(belt);
    } else if (e.key === "ArrowLeft" || e.key === "-") {
      belt.speed = Math.max(belt.minSpeed, belt.speed - 20);
      playTone(220, 0.06, "square", 0.05);
      updateReadout(belt);
    }
  });

  showScreen("menu");
  };

  document.getElementById("btn-reset").onclick = () => {
    if (state.status !== "menu") initLevel(state.levelIndex);
  };
  document.getElementById("btn-menu").onclick = () => {
    state.status = "menu";
    hudStatus.textContent = "Menu";
    // Keyboard controls: P/Esc = Pause/Resume, R = Restart, 1-4 = select belt, Left/Right = adjust speed
  let selectedBelt = 0;
  window.addEventListener("keydown", (e) => {
    const key = e.key.toLowerCase();
    if (key === "p" || e.key === "Escape") {
      if (state.status === "active") {
        state.status = "paused";
        hudStatus.textContent = "Paused";
        showScreen("pause");
      } else if (state.status === "paused") {
        state.status = "active";
        hudStatus.textContent = "Active";
        showScreen(null);
      }
      return;
    }
    if (key === "r" && state.status !== "menu") {
      initLevel(state.levelIndex);
      return;
    }
    if (state.status !== "active") return;
    if (key >= "1" && key <= "4") {
      const idx = parseInt(key, 10) - 1;
      if (idx < state.belts.length) selectedBelt = idx;
      return;
    }
    const belt = state.belts[selectedBelt] || state.belts[0];
    if (!belt) return;
    if (e.key === "ArrowRight" || e.key === "+" || e.key === "=") {
      belt.speed = Math.min(belt.maxSpeed, belt.speed + 20);
      playTone(360, 0.06, "square", 0.05);
      updateReadout(belt);
    } else if (e.key === "ArrowLeft" || e.key === "-") {
      belt.speed = Math.max(belt.minSpeed, belt.speed - 20);
      playTone(220, 0.06, "square", 0.05);
      updateReadout(belt);
    }
  });

  showScreen("menu");
  };

  document.getElementById("btn-next-level").onclick = () => {
    if (state.levelIndex < LEVELS.length - 1) {
      initLevel(state.levelIndex + 1);
    } else {
      state.score = 0;
      initLevel(0);
    }
  };
  document.getElementById("btn-victory-menu").onclick = () => {
    state.status = "menu";
    // Keyboard controls: P/Esc = Pause/Resume, R = Restart, 1-4 = select belt, Left/Right = adjust speed
  let selectedBelt = 0;
  window.addEventListener("keydown", (e) => {
    const key = e.key.toLowerCase();
    if (key === "p" || e.key === "Escape") {
      if (state.status === "active") {
        state.status = "paused";
        hudStatus.textContent = "Paused";
        showScreen("pause");
      } else if (state.status === "paused") {
        state.status = "active";
        hudStatus.textContent = "Active";
        showScreen(null);
      }
      return;
    }
    if (key === "r" && state.status !== "menu") {
      initLevel(state.levelIndex);
      return;
    }
    if (state.status !== "active") return;
    if (key >= "1" && key <= "4") {
      const idx = parseInt(key, 10) - 1;
      if (idx < state.belts.length) selectedBelt = idx;
      return;
    }
    const belt = state.belts[selectedBelt] || state.belts[0];
    if (!belt) return;
    if (e.key === "ArrowRight" || e.key === "+" || e.key === "=") {
      belt.speed = Math.min(belt.maxSpeed, belt.speed + 20);
      playTone(360, 0.06, "square", 0.05);
      updateReadout(belt);
    } else if (e.key === "ArrowLeft" || e.key === "-") {
      belt.speed = Math.max(belt.minSpeed, belt.speed - 20);
      playTone(220, 0.06, "square", 0.05);
      updateReadout(belt);
    }
  });

  showScreen("menu");
  };
  document.getElementById("btn-retry").onclick = () => initLevel(state.levelIndex);
  document.getElementById("btn-gameover-menu").onclick = () => {
    state.status = "menu";
    // Keyboard controls: P/Esc = Pause/Resume, R = Restart, 1-4 = select belt, Left/Right = adjust speed
  let selectedBelt = 0;
  window.addEventListener("keydown", (e) => {
    const key = e.key.toLowerCase();
    if (key === "p" || e.key === "Escape") {
      if (state.status === "active") {
        state.status = "paused";
        hudStatus.textContent = "Paused";
        showScreen("pause");
      } else if (state.status === "paused") {
        state.status = "active";
        hudStatus.textContent = "Active";
        showScreen(null);
      }
      return;
    }
    if (key === "r" && state.status !== "menu") {
      initLevel(state.levelIndex);
      return;
    }
    if (state.status !== "active") return;
    if (key >= "1" && key <= "4") {
      const idx = parseInt(key, 10) - 1;
      if (idx < state.belts.length) selectedBelt = idx;
      return;
    }
    const belt = state.belts[selectedBelt] || state.belts[0];
    if (!belt) return;
    if (e.key === "ArrowRight" || e.key === "+" || e.key === "=") {
      belt.speed = Math.min(belt.maxSpeed, belt.speed + 20);
      playTone(360, 0.06, "square", 0.05);
      updateReadout(belt);
    } else if (e.key === "ArrowLeft" || e.key === "-") {
      belt.speed = Math.max(belt.minSpeed, belt.speed - 20);
      playTone(220, 0.06, "square", 0.05);
      updateReadout(belt);
    }
  });

  showScreen("menu");
  };

  function triggerGameOver(reason) {
    state.status = "lost";
    state.warningText = reason;
    hudStatus.textContent = "Failed";
    playTone(110, 0.35, "sawtooth", 0.1);
    document.getElementById("gameover-msg").textContent = reason;
    showScreen("gameover");
  }

  function update(dt) {
    if (state.status === "paused") return;

    state.treadOffset = (state.treadOffset + dt * 40) % 24;
    state.flicker = 0.92 + Math.sin(performance.now() * 0.008) * 0.05 + (Math.random() - 0.5) * 0.03;

    for (const m of state.motes) {
      m.y += m.vy * dt;
      if (m.y < 0) {
        m.y = 580;
        m.x = Math.random() * 960;
      }
    }

    if (state.status !== "active") return;

    state.plasterTime = Math.max(0, state.plasterTime - dt);
    hudTimer.textContent = `Plaster: ${state.plasterTime.toFixed(1)}s`;
    if (state.plasterTime <= 0) {
      triggerGameOver("The plaster dried before all mosaic nodes reached their sockets.");
      return;
    }

    for (const node of state.nodes) {
      if (node.delivered) continue;
      const belt = state.belts[node.beltId];
      node.x += belt.speed * dt;
      if (node.x >= node.targetX) {
        node.x = node.targetX;
        node.delivered = true;
        playTone(520, 0.12, "triangle", 0.07);
      }
    }

    state.warningText = "";
    // Prevent two nodes with identical charge from occupying the same rail
    for (let i = 0; i < state.nodes.length; i++) {
      for (let j = i + 1; j < state.nodes.length; j++) {
        const a = state.nodes[i];
        const b = state.nodes[j];
        if (!a.delivered && !b.delivered && a.beltId === b.beltId && a.charge === b.charge) {
          triggerGameOver("RAIL VIOLATION: Two identical-charge nodes cannot occupy the same rail!");
          return;
        }
      }
    }

    for (let i = 0; i < state.nodes.length; i++) {
      for (let j = i + 1; j < state.nodes.length; j++) {
        const a = state.nodes[i];
        const b = state.nodes[j];
        if (a.delivered && b.delivered) continue;
        const ay = state.belts[a.beltId].y;
        const by = state.belts[b.beltId].y;
        const dist = Math.hypot(a.x - b.x, ay - by);
        const minDist = a.radius + b.radius;

        if (dist <= minDist + 2) {
          if (a.charge === b.charge) {
            triggerGameOver("ELECTRICAL VIOLATION: Two identical-charge nodes collided!");
          } else {
            triggerGameOver("COLLISION: Mosaic nodes shattered against each other!");
          }
          return;
        } else if (dist < minDist + 55) {
          if (a.charge === b.charge) {
            state.warningText = "WARNING: Identical charges approaching — adjust belt speed!";
          } else {
            state.warningText = "WARNING: Nodes approaching collision!";
          }
        }
      }
    }

    if (state.nodes.every((n) => n.delivered)) {
      state.status = "won";
      const bonus = Math.round(state.plasterTime * 25);
      state.score += 250 + bonus;
      if (state.score > state.highScore) state.highScore = state.score;
      if (state.levelIndex + 1 > state.unlockedLevel && state.levelIndex + 1 < LEVELS.length) {
        state.unlockedLevel = state.levelIndex + 1;
      }
      saveProgress();
      hudScore.textContent = `Score: ${state.score} (Best: ${state.highScore})`;
      hudStatus.textContent = "Complete";
      playTone(440, 0.15, "triangle", 0.08);
      setTimeout(() => playTone(660, 0.22, "triangle", 0.08), 110);

      const isLast = state.levelIndex >= LEVELS.length - 1;
      document.getElementById("victory-title").textContent = isLast ? "Grand Cupola Restored!" : "Mosaic Preserved";
      document.getElementById("victory-msg").textContent = isLast
        ? `You mastered all 6 levels! Final Score: ${state.score}`
        : `Time Bonus: +${bonus} | Total Score: ${state.score}`;
      document.getElementById("btn-next-level").textContent = isLast ? "Play Again" : "Next Level";
      showScreen("victory");
    }
  }

  function drawDomeEnvironment() {
    const grad = ctx.createRadialGradient(480, 140, 40, 480, 290, 560);
    grad.addColorStop(0, `rgba(42, 32, 48, ${state.flicker})`);
    grad.addColorStop(0.6, "#15111a");
    grad.addColorStop(1, "#07060a");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = "rgba(182, 148, 98, 0.16)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 7; i++) {
      const x = 120 + i * 120;
      ctx.beginPath();
      ctx.moveTo(480, 20);
      ctx.quadraticCurveTo(x, 180, x - 40 + i * 12, 560);
      ctx.stroke();
    }

    ctx.strokeStyle = "#3b2c22";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(60, 80);
    ctx.lineTo(60, 540);
    ctx.moveTo(900, 80);
    ctx.lineTo(900, 540);
    ctx.moveTo(50, 130);
    ctx.lineTo(910, 130);
    ctx.stroke();

    // Old damaged walls (cracks)
    ctx.strokeStyle = "rgba(18, 12, 16, 0.85)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(180, 90);
    ctx.lineTo(205, 145);
    ctx.lineTo(190, 210);
    ctx.moveTo(760, 110);
    ctx.lineTo(740, 175);
    ctx.lineTo(770, 240);
    ctx.stroke();

    // Glowing mosaics
    for (const mx of [240, 480, 720]) {
      ctx.fillStyle = "rgba(214, 178, 115, 0.12)";
      ctx.beginPath();
      ctx.arc(mx, 86, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(235, 198, 130, 0.35)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // Floating dust motes
    ctx.fillStyle = "rgba(225, 200, 160, 0.22)";
    for (const m of state.motes) {
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function render() {
    drawDomeEnvironment();

    for (const belt of state.belts) {
      ctx.strokeStyle = "#47372a";
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(belt.x1, belt.y);
      ctx.lineTo(belt.x2, belt.y);
      ctx.stroke();

      // Animated conveyor treads with visible movement
      ctx.strokeStyle = "#9b7b59";
      ctx.lineWidth = 3;
      ctx.setLineDash([12, 12]);
      ctx.lineDashOffset = -state.treadOffset * (belt.speed / 50);
      ctx.beginPath();
      ctx.moveTo(belt.x1, belt.y);
      ctx.lineTo(belt.x2, belt.y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Target socket
      ctx.strokeStyle = "#d6b273";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(810, belt.y, 24, 0, Math.PI * 2);
      ctx.stroke();

      // Speed indicator along conveyor belt
      ctx.fillStyle = "#d6b273";
      ctx.font = "12px Georgia";
      ctx.textAlign = "left";
      ctx.fillText(`${Math.round(belt.speed)} px/s`, belt.x1, belt.y - 14);
    }

    for (const node of state.nodes) {
      const y = state.belts[node.beltId].y;
      const isPos = node.charge === "+";

      // Electrical aura
      ctx.fillStyle = isPos ? "rgba(196, 69, 54, 0.24)" : "rgba(58, 124, 165, 0.24)";
      ctx.beginPath();
      ctx.arc(node.x, y, node.radius + 7, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = isPos ? "#c44536" : "#3a7ca5";
      ctx.beginPath();
      ctx.arc(node.x, y, node.radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = isPos ? "#ffb4a2" : "#a9d6e5";
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.fillStyle = "#fff";
      ctx.font = "bold 18px Georgia";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(node.charge, node.x, y + 1);
    }

    // Tutorial hint in Level 1
    if (state.levelIndex === 0 && state.status === "active" && !state.warningText) {
      ctx.fillStyle = "rgba(25, 20, 29, 0.85)";
      ctx.fillRect(180, 24, 600, 34);
      ctx.strokeStyle = "#d6b273";
      ctx.lineWidth = 1;
      ctx.strokeRect(180, 24, 600, 34);
      ctx.fillStyle = "#e8dcc6";
      ctx.font = "14px Georgia";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("TUTORIAL: Use '+' and '-' below to adjust belt speed and reach the golden socket!", 480, 41);
    }

    if (state.warningText) {
      ctx.fillStyle = "rgba(140, 22, 22, 0.9)";
      ctx.fillRect(140, 24, 680, 38);
      ctx.strokeStyle = "#ff8a7a";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(140, 24, 680, 38);
      ctx.fillStyle = "#ffe5e0";
      ctx.font = "bold 15px Georgia";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(state.warningText, 480, 43);
    }
  }

  function loop(ts) {
    const dt = state.lastTime ? Math.min(0.033, (ts - state.lastTime) / 1000) : 0;
    state.lastTime = ts;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  // Keyboard controls: P/Esc = Pause/Resume, R = Restart, 1-4 = select belt, Left/Right = adjust speed
  let selectedBelt = 0;
  window.addEventListener("keydown", (e) => {
    const key = e.key.toLowerCase();
    if (key === "p" || e.key === "Escape") {
      if (state.status === "active") {
        state.status = "paused";
        hudStatus.textContent = "Paused";
        showScreen("pause");
      } else if (state.status === "paused") {
        state.status = "active";
        hudStatus.textContent = "Active";
        showScreen(null);
      }
      return;
    }
    if (key === "r" && state.status !== "menu") {
      initLevel(state.levelIndex);
      return;
    }
    if (state.status !== "active") return;
    if (key >= "1" && key <= "4") {
      const idx = parseInt(key, 10) - 1;
      if (idx < state.belts.length) selectedBelt = idx;
      return;
    }
    const belt = state.belts[selectedBelt] || state.belts[0];
    if (!belt) return;
    if (e.key === "ArrowRight" || e.key === "+" || e.key === "=") {
      belt.speed = Math.min(belt.maxSpeed, belt.speed + 20);
      playTone(360, 0.06, "square", 0.05);
      updateReadout(belt);
    } else if (e.key === "ArrowLeft" || e.key === "-") {
      belt.speed = Math.max(belt.minSpeed, belt.speed - 20);
      playTone(220, 0.06, "square", 0.05);
      updateReadout(belt);
    }
  });

  showScreen("menu");
  requestAnimationFrame(loop);
})();
