// Boissons : libellé avec article
const DRINKS = {
  espresso: 'un espresso',
  lungo: 'un lungo',
  cappuccino: 'un cappuccino',
  latte: 'un latte',
  chocolat: 'un chocolat chaud',
  the: 'un thé',
};

const MESSAGES = {
  2026: {
    start: [
      'Réveil de la machine… elle a besoin de son café avant le vôtre.',
      'On chauffe l\'eau, on chauffe les neurones.',
    ],
    low: [
      'Mouture en cours : {drink} se prépare, patience.',
      'Les grains sont broyés, l\'application aussi (en douceur).',
    ],
    mid: [
      'Ça coule ! {drink} prend forme, goutte après goutte.',
      'À moitié plein, c\'est déjà mieux qu\'un lundi matin.',
    ],
    high: [
      'Presque prêt : {drink} sent déjà bon.',
      'Dernière ligne droite, ne touchez pas à la tasse !',
    ],
    done: [
      'Votre {drink} est prêt. Bonne dégustation ☕',
      'Chargement terminé : {drink} fumant, comme promis.',
    ],
  },
  2036: {
    start: [
      'Drone-barista en approche. ETA : quelques secondes.',
      'L\'IA de la machine négocie le meilleur grain avec ses homologues.',
    ],
    low: [
      'Torréfaction par granulés de bois, livraison par voilier-cargo : tout est sous contrôle.',
      'Analyse de vos préférences… vous prenez {drink}, évidemment.',
    ],
    mid: [
      '50 % de {drink}, 50 % d\'algorithmes bien réveillés.',
      'La machine a déjà prévu votre prochaine pause-café.',
    ],
    high: [
      'Calibrage final : {drink} à la température optimale (certifié par un drone).',
      'Presque fini. Votre assistant virtuel a déjà dit « c\'est bientôt prêt » 3 fois.',
    ],
    done: [
      'Votre {drink} est servi, sans conflit de version ☕',
      'Terminé ! {drink} livré, empreinte carbone minimale.',
    ],
  },
  2046: {
    start: [
      'Connexion à la machine à café orbitale… signal reçu.',
      'Le hologramme du barista se matérialise.',
    ],
    low: [
      'Les grains arrivent de la colonie lunaire, merci de patienter.',
      'Synthèse quantique de {drink} en cours.',
    ],
    mid: [
      'Gravité artificielle réglée : {drink} coule droit dans la tasse.',
      'Mi-parcours. Sur Mars, ils attendent encore le leur.',
    ],
    high: [
      'Phase finale : {drink} se stabilise dans le champ magnétique du verre.',
      'Encore un instant, le temps de téléporter le sucre.',
    ],
    done: [
      'Votre {drink} est matérialisé. Bonne pause, voyageur du temps ☕',
      'Chargement terminé : {drink}, directement dans votre tasse.',
    ],
  },
};

const DEFAULT_EPOCH = 2026;

function getStage(progress) {
  if (progress >= 100) return 'done';
  if (progress >= 75) return 'high';
  if (progress >= 50) return 'mid';
  if (progress >= 25) return 'low';
  return 'start';
}

function drinkLabel(drink) {
  if (!drink) return 'un café';
  return DRINKS[drink] || `un ${drink}`;
}

/**
 * Renvoie le texte à afficher
 * @param {object} opts
 * @param {number} opts.progress   0 à 100
 * @param {number|string} opts.epoch  2026 | 2036 | 2046
 * @param {string} opts.drink      'espresso', 'latte'...
 * @param {string|function|object} opts.message  message personnalisé 
 * @param {number} opts.variant    index de variante (défaut 0)
 */
export function resolveMessage({
  progress = 0,
  epoch = DEFAULT_EPOCH,
  drink = 'espresso',
  message,
  variant = 0,
} = {}) {
  const p = Math.max(0, Math.min(100, Number(progress) || 0));
  const stage = getStage(p);
  const ctx = { progress: p, epoch: Number(epoch), drink, stage };

  // Message personnalisé
  if (typeof message === 'string' && message.trim()) return message;
  if (typeof message === 'function') {
    const result = message(p, ctx);
    if (typeof result === 'string' && result.trim()) return result;
  }
  if (message && typeof message === 'object' && typeof message[stage] === 'string') {
    return message[stage];
  }

  // Messages par défaut
  const bank = MESSAGES[Number(epoch)] || MESSAGES[DEFAULT_EPOCH];
  const list = bank[stage];
  const text = list[Math.abs(variant) % list.length];
  return text.replace('{drink}', drinkLabel(drink));
}