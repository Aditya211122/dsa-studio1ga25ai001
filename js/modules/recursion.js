(function () {
  const DISK_COLORS = [
    "linear-gradient(135deg, #22d3ee, #06b6d4)",
    "linear-gradient(135deg, #a855f7, #7c3aed)",
    "linear-gradient(135deg, #10b981, #059669)",
    "linear-gradient(135deg, #f59e0b, #d97706)",
    "linear-gradient(135deg, #f43f5e, #e11d48)",
    "linear-gradient(135deg, #38bdf8, #6366f1)",
  ];

  function buildGcdSteps(aInput, bInput) {
    const a = Math.abs(Math.trunc(aInput));
    const b = Math.abs(Math.trunc(bInput));
    if (Number.isNaN(a) || Number.isNaN(b)) return { error: "Enter valid integers for A and B." };
    const steps = [];
    const frames = [];

    function gcd(x, y, depth) {
      const frame = { label: `gcd(${x}, ${y})`, detail: y === 0 ? "Base case: b == 0" : `${x} % ${y} = ${x % y}`, status: y === 0 ? "base" : "active", ret: null };
      frames.push(frame);
      steps.push({
        frames: frames.map((f) => ({ ...f })),
        message: y === 0 ? `Base case reached: gcd(${x}, 0) returns ${x}.` : `Call gcd(${x}, ${y}) -> compute ${x} % ${y} = ${x % y}, recurse gcd(${y}, ${x % y}).`,
        logType: y === 0 ? "success" : "info",
      });

      if (y === 0) {
        frame.ret = x;
        frame.status = "returning";
        steps.push({
          frames: frames.map((f) => ({ ...f })),
          message: `Unwinding gcd(${x}, 0) -> returning ${x}.`,
          logType: "success",
        });
        frames.pop();
        return x;
      }

      const res = gcd(y, x % y, depth + 1);
      frame.ret = res;
      frame.status = "returning";
      steps.push({
        frames: frames.map((f) => ({ ...f })),
        message: `Unwinding gcd(${x}, ${y}) <- received ${res}, returning ${res}.`,
        logType: "warn",
      });
      frames.pop();
      return res;
    }

    const ans = gcd(a, b, 0);
    steps.push({
      frames: [],
      finalAns: ans,
      message: `Recursion Complete! GCD(${a}, ${b}) = ${ans}.`,
      logType: "success",
    });
    return { steps };
  }

  function buildHanoiSteps(n) {
    const pegs = { A: [], B: [], C: [] };
    for (let d = n; d >= 1; d--) pegs.A.push(d);
    const steps = [];
    const callStack = [];
    let moveCount = 0;

    const clonePegs = () => ({ A: [...pegs.A], B: [...pegs.B], C: [...pegs.C] });

    steps.push({
      pegs: clonePegs(),
      callStack: [],
      moveCount: 0,
      message: `Initial state: ${n} disk(s) on Peg A. Minimum moves = ${Math.pow(2, n) - 1}.`,
      logType: "info",
    });

    function hanoi(k, src, aux, dst) {
      const label = `hanoi(${k}, ${src}, ${aux}, ${dst})`;
      callStack.push(label);
      if (k === 1) {
        const disk = pegs[src].pop();
        pegs[dst].push(disk);
        moveCount += 1;
        steps.push({
          pegs: clonePegs(),
          callStack: [...callStack],
          moveCount,
          message: `Move #${moveCount}: Disk 1 from ${src} -> ${dst} (base case).`,
          logType: "success",
        });
        callStack.pop();
        return;
      }
      hanoi(k - 1, src, dst, aux);
      const disk = pegs[src].pop();
      pegs[dst].push(disk);
      moveCount += 1;
      steps.push({
        pegs: clonePegs(),
        callStack: [...callStack],
        moveCount,
        message: `Move #${moveCount}: Disk ${disk} from ${src} -> ${dst}.`,
        logType: "info",
      });
      hanoi(k - 1, aux, src, dst);
      callStack.pop();
    }

    hanoi(n, "A", "B", "C");
    steps.push({
      pegs: clonePegs(),
      callStack: [],
      moveCount,
      message: `Tower of Hanoi Solved in ${moveCount} moves!`,
      logType: "success",
    });
    return { steps };
  }

  AlgoPulse.registerModule({
    id: "recursion",
    num: "04",
    category: "Recursion",
    title: "Recursion: GCD & Hanoi",
    shortDesc: "Visualize recursive call stacks for Euclid's GCD and Tower of Hanoi disk transfers.",
    render(root) {
      let mode = "gcd"; // 'gcd' | 'hanoi'
      let player = null;

      root.innerHTML = `
        <div class="module-header">
          <div>
            <h2>Recursive Algorithms Lab</h2>
            <p class="module-desc">Switch between <strong>Euclid's GCD</strong> (call stack push &amp; unwind) and <strong>Tower of Hanoi</strong> (animated disk moves &amp; recursion depth).</p>
          </div>
          <div class="complexity-chips">
            <span class="chip">GCD <strong>O(log min(a,b))</strong></span>
            <span class="chip">Hanoi <strong>O(2ⁿ)</strong></span>
          </div>
        </div>

        <div class="controls-bar">
          <div class="control-group">
            <button id="tabGcd" class="btn btn-tab active" type="button">GCD of Two Numbers</button>
            <button id="tabHanoi" class="btn btn-tab" type="button">Tower of Hanoi</button>
          </div>
          <div class="divider-v"></div>
          <div id="gcdInputs" class="control-group">
            <label style="font-size:0.82rem;color:var(--text-secondary);">A:</label>
            <input id="gcdA" class="field field-sm field-mono" type="number" value="48" min="0" max="999999" />
            <label style="font-size:0.82rem;color:var(--text-secondary);">B:</label>
            <input id="gcdB" class="field field-sm field-mono" type="number" value="18" min="0" max="999999" />
            <button id="runGcdBtn" class="btn btn-primary" type="button">Animate GCD</button>
          </div>
          <div id="hanoiInputs" class="control-group" style="display:none;">
            <label style="font-size:0.82rem;color:var(--text-secondary);">Disks (1-6):</label>
            <select id="hanoiN" class="field">
              <option value="2">2 Disks (3 moves)</option>
              <option value="3" selected>3 Disks (7 moves)</option>
              <option value="4">4 Disks (15 moves)</option>
              <option value="5">5 Disks (31 moves)</option>
              <option value="6">6 Disks (63 moves)</option>
            </select>
            <button id="runHanoiBtn" class="btn btn-primary" type="button">Animate Hanoi</button>
          </div>
          <div class="divider-v"></div>
          <div class="playback-bar">
            <button id="prevBtn" class="btn btn-ghost btn-sm" type="button">◀ Step</button>
            <button id="playPauseBtn" class="btn btn-violet btn-sm" type="button">▶ Play</button>
            <button id="nextBtn" class="btn btn-ghost btn-sm" type="button">Step ▶</button>
            <button id="resetBtn" class="btn btn-ghost btn-sm" type="button">↺</button>
          </div>
        </div>

        <div class="stage-grid">
          <div class="card">
            <div class="card-header">
              <h3 id="recStageTitle" class="card-title">Euclid's GCD Call Stack</h3>
              <span id="recStepChip" class="chip">Step <strong>0 / 0</strong></span>
            </div>
            <div id="recBanner" class="step-banner">
              <span>Ready to animate recursion.</span>
              <span class="step-tag">RECURSION</span>
            </div>
            <div id="recCanvas" class="visual-canvas"></div>
          </div>

          <div class="card">
            <div class="card-header">
              <h3 class="card-title">Recursion Trace</h3>
            </div>
            <ul id="recTrace" class="trace-list"></ul>
          </div>
        </div>
      `;

      const tabGcd = root.querySelector("#tabGcd");
      const tabHanoi = root.querySelector("#tabHanoi");
      const gcdInputs = root.querySelector("#gcdInputs");
      const hanoiInputs = root.querySelector("#hanoiInputs");
      const gcdA = root.querySelector("#gcdA");
      const gcdB = root.querySelector("#gcdB");
      const hanoiN = root.querySelector("#hanoiN");
      const canvasEl = root.querySelector("#recCanvas");
      const bannerEl = root.querySelector("#recBanner");
      const stageTitle = root.querySelector("#recStageTitle");
      const stepChip = root.querySelector("#recStepChip");
      const traceEl = root.querySelector("#recTrace");
      const playPauseBtn = root.querySelector("#playPauseBtn");
      const prevBtn = root.querySelector("#prevBtn");
      const nextBtn = root.querySelector("#nextBtn");
      const resetBtn = root.querySelector("#resetBtn");

      function renderStep(step, index, total) {
        stepChip.innerHTML = `Step <strong>${index + 1} / ${total}</strong>`;
        bannerEl.innerHTML = `<span>${AlgoPulse.escapeHtml(step.message)}</span><span class="step-tag">STEP ${index + 1}</span>`;

        if (mode === "gcd") {
          if (step.finalAns !== undefined) {
            canvasEl.innerHTML = `
              <div style="text-align:center;">
                <div style="font-size:0.82rem;color:var(--text-muted);text-transform:uppercase;">Final Result</div>
                <div style="font-family:var(--font-mono);font-size:2.4rem;font-weight:800;color:var(--emerald);margin-top:6px;">
                  GCD = ${step.finalAns}
                </div>
              </div>
            `;
          } else {
            canvasEl.innerHTML = `
              <div class="call-stack-list">
                ${step.frames
                  .map(
                    (f) => `
                  <div class="call-frame ${f.status === "base" ? "is-base" : f.status === "returning" ? "is-returning" : ""}">
                    <div>
                      <strong style="color:var(--cyan)">${AlgoPulse.escapeHtml(f.label)}</strong>
                      <div style="font-size:0.75rem;color:var(--text-secondary)">${AlgoPulse.escapeHtml(f.detail)}</div>
                    </div>
                    <div>${f.ret !== null ? `<span class="pill-badge" style="background:var(--emerald-dim);color:var(--emerald);border-color:rgba(16,185,129,0.4);">return ${f.ret}</span>` : `<span style="font-size:0.75rem;color:var(--text-muted);">waiting...</span>`}</div>
                  </div>`
                  )
                  .join("")}
              </div>
            `;
          }
        } else {
          const maxDisks = Number(hanoiN.value);
          canvasEl.innerHTML = `
            <div class="hanoi-arena">
              ${["A", "B", "C"]
                .map((pegName) => {
                  const disks = step.pegs[pegName];
                  return `
                  <div class="hanoi-peg-wrap">
                    <div class="hanoi-peg">
                      <div class="hanoi-rod"></div>
                      <div class="hanoi-base"></div>
                      ${disks
                        .map((d) => {
                          const pct = 30 + (d / Math.max(maxDisks, 1)) * 58;
                          const color = DISK_COLORS[(d - 1) % DISK_COLORS.length];
                          return `<div class="hanoi-disk" style="width:${pct}%;background:${color};">D${d}</div>`;
                        })
                        .join("")}
                    </div>
                    <div class="hanoi-label">Peg ${pegName}</div>
                  </div>
                `;
                })
                .join("")}
            </div>
            <div style="width:100%;margin-top:12px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;font-family:var(--font-mono);font-size:0.8rem;color:var(--text-secondary);">
              <span>Moves: <strong style="color:var(--cyan)">${step.moveCount}</strong> / ${Math.pow(2, maxDisks) - 1}</span>
              <span>Active Call: <strong style="color:#d8b4fe">${step.callStack.length ? AlgoPulse.escapeHtml(step.callStack[step.callStack.length - 1]) : "Done"}</strong></span>
            </div>
          `;
        }

        const logs = [];
        for (let i = index; i >= 0; i--) {
          logs.push({
            text: player.steps[i].message,
            type: player.steps[i].logType,
            time: `#${i + 1}`,
          });
        }
        AlgoPulse.renderTrace(traceEl, logs);
      }

      player = new AlgoPulse.StepPlayer({
        baseDelay: 760,
        onRender: renderStep,
        onStateChange: (status) => {
          playPauseBtn.textContent = status.playing ? "⏸ Pause" : "▶ Play";
          prevBtn.disabled = !status.hasPrev;
          nextBtn.disabled = !status.hasNext;
          resetBtn.disabled = status.total === 0;
        },
      });

      function runGcd() {
        const res = buildGcdSteps(Number(gcdA.value), Number(gcdB.value));
        if (res.error) {
          AlgoPulse.showToast(res.error, "error");
          return;
        }
        player.baseDelay = 820;
        player.setSteps(res.steps, true);
      }

      function runHanoi() {
        const n = Number(hanoiN.value);
        const res = buildHanoiSteps(n);
        player.baseDelay = n >= 5 ? 420 : 680;
        player.setSteps(res.steps, true);
      }

      tabGcd.addEventListener("click", () => {
        mode = "gcd";
        tabGcd.classList.add("active");
        tabHanoi.classList.remove("active");
        gcdInputs.style.display = "inline-flex";
        hanoiInputs.style.display = "none";
        stageTitle.textContent = "Euclid's GCD Call Stack";
        runGcd();
      });

      tabHanoi.addEventListener("click", () => {
        mode = "hanoi";
        tabHanoi.classList.add("active");
        tabGcd.classList.remove("active");
        hanoiInputs.style.display = "inline-flex";
        gcdInputs.style.display = "none";
        stageTitle.textContent = "Tower of Hanoi Pegs";
        runHanoi();
      });

      root.querySelector("#runGcdBtn").addEventListener("click", runGcd);
      root.querySelector("#runHanoiBtn").addEventListener("click", runHanoi);
      playPauseBtn.addEventListener("click", () => (player.playing ? player.pause() : player.play()));
      prevBtn.addEventListener("click", () => player.stepBackward());
      nextBtn.addEventListener("click", () => player.stepForward());
      resetBtn.addEventListener("click", () => player.reset());

      runGcd();

      return () => {
        player.stop();
      };
    },
  });
})();
