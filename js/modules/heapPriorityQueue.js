(function () {
  function compare(a, b, isMax) {
    return isMax ? a > b : a < b;
  }

  function heapCoords(n) {
    const width = 640;
    const levels = Math.max(1, Math.floor(Math.log2(Math.max(n, 1))) + 1);
    const height = Math.max(250, levels * 76 + 34);
    const pos = [];
    for (let i = 0; i < n; i++) {
      const level = Math.floor(Math.log2(i + 1));
      const levelStart = Math.pow(2, level) - 1;
      const indexInLevel = i - levelStart;
      const slotsInLevel = Math.pow(2, level);
      const x = ((indexInLevel + 0.5) / slotsInLevel) * width;
      const y = 42 + level * 74;
      pos.push({ x, y });
    }
    return { pos, width, height };
  }

  AlgoPulse.registerModule({
    id: "heap-pq",
    num: "09",
    category: "Trees & Heaps",
    title: "Priority Queue (Heap)",
    shortDesc: "Insert, Extract-Top, and Display a Binary Heap Priority Queue in both Tree and Array views.",
    render(root) {
      let isMaxHeap = true;
      let heap = [50, 38, 42, 19, 25, 30, 12];
      let swapPair = [];
      let logs = [];
      let busy = false;
      let destroyed = false;

      root.innerHTML = `
        <div class="module-header">
          <div>
            <h2>Priority Queue using Binary Heap</h2>
            <p class="module-desc">Complete binary tree stored in an array. Toggle <strong>Max-Heap</strong> or <strong>Min-Heap</strong> and watch animated <strong>Sift-Up</strong> (Insert) and <strong>Sift-Down</strong> (Extract Top) swaps.</p>
          </div>
          <div class="complexity-chips">
            <span class="chip">Insert <strong>O(log n)</strong></span>
            <span class="chip">Extract Top <strong>O(log n)</strong></span>
            <span class="chip">Peek <strong>O(1)</strong></span>
          </div>
        </div>

        <div class="controls-bar">
          <div class="control-group">
            <button id="maxHeapBtn" class="btn btn-tab active" type="button">Max-Heap</button>
            <button id="minHeapBtn" class="btn btn-tab" type="button">Min-Heap</button>
          </div>
          <div class="divider-v"></div>
          <div class="control-group">
            <input id="heapVal" class="field field-sm field-mono" type="number" value="45" placeholder="Num" />
            <button id="heapInsBtn" class="btn btn-primary" type="button">Insert</button>
            <button id="heapExtBtn" class="btn btn-rose" type="button">Extract Top</button>
            <button id="heapPeekBtn" class="btn btn-emerald" type="button">Peek Top</button>
            <button id="heapRandBtn" class="btn btn-ghost btn-sm" type="button">Random Heap</button>
            <button id="heapClearBtn" class="btn btn-ghost btn-sm" type="button">Clear</button>
          </div>
        </div>

        <div class="stage-grid">
          <div class="card">
            <div class="card-header">
              <h3 class="card-title">Heap Tree &amp; Array Representation</h3>
              <span id="heapStats" class="chip">Size: <strong>7</strong> &nbsp;|&nbsp; Top: <strong>50</strong></span>
            </div>
            <div id="heapBanner" class="step-banner">
              <span>Ready. Insert a priority value or extract the root element.</span>
              <span class="step-tag">MAX-HEAP</span>
            </div>
            <div class="visual-canvas" style="align-items:stretch;">
              <svg id="heapSvg" class="tree-svg"></svg>
              <div style="margin-top:8px;">
                <div style="font-size:0.74rem;color:var(--text-muted);text-transform:uppercase;text-align:center;">Backing Array (Parent = ⌊(i-1)/2⌋, Left = 2i+1, Right = 2i+2)</div>
                <div id="heapArray" class="heap-array-strip"></div>
              </div>
            </div>
          </div>

          <div class="card">
            <div class="card-header">
              <h3 class="card-title">Heap Operation Log</h3>
              <button id="clearHeapLogBtn" class="btn btn-ghost btn-sm" type="button">Clear</button>
            </div>
            <ul id="heapTrace" class="trace-list"></ul>
          </div>
        </div>
      `;

      const heapVal = root.querySelector("#heapVal");
      const heapSvg = root.querySelector("#heapSvg");
      const heapArray = root.querySelector("#heapArray");
      const heapStats = root.querySelector("#heapStats");
      const heapBanner = root.querySelector("#heapBanner");
      const heapTrace = root.querySelector("#heapTrace");
      const maxHeapBtn = root.querySelector("#maxHeapBtn");
      const minHeapBtn = root.querySelector("#minHeapBtn");

      function render(bannerText, tag = isMaxHeap ? "MAX-HEAP" : "MIN-HEAP") {
        if (destroyed) return;
        heapStats.innerHTML = `Size: <strong>${heap.length}</strong> &nbsp;|&nbsp; Top: <strong>${heap.length ? heap[0] : "NULL"}</strong>`;
        if (bannerText) {
          heapBanner.innerHTML = `<span>${bannerText}</span><span class="step-tag">${tag}</span>`;
        }

        const { pos, width, height } = heapCoords(heap.length);
        heapSvg.setAttribute("viewBox", `0 0 ${width} ${height}`);

        if (heap.length === 0) {
          heapSvg.innerHTML = `<text x="320" y="130" text-anchor="middle" fill="#64748b" font-family="monospace" font-size="15">Heap is empty</text>`;
        } else {
          let edges = "";
          for (let i = 1; i < heap.length; i++) {
            const p = Math.floor((i - 1) / 2);
            const active = swapPair.includes(i) && swapPair.includes(p);
            edges += `<line class="tree-edge ${active ? "active" : ""}" x1="${pos[p].x}" y1="${pos[p].y}" x2="${pos[i].x}" y2="${pos[i].y}" />`;
          }
          let nodes = "";
          for (let i = 0; i < heap.length; i++) {
            const isSwap = swapPair.includes(i);
            const cls = `tree-node-circle ${isSwap ? "swapping" : i === 0 ? "visited" : ""}`;
            nodes += `
              <g>
                <circle class="${cls}" cx="${pos[i].x}" cy="${pos[i].y}" r="21" />
                <text class="tree-node-text" x="${pos[i].x}" y="${pos[i].y}">${heap[i]}</text>
              </g>
            `;
          }
          heapSvg.innerHTML = edges + nodes;
        }

        heapArray.innerHTML = heap.length
          ? heap
              .map(
                (v, i) => `
              <div class="heap-arr-cell ${swapPair.includes(i) ? "swapping" : ""}">
                <small>[${i}]</small>
                <strong>${v}</strong>
              </div>`
              )
              .join("")
          : `<span style="color:var(--text-muted);font-family:var(--font-mono);font-size:0.84rem;">[ Empty Array ]</span>`;

        AlgoPulse.renderTrace(heapTrace, logs);
      }

      function heapifyAll() {
        for (let i = Math.floor(heap.length / 2) - 1; i >= 0; i--) {
          let idx = i;
          while (true) {
            let best = idx;
            const l = 2 * idx + 1;
            const r = 2 * idx + 2;
            if (l < heap.length && compare(heap[l], heap[best], isMaxHeap)) best = l;
            if (r < heap.length && compare(heap[r], heap[best], isMaxHeap)) best = r;
            if (best === idx) break;
            [heap[idx], heap[best]] = [heap[best], heap[idx]];
            idx = best;
          }
        }
      }

      async function insertHeap() {
        if (busy) return;
        const val = Number(heapVal.value);
        if (Number.isNaN(val)) {
          AlgoPulse.showToast("Enter a valid number.", "warn");
          return;
        }
        if (heap.length >= 15) {
          AlgoPulse.showToast("Keep heap size <= 15 for clean tree layout.", "warn");
          return;
        }
        busy = true;
        heap.push(val);
        let idx = heap.length - 1;
        swapPair = [idx];
        AlgoPulse.addTrace(logs, `Inserted ${val} at index [${idx}]. Starting Sift-Up...`, "info");
        render(`Appended <strong>${val}</strong> at index [${idx}]. Checking parent...`, "INSERT");
        await AlgoPulse.sleep(520);

        while (idx > 0) {
          if (destroyed) return;
          const p = Math.floor((idx - 1) / 2);
          swapPair = [idx, p];
          if (compare(heap[idx], heap[p], isMaxHeap)) {
            render(`Sift-Up: ${heap[idx]} beats parent ${heap[p]} -> swapping [${idx}] ↔ [${p}].`, "SWAP");
            await AlgoPulse.sleep(560);
            if (destroyed) return;
            [heap[idx], heap[p]] = [heap[p], heap[idx]];
            AlgoPulse.addTrace(logs, `Swapped child [${idx}] with parent [${p}].`, "warn");
            idx = p;
            render(`Swapped! Now at index [${idx}].`);
            await AlgoPulse.sleep(420);
          } else {
            render(`Heap property satisfied (${heap[p]} vs ${heap[idx]}).`, "DONE");
            await AlgoPulse.sleep(400);
            break;
          }
        }
        if (destroyed) return;
        swapPair = [];
        busy = false;
        heapVal.value = String(Math.floor(Math.random() * 90) + 10);
        render(`Inserted <strong>${val}</strong> into ${isMaxHeap ? "Max" : "Min"}-Heap.`, "COMPLETE");
      }

      async function extractTop() {
        if (busy) return;
        if (heap.length === 0) {
          AlgoPulse.showToast("Heap is empty!", "error");
          return;
        }
        busy = true;
        const topVal = heap[0];
        if (heap.length === 1) {
          heap.pop();
          AlgoPulse.addTrace(logs, `Extracted root ${topVal}. Heap is now empty.`, "warn");
          busy = false;
          render(`Extracted <strong>${topVal}</strong>. Heap is now empty.`, "EXTRACT");
          return;
        }
        const lastIdx = heap.length - 1;
        swapPair = [0, lastIdx];
        render(`Swapping root <strong>${topVal}</strong> with last element <strong>${heap[lastIdx]}</strong>...`, "EXTRACT");
        await AlgoPulse.sleep(560);
        if (destroyed) return;

        heap[0] = heap[lastIdx];
        heap.pop();
        AlgoPulse.addTrace(logs, `Extracted top ${topVal}; moved ${heap[0]} to root. Sifting down...`, "warn");
        let idx = 0;
        swapPair = [0];
        render(`Root is now <strong>${heap[0]}</strong>. Starting Sift-Down...`, "SIFT-DOWN");
        await AlgoPulse.sleep(480);

        while (true) {
          if (destroyed) return;
          let best = idx;
          const l = 2 * idx + 1;
          const r = 2 * idx + 2;
          if (l < heap.length && compare(heap[l], heap[best], isMaxHeap)) best = l;
          if (r < heap.length && compare(heap[r], heap[best], isMaxHeap)) best = r;
          if (best === idx) break;
          swapPair = [idx, best];
          render(`Sift-Down: swapping [${idx}] (${heap[idx]}) with [${best}] (${heap[best]}).`, "SWAP");
          await AlgoPulse.sleep(560);
          if (destroyed) return;
          [heap[idx], heap[best]] = [heap[best], heap[idx]];
          idx = best;
        }

        if (destroyed) return;
        swapPair = [];
        busy = false;
        AlgoPulse.addTrace(logs, `Sift-Down complete. New top = ${heap[0]}.`, "success");
        render(`Extracted <strong>${topVal}</strong>! New top is <strong>${heap[0]}</strong>.`, "COMPLETE");
      }

      root.querySelector("#heapInsBtn").addEventListener("click", insertHeap);
      root.querySelector("#heapExtBtn").addEventListener("click", extractTop);
      root.querySelector("#heapPeekBtn").addEventListener("click", () => {
        if (!heap.length) return AlgoPulse.showToast("Heap is empty.", "warn");
        AlgoPulse.addTrace(logs, `PEEK Top -> ${heap[0]}`, "info");
        render(`Top priority element is <strong>${heap[0]}</strong>.`, "PEEK");
      });
      root.querySelector("#heapRandBtn").addEventListener("click", () => {
        if (busy) return;
        heap = Array.from({ length: 7 }, () => Math.floor(Math.random() * 89) + 10);
        heapifyAll();
        AlgoPulse.addTrace(logs, `Built random ${isMaxHeap ? "Max" : "Min"}-Heap: [${heap.join(", ")}].`, "info");
        render("Generated and heapified new random array.");
      });
      root.querySelector("#heapClearBtn").addEventListener("click", () => {
        if (busy) return;
        heap = [];
        AlgoPulse.addTrace(logs, "Cleared heap.", "info");
        render("Heap cleared.");
      });
      root.querySelector("#clearHeapLogBtn").addEventListener("click", () => {
        logs = [];
        render();
      });

      maxHeapBtn.addEventListener("click", () => {
        if (busy || isMaxHeap) return;
        isMaxHeap = true;
        maxHeapBtn.classList.add("active");
        minHeapBtn.classList.remove("active");
        heapifyAll();
        AlgoPulse.addTrace(logs, "Switched to Max-Heap and re-heapified.", "info");
        render("Switched to <strong>Max-Heap</strong>.");
      });
      minHeapBtn.addEventListener("click", () => {
        if (busy || !isMaxHeap) return;
        isMaxHeap = false;
        minHeapBtn.classList.add("active");
        maxHeapBtn.classList.remove("active");
        heapifyAll();
        AlgoPulse.addTrace(logs, "Switched to Min-Heap and re-heapified.", "info");
        render("Switched to <strong>Min-Heap</strong>.");
      });

      AlgoPulse.addTrace(logs, "Initialized Max-Heap [50, 38, 42, 19, 25, 30, 12].", "info");
      render();

      return () => {
        destroyed = true;
      };
    },
  });
})();
