(function () {
  AlgoPulse.registerModule({
    id: "stack",
    num: "01",
    category: "Linear & Stack",
    title: "Stack Data Structure",
    shortDesc: "Perform animated Push, Pop, Peek, and Display operations on a LIFO stack.",
    render(root) {
      let stack = [14, 29, 42];
      let maxCap = 7;
      let logs = [];
      let busy = false;
      let inspectedIndex = -1;
      let poppingTop = false;
      let destroyed = false;

      root.innerHTML = `
        <div class="module-header">
          <div>
            <h2>Stack Data Structure (LIFO)</h2>
            <p class="module-desc">Last-In, First-Out container. Watch elements drop into the stack bucket, inspect <code>TOP</code>, and animate Display traversal from top to bottom.</p>
          </div>
          <div class="complexity-chips">
            <span class="chip">Push <strong>O(1)</strong></span>
            <span class="chip">Pop <strong>O(1)</strong></span>
            <span class="chip">Display <strong>O(n)</strong></span>
          </div>
        </div>

        <div class="controls-bar">
          <div class="control-group">
            <input id="stackVal" class="field field-md field-mono" type="text" maxlength="10" placeholder="Value (e.g. 55)" />
            <button id="pushBtn" class="btn btn-primary" type="button">Push</button>
            <button id="popBtn" class="btn btn-rose" type="button">Pop</button>
            <button id="peekBtn" class="btn btn-violet" type="button">Peek</button>
            <button id="displayBtn" class="btn btn-emerald" type="button">Display</button>
          </div>
          <div class="divider-v"></div>
          <div class="control-group">
            <label for="stackCap" style="font-size:0.82rem;color:var(--text-secondary)">Max Size:</label>
            <select id="stackCap" class="field">
              <option value="5">5</option>
              <option value="7" selected>7</option>
              <option value="9">9</option>
            </select>
            <button id="randBtn" class="btn btn-ghost btn-sm" type="button">Push Random</button>
            <button id="clearBtn" class="btn btn-ghost btn-sm" type="button">Clear</button>
          </div>
        </div>

        <div class="stage-grid">
          <div class="card">
            <div class="card-header">
              <h3 class="card-title">Stack Bucket Visualization</h3>
              <span id="stackStats" class="chip">Size: <strong>3 / 7</strong> &nbsp;|&nbsp; TOP: <strong>2</strong></span>
            </div>
            <div id="stackBanner" class="step-banner">
              <span>Ready. Enter a value and click <strong>Push</strong>, or test <strong>Pop</strong> / <strong>Display</strong>.</span>
              <span class="step-tag">LIFO</span>
            </div>
            <div class="visual-canvas">
              <div class="stack-stage">
                <div id="stackBucket" class="stack-bucket"></div>
                <div style="min-width:165px;">
                  <div class="card" style="padding:14px;border-radius:14px;">
                    <div style="font-size:0.75rem;color:var(--text-muted);text-transform:uppercase;">Live Pointers</div>
                    <div id="stackPointerBox" style="margin-top:8px;font-family:var(--font-mono);font-size:0.88rem;"></div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div class="card">
            <div class="card-header">
              <h3 class="card-title">Operation Log</h3>
              <button id="clearLogBtn" class="btn btn-ghost btn-sm" type="button">Clear Log</button>
            </div>
            <ul id="stackTrace" class="trace-list"></ul>
          </div>
        </div>
      `;

      const valInput = root.querySelector("#stackVal");
      const bucketEl = root.querySelector("#stackBucket");
      const statsEl = root.querySelector("#stackStats");
      const ptrBox = root.querySelector("#stackPointerBox");
      const bannerEl = root.querySelector("#stackBanner");
      const traceEl = root.querySelector("#stackTrace");
      const capSelect = root.querySelector("#stackCap");

      function updateView(bannerText, tag = "IDLE") {
        if (destroyed) return;
        const topIdx = stack.length - 1;
        statsEl.innerHTML = `Size: <strong>${stack.length} / ${maxCap}</strong> &nbsp;|&nbsp; TOP: <strong>${topIdx}</strong>`;
        ptrBox.innerHTML = `
          <div>TOP index: <strong style="color:var(--emerald)">${topIdx}</strong></div>
          <div>TOP value: <strong style="color:var(--cyan)">${topIdx >= 0 ? AlgoPulse.escapeHtml(stack[topIdx]) : "NULL"}</strong></div>
          <div>Status: <strong style="color:${stack.length >= maxCap ? "var(--rose)" : stack.length === 0 ? "var(--amber)" : "var(--emerald)"}">${
            stack.length >= maxCap ? "FULL" : stack.length === 0 ? "EMPTY" : "ACTIVE"
          }</strong></div>
        `;
        if (bannerText) {
          bannerEl.innerHTML = `<span>${bannerText}</span><span class="step-tag">${tag}</span>`;
        }
        if (stack.length === 0) {
          bucketEl.innerHTML = `<div style="margin:auto;color:var(--text-muted);font-family:var(--font-mono);font-size:0.85rem;">[ Stack Empty ]</div>`;
        } else {
          bucketEl.innerHTML = stack
            .map((item, idx) => {
              const isTop = idx === topIdx;
              const cls = [
                "stack-item",
                isTop ? "is-top" : "",
                isTop && poppingTop ? "is-popping" : "",
                idx === inspectedIndex ? "is-inspected" : "",
              ]
                .filter(Boolean)
                .join(" ");
              return `
                <div class="${cls}">
                  <span>[${idx}] ${AlgoPulse.escapeHtml(item)}</span>
                  ${isTop ? `<span class="top-badge">TOP</span>` : `<span style="font-size:0.7rem;color:var(--text-muted)">item</span>`}
                </div>
              `;
            })
            .join("");
        }
        AlgoPulse.renderTrace(traceEl, logs);
      }

      async function pushValue(raw) {
        if (busy) return;
        const val = raw.trim();
        if (!val) {
          AlgoPulse.showToast("Enter a value to push.", "warn");
          return;
        }
        if (stack.length >= maxCap) {
          AlgoPulse.addTrace(logs, `Stack Overflow! Cannot push "${val}" (capacity ${maxCap}).`, "error");
          AlgoPulse.showToast("Stack Overflow! Maximum capacity reached.", "error");
          updateView(`<strong>Stack Overflow:</strong> Stack is already at max capacity (${maxCap}).`, "OVERFLOW");
          return;
        }
        stack.push(val);
        valInput.value = "";
        AlgoPulse.addTrace(logs, `PUSH "${val}" -> placed at index ${stack.length - 1} (TOP = ${stack.length - 1}).`, "success");
        updateView(`Pushed <strong>${AlgoPulse.escapeHtml(val)}</strong> onto TOP of stack.`, "PUSH");
      }

      async function popValue() {
        if (busy) return;
        if (stack.length === 0) {
          AlgoPulse.addTrace(logs, "Stack Underflow! Cannot pop from an empty stack.", "error");
          AlgoPulse.showToast("Stack Underflow! Stack is empty.", "error");
          updateView("<strong>Stack Underflow:</strong> No elements left to pop.", "UNDERFLOW");
          return;
        }
        busy = true;
        const popped = stack[stack.length - 1];
        poppingTop = true;
        updateView(`Popping <strong>${AlgoPulse.escapeHtml(popped)}</strong> from index ${stack.length - 1}...`, "POP");
        await AlgoPulse.sleep(330);
        if (destroyed) return;
        poppingTop = false;
        stack.pop();
        busy = false;
        AlgoPulse.addTrace(logs, `POP -> removed "${popped}". New TOP = ${stack.length - 1}.`, "warn");
        updateView(`Popped <strong>${AlgoPulse.escapeHtml(popped)}</strong>. New TOP is ${stack.length - 1}.`, "POPPED");
      }

      async function peekValue() {
        if (busy) return;
        if (stack.length === 0) {
          AlgoPulse.addTrace(logs, "PEEK -> Stack is empty.", "warn");
          AlgoPulse.showToast("Stack is empty.", "warn");
          return;
        }
        busy = true;
        inspectedIndex = stack.length - 1;
        const val = stack[inspectedIndex];
        AlgoPulse.addTrace(logs, `PEEK -> TOP element at [${inspectedIndex}] is "${val}".`, "info");
        updateView(`Peek: TOP element is <strong>${AlgoPulse.escapeHtml(val)}</strong> at index ${inspectedIndex}.`, "PEEK");
        await AlgoPulse.sleep(750);
        if (destroyed) return;
        inspectedIndex = -1;
        busy = false;
        updateView();
      }

      async function displayStack() {
        if (busy) return;
        if (stack.length === 0) {
          AlgoPulse.addTrace(logs, "DISPLAY -> [ Empty Stack ]", "warn");
          updateView("Display: Stack is currently empty.", "DISPLAY");
          return;
        }
        busy = true;
        const seq = [];
        for (let i = stack.length - 1; i >= 0; i--) {
          if (destroyed) return;
          inspectedIndex = i;
          seq.push(`[${i}:${stack[i]}]`);
          updateView(`Displaying TOP → Bottom: visiting index <strong>${i}</strong> (value = <strong>${AlgoPulse.escapeHtml(stack[i])}</strong>)`, "DISPLAY");
          await AlgoPulse.sleep(520);
        }
        if (destroyed) return;
        inspectedIndex = -1;
        busy = false;
        AlgoPulse.addTrace(logs, `DISPLAY (TOP -> Bottom): ${seq.join(" -> ")}`, "success");
        updateView(`Display complete: <code>${AlgoPulse.escapeHtml(seq.join(" -> "))}</code>`, "DONE");
      }

      root.querySelector("#pushBtn").addEventListener("click", () => pushValue(valInput.value));
      valInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") pushValue(valInput.value);
      });
      root.querySelector("#popBtn").addEventListener("click", popValue);
      root.querySelector("#peekBtn").addEventListener("click", peekValue);
      root.querySelector("#displayBtn").addEventListener("click", displayStack);
      root.querySelector("#randBtn").addEventListener("click", () => {
        const num = Math.floor(Math.random() * 90) + 10;
        pushValue(String(num));
      });
      root.querySelector("#clearBtn").addEventListener("click", () => {
        if (busy) return;
        stack = [];
        AlgoPulse.addTrace(logs, "Cleared stack.", "info");
        updateView("Stack cleared.", "CLEAR");
      });
      root.querySelector("#clearLogBtn").addEventListener("click", () => {
        logs = [];
        updateView();
      });
      capSelect.addEventListener("change", () => {
        if (busy) return;
        const nextCap = Number(capSelect.value);
        if (stack.length > nextCap) {
          stack = stack.slice(0, nextCap);
          AlgoPulse.addTrace(logs, `Capacity reduced to ${nextCap}; trimmed top elements.`, "warn");
        }
        maxCap = nextCap;
        updateView(`Max stack capacity set to <strong>${maxCap}</strong>.`, "CONFIG");
      });

      AlgoPulse.addTrace(logs, "Initialized Stack with [14, 29, 42] (TOP = 42).", "info");
      updateView();

      return () => {
        destroyed = true;
      };
    },
  });
})();
