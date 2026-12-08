(function () {
  function parsePolyString(str) {
    const cleaned = str.replace(/\s+/g, "").replace(/-/g, "+-");
    if (!cleaned) return [];
    const parts = cleaned.split("+").filter(Boolean);
    const map = new Map();

    for (const part of parts) {
      const m = part.match(/^([+-]?\d*)(?:x(?:\^([+-]?\d+))?)?$/i);
      if (!m || part === "+" || part === "-") {
        return { error: `Invalid term "${part}". Use format like 3x^2 + 2x - 5.` };
      }
      const hasX = /x/i.test(part);
      let coeffStr = m[1];
      let coeff;
      if (!hasX) {
        coeff = Number(coeffStr);
      } else {
        if (coeffStr === "" || coeffStr === "+") coeff = 1;
        else if (coeffStr === "-") coeff = -1;
        else coeff = Number(coeffStr);
      }
      const exp = !hasX ? 0 : m[2] !== undefined ? Number(m[2]) : 1;
      if (Number.isNaN(coeff) || Number.isNaN(exp) || exp < 0) {
        return { error: `Invalid coefficient or negative exponent in "${part}".` };
      }
      map.set(exp, (map.get(exp) || 0) + coeff);
    }

    const terms = [];
    for (const [exp, coeff] of map.entries()) {
      if (coeff !== 0) terms.push({ coeff, exp });
    }
    terms.sort((a, b) => b.exp - a.exp);
    return { terms };
  }

  function formatPolyText(terms) {
    if (!terms.length) return "0";
    return terms
      .map((t, idx) => {
        const sign = t.coeff < 0 ? (idx === 0 ? "-" : " - ") : idx === 0 ? "" : " + ";
        const absC = Math.abs(t.coeff);
        if (t.exp === 0) return `${sign}${absC}`;
        const cPart = absC === 1 ? "" : String(absC);
        const xPart = t.exp === 1 ? "x" : `x^${t.exp}`;
        return `${sign}${cPart}${xPart}`;
      })
      .join("");
  }

  function buildPolyMultSteps(p1, p2) {
    const steps = [];
    let result = [];

    const cloneList = (arr) => arr.map((n) => ({ ...n }));
    const insertSortedMerge = (list, coeff, exp) => {
      const next = cloneList(list);
      const existing = next.find((n) => n.exp === exp);
      if (existing) {
        existing.coeff += coeff;
        return next.filter((n) => n.coeff !== 0);
      }
      if (coeff !== 0) {
        next.push({ coeff, exp });
        next.sort((a, b) => b.exp - a.exp);
      }
      return next;
    };

    steps.push({
      p1,
      p2,
      result: [],
      active1: -1,
      active2: -1,
      activeResExp: null,
      message: `Created SLL P₁(x) (${p1.length} nodes) and P₂(x) (${p2.length} nodes). Starting term-by-term multiplication.`,
      logType: "info",
    });

    for (let i = 0; i < p1.length; i++) {
      for (let j = 0; j < p2.length; j++) {
        const t1 = p1[i];
        const t2 = p2[j];
        const prodC = t1.coeff * t2.coeff;
        const prodE = t1.exp + t2.exp;
        const hadExp = result.some((n) => n.exp === prodE);
        result = insertSortedMerge(result, prodC, prodE);

        steps.push({
          p1,
          p2,
          result: cloneList(result),
          active1: i,
          active2: j,
          activeResExp: prodE,
          message: `Multiply (${t1.coeff}x^${t1.exp}) × (${t2.coeff}x^${t2.exp}) = ${prodC}x^${prodE} -> ${
            hadExp ? `merged into existing x^${prodE} node` : `inserted new node into Result SLL`
          }.`,
          logType: hadExp ? "warn" : "success",
        });
      }
    }

    steps.push({
      p1,
      p2,
      result: cloneList(result),
      active1: -1,
      active2: -1,
      activeResExp: null,
      message: `Multiplication Complete! Result P(x) = ${formatPolyText(result)}`,
      logType: "success",
    });

    return steps;
  }

  function renderSLL(nodes, activeIndex, activeExp = null, isResult = false) {
    if (!nodes.length) {
      return `<div class="ll-chain"><span class="ll-null">HEAD → NULL (0)</span></div>`;
    }
    return `
      <div class="ll-chain">
        <span class="pill-badge" style="font-size:0.68rem;">HEAD</span>
        <span class="ll-arrow">→</span>
        ${nodes
          .map((n, idx) => {
            const isActive = idx === activeIndex || (activeExp !== null && n.exp === activeExp);
            return `
              <div class="ll-node ${isResult ? "result-node" : ""} ${isActive ? "active" : ""}">
                <div class="ll-part"><small>coeff</small><strong>${n.coeff}</strong></div>
                <div class="ll-part"><small>exp</small><strong>${n.exp}</strong></div>
                <div class="ll-part ll-ptr"><small>next</small><span>${idx < nodes.length - 1 ? "•→" : "NULL"}</span></div>
              </div>
              ${idx < nodes.length - 1 ? `<span class="ll-arrow">→</span>` : `<span class="ll-arrow">→</span><span class="ll-null">NULL</span>`}
            `;
          })
          .join("")}
      </div>
    `;
  }

  AlgoPulse.registerModule({
    id: "poly-linked-list",
    num: "06",
    category: "Linked Lists",
    title: "Polynomial Multiplication (SLL)",
    shortDesc: "Multiply two polynomials represented as Singly Linked Lists and merge like exponents.",
    render(root) {
      let player = null;

      root.innerHTML = `
        <div class="module-header">
          <div>
            <h2>Polynomial Multiplication via Singly Linked List</h2>
            <p class="module-desc">Each term is stored as a Singly Linked List node <code>[coeff | exp | next]</code>. Watch nested traversal multiply every pair and merge like exponents in descending order.</p>
          </div>
          <div class="complexity-chips">
            <span class="chip">Time <strong>O(m·n·(m+n))</strong></span>
            <span class="chip">Structure <strong>Singly Linked List</strong></span>
          </div>
        </div>

        <div class="controls-bar">
          <div class="control-group">
            <label style="font-size:0.82rem;color:var(--text-secondary);">P₁(x):</label>
            <input id="poly1Input" class="field field-md field-mono" type="text" value="3x^2 + 2x + 1" />
            <label style="font-size:0.82rem;color:var(--text-secondary);">P₂(x):</label>
            <input id="poly2Input" class="field field-md field-mono" type="text" value="2x^2 - x + 4" />
            <button id="multBtn" class="btn btn-primary" type="button">Multiply &amp; Animate</button>
          </div>
          <div class="control-group">
            <button class="btn btn-ghost btn-sm poly-preset" data-p1="3x^2 + 2x + 1" data-p2="2x^2 - x + 4" type="button">Quadratic × Quadratic</button>
            <button class="btn btn-ghost btn-sm poly-preset" data-p1="5x^3 - 2x + 7" data-p2="x^2 + 3" type="button">Cubic × Binomial</button>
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
              <h3 class="card-title">Linked List Multiplication Stage</h3>
              <span id="polyStepChip" class="chip">Step <strong>0 / 0</strong></span>
            </div>
            <div id="polyBanner" class="step-banner">
              <span>Ready to multiply two polynomials.</span>
              <span class="step-tag">SLL</span>
            </div>
            <div class="visual-canvas" style="align-items:stretch;justify-content:flex-start;gap:14px;">
              <div>
                <div style="font-size:0.75rem;color:var(--text-muted);text-transform:uppercase;">Polynomial 1 SLL</div>
                <div id="p1Chain"></div>
              </div>
              <div>
                <div style="font-size:0.75rem;color:var(--text-muted);text-transform:uppercase;">Polynomial 2 SLL</div>
                <div id="p2Chain"></div>
              </div>
              <div>
                <div style="font-size:0.75rem;color:var(--emerald);text-transform:uppercase;font-weight:700;">Result Polynomial SLL</div>
                <div id="resChain"></div>
                <div id="resText" style="margin-top:8px;font-family:var(--font-mono);font-size:1rem;font-weight:700;color:var(--emerald);"></div>
              </div>
            </div>
          </div>

          <div class="card">
            <div class="card-header">
              <h3 class="card-title">Multiplication Trace</h3>
            </div>
            <ul id="polyTrace" class="trace-list"></ul>
          </div>
        </div>
      `;

      const p1In = root.querySelector("#poly1Input");
      const p2In = root.querySelector("#poly2Input");
      const p1Chain = root.querySelector("#p1Chain");
      const p2Chain = root.querySelector("#p2Chain");
      const resChain = root.querySelector("#resChain");
      const resText = root.querySelector("#resText");
      const bannerEl = root.querySelector("#polyBanner");
      const stepChip = root.querySelector("#polyStepChip");
      const traceEl = root.querySelector("#polyTrace");
      const playPauseBtn = root.querySelector("#playPauseBtn");
      const prevBtn = root.querySelector("#prevBtn");
      const nextBtn = root.querySelector("#nextBtn");
      const resetBtn = root.querySelector("#resetBtn");

      function renderStep(step, index, total) {
        stepChip.innerHTML = `Step <strong>${index + 1} / ${total}</strong>`;
        bannerEl.innerHTML = `<span>${AlgoPulse.escapeHtml(step.message)}</span><span class="step-tag">STEP ${index + 1}</span>`;
        p1Chain.innerHTML = renderSLL(step.p1, step.active1);
        p2Chain.innerHTML = renderSLL(step.p2, step.active2);
        resChain.innerHTML = renderSLL(step.result, -1, step.activeResExp, true);
        resText.textContent = `P(x) = ${formatPolyText(step.result)}`;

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
        baseDelay: 820,
        onRender: renderStep,
        onStateChange: (status) => {
          playPauseBtn.textContent = status.playing ? "⏸ Pause" : "▶ Play";
          prevBtn.disabled = !status.hasPrev;
          nextBtn.disabled = !status.hasNext;
          resetBtn.disabled = status.total === 0;
        },
      });

      function runMultiply() {
        const parsed1 = parsePolyString(p1In.value);
        if (parsed1.error) return AlgoPulse.showToast(`P1: ${parsed1.error}`, "error");
        const parsed2 = parsePolyString(p2In.value);
        if (parsed2.error) return AlgoPulse.showToast(`P2: ${parsed2.error}`, "error");

        const steps = buildPolyMultSteps(parsed1.terms, parsed2.terms);
        player.setSteps(steps, true);
      }

      root.querySelector("#multBtn").addEventListener("click", runMultiply);
      root.querySelectorAll(".poly-preset").forEach((btn) => {
        btn.addEventListener("click", () => {
          p1In.value = btn.dataset.p1;
          p2In.value = btn.dataset.p2;
          runMultiply();
        });
      });

      playPauseBtn.addEventListener("click", () => (player.playing ? player.pause() : player.play()));
      prevBtn.addEventListener("click", () => player.stepBackward());
      nextBtn.addEventListener("click", () => player.stepForward());
      resetBtn.addEventListener("click", () => player.reset());

      runMultiply();

      return () => {
        player.stop();
      };
    },
  });
})();
