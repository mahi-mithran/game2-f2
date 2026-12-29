(() => {
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");
  const beltControlsEl = document.getElementById("belt-controls");
  const hudStatus = document.getElementById("hud-status");
  const btnReset = document.getElementById("btn-reset");

  const state = {
    beltSpeed: 80,
    nodeX: 120,
    nodeY: 290,
    targetX: 820,
    won: false,
    lastTime: 0
  };

  function buildControls() {
    beltControlsEl.innerHTML = "";
    const slower = document.createElement("button");
    slower.textContent = "Belt -";
    slower.onclick = () => { state.beltSpeed = Math.max(20, state.beltSpeed - 20); };

    const faster = document.createElement("button");
    faster.textContent = "Belt +";
    faster.onclick = () => { state.beltSpeed = Math.min(220, state.beltSpeed + 20); };

    const label = document.createElement("span");
    label.id = "speed-readout";
    label.style.alignSelf = "center";
    label.textContent = `Speed: ${state.beltSpeed}`;

    beltControlsEl.append(slower, label, faster);
  }

  function resetGame() {
    state.nodeX = 120;
    state.beltSpeed = 80;
    state.won = false;
    hudStatus.textContent = "Active";
  }

  btnReset.addEventListener("click", resetGame);

  function update(dt) {
    if (state.won) return;
    state.nodeX += state.beltSpeed * dt;
    if (state.nodeX >= state.targetX) {
      state.nodeX = state.targetX;
      state.won = true;
      hudStatus.textContent = "Node Delivered!";
    }
    const readout = document.getElementById("speed-readout");
    if (readout) readout.textContent = `Speed: ${state.beltSpeed}`;
  }

  function drawDomeEnvironment() {
    // Vaulted Renaissance dome background
    const grad = ctx.createRadialGradient(480, 140, 40, 480, 290, 560);
    grad.addColorStop(0, "#241d29");
    grad.addColorStop(0.6, "#15111a");
    grad.addColorStop(1, "#0a080d");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Dome ribs & faded fresco plaster arches
    ctx.strokeStyle = "rgba(182, 148, 98, 0.16)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 7; i++) {
      const x = 120 + i * 120;
      ctx.beginPath();
      ctx.moveTo(480, 20);
      ctx.quadraticCurveTo(x, 180, x - 40 + i * 12, 560);
      ctx.stroke();
    }

    // Old wooden scaffolding beams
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

    // Cross-bracing
    ctx.lineWidth = 3;
    ctx.strokeStyle = "rgba(75, 56, 42, 0.7)";
    ctx.beginPath();
    ctx.moveTo(60, 130);
    ctx.lineTo(140, 240);
    ctx.moveTo(900, 130);
    ctx.lineTo(820, 240);
    ctx.stroke();

    // Plaster mosaic medallions
    for (const mx of [240, 480, 720]) {
      ctx.fillStyle = "rgba(166, 128, 78, 0.08)";
      ctx.beginPath();
      ctx.arc(mx, 90, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(214, 178, 115, 0.2)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }

  function render() {
    drawDomeEnvironment();

    // Rail
    ctx.strokeStyle = "#5c4a38";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(100, state.nodeY);
    ctx.lineTo(840, state.nodeY);
    ctx.stroke();

    // Target socket
    ctx.strokeStyle = "#d6b273";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(state.targetX, state.nodeY, 26, 0, Math.PI * 2);
    ctx.stroke();

    // Mosaic Node
    ctx.fillStyle = "#b84a39";
    ctx.beginPath();
    ctx.arc(state.nodeX, state.nodeY, 18, 0, Math.PI * 2);
    ctx.fill();
  }

  function loop(ts) {
    const dt = Math.min(0.05, (ts - state.lastTime) / 1000 || 0);
    state.lastTime = ts;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  buildControls();
  requestAnimationFrame(loop);
})();
