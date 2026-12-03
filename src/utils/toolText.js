// Derived fields of a tool listing (shared by the app and mirrored in scripts/seedData.mjs).

export function priceTierOf(price) {
  if (price < 8) return 'budget';
  if (price <= 18) return 'standard';
  return 'premium';
}

/** Lowercase word prefixes used for server-side search (array-contains). */
export function buildSearchTokens(...texts) {
  const tokens = new Set();
  texts
    .join(' ')
    .toLowerCase()
    .split(/[^a-z0-9äöüа-яёәғқңөұүһі]+/i)
    .filter((w) => w.length >= 2)
    .forEach((word) => {
      for (let i = 2; i <= Math.min(word.length, 20); i++) tokens.add(word.slice(0, i));
    });
  return [...tokens];
}

const CATEGORY_WORDS = {
  drills: 'drill drilling',
  saws: 'saw cutting',
  sanders: 'sander sanding grinder',
  garden: 'garden outdoor',
  ladders: 'ladder height',
  cleaning: 'cleaning cleaner',
  painting: 'painting paint',
  measuring: 'measuring laser',
  automotive: 'car automotive',
  plumbing: 'plumbing pipe water',
};

export const categorySearchWords = (category) => CATEGORY_WORDS[category] || '';
