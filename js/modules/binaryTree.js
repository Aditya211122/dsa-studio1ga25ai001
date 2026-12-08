(function () {
  let nextNodeId = 1;
  function makeNode(val, left = null, right = null) {
    return { id: nextNodeId++, val: String(val), left, right };
  }

  function createSampleTree() {
    nextNodeId = 1;
    const n4 = makeNode("4");
    const n5 = makeNode("5");
    const n6 = makeNode("6");
    const n7 = makeNode("7");
    const n2 = makeNode("2", n4, n5);
    const n3 = makeNode("3", n6, n7);
    return makeNode("1", n2, n3);
  }

  function findNode(node, id) {
    if (!node) return null;
    if (node.id === id) return node;
    return findNode(node.left, id) || findNode(node.right, id);
  }

  function deleteSubtree(node, id) {
    if (!node) return null;
    if (node.id === id) return null;
    node.left = deleteSubtree(node.left, id);
    node.right = deleteSubtree(node.right, id);
    return node;
  }

  function insertLevelOrder(rootNode, val) {
    const newNode = makeNode(val);
    if (!rootNode) return { root: newNode, inserted: newNode };
    const q = [rootNode];
    while (q.length) {
      const cur = q.shift();
      if (!cur.left) {
        cur.left = newNode;
        return { root: rootNode, inserted: newNode };
      }
      q.push(cur.left);
      if (!cur.right) {
        cur.right = newNode;
        return { root: rootNode, inserted: newNode };
      }
      q.push(cur.right);
    }
    return { root: rootNode, inserted: newNode };
  }

  function computeLayout(rootNode) {
    const nodes = [];
    const edges = [];
    if (!rootNode) return { nodes, edges, width: 640, height: 320 };

    // Assign x via inorder index, y via depth
    let xCounter = 0;
    let maxDepth = 0;
    const coords = new Map();

    function assign(node, depth) {
      if (!node) return;
      maxDepth = Math.max(maxDepth, depth);
      assign(node.left, depth + 1);
      coords.set(node.id, { xIdx: xCounter++, depth, node });
      assign(node.right, depth + 1);
    }
    assign(rootNode, 0);

    const width = Math.max(640, (xCounter + 1) * 64);
    const height = Math.max(300, (maxDepth + 1) * 76 + 50);
    const xStep = width / (xCounter + 1);

    for (const [id, info] of coords.entries()) {
      nodes.push({
        id,
        val: info.node.val,
        x: (info.xIdx + 1) * xStep,
        y: 44 + info.depth * 74,
      });
    }

    function collectEdges(node) {
      if (!node) return;
      const p = coords.get(node.id);
      const px = (p.xIdx + 1) * xStep;
      const py = 44 + p.depth * 74;
      if (node.left) {
        const l = coords.get(node.left.id);
        edges.push({ from: node.id, to: node.left.id, x1: px, y1: py, x2: (l.xIdx + 1) * xStep, y2: 44 + l.depth * 74 });
        collectEdges(node.left);
      }
      if (node.right) {
        const r = coords.get(node.right.id);
        edges.push({ from: node.id, to: node.right.id, x1: px, y1: py, x2: (r.xIdx + 1) * xStep, y2: 44 + r.depth * 74 });
        collectEdges(node.right);
      }
    }
    collectEdges(rootNode);

    return { nodes, edges, width, height };
  }

  function buildTraversalSteps(rootNode, orderType) {
    if (!rootNode) return { error: "Tree is empty. Add nodes first." };
    const steps = [];
    const visited = [];
    const output = [];

    const snap = (currentId, message, logType = "info") => {
      steps.push({
        currentId,
        visited: [...visited],
        output: [...output],
        message,
        logType,
      });
    };

    snap(null, `Starting ${orderType.toUpperCase()} traversal.`, "info");

    function visitNode(node) {
      visited.push(node.id);
      output.push(node.val);
      snap(node.id, `Visit & Output '${node.val}'.`, "success");
    }

    function walk(node) {
      if (!node) return;
      if (orderType === "preorder") {
        visitNode(node);
        if (node.left) {
          snap(node.id, `From '${node.val}', go Left -> '${node.left.val}'.`, "info");
          walk(node.left);
        }
        if (node.right) {
          snap(node.id, `From '${node.val}', go Right -> '${node.right.val}'.`, "info");
          walk(node.right);
        }
      } else if (orderType === "inorder") {
        if (node.left) {
          snap(node.id, `At '${node.val}': traverse Left subtree ('${node.left.val}') first.`, "info");
          walk(node.left);
        }
        visitNode(node);
        if (node.right) {
          snap(node.id, `At '${node.val}': traverse Right subtree ('${node.right.val}').`, "info");
          walk(node.right);
        }
      } else {
        if (node.left) {
          snap(node.id, `At '${node.val}': traverse Left subtree ('${node.left.val}') first.`, "info");
          walk(node.left);
        }
        if (node.right) {
          snap(node.id, `At '${node.val}': traverse Right subtree ('${node.right.val}') next.`, "info");
          walk(node.right);
        }
        visitNode(node);
      }
    }

    walk(rootNode);
    snap(null, `${orderType.toUpperCase()} Traversal Complete: ${output.join(" -> ")}`, "success");
    return { steps };
  }

  AlgoPulse.registerModule({
    id: "binary-tree",
    num: "08",
    category: "Trees & Heaps",
    title: "Binary Tree & Traversals",
    shortDesc: "Build a custom Binary Tree interactively and animate Inorder, Preorder, and Postorder traversals.",
    render(root) {
      let treeRoot = createSampleTree();
      let selectedId = treeRoot.id;
      let currentActiveId = null;
      let visitedIds = [];
      let traversalOutput = [];
      let player = null;

      root.innerHTML = `
        <div class="module-header">
          <div>
            <h2>Binary Tree Builder &amp; Traversals</h2>
            <p class="module-desc">Click any node in the SVG tree to select it, insert Left/Right children or auto-insert level-order, then animate <strong>Inorder</strong>, <strong>Preorder</strong>, and <strong>Postorder</strong> traversals.</p>
          </div>
          <div class="complexity-chips">
            <span class="chip">Traversal <strong>O(n)</strong></span>
            <span class="chip">Space <strong>O(h)</strong></span>
          </div>
        </div>

        <div class="controls-bar">
          <div class="control-group">
            <input id="nodeValIn" class="field field-sm field-mono" type="text" maxlength="4" value="8" placeholder="Val" />
            <button id="addAutoBtn" class="btn btn-primary btn-sm" type="button">+ Auto Insert</button>
            <button id="addLeftBtn" class="btn btn-ghost btn-sm" type="button">+ Left Child</button>
            <button id="addRightBtn" class="btn btn-ghost btn-sm" type="button">+ Right Child</button>
            <button id="delSubBtn" class="btn btn-rose btn-sm" type="button">Delete Selected</button>
            <button id="sampleTreeBtn" class="btn btn-ghost btn-sm" type="button">Sample Tree</button>
            <button id="clearTreeBtn" class="btn btn-ghost btn-sm" type="button">Clear</button>
          </div>
          <div class="divider-v"></div>
          <div class="control-group">
            <button id="inorderBtn" class="btn btn-emerald btn-sm" type="button">Inorder (L-R-Rt)</button>
            <button id="preorderBtn" class="btn btn-violet btn-sm" type="button">Preorder (Rt-L-R)</button>
            <button id="postorderBtn" class="btn btn-amber btn-sm" type="button">Postorder (L-R-Rt)</button>
          </div>
          <div class="divider-v"></div>
          <div class="playback-bar">
            <button id="prevBtn" class="btn btn-ghost btn-sm" type="button">◀</button>
            <button id="playPauseBtn" class="btn btn-violet btn-sm" type="button">▶ Play</button>
            <button id="nextBtn" class="btn btn-ghost btn-sm" type="button">▶</button>
          </div>
        </div>

        <div class="stage-grid">
          <div class="card">
            <div class="card-header">
              <h3 class="card-title">Binary Tree Canvas</h3>
              <span id="treeSelChip" class="chip">Selected: <strong>1</strong></span>
            </div>
            <div id="treeBanner" class="step-banner">
              <span>Click a node to select it, or choose a traversal algorithm above.</span>
              <span class="step-tag">BINARY TREE</span>
            </div>
            <div class="visual-canvas" style="align-items:stretch;">
              <svg id="treeSvg" class="tree-svg"></svg>
              <div style="margin-top:12px;">
                <div style="font-size:0.74rem;color:var(--text-muted);text-transform:uppercase;margin-bottom:6px;">Traversal Output Sequence</div>
                <div id="treeOutRibbon" class="output-ribbon">
                  <span style="color:var(--text-muted);font-family:var(--font-mono);font-size:0.82rem;">Run Inorder / Preorder / Postorder to view output...</span>
                </div>
              </div>
            </div>
          </div>

          <div class="card">
            <div class="card-header">
              <h3 class="card-title">Traversal Log</h3>
            </div>
            <ul id="treeTrace" class="trace-list"></ul>
          </div>
        </div>
      `;

      const valIn = root.querySelector("#nodeValIn");
      const svgEl = root.querySelector("#treeSvg");
      const outRibbon = root.querySelector("#treeOutRibbon");
      const bannerEl = root.querySelector("#treeBanner");
      const selChip = root.querySelector("#treeSelChip");
      const traceEl = root.querySelector("#treeTrace");
      const playPauseBtn = root.querySelector("#playPauseBtn");
      const prevBtn = root.querySelector("#prevBtn");
      const nextBtn = root.querySelector("#nextBtn");

      function renderTree(bannerMsg, tag = "TREE") {
        if (bannerMsg) {
          bannerEl.innerHTML = `<span>${AlgoPulse.escapeHtml(bannerMsg)}</span><span class="step-tag">${tag}</span>`;
        }
        const selNode = findNode(treeRoot, selectedId);
        selChip.innerHTML = `Selected: <strong>${selNode ? AlgoPulse.escapeHtml(selNode.val) : "None"}</strong>`;

        const layout = computeLayout(treeRoot);
        svgEl.setAttribute("viewBox", `0 0 ${layout.width} ${layout.height}`);

        if (!layout.nodes.length) {
          svgEl.innerHTML = `<text x="320" y="150" text-anchor="middle" fill="#64748b" font-family="monospace" font-size="15">Tree is empty — click "+ Auto Insert" to create root</text>`;
        } else {
          const edgesMarkup = layout.edges
            .map((e) => {
              const active = e.from === currentActiveId || e.to === currentActiveId;
              return `<line class="tree-edge ${active ? "active" : ""}" x1="${e.x1}" y1="${e.y1}" x2="${e.x2}" y2="${e.y2}" />`;
            })
            .join("");

          const nodesMarkup = layout.nodes
            .map((n) => {
              const cls = [
                "tree-node-circle",
                n.id === selectedId ? "selected" : "",
                visitedIds.includes(n.id) ? "visited" : "",
                n.id === currentActiveId ? "visiting" : "",
              ]
                .filter(Boolean)
                .join(" ");
              return `
                <g data-nid="${n.id}">
                  <circle class="${cls}" cx="${n.x}" cy="${n.y}" r="21" />
                  <text class="tree-node-text" x="${n.x}" y="${n.y}">${AlgoPulse.escapeHtml(n.val)}</text>
                </g>
              `;
            })
            .join("");

          svgEl.innerHTML = edgesMarkup + nodesMarkup;
          svgEl.querySelectorAll("g[data-nid]").forEach((g) => {
            g.addEventListener("click", () => {
              player.stop();
              selectedId = Number(g.dataset.nid);
              currentActiveId = null;
              visitedIds = [];
              renderTree(`Selected node '${findNode(treeRoot, selectedId)?.val}'.`, "SELECT");
            });
          });
        }

        outRibbon.innerHTML =
          traversalOutput.length === 0
            ? `<span style="color:var(--text-muted);font-family:var(--font-mono);font-size:0.82rem;">Run Inorder / Preorder / Postorder to view output...</span>`
            : traversalOutput.map((v) => `<div class="token-box done">${AlgoPulse.escapeHtml(v)}</div>`).join("");
      }

      player = new AlgoPulse.StepPlayer({
        baseDelay: 720,
        onRender: (step, idx, total) => {
          currentActiveId = step.currentId;
          visitedIds = step.visited;
          traversalOutput = step.output;
          renderTree(step.message, `STEP ${idx + 1}/${total}`);

          const logs = [];
          for (let i = idx; i >= 0; i--) {
            logs.push({
              text: player.steps[i].message,
              type: player.steps[i].logType,
              time: `#${i + 1}`,
            });
          }
          AlgoPulse.renderTrace(traceEl, logs);
        },
        onStateChange: (status) => {
          playPauseBtn.textContent = status.playing ? "⏸ Pause" : "▶ Play";
          prevBtn.disabled = !status.hasPrev;
          nextBtn.disabled = !status.hasNext;
        },
      });

      function runTraversal(type) {
        const res = buildTraversalSteps(treeRoot, type);
        if (res.error) {
          AlgoPulse.showToast(res.error, "warn");
          return;
        }
        player.setSteps(res.steps, true);
      }

      root.querySelector("#addAutoBtn").addEventListener("click", () => {
        player.stop();
        visitedIds = [];
        currentActiveId = null;
        traversalOutput = [];
        const v = valIn.value.trim() || String(nextNodeId);
        const res = insertLevelOrder(treeRoot, v);
        treeRoot = res.root;
        selectedId = res.inserted.id;
        valIn.value = String(nextNodeId);
        renderTree(`Inserted '${v}' in level-order.`, "INSERT");
      });

      function addChild(side) {
        player.stop();
        visitedIds = [];
        currentActiveId = null;
        traversalOutput = [];
        const v = valIn.value.trim() || String(nextNodeId);
        if (!treeRoot) {
          treeRoot = makeNode(v);
          selectedId = treeRoot.id;
          valIn.value = String(nextNodeId);
          renderTree(`Created root node '${v}'.`, "ROOT");
          return;
        }
        const parent = findNode(treeRoot, selectedId);
        if (!parent) {
          AlgoPulse.showToast("Click a node in the tree first to select a parent.", "warn");
          return;
        }
        if (parent[side]) {
          AlgoPulse.showToast(`Node '${parent.val}' already has a ${side} child!`, "error");
          return;
        }
        const child = makeNode(v);
        parent[side] = child;
        selectedId = child.id;
        valIn.value = String(nextNodeId);
        renderTree(`Inserted '${v}' as ${side} child of '${parent.val}'.`, "INSERT");
      }

      root.querySelector("#addLeftBtn").addEventListener("click", () => addChild("left"));
      root.querySelector("#addRightBtn").addEventListener("click", () => addChild("right"));

      root.querySelector("#delSubBtn").addEventListener("click", () => {
        player.stop();
        visitedIds = [];
        currentActiveId = null;
        traversalOutput = [];
        if (!treeRoot || !selectedId) return;
        treeRoot = deleteSubtree(treeRoot, selectedId);
        selectedId = treeRoot ? treeRoot.id : null;
        renderTree("Deleted selected subtree.", "DELETE");
      });

      root.querySelector("#sampleTreeBtn").addEventListener("click", () => {
        player.stop();
        treeRoot = createSampleTree();
        selectedId = treeRoot.id;
        visitedIds = [];
        currentActiveId = null;
        traversalOutput = [];
        valIn.value = "8";
        renderTree("Loaded sample balanced Binary Tree (1..7).", "SAMPLE");
      });

      root.querySelector("#clearTreeBtn").addEventListener("click", () => {
        player.stop();
        treeRoot = null;
        selectedId = null;
        visitedIds = [];
        currentActiveId = null;
        traversalOutput = [];
        nextNodeId = 1;
        valIn.value = "1";
        renderTree("Tree cleared.", "CLEAR");
      });

      root.querySelector("#inorderBtn").addEventListener("click", () => runTraversal("inorder"));
      root.querySelector("#preorderBtn").addEventListener("click", () => runTraversal("preorder"));
      root.querySelector("#postorderBtn").addEventListener("click", () => runTraversal("postorder"));
      playPauseBtn.addEventListener("click", () => (player.playing ? player.pause() : player.play()));
      prevBtn.addEventListener("click", () => player.stepBackward());
      nextBtn.addEventListener("click", () => player.stepForward());

      renderTree();
      AlgoPulse.renderTrace(traceEl, [{ text: "Loaded sample Binary Tree (1..7). Select a traversal to animate.", type: "info", time: "INIT" }]);

      return () => {
        player.stop();
      };
    },
  });
})();
