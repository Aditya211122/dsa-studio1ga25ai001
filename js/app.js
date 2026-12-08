(function () {
  const CATEGORY_ORDER = [
    "Linear & Stack",
    "Recursion",
    "Linked Lists",
    "Trees & Heaps",
    "Hashing",
  ];

  const sidebar = document.getElementById("sidebar");
  const sidebarNav = document.getElementById("sidebarNav");
  const navSearch = document.getElementById("navSearch");
  const workspace = document.getElementById("workspace");
  const topbarBadge = document.getElementById("topbarBadge");
  const topbarTitle = document.getElementById("topbarTitle");
  const globalSpeed = document.getElementById("globalSpeed");
  const speedLabel = document.getElementById("speedLabel");
  const sidebarToggleBtn = document.getElementById("sidebarToggleBtn");
  const sidebarCloseBtn = document.getElementById("sidebarCloseBtn");
  const brandBtn = document.getElementById("brandBtn");
  const overviewBtn = document.getElementById("overviewBtn");

  let activeModuleId = null;
  let activeCleanup = null;

  function getOrderedModules() {
    return Object.values(AlgoPulse.modules).sort((a, b) => Number(a.num) - Number(b.num));
  }

  function renderSidebar(filterText = "") {
    const q = filterText.trim().toLowerCase();
    const mods = getOrderedModules().filter(
      (m) =>
        !q ||
        m.title.toLowerCase().includes(q) ||
        m.category.toLowerCase().includes(q) ||
        m.shortDesc.toLowerCase().includes(q)
    );

    let html = "";
    CATEGORY_ORDER.forEach((cat) => {
      const catMods = mods.filter((m) => m.category === cat);
      if (!catMods.length) return;
      html += `<div class="nav-group-label">${AlgoPulse.escapeHtml(cat)}</div>`;
      catMods.forEach((m) => {
        const isActive = m.id === activeModuleId;
        html += `
          <button class="nav-item ${isActive ? "active" : ""}" data-mod-id="${m.id}" type="button">
            <span class="nav-num">${m.num}</span>
            <span>${AlgoPulse.escapeHtml(m.title)}</span>
          </button>
        `;
      });
    });

    sidebarNav.innerHTML = html || `<div style="padding:14px;color:var(--text-muted);font-size:0.84rem;">No matching modules.</div>`;
    sidebarNav.querySelectorAll(".nav-item").forEach((btn) => {
      btn.addEventListener("click", () => {
        openModule(btn.dataset.modId);
        sidebar.classList.remove("open");
      });
    });
  }

  function renderOverview() {
    if (typeof activeCleanup === "function") {
      activeCleanup();
      activeCleanup = null;
    }
    activeModuleId = null;
    window.location.hash = "";
    topbarBadge.textContent = "Overview";
    topbarTitle.textContent = "Interactive Data Structures & Algorithms";
    renderSidebar(navSearch.value);

    const mods = getOrderedModules();
    workspace.innerHTML = `
      <section class="hero-banner">
        <h2>AlgoPulse — Visual Data Structures &amp; Algorithms Studio</h2>
        <p>Explore 10 interactive, step-by-step animated modules covering Stacks, Expression Parsing &amp; Evaluation, Recursion (GCD &amp; Tower of Hanoi), Queues, Singly &amp; Doubly Linked Lists, Binary Tree Traversals, Binary Heaps, and Linear-Probing Hash Tables.</p>
      </section>

      <section class="overview-grid">
        ${mods
          .map(
            (m) => `
          <button class="topic-card" data-open-mod="${m.id}" type="button">
            <div>
              <div class="topic-card-top">
                <span class="topic-icon">${m.num}</span>
                <span class="pill-badge" style="font-size:0.65rem;">${AlgoPulse.escapeHtml(m.category)}</span>
              </div>
              <h3>${AlgoPulse.escapeHtml(m.title)}</h3>
              <p>${AlgoPulse.escapeHtml(m.shortDesc)}</p>
            </div>
            <span class="topic-cta">Launch Visualizer →</span>
          </button>
        `
          )
          .join("")}
      </section>
    `;

    workspace.querySelectorAll("[data-open-mod]").forEach((card) => {
      card.addEventListener("click", () => openModule(card.dataset.openMod));
    });
  }

  function openModule(id) {
    const mod = AlgoPulse.modules[id];
    if (!mod) {
      renderOverview();
      return;
    }
    if (typeof activeCleanup === "function") {
      activeCleanup();
      activeCleanup = null;
    }
    activeModuleId = id;
    if (window.location.hash !== `#${id}`) {
      window.location.hash = `#${id}`;
    }
    topbarBadge.textContent = `${mod.num} • ${mod.category}`;
    topbarTitle.textContent = mod.title;
    renderSidebar(navSearch.value);

    workspace.innerHTML = "";
    // Restart subtle entrance animation
    workspace.style.animation = "none";
    void workspace.offsetWidth;
    workspace.style.animation = "";

    const cleanup = mod.render(workspace);
    if (typeof cleanup === "function") {
      activeCleanup = cleanup;
    }
  }

  globalSpeed.addEventListener("input", () => {
    const val = Number(globalSpeed.value);
    AlgoPulse.state.speed = val;
    speedLabel.textContent = `${val.toFixed(2).replace(/\.00$/, ".0")}x`;
  });

  navSearch.addEventListener("input", () => renderSidebar(navSearch.value));
  sidebarToggleBtn.addEventListener("click", () => sidebar.classList.add("open"));
  sidebarCloseBtn.addEventListener("click", () => sidebar.classList.remove("open"));
  brandBtn.addEventListener("click", () => {
    renderOverview();
    sidebar.classList.remove("open");
  });
  overviewBtn.addEventListener("click", renderOverview);

  window.addEventListener("hashchange", () => {
    const id = window.location.hash.replace(/^#/, "");
    if (id && AlgoPulse.modules[id]) {
      if (id !== activeModuleId) openModule(id);
    } else if (activeModuleId !== null) {
      renderOverview();
    }
  });

  // Boot
  const initialHash = window.location.hash.replace(/^#/, "");
  if (initialHash && AlgoPulse.modules[initialHash]) {
    openModule(initialHash);
  } else {
    renderOverview();
  }
})();
