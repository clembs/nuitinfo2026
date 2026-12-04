import styles from './styles.css?inline';
import * as machineApi from './machine.js';
import * as messageApi from './messages.js';
import * as soundApi from './sound.js';

const ERAS = ['2026', '2036', '2046'];
const COLOR_VARS = {
  accent: '--litha-accent',
  background: '--litha-bg',
  ink: '--litha-ink',
  coffee: '--litha-coffee',
  crema: '--litha-crema',
  foam: '--litha-foam',
  panel: '--litha-panel',
};

let stylesInjected = false;

function injectStyles() {
  if (stylesInjected || typeof document === 'undefined') return;
  const node = document.createElement('style');
  node.dataset.lithaCoffeeLoader = 'true';
  node.textContent = styles;
  document.head.appendChild(node);
  stylesInjected = true;
}

function clampProgress(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return 0;
  return Math.min(100, Math.max(0, number));
}

function normalizeEra(value) {
  const era = String(value ?? '2026');
  return ERAS.includes(era) ? era : '2026';
}

function normalizeDrink(value) {
  if (typeof value !== 'string') return 'espresso';
  const drink = value.trim().toLowerCase().replace('cafe long', 'café long');
  return drink || 'espresso';
}

function call(target, name, ...args) {
  const fn = target?.[name];
  if (typeof fn !== 'function') return undefined;
  try {
    return fn.apply(target, args);
  } catch {
    return undefined;
  }
}

function connectMachine(host) {
  const factory = typeof machineApi.createMachine === 'function' ? machineApi.createMachine : null;
  let machine = null;
  if (factory) {
    try {
      machine = factory(host) ?? null;
    } catch {
      machine = null;
    }
  }
  if (!machine || (typeof machine.setProgress !== 'function' && typeof machine.update !== 'function')) {
    machine = createFallbackMachine(host);
  }
  return {
    setDrink(drink) {
      call(machine, 'setDrink', drink);
    },
    setProgress(progress) {
      if (typeof machine.setProgress === 'function') call(machine, 'setProgress', progress);
      else call(machine, 'update', progress);
    },
  };
}

function createFallbackMachine(host) {
  host.innerHTML = `
    <div class="machine" data-machine data-drink="espresso" data-progress="0">
      <div class="machine__cup" data-fill style="height:0%"></div>
      <div data-crema hidden></div>
      <div data-foam style="height:0%"></div>
    </div>
  `;
  const root = host.querySelector('[data-machine]');
  const fill = host.querySelector('[data-fill]');
  const foam = host.querySelector('[data-foam]');
  return {
    setDrink(drink) {
      root.dataset.drink = normalizeDrink(drink);
    },
    setProgress(progress) {
      root.dataset.progress = String(progress);
      fill.style.height = `${progress}%`;
      fill.setAttribute('height', String(progress));
      const foamHeight = root.dataset.drink === 'cappuccino' && progress > 8 ? Math.min(16, progress * 0.16) : 0;
      foam.style.height = `${foamHeight}%`;
      foam.setAttribute('height', String(foamHeight));
    },
  };
}

function adaptMessage(messages, era) {
  if (messages == null) return undefined;
  if (typeof messages === 'string' || typeof messages === 'function') return messages;
  if (typeof messages !== 'object') return undefined;
  const stages = ['start', 'low', 'mid', 'high', 'done'];
  if (stages.some((stage) => typeof messages[stage] === 'string')) return messages;
  if (messages[era] != null) return adaptMessage(messages[era], era);
  if (Array.isArray(messages)) {
    const lines = messages.filter((line) => typeof line === 'string' && line.trim());
    if (lines.length === 0) return undefined;
    return (_progress, ctx) => {
      const index = stages.indexOf(ctx?.stage);
      return lines[Math.min(index < 0 ? 0 : index, lines.length - 1)];
    };
  }
  return undefined;
}

function readMessage(state) {
  const resolver = typeof messageApi.resolveMessage === 'function' ? messageApi.resolveMessage : null;
  if (resolver) {
    try {
      const text = resolver({
        progress: state.progress,
        epoch: state.era,
        drink: state.drink,
        message: adaptMessage(state.messages, state.era),
      });
      if (typeof text === 'string') return text;
    } catch {
      // Teammate messages are optional; the loader still shows a status line.
    }
  }
  if (state.progress >= 100) return 'Le café est prêt.';
  if (state.progress > 0) return 'La tasse se remplit.';
  return 'Préparation en cours.';
}

function connectSound() {
  const factory = typeof soundApi.createSound === 'function' ? soundApi.createSound : null;
  let api = null;
  if (factory) {
    try {
      api = factory() ?? null;
    } catch {
      api = null;
    }
  }
  return {
    setEnabled(enabled) {
      call(api, 'setEnabled', enabled === true);
    },
    start() {
      call(api, 'start');
    },
    startPour() {
      call(api, 'startPour');
    },
    ready() {
      call(api, 'ready');
    },
    stop() {
      call(api, 'stop');
    },
  };
}

export class CoffeeLoader {
  visible = false;

  constructor(options = {}) {
    injectStyles();
    this.progress = 0;
    this.celebrated = false;
    this.soundPhase = 'off';
    this.options = {
      era: '2026',
      drink: 'espresso',
      colors: null,
      messages: undefined,
      sound: false,
      reducedMotion: undefined,
    };
    this.soundControl = connectSound();
    this.media = typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : { matches: false, addEventListener() {}, removeEventListener() {} };
    this.onMotionChange = () => {
      if (typeof this.options.reducedMotion !== 'boolean') this.#applyMotion();
    };
    this.media.addEventListener?.('change', this.onMotionChange);

    this.root = document.createElement('div');
    this.root.className = 'litha-coffee-loader';
    this.root.dataset.state = 'hidden';
    this.root.dataset.progress = '0';
    this.root.setAttribute('aria-hidden', 'true');
    this.root.inert = true;
    const titleId = `litha-coffee-title-${Math.random().toString(36).slice(2, 8)}`;
    this.root.innerHTML = `
      <div class="litha-coffee-loader__backdrop"></div>
      <div class="litha-coffee-loader__dialog" role="dialog" aria-modal="true" aria-labelledby="${titleId}" tabindex="-1">
        <p class="litha-coffee-loader__kicker">Litha</p>
        <h2 class="litha-coffee-loader__title" id="${titleId}">Préparation du café</h2>
        <p class="litha-coffee-loader__message" data-message></p>
        <div class="litha-coffee-loader__meter">
          <p class="litha-coffee-loader__percent"><span data-progress-label>0</span> %</p>
          <div class="litha-coffee-loader__track" aria-hidden="true"><span data-meter></span></div>
        </div>
        <div data-machine-host></div>
      </div>
    `;
    this.dialog = this.root.querySelector('.litha-coffee-loader__dialog');
    this.messageEl = this.root.querySelector('[data-message]');
    this.progressEl = this.root.querySelector('[data-progress-label]');
    this.meterEl = this.root.querySelector('[data-meter]');
    this.machine = connectMachine(this.root.querySelector('[data-machine-host]'));
    this.finishTimer = null;
    this.root.addEventListener('litha-fill', (event) => {
      const next = clampProgress(event.detail?.progress);
      this.#render(next, false);
    });
    document.body.appendChild(this.root);
    this.#apply(options);
    this.update(0);
  }

  show(options) {
    if (options) this.#apply(options);
    const alreadyVisible = this.visible;
    this.visible = true;
    this.root.dataset.state = 'visible';
    this.root.setAttribute('aria-hidden', 'false');
    this.root.inert = false;
    if (!alreadyVisible) this.previouslyFocused = document.activeElement;
    this.update(this.progress);
    if (!alreadyVisible) this.dialog.focus();
    return this;
  }

  update(progression) {
    this.#render(clampProgress(progression), true);
    return this;
  }

  stop() {
    if (this.finishTimer != null) {
      window.clearTimeout(this.finishTimer);
      this.finishTimer = null;
    }
    this.visible = false;
    this.root.dataset.state = 'hidden';
    this.root.setAttribute('aria-hidden', 'true');
    this.root.inert = true;
    this.soundPhase = 'off';
    this.soundControl.stop();
    if (this.previouslyFocused instanceof HTMLElement) this.previouslyFocused.focus();
    return this;
  }

  #render(progress, syncMachine) {
    this.progress = progress;
    if (this.progress < 100) {
      this.celebrated = false;
      if (this.finishTimer != null) {
        window.clearTimeout(this.finishTimer);
        this.finishTimer = null;
      }
    }
    this.root.dataset.progress = String(this.progress);
    this.progressEl.textContent = String(Math.round(this.progress));
    this.meterEl.style.width = `${this.progress}%`;
    if (syncMachine) this.machine.setProgress(this.progress);
    this.messageEl.textContent = readMessage({
      era: this.options.era,
      drink: this.options.drink,
      progress: this.progress,
      messages: this.options.messages,
    });
    this.#syncSound();
    if (this.visible && this.progress >= 100) this.#finishLoad();
  }

  #finishLoad() {
    if (this.finishTimer != null) return;
    this.finishTimer = window.setTimeout(() => {
      this.finishTimer = null;
      if (this.visible && this.progress >= 100) this.stop();
    }, 900);
  }

  #apply(options = {}) {
    this.options = {
      ...this.options,
      ...options,
      era: normalizeEra(options.era ?? this.options.era),
      drink: normalizeDrink(options.drink ?? this.options.drink),
      sound: (options.sound ?? this.options.sound) === true,
      colors: options.colors === undefined ? this.options.colors : options.colors,
      messages: options.messages === undefined ? this.options.messages : options.messages,
      reducedMotion: options.reducedMotion === undefined ? this.options.reducedMotion : options.reducedMotion,
    };
    this.root.dataset.era = this.options.era;
    this.root.dataset.drink = this.options.drink;
    this.root.dataset.sound = this.options.sound ? 'on' : 'off';
    this.machine.setDrink(this.options.drink);
    this.soundControl.setEnabled(this.options.sound);
    this.#applyColors(this.options.colors);
    this.#applyMotion();
  }

  #applyColors(colors) {
    for (const [key, variable] of Object.entries(COLOR_VARS)) {
      const value = colors?.[key];
      if (typeof value === 'string' && value.trim()) this.root.style.setProperty(variable, value);
      else this.root.style.removeProperty(variable);
    }
  }

  #applyMotion() {
    const reduced = typeof this.options.reducedMotion === 'boolean'
      ? this.options.reducedMotion
      : this.media.matches;
    this.root.dataset.reducedMotion = String(reduced);
  }

  #syncSound() {
    if (!this.visible || this.options.sound !== true) {
      if (this.soundPhase !== 'off') {
        this.soundPhase = 'off';
        this.soundControl.stop();
      }
      return;
    }
    if (this.progress >= 100) {
      if (!this.celebrated) {
        this.celebrated = true;
        this.soundPhase = 'ready';
        this.soundControl.ready();
      }
      return;
    }
    if (this.progress > 0) {
      if (this.soundPhase !== 'pour') {
        this.soundPhase = 'pour';
        this.soundControl.startPour();
      }
      return;
    }
    if (this.soundPhase !== 'grind') {
      this.soundPhase = 'grind';
      this.soundControl.start();
    }
  }
}

export default CoffeeLoader;
