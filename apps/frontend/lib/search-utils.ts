/**
 * Maps common keyboard layout mismatches (EN -> UA and UA -> EN)
 */
const layoutMap: Record<string, string> = {
  // EN to UA
  'q': 'й', 'w': 'ц', 'e': 'у', 'r': 'к', 't': 'е', 'y': 'н', 'u': 'г', 'i': 'ш', 'o': 'щ', 'p': 'з', '[': 'х', ']': 'ї',
  'a': 'ф', 's': 'і', 'd': 'в', 'f': 'а', 'g': 'п', 'h': 'р', 'j': 'о', 'k': 'л', 'l': 'д', ';': 'ж', "'": 'є',
  'z': 'я', 'x': 'ч', 'c': 'с', 'v': 'м', 'b': 'и', 'n': 'т', 'm': 'ь', ',': 'б', '.': 'ю',
  // UA to EN (simple reverse mapping)
  'й': 'q', 'ц': 'w', 'у': 'e', 'к': 'r', 'е': 't', 'н': 'y', 'г': 'u', 'ш': 'i', 'щ': 'o', 'з': 'p', 'х': '[', 'ї': ']',
  'ф': 'a', 'і': 's', 'в': 'd', 'а': 'f', 'п': 'g', 'р': 'h', 'о': 'j', 'л': 'k', 'д': 'l', 'ж': ';', 'є': "'",
  'я': 'z', 'ч': 'x', 'с': 'c', 'м': 'v', 'и': 'b', 'т': 'n', 'ь': 'm', 'б': ',', 'ю': '.'
};

/**
 * Normalizes a string for searching (lowercase, trimmed)
 */
export const normalize = (str: string): string => {
  return str.toLowerCase().trim();
};

/**
 * Corrects keyboard layout mismatches
 */
export const correctLayout = (query: string): string => {
  return query
    .split('')
    .map(char => layoutMap[char.toLowerCase()] || char)
    .join('');
};

/**
 * Searches for a query in target strings, checking both original and layout-corrected versions
 */
export const smartSearch = (query: string, targets: (string | undefined)[]): boolean => {
  const normQuery = normalize(query);
  if (!normQuery) return true;

  const correctedQuery = normalize(correctLayout(query));
  
  const normTargets = targets
    .filter((t): t is string => !!t)
    .map(t => normalize(t));

  return normTargets.some(target => 
    target.includes(normQuery) || target.includes(correctedQuery)
  );
};
