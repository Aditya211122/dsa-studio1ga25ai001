(function () {
  function mod(n, m) {
    return ((n % m) + m) % m;
  }

  AlgoPulse.registerModule({
    id: "hashing-linear-probing",
    num: "10",
    category: "Hashing",
    title: "Hashing (Linear Probing)",
    shortDesc: "Open-addressing hash table with Linear Probing: Insert, Delete (tombstones), Search, and Display.",
    render(root) {
      let size = 10;
      let table = Array.from({ length: size }, () => ({ state: "EMPTY", key: null }));
      let probingIdx = -1;
      let foundIdx = -1;
      let logs = [];
      let totalCollisions = 0;
      let busy = false;
      let destroyed = false;

      function seedDefaults() {
        table = Array.from({ length: size }, () => ({ state: "EMPTY", key: null }));
        totalCollisions = 0;
        [23, 43, 13, 27, 33].forEach((k) => {
          const home = mod(k, size);
          for (let i = 0; i < size; i++) {
            const idx = (home + i) % size;
            if (table[idx].state === "EMPTY") {
              table[idx] = { state: "OCCUPIED", key: k };
              if (i > 0) totalCollisions += i;
              break;
            }
          }
        });
      }
      seedDefaults();

      root.innerHTML = `
        <div class="module-header">
          <div>
            <h2>Hash Table with Linear Probing</h2>
            <p class="module-desc">Open addressing with hash function <code>h(k) = k mod M</code> and probe sequence <code>(h(k) + i) mod M</code>. Uses <code>DELETED</code> tombstones so deletion never breaks search chains.</p>
          </div>
          <div class="complexity-chips">
            <span class="chip">Avg Insert/Search <strong>O(1)</strong></span>
            <span class="chip">Worst Case <strong>O(n)</strong></span>
          </div>
        </div>

        <div class="controls-bar">
          <div class="control-group">
            <input id="hashKeyIn" class="field field-sm field-mono" type="number" value="53" placeholder="Key" />
            <button id="hashInsBtn" class="btn btn-primary" type="button">Insert</button>
            <button id="hashSearchBtn" class="btn btn-violet" type="button">Search</button>
            <button id="hashDelBtn" class="btn btn-rose" type="button">Delete</button>
            <button id="hashDispBtn" class="btn btn-emerald" type="button">Display</button>
          </div>
          <div class="divider-v"></div>
          <div class="control-group">
            <label style="font-size:0.82rem;color:var(--text-secondary);">Table Size (M):</label>
            <select id="hashSizeSel" class="field">
              <option value="7">7</option>
              <option value="10" selected>10</option>
              <option value="11">11</option>
              <option value="13">13</option>
            </select>
            <button id="hashResetBtn" class="btn btn-ghost btn-sm" type="button">Clear Table</button>
          </div>
        </div>

        <div class="stage-grid">
          <div class="card">
            <div class="card-header">
              <h3 class="card-title">Hash Table Slots (0 .. M-1)</h3>
              <span id="hashStats" class="chip">Load Factor α: <strong>0.50</strong> &nbsp;|&nbsp; Collisions: <strong>0</strong></span>
            </div>
            <div id="hashBanner" class="step-banner">
              <span>Enter an integer key and click Insert, Search, Delete, or Display.</span>
              <span class="step-tag">h(k) = k mod ${size}</span>
            </div>
            <div class="visual-canvas" style="align-items:stretch;justify-content:flex-start;">
              <div id="hashGrid" class="hash-table-grid"></div>
            </div>
          </div>

          <div class="card">
            <div class="card-header">
              <h3 class="card-title">Probing &amp; Operation Log</h3>
              <button id="clearHashLogBtn" class="btn btn-ghost btn-sm" type="button">Clear</button>
            </div>
            <ul id="hashTrace" class="trace-list"></ul>
          </div>
        </div>
      `;

      const keyIn = root.querySelector("#hashKeyIn");
      const sizeSel = root.querySelector("#hashSizeSel");
      const hashGrid = root.querySelector("#hashGrid");
      const hashStats = root.querySelector("#hashStats");
      const hashBanner = root.querySelector("#hashBanner");
      const hashTrace = root.querySelector("#hashTrace");

      function render(bannerText, tag = `h(k) = k mod ${size}`) {
        if (destroyed) return;
        const occupiedCount = table.filter((s) => s.state === "OCCUPIED").length;
        const alpha = (occupiedCount / size).toFixed(2);
        hashStats.innerHTML = `Occupied: <strong>${occupiedCount}/${size}</strong> &nbsp;|&nbsp; Load α: <strong>${alpha}</strong> &nbsp;|&nbsp; Collisions: <strong>${totalCollisions}</strong>`;
        if (bannerText) {
          hashBanner.innerHTML = `<span>${bannerText}</span><span class="step-tag">${tag}</span>`;
        }

        hashGrid.innerHTML = table
          .map((slot, idx) => {
            const cls = [
              "hash-slot",
              slot.state === "OCCUPIED" ? "occupied" : slot.state === "DELETED" ? "deleted" : "",
              idx === probingIdx ? "probing" : "",
              idx === foundIdx ? "found" : "",
            ]
              .filter(Boolean)
              .join(" ");

            let valMarkup = `<span style="color:var(--text-muted)">EMPTY</span>`;
            let metaMarkup = `Ready`;
            if (slot.state === "OCCUPIED") {
              const home = mod(slot.key, size);
              const offset = mod(idx - home, size);
              valMarkup = `<span style="color:var(--cyan)">${slot.key}</span>`;
              metaMarkup = `h(${slot.key})=${home} • probe +${offset}`;
            } else if (slot.state === "DELETED") {
              valMarkup = `<span style="color:var(--rose)">DELETED</span>`;
              metaMarkup = `Tombstone (reusable)`;
            }

            return `
              <div class="${cls}">
                <div class="hash-slot-head">
                  <span>Index [${idx}]</span>
                  <span>${slot.state}</span>
                </div>
                <div class="hash-slot-val">${valMarkup}</div>
                <div class="hash-slot-meta">${metaMarkup}</div>
              </div>
            `;
          })
          .join("");

        AlgoPulse.renderTrace(hashTrace, logs);
      }

      async function insertKey() {
        if (busy) return;
        const k = Number(keyIn.value);
        if (keyIn.value.trim() === "" || Number.isNaN(k) || !Number.isInteger(k)) {
          AlgoPulse.showToast("Enter a valid integer key.", "warn");
          return;
        }
        busy = true;
        foundIdx = -1;
        const home = mod(k, size);
        let firstDeleted = -1;
        let probes = 0;

        for (let i = 0; i < size; i++) {
          if (destroyed) return;
          const idx = (home + i) % size;
          probingIdx = idx;
          probes = i;
          const slot = table[idx];
          render(`Insert ${k}: h(${k})=${home}, probing index [${idx}] (step i=${i})...`, "PROBE");
          await AlgoPulse.sleep(460);
          if (destroyed) return;

          if (slot.state === "OCCUPIED" && slot.key === k) {
            probingIdx = -1;
            foundIdx = idx;
            busy = false;
            AlgoPulse.addTrace(logs, `Key ${k} already exists at index [${idx}] (duplicates ignored).`, "warn");
            AlgoPulse.showToast(`Key ${k} already exists at [${idx}].`, "warn");
            render(`Key <strong>${k}</strong> already exists at index <strong>[${idx}]</strong>.`, "DUPLICATE");
            return;
          }

          if (slot.state === "DELETED" && firstDeleted === -1) {
            firstDeleted = idx;
          }

          if (slot.state === "EMPTY") {
            const target = firstDeleted !== -1 ? firstDeleted : idx;
            const offset = mod(target - home, size);
            table[target] = { state: "OCCUPIED", key: k };
            totalCollisions += offset;
            probingIdx = -1;
            foundIdx = target;
            busy = false;
            AlgoPulse.addTrace(
              logs,
              `INSERT ${k} -> placed at [${target}] (h=${home}, collisions=${offset}).`,
              "success"
            );
            render(`Inserted <strong>${k}</strong> at slot <strong>[${target}]</strong> (${offset} collision(s)).`, "INSERTED");
            return;
          }
        }

        if (destroyed) return;
        if (firstDeleted !== -1) {
          const offset = mod(firstDeleted - home, size);
          table[firstDeleted] = { state: "OCCUPIED", key: k };
          totalCollisions += offset;
          probingIdx = -1;
          foundIdx = firstDeleted;
          busy = false;
          AlgoPulse.addTrace(logs, `INSERT ${k} -> reused tombstone slot [${firstDeleted}].`, "success");
          render(`Inserted <strong>${k}</strong> into tombstone slot <strong>[${firstDeleted}]</strong>.`, "INSERTED");
          return;
        }

        probingIdx = -1;
        busy = false;
        AlgoPulse.addTrace(logs, `Hash Table Full! Could not insert ${k}.`, "error");
        AlgoPulse.showToast("Hash Table is Full!", "error");
        render(`<strong>Table Full:</strong> Could not insert key <strong>${k}</strong>.`, "FULL");
      }

      async function searchKey() {
        if (busy) return;
        const k = Number(keyIn.value);
        if (keyIn.value.trim() === "" || Number.isNaN(k) || !Number.isInteger(k)) {
          AlgoPulse.showToast("Enter an integer key to search.", "warn");
          return;
        }
        busy = true;
        foundIdx = -1;
        const home = mod(k, size);

        for (let i = 0; i < size; i++) {
          if (destroyed) return;
          const idx = (home + i) % size;
          probingIdx = idx;
          const slot = table[idx];
          render(`Search ${k}: probing [${idx}] (i=${i}) -> ${slot.state}${slot.key !== null ? ` (${slot.key})` : ""}`, "SEARCH");
          await AlgoPulse.sleep(460);
          if (destroyed) return;

          if (slot.state === "OCCUPIED" && slot.key === k) {
            probingIdx = -1;
            foundIdx = idx;
            busy = false;
            AlgoPulse.addTrace(logs, `SEARCH ${k} -> FOUND at index [${idx}] after ${i + 1} probe(s).`, "success");
            render(`Found key <strong>${k}</strong> at index <strong>[${idx}]</strong> in ${i + 1} probe(s).`, "FOUND");
            return;
          }
          if (slot.state === "EMPTY") {
            probingIdx = -1;
            busy = false;
            AlgoPulse.addTrace(logs, `SEARCH ${k} -> NOT FOUND (hit EMPTY at [${idx}]).`, "warn");
            render(`Key <strong>${k}</strong> not found (encountered EMPTY at [${idx}]).`, "NOT FOUND");
            return;
          }
        }

        if (destroyed) return;
        probingIdx = -1;
        busy = false;
        AlgoPulse.addTrace(logs, `SEARCH ${k} -> NOT FOUND (probed all ${size} slots).`, "warn");
        render(`Key <strong>${k}</strong> not found after probing entire table.`, "NOT FOUND");
      }

      async function deleteKey() {
        if (busy) return;
        const k = Number(keyIn.value);
        if (keyIn.value.trim() === "" || Number.isNaN(k) || !Number.isInteger(k)) {
          AlgoPulse.showToast("Enter an integer key to delete.", "warn");
          return;
        }
        busy = true;
        foundIdx = -1;
        const home = mod(k, size);

        for (let i = 0; i < size; i++) {
          if (destroyed) return;
          const idx = (home + i) % size;
          probingIdx = idx;
          const slot = table[idx];
          render(`Delete ${k}: checking index [${idx}] (i=${i})...`, "DELETE");
          await AlgoPulse.sleep(450);
          if (destroyed) return;

          if (slot.state === "OCCUPIED" && slot.key === k) {
            table[idx] = { state: "DELETED", key: null };
            probingIdx = -1;
            busy = false;
            AlgoPulse.addTrace(logs, `DELETE ${k} -> removed from [${idx}] and marked DELETED (tombstone).`, "warn");
            render(`Deleted <strong>${k}</strong> at [${idx}] -> marked as <strong>DELETED</strong> tombstone.`, "DELETED");
            return;
          }
          if (slot.state === "EMPTY") {
            probingIdx = -1;
            busy = false;
            AlgoPulse.addTrace(logs, `DELETE ${k} -> key not found (hit EMPTY at [${idx}]).`, "error");
            render(`Cannot delete: key <strong>${k}</strong> not found.`, "NOT FOUND");
            return;
          }
        }

        if (destroyed) return;
        probingIdx = -1;
        busy = false;
        AlgoPulse.addTrace(logs, `DELETE ${k} -> key not found.`, "error");
        render(`Cannot delete: key <strong>${k}</strong> not found.`, "NOT FOUND");
      }

      async function displayTable() {
        if (busy) return;
        busy = true;
        foundIdx = -1;
        const summary = [];
        for (let i = 0; i < size; i++) {
          if (destroyed) return;
          probingIdx = i;
          const s = table[i];
          const label = s.state === "OCCUPIED" ? s.key : s.state;
          summary.push(`[${i}:${label}]`);
          render(`Displaying slot [${i}]: <strong>${label}</strong>`, "DISPLAY");
          await AlgoPulse.sleep(220);
        }
        if (destroyed) return;
        probingIdx = -1;
        busy = false;
        AlgoPulse.addTrace(logs, `DISPLAY Table: ${summary.join(" ")}`, "info");
        render(`Display complete (${table.filter((s) => s.state === "OCCUPIED").length} occupied slots).`, "DONE");
      }

      root.querySelector("#hashInsBtn").addEventListener("click", insertKey);
      root.querySelector("#hashSearchBtn").addEventListener("click", searchKey);
      root.querySelector("#hashDelBtn").addEventListener("click", deleteKey);
      root.querySelector("#hashDispBtn").addEventListener("click", displayTable);
      root.querySelector("#hashResetBtn").addEventListener("click", () => {
        if (busy) return;
        table = Array.from({ length: size }, () => ({ state: "EMPTY", key: null }));
        totalCollisions = 0;
        probingIdx = -1;
        foundIdx = -1;
        AlgoPulse.addTrace(logs, `Cleared hash table (size M=${size}).`, "info");
        render(`Hash table cleared (M=${size}).`, "CLEAR");
      });
      root.querySelector("#clearHashLogBtn").addEventListener("click", () => {
        logs = [];
        render();
      });
      sizeSel.addEventListener("change", () => {
        if (busy) return;
        size = Number(sizeSel.value);
        table = Array.from({ length: size }, () => ({ state: "EMPTY", key: null }));
        totalCollisions = 0;
        probingIdx = -1;
        foundIdx = -1;
        AlgoPulse.addTrace(logs, `Resized hash table to M=${size}.`, "info");
        render(`Hash table resized to M=${size}.`, `h(k) = k mod ${size}`);
      });

      AlgoPulse.addTrace(logs, "Seeded hash table (M=10) with keys [23, 43, 13, 27, 33].", "info");
      render();

      return () => {
        destroyed = true;
      };
    },
  });
})();
