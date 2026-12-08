(function () {
  function applyOp(a, b, op) {
    switch (op) {
      case "+": return a + b;
      case "-": return a - b;
      case "*": return a * b;
      case "/":
        if (b === 0) return { error: "Division by zero encountered!" };
        return a / b;
      case "%":
        if (b === 0) return { error: "Modulo by zero encountered!" };
        return a % b;
      case "^": return Math.pow(a, b);
      default: return { error: `Unknown operator '${op}'` };
    }
  }

  function formatNum(n) {
    return Number.isInteger(n) ? String(n) : String(Number(n.toFixed(3)));
  }

  function buildEvalSteps(rawExpr) {
    const tokens = rawExpr.replace(/\s+/g, "").split("");
    if (tokens.length === 0) return { error: "Enter a postfix expression with single-digit operands." };

    const steps = [];
    const stack = [];

    const snap = (idx, calcBox, message, logType = "info") => {
      steps.push({
        tokens,
        idx,
        stack: stack.map(formatNum),
        calcBox,
        message,
        logType,
      });
    };

    snap(-1, "Waiting...", `Evaluating postfix expression "${tokens.join("")}".`);

    for (let i = 0; i < tokens.length; i++) {
      const ch = tokens[i];
      if (/^[0-9]$/.test(ch)) {
        const val = Number(ch);
        stack.push(val);
        snap(i, `Push(${val})`, `Operand '${ch}' -> push ${val} onto Operand Stack.`, "success");
      } else if ("+-*/%^".includes(ch)) {
        if (stack.length < 2) {
          return { error: `Invalid expression: operator '${ch}' at index ${i} needs 2 operands on stack.` };
        }
        const b = stack.pop();
        const a = stack.pop();
        snap(i, `Pop b=${formatNum(b)}, Pop a=${formatNum(a)}`, `Operator '${ch}' -> popped b=${formatNum(b)} and a=${formatNum(a)}.`, "warn");

        const result = applyOp(a, b, ch);
        if (typeof result === "object" && result.error) {
          return { error: result.error };
        }
        stack.push(result);
        snap(
          i,
          `${formatNum(a)} ${ch} ${formatNum(b)} = ${formatNum(result)}`,
          `Computed ${formatNum(a)} ${ch} ${formatNum(b)} = ${formatNum(result)} -> pushed result onto stack.`,
          "success"
        );
      } else {
        return { error: `Invalid token '${ch}'. Only single digits (0-9) and + - * / % ^ are allowed.` };
      }
    }

    if (stack.length !== 1) {
      return { error: `Malformed postfix expression: ${stack.length} values remained on stack.` };
    }

    snap(tokens.length, `Final Answer = ${formatNum(stack[0])}`, `Evaluation Complete! Final Result = ${formatNum(stack[0])}`, "success");
    return { steps };
  }

  AlgoPulse.registerModule({
    id: "postfix-eval",
    num: "03",
    category: "Linear & Stack",
    title: "Postfix Evaluation",
    shortDesc: "Evaluate postfix expressions with single-digit operands and arithmetic operators.",
    render(root) {
      let player = null;

      root.innerHTML = `
        <div class="module-header">
          <div>
            <h2>Postfix Stack Expression Evaluation</h2>
            <p class="module-desc">Evaluate a postfix expression containing single-digit operands (<code>0-9</code>) and operators (<code>+ - * / % ^</code>) using an operand stack.</p>
          </div>
          <div class="complexity-chips">
            <span class="chip">Time <strong>O(n)</strong></span>
            <span class="chip">Space <strong>O(n)</strong></span>
          </div>
        </div>

        <div class="controls-bar">
          <div class="control-group">
            <input id="evalInput" class="field field-lg field-mono" type="text" value="53+82-*2/" placeholder="e.g. 53+82-*2/" />
            <button id="evalBtn" class="btn btn-primary" type="button">Evaluate &amp; Animate</button>
          </div>
          <div class="control-group">
            <button class="btn btn-ghost btn-sm preset-btn" data-expr="53+82-*2/" type="button">53+82-*2/</button>
            <button class="btn btn-ghost btn-sm preset-btn" data-expr="231*+9-" type="button">231*+9-</button>
            <button class="btn btn-ghost btn-sm preset-btn" data-expr="42^3*6+" type="button">42^3*6+</button>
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
              <h3 class="card-title">Operand Stack Stage</h3>
              <span id="evalStepChip" class="chip">Step <strong>0 / 0</strong></span>
            </div>
            <div id="evalBanner" class="step-banner">
              <span>Ready to evaluate postfix expression.</span>
              <span class="step-tag">EVALUATE</span>
            </div>
            <div class="visual-canvas" style="align-items:stretch;justify-content:flex-start;gap:18px;">
              <div>
                <div style="font-size:0.75rem;color:var(--text-muted);text-transform:uppercase;margin-bottom:6px;">Postfix Tokens</div>
                <div id="evalTokens" class="token-strip"></div>
              </div>

              <div class="stage-grid-equal" style="align-items:start;">
                <div>
                  <div style="font-size:0.75rem;color:var(--text-muted);text-transform:uppercase;margin-bottom:6px;text-align:center;">Operand Stack</div>
                  <div id="evalStack" class="mini-stack" style="max-width:220px;margin:0 auto;"></div>
                </div>
                <div>
                  <div style="font-size:0.75rem;color:var(--text-muted);text-transform:uppercase;margin-bottom:6px;">ALU Computation Box</div>
                  <div id="calcBox" class="card" style="padding:20px;text-align:center;font-family:var(--font-mono);font-size:1.15rem;font-weight:800;color:var(--cyan);border-color:rgba(34,211,238,0.35);">
                    Waiting...
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div class="card">
            <div class="card-header">
              <h3 class="card-title">Evaluation Log</h3>
            </div>
            <ul id="evalTrace" class="trace-list"></ul>
          </div>
        </div>
      `;

      const inputEl = root.querySelector("#evalInput");
      const tokensEl = root.querySelector("#evalTokens");
      const stackEl = root.querySelector("#evalStack");
      const calcEl = root.querySelector("#calcBox");
      const bannerEl = root.querySelector("#evalBanner");
      const stepChip = root.querySelector("#evalStepChip");
      const traceEl = root.querySelector("#evalTrace");
      const playPauseBtn = root.querySelector("#playPauseBtn");
      const prevBtn = root.querySelector("#prevBtn");
      const nextBtn = root.querySelector("#nextBtn");
      const resetBtn = root.querySelector("#resetBtn");

      function renderStep(step, index, total) {
        stepChip.innerHTML = `Step <strong>${index + 1} / ${total}</strong>`;
        bannerEl.innerHTML = `<span>${AlgoPulse.escapeHtml(step.message)}</span><span class="step-tag">STEP ${index + 1}</span>`;
        calcEl.textContent = step.calcBox;

        tokensEl.innerHTML = step.tokens
          .map((tok, i) => {
            const cls = i === step.idx ? "active" : i < step.idx ? "done" : "";
            return `<div class="token-box ${cls}">${AlgoPulse.escapeHtml(tok)}</div>`;
          })
          .join("");

        stackEl.innerHTML =
          step.stack.length === 0
            ? `<div style="margin:auto;color:var(--text-muted);font-size:0.78rem;font-family:var(--font-mono);">Empty</div>`
            : step.stack.map((val) => `<div class="mini-stack-item">${AlgoPulse.escapeHtml(val)}</div>`).join("");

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

      function runEval() {
        const res = buildEvalSteps(inputEl.value);
        if (res.error) {
          AlgoPulse.showToast(res.error, "error");
          return;
        }
        player.setSteps(res.steps, true);
      }

      root.querySelector("#evalBtn").addEventListener("click", runEval);
      inputEl.addEventListener("keydown", (e) => {
        if (e.key === "Enter") runEval();
      });
      root.querySelectorAll(".preset-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          inputEl.value = btn.dataset.expr;
          runEval();
        });
      });

      playPauseBtn.addEventListener("click", () => (player.playing ? player.pause() : player.play()));
      prevBtn.addEventListener("click", () => player.stepBackward());
      nextBtn.addEventListener("click", () => player.stepForward());
      resetBtn.addEventListener("click", () => player.reset());

      runEval();

      return () => {
        player.stop();
      };
    },
  });
})();
