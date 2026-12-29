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

  function render() {
    ctx.fillStyle = "#120f17";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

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
