(() => {
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");
  const beltControlsEl = document.getElementById("belt-controls");
  const hudLevel = document.getElementById("hud-level");
  const hudStatus = document.getElementById("hud-status");
  const hudTimer = document.getElementById("hud-timer");
  const btnReset = document.getElementById("btn-reset");

  const LEVELS = [
    {
      name: "1. Apprentice's Rail",
      plasterTime: 35,
      belts: [
        { id: 0, name: "Main Belt", x1: 100, x2: 840, y: 290, speed: 60, minSpeed: 20, maxSpeed: 200 }
      ],
      nodes: [
        { id: "N1", beltId: 0, x: 130, radius: 18, charge: "+", targetX: 810, delivered: false }
      ]
    },
    {
      name: "2. Twin Scaffolding",
      plasterTime: 32,
      belts: [
        { id: 0, name: "Upper Belt", x1: 100, x2: 840, y: 210, speed: 70, minSpeed: 15, maxSpeed: 210 },
        { id: 1, name: "Lower Belt", x1: 100, x2: 840, y: 370, speed: 110, minSpeed: 15, maxSpeed: 210 }
      ],
      nodes: [
        { id: "N1", beltId: 0, x: 140, radius: 18, charge: "+", targetX: 810, delivered: false },
        { id: "N2", beltId: 1, x: 140, radius: 18, charge: "-", targetX: 810, delivered: false }
      ]
    },
    {
      name: "3. Repulsion Corridor",
      plasterTime: 30,
      belts: [
        { id: 0, name: "North Belt", x1: 100, x2: 840, y: 200, speed: 85, minSpeed: 15, maxSpeed: 220 },
        { id: 1, name: "South Belt", x1: 100, x2: 840, y: 242, speed: 85, minSpeed: 15, maxSpeed: 220 }
      ],
      nodes: [
        { id: "N1", beltId: 0, x: 130, radius: 18, charge: "+", targetX: 810, delivered: false },
        { id: "N2", beltId: 1, x: 240, radius: 18, charge: "+", targetX: 810, delivered: false }
      ]
    },
    {
      name: "4. Threefold Nave",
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

  const state = {
    levelIndex: 0,
    belts: [],
    nodes: [],
    plasterTime: 35,
    maxPlasterTime: 35,
    warningText: "",
    status: "active", // active | won | lost
    lastTime: 0
  };

  function initLevel(index = state.levelIndex) {
    state.levelIndex = Math.max(0, Math.min(LEVELS.length - 1, index));
    const lvl = LEVELS[state.levelIndex];
    state.belts = lvl.belts.map((b) => ({ ...b }));
    state.nodes = lvl.nodes.map((n) => ({ ...n }));
    state.plasterTime = lvl.plasterTime;
    state.maxPlasterTime = lvl.plasterTime;
    state.warningText = "";
    state.status = "active";
    hudLevel.textContent = lvl.name;
    hudStatus.textContent = "Active";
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
        belt.speed = Math.max(belt.minSpeed, belt.speed - 20);
        updateReadout(belt);
      };

      const inc = document.createElement("button");
      inc.textContent = "+";
      inc.onclick = () => {
        belt.speed = Math.min(belt.maxSpeed, belt.speed + 20);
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

  btnReset.addEventListener("click", initLevel);

  function update(dt) {
    if (state.status !== "active") return;

    // Drying plaster timer
    state.plasterTime = Math.max(0, state.plasterTime - dt);
    hudTimer.textContent = `Plaster: ${state.plasterTime.toFixed(1)}s`;
    if (state.plasterTime <= 0) {
      state.status = "lost";
      state.warningText = "Plaster dried before mosaic nodes reached their sockets!";
      hudStatus.textContent = "Failed: Plaster Dried";
      return;
    }

    // Move nodes along connected rails
    for (const node of state.nodes) {
      if (node.delivered) continue;
      const belt = state.belts[node.beltId];
      node.x += belt.speed * dt;
      if (node.x >= node.targetX) {
        node.x = node.targetX;
        node.delivered = true;
      }
    }

    // Collision & identical-charge rule detection
    state.warningText = "";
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
          state.status = "lost";
          if (a.charge === b.charge) {
            state.warningText = "ELECTRICAL VIOLATION: Identical charges collided!";
            hudStatus.textContent = "Failed: Charge Violation";
          } else {
            state.warningText = "COLLISION: Mosaic nodes shattered!";
            hudStatus.textContent = "Failed: Collision";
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
      if (state.levelIndex < LEVELS.length - 1) {
        hudStatus.textContent = "Level Complete! Advancing...";
        setTimeout(() => initLevel(state.levelIndex + 1), 1200);
      } else {
        hudStatus.textContent = "All 6 Levels Complete!";
      }
    }
  }

  function drawDomeEnvironment() {
    const grad = ctx.createRadialGradient(480, 140, 40, 480, 290, 560);
    grad.addColorStop(0, "#241d29");
    grad.addColorStop(0.6, "#15111a");
    grad.addColorStop(1, "#0a080d");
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
  }

  function render() {
    drawDomeEnvironment();

    // Draw conveyor belts & rails
    for (const belt of state.belts) {
      ctx.strokeStyle = "#5c4a38";
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.moveTo(belt.x1, belt.y);
      ctx.lineTo(belt.x2, belt.y);
      ctx.stroke();

      // Target socket
      ctx.strokeStyle = "#d6b273";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(810, belt.y, 24, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Draw electrically charged mosaic nodes
    for (const node of state.nodes) {
      const y = state.belts[node.beltId].y;
      const isPos = node.charge === "+";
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

    // Warning banner
    if (state.warningText) {
      ctx.fillStyle = "rgba(140, 22, 22, 0.88)";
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
    const dt = Math.min(0.05, (ts - state.lastTime) / 1000 || 0);
    state.lastTime = ts;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  initLevel();
  requestAnimationFrame(loop);
})();
