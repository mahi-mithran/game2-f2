(() => {
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");
  const beltControlsEl = document.getElementById("belt-controls");
  const hudStatus = document.getElementById("hud-status");
  const hudTimer = document.getElementById("hud-timer");
  const btnReset = document.getElementById("btn-reset");

  const state = {
    belts: [],
    nodes: [],
    plasterTime: 35,
    maxPlasterTime: 35,
    warningText: "",
    status: "active", // active | won | lost
    lastTime: 0
  };

  function initLevel() {
    state.belts = [
      { id: 0, name: "Upper Belt", x1: 100, x2: 840, y: 210, speed: 75, minSpeed: 15, maxSpeed: 200 },
      { id: 1, name: "Lower Belt", x1: 100, x2: 840, y: 370, speed: 95, minSpeed: 15, maxSpeed: 200 }
    ];
    state.nodes = [
      { id: "N1", beltId: 0, x: 130, radius: 18, charge: "+", targetX: 810, delivered: false },
      { id: "N2", beltId: 0, x: 260, radius: 18, charge: "+", targetX: 810, delivered: false },
      { id: "N3", beltId: 1, x: 150, radius: 18, charge: "-", targetX: 810, delivered: false }
    ];
    state.plasterTime = 35;
    state.maxPlasterTime = 35;
    state.warningText = "";
    state.status = "active";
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
      hudStatus.textContent = "All Nodes Delivered!";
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
