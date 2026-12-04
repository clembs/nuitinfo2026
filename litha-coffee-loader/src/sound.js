export function createSound() {
  let enabled = false;
  let ctx = null;
  let current = null; // son continu en cours (mouture ou versement)

  function getContext() {
    if (ctx) return ctx;
    const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
    if (!AC) return null; // pas de Web Audio (tests, vieux navigateur) : on ne plante pas
    ctx = new AC();
    return ctx;
  }

  function stopCurrent() {
    if (!current || !ctx) return;
    const { src, gain } = current;
    const t = ctx.currentTime;
    gain.gain.cancelScheduledValues(t);
    gain.gain.setValueAtTime(gain.gain.value, t);
    gain.gain.linearRampToValueAtTime(0, t + 0.15);
    src.stop(t + 0.2);
    current = null;
  }

  // Bruit blanc en boucle -> filtre -> volume
  function playNoise({ type, frequency, q = 1, volume }) {
    const c = getContext();
    if (!c) return;
    stopCurrent();

    const buffer = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

    const src = c.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = c.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency;
    filter.Q.value = q;

    const gain = c.createGain();
    gain.gain.setValueAtTime(0, c.currentTime);
    gain.gain.linearRampToValueAtTime(volume, c.currentTime + 0.2);

    src.connect(filter).connect(gain).connect(c.destination);
    src.start();
    current = { src, gain };
  }

  function beep(frequency, startAt, duration) {
    const c = getContext();
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = 'sine';
    osc.frequency.value = frequency;
    gain.gain.setValueAtTime(0, startAt);
    gain.gain.linearRampToValueAtTime(0.2, startAt + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, startAt + duration);
    osc.connect(gain).connect(c.destination);
    osc.start(startAt);
    osc.stop(startAt + duration + 0.05);
  }

  return {
    setEnabled(value) {
      enabled = Boolean(value);
      if (enabled) {
        const c = getContext();
        if (c && c.state === 'suspended') c.resume();
      } else {
        stopCurrent();
      }
      return enabled;
    },

    isEnabled() {
      return enabled;
    },

    // Début du chargement : bruit grave de moulin à café
    start() {
      if (!enabled) return;
      playNoise({ type: 'bandpass', frequency: 300, q: 0.8, volume: 0.25 });
    },

    // Le café coule : bruit plus aigu et doux
    startPour() {
      if (!enabled) return;
      playNoise({ type: 'bandpass', frequency: 1800, q: 0.6, volume: 0.12 });
    },

    // Fin : petit « ding-ding » de machine
    ready() {
      if (!enabled) return;
      stopCurrent();
      const c = getContext();
      if (!c) return;
      const t = c.currentTime;
      beep(880, t, 0.35);
      beep(1320, t + 0.18, 0.5);
    },

    // Fermeture / arrêt : coupe tout
    stop() {
      stopCurrent();
    },
  };
}