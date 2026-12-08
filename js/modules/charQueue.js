(function () {
  AlgoPulse.registerModule({
    id: "char-queue",
    num: "05",
    category: "Linear & Stack",
    title: "Queue of Characters",
    shortDesc: "Array-based character queue with fixed maximum size, Front/Rear pointers, and Display.",
    render(root) {
      let maxSize = 7;
      let circularMode = false;
      let arr = new Array(maxSize).fill(null);
      let front = -1;
      let rear = -1;
      let logs = [];
      let highlightIdx = -1;
      let busy = false;
      let destroyed = false;

      // Seed initial characters
      ["A", "L", "G", "O"].forEach((ch, idx) => {
        arr[idx] = ch;
        front = 0;
        rear = idx;
      });

      root.innerHTML = `
        <div class="module-header">
          <div>
            <h2>Queue of Characters (Array Implementation)</h2>
            <p class="module-desc">FIFO character queue backed by a fixed-size array <code>char Q[MAX]</code> with explicit <code>FRONT</code> and <code>REAR</code> index pointers.</p>
          </div>
          <div class="complexity-chips">
            <span class="chip">Enqueue <strong>O(1)</strong></span>
            <span class="chip">Dequeue <strong>O(1)</strong></span>
            <span class="chip">Display <strong>O(n)</strong></span>
          </div>
        </div>

        <div class="controls-bar">
          <div class="control-group">
            <input id="charInput" class="field field-sm field-mono" type="text" maxlength="1" placeholder="Char" />
            <button id="enqBtn" class="btn btn-primary" type="button">Enqueue</button>
            <button id="deqBtn" class="btn btn-rose" type="button">Dequeue</button>
            <button id="dispBtn" class="btn btn-emerald" type="button">Display</button>
          </div>
          <div class="divider-v"></div>
          <div class="control-group">
            <label style="font-size:0.82rem;color:var(--text-secondary);">MAX_SIZE:</label>
            <select id="maxSizeSel" class="field">
              <option value="5">5</option>
              <option value="7" selected>7</option>
              <option value="9">9</option>
            </select>
            <label style="display:inline-flex;align-items:center;gap:6px;font-size:0.82rem;color:var(--text-secondary);cursor:pointer;">
              <input id="circularToggle" type="checkbox" /> Circular Array
            </label>
            <button id="resetQBtn" class="btn btn-ghost btn-sm" type="button">Reset</button>
          </div>
        </div>

        <div class="stage-grid">
          <div class="card">
            <div class="card-header">
              <h3 class="card-title">Fixed Array Memory Layout</h3>
              <span id="qStats" class="chip">FRONT: <strong>0</strong> &nbsp;|&nbsp; REAR: <strong>3</strong></span>
            </div>
            <div id="qBanner" class="step-banner">
              <span>Queue initialized with <code>['A', 'L', 'G', 'O']</code>.</span>
              <span class="step-tag">FIFO</span>
            </div>
            <div class="visual-canvas">
              <div id="qArrayRow" class="queue-array-row"></div>
              <div id="qActiveString" style="margin-top:8px;font-family:var(--font-mono);font-size:0.9rem;color:var(--text-secondary);"></div>
            </div>
          </div>

          <div class="card">
            <div class="card-header">
              <h3 class="card-title">Queue Operation Log</h3>
              <button id="clearQLogBtn" class="btn btn-ghost btn-sm" type="button">Clear Log</button>
            </div>
            <ul id="qTrace" class="trace-list"></ul>
          </div>
        </div>
      `;

      const charInput = root.querySelector("#charInput");
      const maxSizeSel = root.querySelector("#maxSizeSel");
      const circularToggle = root.querySelector("#circularToggle");
      const qArrayRow = root.querySelector("#qArrayRow");
      const qStats = root.querySelector("#qStats");
      const qBanner = root.querySelector("#qBanner");
      const qActiveString = root.querySelector("#qActiveString");
      const qTrace = root.querySelector("#qTrace");

      function isEmpty() {
        return front === -1;
      }

      function isFull() {
        if (circularMode) {
          return front !== -1 && (rear + 1) % maxSize === front;
        }
        return rear === maxSize - 1;
      }

      function getActiveIndices() {
        const res = [];
        if (isEmpty()) return res;
        if (!circularMode) {
          for (let i = front; i <= rear; i++) res.push(i);
        } else {
          let i = front;
          while (true) {
            res.push(i);
            if (i === rear) break;
            i = (i + 1) % maxSize;
          }
        }
        return res;
      }

      function render(bannerText, tag = "QUEUE") {
        if (destroyed) return;
        const activeIndices = getActiveIndices();
        const statusText = isEmpty() ? "EMPTY" : isFull() ? "FULL" : "ACTIVE";
        qStats.innerHTML = `FRONT: <strong>${front}</strong> &nbsp;|&nbsp; REAR: <strong>${rear}</strong> &nbsp;|&nbsp; Status: <strong>${statusText}</strong>`;
        if (bannerText) {
          qBanner.innerHTML = `<span>${bannerText}</span><span class="step-tag">${tag}</span>`;
        }

        qArrayRow.innerHTML = arr
          .map((val, idx) => {
            const occupied = val !== null;
            const cls = [
              "queue-cell",
              occupied ? "occupied" : "",
              idx === highlightIdx ? "highlight" : "",
            ]
              .filter(Boolean)
              .join(" ");
            return `
              <div class="queue-slot">
                <div class="queue-pointers">
                  ${idx === front ? `<span class="ptr-tag ptr-front">FRONT</span>` : ""}
                  ${idx === rear ? `<span class="ptr-tag ptr-rear">REAR</span>` : ""}
                </div>
                <div class="${cls}">${occupied ? AlgoPulse.escapeHtml(val) : `<span style="color:var(--text-muted);font-size:0.8rem;">∅</span>`}</div>
                <span style="font-family:var(--font-mono);font-size:0.74rem;color:var(--text-muted);">[${idx}]</span>
              </div>
            `;
          })
          .join("");

        const activeChars = activeIndices.map((i) => arr[i]);
        qActiveString.innerHTML = activeChars.length
          ? `Active Queue (${activeChars.length}/${maxSize}): <strong style="color:var(--cyan)">${AlgoPulse.escapeHtml(activeChars.join(" → "))}</strong>`
          : `Active Queue (0/${maxSize}): <strong style="color:var(--amber)">EMPTY</strong>`;

        AlgoPulse.renderTrace(qTrace, logs);
      }

      function enqueueChar() {
        if (busy) return;
        const ch = charInput.value.trim();
        if (!ch) {
          AlgoPulse.showToast("Enter a single character to enqueue.", "warn");
          return;
        }
        const c = ch[0];
        if (isFull()) {
          const reason = circularMode
            ? `(REAR + 1) % ${maxSize} == FRONT`
            : `REAR == MAX_SIZE - 1 (${maxSize - 1})`;
          AlgoPulse.addTrace(logs, `Queue Overflow! Cannot enqueue '${c}' (${reason}).`, "error");
          AlgoPulse.showToast("Queue Overflow! Array is full.", "error");
          render(`<strong>Queue Overflow:</strong> Cannot insert '${AlgoPulse.escapeHtml(c)}' (${reason}).`, "OVERFLOW");
          return;
        }
        if (isEmpty()) {
          front = 0;
          rear = 0;
        } else {
          rear = circularMode ? (rear + 1) % maxSize : rear + 1;
        }
        arr[rear] = c;
        charInput.value = "";
        highlightIdx = rear;
        AlgoPulse.addTrace(logs, `ENQUEUE '${c}' at index [${rear}] (FRONT=${front}, REAR=${rear}).`, "success");
        render(`Enqueued character <strong>'${AlgoPulse.escapeHtml(c)}'</strong> at index <strong>[${rear}]</strong>.`, "ENQUEUE");
        setTimeout(() => {
          highlightIdx = -1;
          render();
        }, AlgoPulse.getDelay(500));
      }

      async function dequeueChar() {
        if (busy) return;
        if (isEmpty()) {
          AlgoPulse.addTrace(logs, "Queue Underflow! Queue is empty.", "error");
          AlgoPulse.showToast("Queue Underflow! Queue is empty.", "error");
          render("<strong>Queue Underflow:</strong> FRONT == -1, nothing to dequeue.", "UNDERFLOW");
          return;
        }
        busy = true;
        highlightIdx = front;
        const removed = arr[front];
        render(`Dequeuing <strong>'${AlgoPulse.escapeHtml(removed)}'</strong> from FRONT [${front}]...`, "DEQUEUE");
        await AlgoPulse.sleep(450);
        if (destroyed) return;
        arr[front] = null;
        if (front === rear) {
          front = -1;
          rear = -1;
        } else {
          front = circularMode ? (front + 1) % maxSize : front + 1;
        }
        highlightIdx = -1;
        busy = false;
        AlgoPulse.addTrace(logs, `DEQUEUE -> removed '${removed}'. FRONT=${front}, REAR=${rear}.`, "warn");
        render(`Dequeued <strong>'${AlgoPulse.escapeHtml(removed)}'</strong>. FRONT=${front}, REAR=${rear}.`, "DEQUEUED");
      }

      async function displayQueue() {
        if (busy) return;
        const indices = getActiveIndices();
        if (indices.length === 0) {
          AlgoPulse.addTrace(logs, "DISPLAY -> Queue is empty.", "warn");
          render("Display: Queue is empty.", "DISPLAY");
          return;
        }
        busy = true;
        const chars = [];
        for (const idx of indices) {
          if (destroyed) return;
          highlightIdx = idx;
          chars.push(`${arr[idx]}(@${idx})`);
          render(`Displaying Front → Rear: index <strong>[${idx}]</strong> = <strong>'${AlgoPulse.escapeHtml(arr[idx])}'</strong>`, "DISPLAY");
          await AlgoPulse.sleep(480);
        }
        if (destroyed) return;
        highlightIdx = -1;
        busy = false;
        AlgoPulse.addTrace(logs, `DISPLAY (Front -> Rear): ${chars.join(" -> ")}`, "success");
        render(`Display complete: <code>${AlgoPulse.escapeHtml(chars.join(" -> "))}</code>`, "DONE");
      }

      function resetQueue(newSize = maxSize) {
        if (busy) return;
        maxSize = newSize;
        arr = new Array(maxSize).fill(null);
        front = -1;
        rear = -1;
        highlightIdx = -1;
        AlgoPulse.addTrace(logs, `Reset queue (MAX_SIZE=${maxSize}, ${circularMode ? "Circular" : "Linear"}).`, "info");
        render(`Queue reset (MAX_SIZE = ${maxSize}).`, "RESET");
      }

      root.querySelector("#enqBtn").addEventListener("click", enqueueChar);
      charInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") enqueueChar();
      });
      root.querySelector("#deqBtn").addEventListener("click", dequeueChar);
      root.querySelector("#dispBtn").addEventListener("click", displayQueue);
      root.querySelector("#resetQBtn").addEventListener("click", () => resetQueue(maxSize));
      root.querySelector("#clearQLogBtn").addEventListener("click", () => {
        logs = [];
        render();
      });
      maxSizeSel.addEventListener("change", () => resetQueue(Number(maxSizeSel.value)));
      circularToggle.addEventListener("change", () => {
        circularMode = circularToggle.checked;
        resetQueue(maxSize);
      });

      AlgoPulse.addTrace(logs, "Initialized Char Queue ['A','L','G','O'] with MAX_SIZE=7.", "info");
      render();

      return () => {
        destroyed = true;
      };
    },
  });
})();
