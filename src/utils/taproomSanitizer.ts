import type {
  BrewfatherBatch,
  BrewfatherHop,
  BrewfatherMisc,
  BrewfatherYeast,
} from '../types/brewfather';

export interface TaproomHopPill {
  key: string;
  name: string;
  timing: string | null;
}

interface HopTimingInfo {
  label: string | null;
  sortStage: number;
  sortMinutes: number;
}

const REGION_CODES_RE =
  /\s+(?:US|UK|DE|GR|NZ|AU|CZ|FR|SI|PL|BE|CA|ZA|JP|EU)$/;
const LOT_CODE_RE = /\s+[A-Z]{2,}[0-9]{2,}[A-Z0-9-]*$/;
const CROP_YEAR_RE = /\s+20\d{2}$/;
const HOP_FORM_RE = /\s+(?:pellets?|whole|leaf|cones?|t-?90|t-?45|lupomax)$/i;

/**
 * Strips parentheticals, lot/crop codes, form suffixes, and trailing 2-letter
 * region codes from raw Brewfather hop names while preserving hyphenated
 * varieties like `BRU-1`.
 */
export function sanitizeHopName(raw: string): string {
  let cleaned = raw.replace(/\s*\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim();
  if (!cleaned) return '';

  // Iteratively strip trailing noise codes as long as a non-empty variety name remains.
  let prev = '';
  while (cleaned !== prev) {
    prev = cleaned;
    const stripped = cleaned
      .replace(LOT_CODE_RE, '')
      .replace(CROP_YEAR_RE, '')
      .replace(HOP_FORM_RE, '')
      .replace(REGION_CODES_RE, '')
      .trim();
    if (stripped) {
      cleaned = stripped;
    }
  }

  return cleaned.replace(/\s+/g, ' ').trim();
}

export function formatHopTiming(hop: BrewfatherHop): HopTimingInfo {
  const useLower = (hop.use || '').trim().toLowerCase();
  const time =
    typeof hop.time === 'number' && !Number.isNaN(hop.time)
      ? hop.time
      : undefined;

  if (useLower === 'first wort' || useLower === 'fwh') {
    return { label: 'FWH', sortStage: 0, sortMinutes: time ?? 60 };
  }
  if (useLower === 'mash') {
    return { label: 'Mash', sortStage: 0, sortMinutes: time ?? 60 };
  }
  if (useLower === 'flameout') {
    return { label: 'FO', sortStage: 2, sortMinutes: 0 };
  }
  if (useLower === 'aroma' || useLower === 'hopstand' || useLower === 'whirlpool') {
    return { label: 'WP', sortStage: 3, sortMinutes: time ?? 0 };
  }
  if (useLower === 'dry hop' || useLower === 'dryhop') {
    return { label: 'DH', sortStage: 4, sortMinutes: time ?? 0 };
  }
  if (useLower === 'boil' || !useLower) {
    if (time === 0) {
      return { label: 'FO', sortStage: 2, sortMinutes: 0 };
    }
    if (time != null && time > 0) {
      return { label: `${Math.round(time)}m`, sortStage: 1, sortMinutes: time };
    }
    return { label: 'Boil', sortStage: 1, sortMinutes: 0 };
  }

  return {
    label: hop.use?.trim() || null,
    sortStage: 5,
    sortMinutes: time ?? 0,
  };
}

/**
 * Builds deduplicated hop pills sorted in brewing order:
 * boil (descending minutes) -> flameout (FO) -> whirlpool (WP) -> dry hop (DH).
 */
export function buildTaproomHops(
  hops: BrewfatherHop[] | undefined
): TaproomHopPill[] {
  if (!hops || hops.length === 0) return [];

  const seen = new Set<string>();
  const entries: Array<TaproomHopPill & { sortStage: number; sortMinutes: number }> = [];

  for (let i = 0; i < hops.length; i++) {
    const hop = hops[i];
    if (!hop?.name?.trim()) continue;
    const name = sanitizeHopName(hop.name);
    if (!name) continue;
    const timingInfo = formatHopTiming(hop);
    const dedupeKey = `${name.toLowerCase()}|${(timingInfo.label || '').toLowerCase()}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);
    entries.push({
      key: `${dedupeKey}-${i}`,
      name,
      timing: timingInfo.label,
      sortStage: timingInfo.sortStage,
      sortMinutes: timingInfo.sortMinutes,
    });
  }

  return entries
    .sort((a, b) => {
      if (a.sortStage !== b.sortStage) return a.sortStage - b.sortStage;
      if (a.sortMinutes !== b.sortMinutes) return b.sortMinutes - a.sortMinutes;
      return a.name.localeCompare(b.name);
    })
    .map(({ key, name, timing }) => ({ key, name, timing }));
}

const PROCESS_TYPE_RE = /water\s*agent|fining|clarif|nutrient/i;

const PROCESS_NAME_PATTERNS: RegExp[] = [
  /\bgypsum\b/i,
  /\bcalcium\s+sulfate\b/i,
  /\bcaso4\b/i,
  /\bcalcium\s+chloride\b/i,
  /\bcacl2\b/i,
  /\bepsom(?:\s+salt)?\b/i,
  /\bmagnesium\s+sulfate\b/i,
  /\bmgso4\b/i,
  /\bbaking\s+soda\b/i,
  /\bsodium\s+bicarbonate\b/i,
  /\bnahco3\b/i,
  /\b(?:table|canning|pickling|kosher)\s+salt\b/i,
  /\bsodium\s+chloride\b/i,
  /\bnacl\b/i,
  /\bchalk\b/i,
  /\bcalcium\s+carbonate\b/i,
  /\bslaked\s+lime\b/i,
  /\bcalcium\s+hydroxide\b/i,
  /\blactic\s+acid\b/i,
  /\bphosphoric\s+acid\b/i,
  /\b5\.2\s*(?:ph\s*)?stabilizer\b/i,
  /\bph\s+stabilizer\b/i,
  /\bcampden\b/i,
  /\bmetabisulfite\b/i,
  /\bpotassium\s+sorbate\b/i,
  /\bwhirlfloc\b/i,
  /\birish\s+moss\b/i,
  /\bprotafloc\b/i,
  /\bsupermoss\b/i,
  /\bbiofine\b/i,
  /\bgelatin\b/i,
  /\bisinglass\b/i,
  /\bpolyclar\b/i,
  /\bpvpp\b/i,
  /\bclarity\s*ferm\b/i,
  /\bclarex\b/i,
  /\bchitosan\b/i,
  /\bkieselsol\b/i,
  /\bsuper-?kleer\b/i,
  /\byeast\s+(?:nutrient|energizer)\b/i,
  /\bservomyces\b/i,
  /\bfermaid\b/i,
  /\bgo-?ferm\b/i,
  /\bdap\b/i,
  /\bdiammonium\s+phosphate\b/i,
  /\bantifoam\b/i,
  /\bfermcap\b/i,
  /\bfoam\s+control\b/i,
];

export function isProcessOrWaterAgent(misc: BrewfatherMisc): boolean {
  const typeStr = misc.type || '';
  if (PROCESS_TYPE_RE.test(typeStr)) return true;

  const nameStr = misc.name || '';
  return PROCESS_NAME_PATTERNS.some((re) => re.test(nameStr));
}

const TYPO_REPLACEMENTS: Array<[RegExp, string]> = [
  [/\bcacoa\b/gi, 'cacao'],
  [/\bvanila\b/gi, 'vanilla'],
  [/\bcinamon\b/gi, 'cinnamon'],
  [/\bcorriander\b/gi, 'coriander'],
  [/\bcardamon\b/gi, 'cardamom'],
  [/\braspbery\b/gi, 'raspberry'],
  [/\bbluebery\b/gi, 'blueberry'],
  [/\bstrawbery\b/gi, 'strawberry'],
  [/\bblackbery\b/gi, 'blackberry'],
];

const LOWERCASE_WORDS = new Set(['of', 'and', 'in', 'with']);

export function sanitizeAdditionName(raw: string): string {
  let cleaned = raw.replace(/\s*\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim();
  if (!cleaned) return '';

  for (const [pattern, replacement] of TYPO_REPLACEMENTS) {
    cleaned = cleaned.replace(pattern, replacement);
  }

  return cleaned
    .split(' ')
    .map((word, idx) => {
      const lower = word.toLowerCase();
      if (idx > 0 && LOWERCASE_WORDS.has(lower)) {
        return lower;
      }
      return lower.replace(/(^|[-/])([a-z])/g, (_, sep: string, ch: string) => {
        return `${sep}${ch.toUpperCase()}`;
      });
    })
    .join(' ');
}

export function buildTaproomAdditions(
  miscs: BrewfatherMisc[] | undefined
): string[] {
  if (!miscs || miscs.length === 0) return [];

  const seen = new Set<string>();
  const result: string[] = [];

  for (const misc of miscs) {
    if (!misc?.name?.trim()) continue;
    if (isProcessOrWaterAgent(misc)) continue;

    const cleaned = sanitizeAdditionName(misc.name);
    if (!cleaned) continue;

    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(cleaned);
  }

  return result;
}

const FERMENTIS_CODE_RE = /\b(US-05|S-04|W-34\/70|S-23|T-58|BE-134|K-97|S-33|WB-06)\b/i;
const LAB_PREFIX_RE =
  /^(?:fermentis|wyeast|white\s+labs|lallemand|lalbrew|omega(?:\s+yeast)?|imperial(?:\s+yeast)?|mangrove\s+jack'?s|bootleg\s+biology|escargot|safale|saflager|safbrew)\s+/i;

export function sanitizeYeastName(yeast: BrewfatherYeast): string {
  const rawName = (yeast.name || '').trim();
  const lab = (yeast.laboratory || '').trim();
  const productId = (yeast.productId || '').trim();

  const strippedName = rawName
    .replace(/\s*\([^)]*\)/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const combined = `${lab} ${rawName} ${productId}`;
  const isFermentisLike =
    /fermentis|safale|saflager|safbrew/i.test(combined);

  // Return concise strain code for Fermentis dry yeasts (e.g., "Fermentis US-05 (Safale American)" -> "US-05").
  if (isFermentisLike) {
    const idMatch = productId.match(FERMENTIS_CODE_RE);
    if (idMatch) return idMatch[1].toUpperCase();
    const nameMatch = strippedName.match(FERMENTIS_CODE_RE);
    if (nameMatch) return nameMatch[1].toUpperCase();
    if (productId) return productId;
  }

  // Also collapse standalone well-known strain codes when embedded in the name.
  const embeddedCode = strippedName.match(FERMENTIS_CODE_RE);
  if (embeddedCode && /^saf/i.test(strippedName)) {
    return embeddedCode[1].toUpperCase();
  }

  if (strippedName) {
    const withoutLab = strippedName.replace(LAB_PREFIX_RE, '').trim();
    const candidate = withoutLab || strippedName;
    // Drop trailing "-like" lab redundancy if productId already matches exactly.
    if (productId && candidate.toLowerCase() === productId.toLowerCase()) {
      return productId;
    }
    return candidate;
  }

  if (productId) return productId;
  if (lab) return lab;
  return '';
}

export function buildTaproomYeasts(
  yeasts: BrewfatherYeast[] | undefined
): string[] {
  if (!yeasts || yeasts.length === 0) return [];

  const seen = new Set<string>();
  const result: string[] = [];

  for (const yeast of yeasts) {
    const cleaned = sanitizeYeastName(yeast);
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(cleaned);
  }

  return result;
}

export function isFlakedOrOatGrain(name: string): boolean {
  return /\b(flaked|rolled|torrified)\b/i.test(name) || /\boats?\b/i.test(name);
}

export function getMashTempC(batch: BrewfatherBatch): number | null {
  const steps = batch.recipe?.mash?.steps;
  if (!Array.isArray(steps) || steps.length === 0) return null;

  for (const step of steps) {
    if (
      typeof step?.stepTemp === 'number' &&
      !Number.isNaN(step.stepTemp) &&
      step.stepTemp > 0
    ) {
      return step.stepTemp;
    }
  }

  return null;
}
