(function () {
  const PREC = { "+": 1, "-": 1, "*": 2, "/": 2, "%": 2, "^": 3 };
  const isRightAssoc = (op) => op === "^";
  const isOperator = (ch) => Object.prototype.hasOwnProperty.call(PREC, ch);
  const isOperand = (ch) => /^[A-Za-z0-9]$/.test(ch);

  function buildInfixToPostfixSteps(rawExpr) {
    const tokens = rawExpr.replace(/\s+/g, "").split("");
    if (tokens.length === 0) {
      return { error: "Please enter a valid infix expression." };
    }

    const steps = [];
    const stack = [];
    const output = [];

    const snapshot = (idx, message, logType = "info") => {
      steps.push({
        tokens,
        idx,
        stack: [...stack],
        output: [...output],
        message,
        logType,
      });
    };

    snapshot(-1, `Starting conversion for "${tokens.join("")}".`, "info");

    for (let i = 0; i < tokens.length; i++) {
      const ch = tokens[i];
      if (isOperand(ch)) {
        output.push(ch);
        snapshot(i, `Read operand '${ch}' -> append directly to Postfix output.`, "success");
      } else if (ch === "(") {
        stack.push(ch);
        snapshot(i, `Read '(' -> push onto Operator Stack.`, "info");
      } else if (ch === ")") {
        snapshot(i, `Read ')' -> pop operators until matching '(' is found.`, "warn");
        let foundOpen = false;
        while (stack.length > 0) {
          const top = stack.pop();
          if (top === "(") {
            foundOpen = true;
            snapshot(i, `Popped matching '(' and discarded both parentheses.`, "info");
            break;
          } else {
            output.push(top);
            snapshot(i, `Popped '${top}' from stack -> appended to Postfix output.`, "info");
          }
        }
        if (!foundOpen) {
          return { error: "Unbalanced parentheses: missing '(' for ')'." };
        }
      } else if (isOperator(ch)) {
        snapshot(i, `Read operator '${ch}' (precedence ${PREC[ch]}). Checking stack top...`, "info");
        while (stack.length > 0) {
          const top = stack[stack.length - 1];
          if (!isOperator(top)) break;
          const shouldPop = isRightAssoc(ch) ? PREC[top] > PREC[ch] : PREC[top] >= PREC[ch];
          if (!shouldPop) break;
          stack.pop();
          output.push(top);
          snapshot(
            i,
            `Stack top '${top}' (prec ${PREC[top]}) >= '${ch}' (prec ${PREC[ch]}) -> pop '${top}' to output.`,
            "warn"
          );
        }
        stack.push(ch);
        snapshot(i, `Push operator '${ch}' onto Operator Stack.`, "info");
      } else {
        return { error: `Unsupported character '${ch}'. Use single letters/digits, + - * / % ^, and ( ).` };
      }
    }

    while (stack.length > 0) {
      const top = stack.pop();
      if (top === "(") {
        return { error: "Unbalanced parentheses: unclosed '(' remaining." };
      }
      output.push(top);
      snapshot(tokens.length, `End of expression -> pop '${top}' to Postfix output.`, "info");
    }

    snapshot(tokens.length, `Conversion Complete! Postfix = "${output.join("")}"`, "success");
    return { steps };
  }

  AlgoPulse.registerModule({
    id: "infix-postfix",
    num: "02",
    category: "Linear & Stack",
    title: "Infix to Postfix",
    shortDesc: "Convert infix expressions into postfix notation with animated operator stack steps.",
    render(root) {
      let logs = [];
      let player = null;

      root.innerHTML = `
        <div class="module-header">
          <div>
            <h2>Infix to Postfix Converter</h2>
            <p class="module-desc">Scan an infix expression token-by-token using an operator stack, respecting parentheses and precedence (<code>^</code> right-associative, <code>* / %</code>, <code>+ -</code>).</p>
          </div>
          <div class="complexity-chips">
            <span class="chip">Time <strong>O(n)</strong></span>
            <span class="chip">Space <strong>O(n)</strong></span>
          </div>
        </div>

        <div class="controls-bar">
          <div class="control-group">
            <input id="infixInput" class="field field-lg field-mono" type="text" value="A+B*(C^D-E)" placeholder="e.g. A+B*(C^D-E)" />
            <button id="convertBtn" class="btn btn-primary" type="button">Convert &amp; Animate</button>
          </div>
          <div class="control-group">
            <button class="btn btn-ghost btn-sm preset-btn" data-expr="A+B*(C^D-E)" type="button">A+B*(C^D-E)</button>
            <button class="btn btn-ghost btn-sm preset-btn" data-expr="(3+5)*2-8/4" type="button">(3+5)*2-8/4</button>
            <button class="btn btn-ghost btn-sm preset-btn" data-expr="K+L-M*N+(O^P)*W/U" type="button">K+L-M*N+(O^P)*W/U</button>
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
              <h3 class="card-title">Conversion Stage</h3>
              <span id="stepCounter" class="chip">Step <strong>0 / 0</strong></span>
            </div>
            <div id="infixBanner" class="step-banner">
              <span>Click <strong>Convert &amp; Animate</strong> to trace the conversion.</span>
              <span class="step-tag">INFIX → POSTFIX</span>
            </div>

            <div class="visual-canvas" style="align-items:stretch;justify-content:flex-start;gap:18px;">
              <div>
                <div style="font-size:0.75rem;color:var(--text-muted);text-transform:uppercase;margin-bottom:6px;">Scanned Infix Tokens</div>
                <div id="infixTokens" class="token-strip"></div>
              </div>

              <div class="expr-layout">
                <div>
                  <div style="font-size:0.75rem;color:var(--text-muted);text-transform:uppercase;margin-bottom:6px;">Precedence Reference</div>
                  <div class="card" style="padding:12px;font-family:var(--font-mono);font-size:0.8rem;">
                    <div><code>^</code> : Prec 3 (Right)</div>
                    <div><code>* / %</code> : Prec 2 (Left)</div>
                    <div><code>+ -</code> : Prec 1 (Left)</div>
                    <div><code>( )</code> : Grouping</div>
                  </div>
                </div>

                <div>
                  <div style="font-size:0.75rem;color:var(--text-muted);text-transform:uppercase;margin-bottom:6px;text-align:center;">Operator Stack</div>
                  <div id="opStack" class="mini-stack"></div>
                </div>

                <div>
                  <div style="font-size:0.75rem;color:var(--text-muted);text-transform:uppercase;margin-bottom:6px;">Postfix Output</div>
                  <div id="postfixOut" class="output-ribbon"></div>
                  <div id="postfixFinal" style="margin-top:10px;font-family:var(--font-mono);font-size:1rem;color:var(--emerald);font-weight:700;"></div>
                </div>
              </div>
            </div>
          </div>

          <div class="card">
            <div class="card-header">
              <h3 class="card-title">Execution Trace</h3>
            </div>
            <ul id="infixTrace" class="trace-list"></ul>
          </div>
        </div>
      `;

      const inputEl = root.querySelector("#infixInput");
      const tokensEl = root.querySelector("#infixTokens");
      const stackEl = root.querySelector("#opStack");
      const outEl = root.querySelector("#postfixOut");
      const finalEl = root.querySelector("#postfixFinal");
      const bannerEl = root.querySelector("#infixBanner");
      const stepCounter = root.querySelector("#stepCounter");
      const traceEl = root.querySelector("#infixTrace");
      const playPauseBtn = root.querySelector("#playPauseBtn");
      const prevBtn = root.querySelector("#prevBtn");
      const nextBtn = root.querySelector("#nextBtn");
      const resetBtn = root.querySelector("#resetBtn");

      function renderStep(step, index, total) {
        stepCounter.innerHTML = `Step <strong>${index + 1} / ${total}</strong>`;
        bannerEl.innerHTML = `<span>${AlgoPulse.escapeHtml(step.message)}</span><span class="step-tag">STEP ${index + 1}</span>`;

        tokensEl.innerHTML = step.tokens
          .map((tok, i) => {
            const cls = i === step.idx ? "active" : i < step.idx ? "done" : "";
            return `<div class="token-box ${cls}">${AlgoPulse.escapeHtml(tok)}</div>`;
          })
          .join("");

        stackEl.innerHTML =
          step.stack.length === 0
            ? `<div style="margin:auto;color:var(--text-muted);font-size:0.78rem;font-family:var(--font-mono);">Empty</div>`
            : step.stack.map((item) => `<div class="mini-stack-item">${AlgoPulse.escapeHtml(item)}</div>`).join("");

        outEl.innerHTML =
          step.output.length === 0
            ? `<span style="color:var(--text-muted);font-family:var(--font-mono);font-size:0.82rem;">Waiting for output...</span>`
            : step.output.map((tok) => `<div class="token-box done">${AlgoPulse.escapeHtml(tok)}</div>`).join("");

        finalEl.textContent = step.output.length ? `Result: ${step.output.join(" ")}` : "";

        logs = [];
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
        baseDelay: 720,
        onRender: renderStep,
        onStateChange: (status) => {
          playPauseBtn.textContent = status.playing ? "⏸ Pause" : "▶ Play";
          prevBtn.disabled = !status.hasPrev;
          nextBtn.disabled = !status.hasNext;
          resetBtn.disabled = status.total === 0;
        },
      });

      function runConversion() {
        const res = buildInfixToPostfixSteps(inputEl.value);
        if (res.error) {
          AlgoPulse.showToast(res.error, "error");
          return;
        }
        player.setSteps(res.steps, true);
      }

      root.querySelector("#convertBtn").addEventListener("click", runConversion);
      inputEl.addEventListener("keydown", (e) => {
        if (e.key === "Enter") runConversion();
      });
      root.querySelectorAll(".preset-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          inputEl.value = btn.dataset.expr;
          runConversion();
        });
      });

      playPauseBtn.addEventListener("click", () => (player.playing ? player.pause() : player.play()));
      prevBtn.addEventListener("click", () => player.stepBackward());
      nextBtn.addEventListener("click", () => player.stepForward());
      resetBtn.addEventListener("click", () => player.reset());

      runConversion();

      return () => {
        player.stop();
      };
    },
  });
})();
