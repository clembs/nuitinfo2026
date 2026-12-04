import styles from './styles.css?inline';
import * as machineApi from './machine.js';
import * as messageApi from './messages.js';
import * as soundApi from './sound.js';

const ERAS = ['2026', '2036', '2046'];
const DRINKS = ['espresso', 'café long', 'cappuccino'];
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
  return DRINKS.includes(drink) ? drink : 'espresso';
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
  const factory = machineApi.createMachine
    ?? (typeof machineApi.default === 'function' ? machineApi.default : null);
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
      root.dataset.drink = DRINKS.includes(drink) ? drink : 'espresso';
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

function readMessage(state) {
  const resolver = messageApi.resolveMessage
    ?? messageApi.getMessage
    ?? (typeof messageApi.default === 'function' ? messageApi.default : null);
  if (resolver) {
    try {
      const text = resolver(state);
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
  const factory = soundApi.createSound
    ?? (typeof soundApi.default === 'function' ? soundApi.default : null);
  let api = null;
  if (factory) {
    try {
      api = factory({ sound: false }) ?? null;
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
        <div data-machine-host></div>
        <div class="litha-coffee-loader__meter">
          <div class="litha-coffee-loader__track" aria-hidden="true"><span data-meter></span></div>
          <p class="litha-coffee-loader__percent"><span data-progress-label>0</span> %</p>
        </div>
      </div>
    `;
    this.dialog = this.root.querySelector('.litha-coffee-loader__dialog');
    this.messageEl = this.root.querySelector('[data-message]');
    this.progressEl = this.root.querySelector('[data-progress-label]');
    this.meterEl = this.root.querySelector('[data-meter]');
    this.machine = connectMachine(this.root.querySelector('[data-machine-host]'));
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
    if (!alreadyVisible) {
      this.dialog.focus();
      if (this.options.sound === true && this.progress < 100) this.soundControl.start();
    }
    return this;
  }

  update(progression) {
    this.progress = clampProgress(progression);
    this.root.dataset.progress = String(this.progress);
    this.progressEl.textContent = String(Math.round(this.progress));
    this.meterEl.style.width = `${this.progress}%`;
    this.machine.setProgress(this.progress);
    this.messageEl.textContent = readMessage({
      era: this.options.era,
      drink: this.options.drink,
      progress: this.progress,
      messages: this.options.messages,
    });
    this.#syncSound();
    return this;
  }

  stop() {
    this.visible = false;
    this.root.dataset.state = 'hidden';
    this.root.setAttribute('aria-hidden', 'true');
    this.root.inert = true;
    this.soundControl.stop();
    if (this.previouslyFocused instanceof HTMLElement) this.previouslyFocused.focus();
    return this;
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
      this.soundControl.stop();
      return;
    }
    if (this.progress >= 100) {
      if (!this.celebrated) {
        this.celebrated = true;
        this.soundControl.ready();
      }
      return;
    }
    this.celebrated = false;
    if (this.progress > 0) this.soundControl.startPour();
    else this.soundControl.stop();
  }
}

export default CoffeeLoader;
