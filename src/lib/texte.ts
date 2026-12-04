const formatDate = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long', timeZone: 'UTC' });

/** Formate une date en français, en UTC pour un rendu identique côté serveur et navigateur. */
export function formaterDate(date: Date): string {
  return formatDate.format(date);
}

/** Date au format `AAAA-MM-JJ`, pour l'attribut `datetime` des balises `<time>`. */
export function dateIso(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** Découpe un texte en paragraphes, séparés par une ligne vide. */
export function paragraphes(texte: string): string[] {
  return texte
    .split(/\n\s*\n/)
    .map((paragraphe) => paragraphe.trim())
    .filter(Boolean);
}
