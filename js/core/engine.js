(function () {
  const AlgoPulse = {
    modules: {},
    state: {
      speed: 1.0,
    },
    registerModule(def) {
      this.modules[def.id] = def;
    },
    getDelay(baseMs = 650) {
      return Math.max(120, Math.round(baseMs / (this.state.speed || 1)));
    },
    sleep(baseMs = 650) {
      return new Promise((resolve) => setTimeout(resolve, this.getDelay(baseMs)));
    },
    escapeHtml(value) {
      return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
    },
    showToast(message, type = "info") {
      const container = document.getElementById("toastContainer");
      if (!container) return;
      const toast = document.createElement("div");
      toast.className = `toast ${type}`;
      toast.textContent = message;
      container.appendChild(toast);
      setTimeout(() => {
        toast.style.opacity = "0";
        toast.style.transform = "translateX(20px)";
        toast.style.transition = "all 220ms ease";
        setTimeout(() => toast.remove(), 240);
      }, 3000);
    },
    addTrace(logs, text, type = "info") {
      logs.unshift({
        text,
        type,
        time: new Date().toLocaleTimeString([], {
          hour12: false,
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        }),
      });
      if (logs.length > 60) logs.pop();
    },
    renderTrace(container, logs) {
      if (!container) return;
      if (!logs.length) {
        container.innerHTML = `<li class="trace-item">Ready — trigger an operation to inspect execution steps.</li>`;
        return;
      }
      container.innerHTML = logs
        .map(
          (entry) =>
            `<li class="trace-item ${entry.type}">[${AlgoPulse.escapeHtml(entry.time)}] ${AlgoPulse.escapeHtml(entry.text)}</li>`
        )
        .join("");
    },
  };

  class StepPlayer {
    constructor({ onRender, onStateChange, baseDelay = 750 }) {
      this.steps = [];
      this.index = -1;
      this.playing = false;
      this.timer = null;
      this.baseDelay = baseDelay;
      this.onRender = onRender || (() => {});
      this.onStateChange = onStateChange || (() => {});
    }

    setSteps(steps, autoPlay = true) {
      this.stop();
      this.steps = Array.isArray(steps) ? steps : [];
      this.index = -1;
      this.onStateChange(this.getStatus());
      if (this.steps.length > 0) {
        this.stepForward();
        if (autoPlay && this.steps.length > 1) {
          this.play();
        }
      }
    }

    getStatus() {
      return {
        playing: this.playing,
        index: this.index,
        total: this.steps.length,
        hasPrev: this.index > 0,
        hasNext: this.index < this.steps.length - 1,
      };
    }

    play() {
      if (this.playing || this.steps.length === 0) return;
      if (this.index >= this.steps.length - 1) {
        this.index = -1;
      }
      this.playing = true;
      this.onStateChange(this.getStatus());
      this._tick();
    }

    _tick() {
      if (!this.playing) return;
      if (this.index >= this.steps.length - 1) {
        this.playing = false;
        this.onStateChange(this.getStatus());
        return;
      }
      this.stepForward();
      if (this.index >= this.steps.length - 1) {
        this.playing = false;
        this.onStateChange(this.getStatus());
        return;
      }
      this.timer = setTimeout(() => this._tick(), AlgoPulse.getDelay(this.baseDelay));
    }

    pause() {
      this.playing = false;
      if (this.timer) {
        clearTimeout(this.timer);
        this.timer = null;
      }
      this.onStateChange(this.getStatus());
    }

    stop() {
      this.pause();
      this.index = -1;
    }

    stepForward() {
      if (this.index < this.steps.length - 1) {
        this.index += 1;
        this.onRender(this.steps[this.index], this.index, this.steps.length);
        this.onStateChange(this.getStatus());
      }
    }

    stepBackward() {
      this.pause();
      if (this.index > 0) {
        this.index -= 1;
        this.onRender(this.steps[this.index], this.index, this.steps.length);
        this.onStateChange(this.getStatus());
      }
    }

    reset() {
      this.pause();
      if (this.steps.length > 0) {
        this.index = 0;
        this.onRender(this.steps[0], 0, this.steps.length);
      } else {
        this.index = -1;
      }
      this.onStateChange(this.getStatus());
    }
  }

  AlgoPulse.StepPlayer = StepPlayer;
  window.AlgoPulse = AlgoPulse;
})();
