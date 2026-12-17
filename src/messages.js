// User-facing texts shown by the code (action messages, widget content), in the
// four languages of the integration. Gladys picks the user's language and
// falls back to `en`.

const fmt = (price) => `${price.toFixed(2)} c/kWh`;

export const LEVEL_LABELS = {
  cheap: { en: 'Cheap', fr: 'Bas', de: 'Günstig', es: 'Barato' },
  normal: { en: 'Normal', fr: 'Normal', de: 'Normal', es: 'Normal' },
  expensive: { en: 'Expensive', fr: 'Élevé', de: 'Teuer', es: 'Caro' },
};

export function pricesOk(snapshot) {
  const p = fmt(snapshot.price);
  return {
    en: `Spot prices OK: ${p} right now.`,
    fr: `Prix spot OK : ${p} actuellement.`,
    de: `Spotpreise OK: derzeit ${p}.`,
    es: `Precios spot OK: ${p} ahora mismo.`,
  };
}

export function pricesOutdated() {
  return {
    en: 'The price service answered, but has no price for the current time.',
    fr: "Le service a répondu, mais n'a pas de prix pour l'heure actuelle.",
    de: 'Der Dienst hat geantwortet, aber keinen Preis für die aktuelle Zeit.',
    es: 'El servicio respondió, pero no tiene precio para la hora actual.',
  };
}

export function pricesRefreshed(snapshot) {
  const p = fmt(snapshot.price);
  return {
    en: `Prices refreshed: ${p}.`,
    fr: `Prix rafraîchis : ${p}.`,
    de: `Preise aktualisiert: ${p}.`,
    es: `Precios actualizados: ${p}.`,
  };
}
