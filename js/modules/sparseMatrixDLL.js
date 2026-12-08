(function () {
  function createSampleMatrix(rows = 4, cols = 5) {
    const m = Array.from({ length: rows }, () => Array(cols).fill(0));
    m[0][2] = 9;
    m[1][0] = 4;
    m[1][4] = 7;
    m[2][2] = 5;
    m[3][1] = 8;
    return m;
  }

  AlgoPulse.registerModule({
    id: "sparse-matrix-dll",
    num: "07",
    category: "Linked Lists",
    title: "Sparse Matrix (DLL)",
    shortDesc: "Represent a sparse matrix using a Doubly Linked List of non-zero nodes with forward/backward traversal.",
    render(root) {
      let rows = 4;
      let cols = 5;
      let matrix = createSampleMatrix(rows, cols);
      let dllNodes = [];
      let activeCell = null;
      let activeDllIdx = -1;
      let logs = [];
      let busy = false;
      let destroyed = false;

      function extractDllFromMatrix() {
        const list = [];
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            if (matrix[r][c] !== 0) {
              list.push({ r, c, val: matrix[r][c] });
            }
          }
        }
        return list;
      }

      dllNodes = extractDllFromMatrix();

      root.innerHTML = `
        <div class="module-header">
          <div>
            <h2>Sparse Matrix via Doubly Linked List</h2>
            <p class="module-desc">Store only non-zero entries in Doubly Linked List nodes <code>[prev | (row, col, val) | next]</code>. Click any matrix cell to edit its value, or animate build &amp; bidirectional traversal.</p>
          </div>
          <div class="complexity-chips">
            <span class="chip">Space <strong>O(k) non-zero</strong></span>
            <span class="chip">Traversal <strong>Head ↔ Tail</strong></span>
          </div>
        </div>

        <div class="controls-bar">
          <div class="control-group">
            <button id="buildDllBtn" class="btn btn-primary" type="button">Animate Matrix → DLL</button>
            <button id="fwdBtn" class="btn btn-emerald" type="button">Traverse Forward →</button>
            <button id="bwdBtn" class="btn btn-violet" type="button">← Traverse Backward</button>
          </div>
          <div class="divider-v"></div>
          <div class="control-group">
            <input id="inR" class="field field-sm field-mono" type="number" min="0" max="3" value="0" title="Row" placeholder="Row" />
            <input id="inC" class="field field-sm field-mono" type="number" min="0" max="4" value="1" title="Col" placeholder="Col" />
            <input id="inV" class="field field-sm field-mono" type="number" value="6" title="Value (0 deletes)" placeholder="Val" />
            <button id="setCellBtn" class="btn btn-amber btn-sm" type="button">Set (r,c,v)</button>
            <button id="randSparseBtn" class="btn btn-ghost btn-sm" type="button">Random Sparse</button>
          </div>
        </div>

        <div class="stage-grid">
          <div class="card">
            <div class="card-header">
              <h3 class="card-title">Matrix &amp; Doubly Linked List Representation</h3>
              <span id="sparseStats" class="chip">Non-Zero: <strong>5 / 20</strong></span>
            </div>
            <div id="sparseBanner" class="step-banner">
              <span>Click any matrix cell to toggle/edit, or run an animated traversal.</span>
              <span class="step-tag">DLL</span>
            </div>
            <div class="visual-canvas" style="align-items:stretch;justify-content:flex-start;gap:18px;">
              <div style="display:flex;justify-content:center;">
                <div id="matrixGrid" class="matrix-grid"></div>
              </div>
              <div>
                <div style="font-size:0.75rem;color:var(--text-muted);text-transform:uppercase;margin-bottom:4px;">Doubly Linked List Chain</div>
                <div id="dllContainer"></div>
              </div>
            </div>
          </div>

          <div class="card">
            <div class="card-header">
              <h3 class="card-title">DLL Execution Log</h3>
              <button id="clearSparseLogBtn" class="btn btn-ghost btn-sm" type="button">Clear</button>
            </div>
            <ul id="sparseTrace" class="trace-list"></ul>
          </div>
        </div>
      `;

      const matrixGrid = root.querySelector("#matrixGrid");
      const dllContainer = root.querySelector("#dllContainer");
      const sparseStats = root.querySelector("#sparseStats");
      const sparseBanner = root.querySelector("#sparseBanner");
      const sparseTrace = root.querySelector("#sparseTrace");
      const inR = root.querySelector("#inR");
      const inC = root.querySelector("#inC");
      const inV = root.querySelector("#inV");

      function render(bannerText, tag = "SPARSE DLL") {
        if (destroyed) return;
        const totalCells = rows * cols;
        const nonZero = dllNodes.length;
        const sparsity = (((totalCells - nonZero) / totalCells) * 100).toFixed(0);
        sparseStats.innerHTML = `Non-Zero Nodes: <strong>${nonZero} / ${totalCells}</strong> &nbsp;|&nbsp; Sparsity: <strong>${sparsity}%</strong>`;
        if (bannerText) {
          sparseBanner.innerHTML = `<span>${bannerText}</span><span class="step-tag">${tag}</span>`;
        }

        matrixGrid.style.gridTemplateColumns = `repeat(${cols}, 54px)`;
        matrixGrid.innerHTML = matrix
          .map((rowArr, r) =>
            rowArr
              .map((val, c) => {
                const isAct = activeCell && activeCell.r === r && activeCell.c === c;
                const cls = ["matrix-cell", val !== 0 ? "nonzero" : "", isAct ? "active" : ""].filter(Boolean).join(" ");
                return `<button class="${cls}" data-r="${r}" data-c="${c}" title="Cell (${r},${c}) — click to edit" type="button">${val}</button>`;
              })
              .join("")
          )
          .join("");

        matrixGrid.querySelectorAll(".matrix-cell").forEach((cellBtn) => {
          cellBtn.addEventListener("click", () => {
            if (busy) return;
            const r = Number(cellBtn.dataset.r);
            const c = Number(cellBtn.dataset.c);
            const current = matrix[r][c];
            const nextVal = current === 0 ? Math.floor(Math.random() * 9) + 1 : 0;
            matrix[r][c] = nextVal;
            dllNodes = extractDllFromMatrix();
            AlgoPulse.addTrace(
              logs,
              nextVal === 0 ? `Deleted node (${r},${c}) from Sparse DLL (set to 0).` : `Inserted/Updated node (${r},${c},${nextVal}) in Sparse DLL.`,
              nextVal === 0 ? "warn" : "success"
            );
            render(`Cell (${r},${c}) set to <strong>${nextVal}</strong> — DLL synchronized.`);
          });
        });

        if (!dllNodes.length) {
          dllContainer.innerHTML = `<div class="ll-chain"><span class="ll-null">HEAD = TAIL = NULL (All zeros)</span></div>`;
        } else {
          dllContainer.innerHTML = `
            <div class="ll-chain">
              <span class="ll-null">NULL</span>
              <span class="ll-arrow">←</span>
              ${dllNodes
                .map((n, idx) => {
                  const isActive = idx === activeDllIdx;
                  return `
                    <div class="ll-node ${isActive ? "active" : ""}">
                      <div class="ll-part ll-ptr"><small>prev</small><span>${idx === 0 ? "NULL" : "←•"}</span></div>
                      <div class="ll-part"><small>r,c</small><strong>(${n.r},${n.c})</strong></div>
                      <div class="ll-part"><small>val</small><strong style="color:var(--cyan)">${n.val}</strong></div>
                      <div class="ll-part ll-ptr"><small>next</small><span>${idx === dllNodes.length - 1 ? "NULL" : "•→"}</span></div>
                    </div>
                    ${idx < dllNodes.length - 1 ? `<span class="ll-arrow">⇄</span>` : `<span class="ll-arrow">→</span><span class="ll-null">NULL</span>`}
                  `;
                })
                .join("")}
            </div>
          `;
        }
        AlgoPulse.renderTrace(sparseTrace, logs);
      }

      async function animateBuild() {
        if (busy) return;
        busy = true;
        dllNodes = [];
        render("Scanning 4×5 matrix in row-major order to construct Doubly Linked List...", "SCAN");
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            if (destroyed) return;
            activeCell = { r, c };
            const val = matrix[r][c];
            if (val !== 0) {
              dllNodes.push({ r, c, val });
              activeDllIdx = dllNodes.length - 1;
              AlgoPulse.addTrace(logs, `Found non-zero (${r},${c})=${val} -> appended DLL node #${dllNodes.length}.`, "success");
              render(`Non-zero at <strong>(${r},${c}) = ${val}</strong> -> linked new DLL node.`, "APPEND");
              await AlgoPulse.sleep(460);
            } else {
              activeDllIdx = -1;
              render(`Checking (${r},${c}) = 0 -> skipped.`, "SKIP");
              await AlgoPulse.sleep(160);
            }
          }
        }
        if (destroyed) return;
        activeCell = null;
        activeDllIdx = -1;
        busy = false;
        render(`Sparse DLL construction complete (${dllNodes.length} nodes).`, "DONE");
      }

      async function traverseDll(forward = true) {
        if (busy) return;
        if (!dllNodes.length) {
          AlgoPulse.showToast("DLL is empty (matrix is all zeros).", "warn");
          return;
        }
        busy = true;
        const order = forward ? dllNodes.map((_, i) => i) : dllNodes.map((_, i) => dllNodes.length - 1 - i);
        const path = [];
        for (const idx of order) {
          if (destroyed) return;
          activeDllIdx = idx;
          const n = dllNodes[idx];
          activeCell = { r: n.r, c: n.c };
          path.push(`(${n.r},${n.c}:${n.val})`);
          render(`${forward ? "Forward (HEAD → TAIL)" : "Backward (TAIL → HEAD)"}: visiting node <strong>(${n.r},${n.c}) = ${n.val}</strong>`, forward ? "NEXT" : "PREV");
          await AlgoPulse.sleep(520);
        }
        if (destroyed) return;
        activeCell = null;
        activeDllIdx = -1;
        busy = false;
        AlgoPulse.addTrace(logs, `${forward ? "Forward" : "Backward"} DLL Traversal: ${path.join(" <-> ")}`, "info");
        render(`Traversal complete: <code>${AlgoPulse.escapeHtml(path.join(" ⇄ "))}</code>`, "DONE");
      }

      root.querySelector("#buildDllBtn").addEventListener("click", animateBuild);
      root.querySelector("#fwdBtn").addEventListener("click", () => traverseDll(true));
      root.querySelector("#bwdBtn").addEventListener("click", () => traverseDll(false));
      root.querySelector("#setCellBtn").addEventListener("click", () => {
        if (busy) return;
        const r = Number(inR.value);
        const c = Number(inC.value);
        const v = Number(inV.value);
        if (r < 0 || r >= rows || c < 0 || c >= cols || Number.isNaN(v)) {
          AlgoPulse.showToast(`Row must be 0..${rows - 1}, Col 0..${cols - 1}.`, "error");
          return;
        }
        matrix[r][c] = v;
        dllNodes = extractDllFromMatrix();
        AlgoPulse.addTrace(logs, `Updated (${r},${c}) = ${v}.`, "info");
        render(`Updated (${r},${c}) to <strong>${v}</strong>.`);
      });
      root.querySelector("#randSparseBtn").addEventListener("click", () => {
        if (busy) return;
        matrix = Array.from({ length: rows }, () =>
          Array.from({ length: cols }, () => (Math.random() < 0.25 ? Math.floor(Math.random() * 19) + 1 : 0))
        );
        dllNodes = extractDllFromMatrix();
        AlgoPulse.addTrace(logs, `Generated random 4×5 sparse matrix (${dllNodes.length} non-zero nodes).`, "info");
        render("Generated new random sparse matrix.");
      });
      root.querySelector("#clearSparseLogBtn").addEventListener("click", () => {
        logs = [];
        render();
      });

      AlgoPulse.addTrace(logs, "Initialized 4×5 sparse matrix with 5 non-zero DLL nodes.", "info");
      render();

      return () => {
        destroyed = true;
      };
    },
  });
})();
