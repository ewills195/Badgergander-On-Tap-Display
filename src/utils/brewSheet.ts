import { cToF } from '../services/brewfatherApi';
import type {
  BrewfatherBatch,
  BrewfatherFermentable,
  BrewfatherHop,
  BrewfatherMisc,
  BrewfatherYeast,
  TempUnit,
} from '../types/brewfather';

export interface GristSegment {
  key: string;
  displayName: string;
  percentage: number;
  widthPct: number;
  pctLabel: string;
  hex: string;
  textColor: '#181108' | '#ffffff';
  showInlineLabel: boolean;
  showInlinePct: boolean;
}

export type ProcessCategory = 'hop' | 'misc' | 'yeast';

export interface ProcessItem {
  name: string;
  category: ProcessCategory;
}

export interface ProcessLine {
  key: string;
  tag: string | null;
  items: ProcessItem[];
}

export type ProcessStageId = 'mash_boil' | 'whirlpool' | 'fermentation' | 'packaging';

export interface ProcessStage {
  id: ProcessStageId;
  title: string;
  lines: ProcessLine[];
  weight: number;
}

const SRM_GRAIN_STOPS: Array<{ srm: number; r: number; g: number; b: number }> = [
  { srm: 2, r: 0xf5, g: 0xe0, b: 0x96 }, // #F5E096
  { srm: 10, r: 0xd9, g: 0x93, b: 0x30 }, // #D99330
  { srm: 25, r: 0xa3, g: 0x4b, b: 0x1a }, // #A34B1A
  { srm: 40, r: 0x6e, g: 0x26, b: 0x10 }, // #6E2610
  { srm: 150, r: 0x29, g: 0x13, b: 0x0d }, // #29130D
];

function toHexByte(n: number): string {
  return Math.max(0, Math.min(255, Math.round(n)))
    .toString(16)
    .padStart(2, '0');
}

export function normalizeGrainName(name: string, enabled = true): string {
  const trimmed = name.trim();
  if (!enabled || !trimmed.includes(',')) return trimmed;

  const parts = trimmed.split(',');
  if (parts.length !== 2) return trimmed;

  const left = parts[0].trim();
  const right = parts[1].trim();
  if (!left || !right) return trimmed;

  // Avoid inverting numbered/parenthetical modifiers like "Crystal, 60L"
  if (/^[\d(]/.test(right)) return trimmed;

  return `${right} ${left}`;
}

export function fermentableEbcToHex(
  colorEbc?: number | null,
  grainName?: string
): string {
  let srm: number;
  if (colorEbc != null && !Number.isNaN(colorEbc)) {
    srm = colorEbc / 1.97;
  } else {
    const label = grainName || '';
    if (/black|roast|chocolate|carafa/i.test(label)) {
      srm = 150;
    } else if (/brown|amber|biscuit|victory/i.test(label)) {
      srm = 30;
    } else if (/crystal|caramel|cara|munich|vienna/i.test(label)) {
      srm = 12;
    } else {
      srm = 2.5;
    }
  }

  const clamped = Math.max(2, Math.min(150, srm));
  for (let i = 0; i < SRM_GRAIN_STOPS.length - 1; i++) {
    const a = SRM_GRAIN_STOPS[i];
    const b = SRM_GRAIN_STOPS[i + 1];
    if (clamped >= a.srm && clamped <= b.srm) {
      const t = (clamped - a.srm) / (b.srm - a.srm);
      const r = a.r + (b.r - a.r) * t;
      const g = a.g + (b.g - a.g) * t;
      const bl = a.b + (b.b - a.b) * t;
      return `#${toHexByte(r)}${toHexByte(g)}${toHexByte(bl)}`;
    }
  }
  return '#29130d';
}

export function getAutoContrastTextColor(hex: string): '#181108' | '#ffffff' {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return '#ffffff';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.55 ? '#181108' : '#ffffff';
}

function formatPercentageLabel(pct: number): string {
  if (pct > 0 && pct < 1) return pct.toFixed(1);
  return String(Math.round(pct));
}

export function buildGristSegments(
  fermentables: BrewfatherFermentable[] | undefined,
  normalizeNames: boolean
): { segments: GristSegment[]; legendSegments: GristSegment[] } {
  if (!fermentables || fermentables.length === 0) {
    return { segments: [], legendSegments: [] };
  }

  const valid = fermentables.filter((f) => Boolean(f.name?.trim()));
  if (valid.length === 0) {
    return { segments: [], legendSegments: [] };
  }

  const totalAmount = valid.reduce((sum, f) => sum + (f.amount ?? 0), 0);
  const withPct = valid
    .map((f, idx) => {
      let pct: number;
      if (typeof f.percentage === 'number' && !Number.isNaN(f.percentage) && f.percentage >= 0) {
        pct = f.percentage;
      } else if (totalAmount > 0 && typeof f.amount === 'number' && f.amount >= 0) {
        pct = (f.amount / totalAmount) * 100;
      } else {
        pct = 100 / valid.length;
      }
      return { f, pct, idx };
    })
    .sort((a, b) => b.pct - a.pct);

  const pctSum = withPct.reduce((sum, entry) => sum + entry.pct, 0) || 100;

  const segments: GristSegment[] = withPct.map(({ f, pct, idx }) => {
    const displayName = normalizeGrainName(f.name, normalizeNames);
    const widthPct = (pct / pctSum) * 100;
    const pctLabel = formatPercentageLabel(pct);
    const hex = fermentableEbcToHex(f.color, f.name);
    const textColor = getAutoContrastTextColor(hex);
    const showInlineLabel =
      pct >= 20 && displayName.length + pctLabel.length + 2 <= pct * 0.85;
    const showInlinePct = !showInlineLabel && widthPct >= 9;

    return {
      key: `${f._id || f.name}-${idx}`,
      displayName,
      percentage: pct,
      widthPct,
      pctLabel,
      hex,
      textColor,
      showInlineLabel,
      showInlinePct,
    };
  });

  const legendSegments = segments.filter((s) => !s.showInlineLabel);
  return { segments, legendSegments };
}

export function formatYeastLabel(y: BrewfatherYeast): string {
  const name = y.name?.trim() || '';
  const lab = y.laboratory?.trim() || '';
  const productId = y.productId?.trim() || '';

  const nameLower = name.toLowerCase();
  const idLower = productId.toLowerCase();
  const labLower = lab.toLowerCase();

  const hasIdInName = Boolean(idLower && nameLower.includes(idLower));
  const nameEqualsId = Boolean(idLower && nameLower === idLower);
  const nameHasLab = Boolean(labLower && nameLower.includes(labLower));

  if (lab && productId) {
    if (nameEqualsId || !name) return `${lab} ${productId}`;
    if (hasIdInName) return nameHasLab ? name : `${lab} ${name}`;
    return `${lab} ${productId} (${name})`;
  }

  if (productId) {
    if (nameEqualsId || !name) return productId;
    if (hasIdInName) return name;
    return `${productId} (${name})`;
  }

  if (lab) {
    if (!name) return lab;
    return nameHasLab ? name : `${lab} ${name}`;
  }

  return name;
}

interface RawBucketEntry {
  groupKey: string;
  tag: string | null;
  sortOrder: number;
  sortTime: number;
  item: ProcessItem;
}

function finalizeStageLines(entries: RawBucketEntry[]): ProcessLine[] {
  const groups = new Map<
    string,
    {
      tag: string | null;
      sortOrder: number;
      sortTime: number;
      items: ProcessItem[];
      seen: Set<string>;
    }
  >();

  for (const entry of entries) {
    let group = groups.get(entry.groupKey);
    if (!group) {
      group = {
        tag: entry.tag,
        sortOrder: entry.sortOrder,
        sortTime: entry.sortTime,
        items: [],
        seen: new Set<string>(),
      };
      groups.set(entry.groupKey, group);
    }
    const itemKey = `${entry.item.category}|${entry.item.name.toLowerCase()}`;
    if (!group.seen.has(itemKey)) {
      group.seen.add(itemKey);
      group.items.push(entry.item);
    }
  }

  return Array.from(groups.entries())
    .sort(([, a], [, b]) => {
      if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
      if (a.sortTime !== b.sortTime) return b.sortTime - a.sortTime;
      return 0;
    })
    .map(([key, g]) => ({
      key,
      tag: g.tag,
      items: g.items,
    }));
}

function computeStageWeight(lines: ProcessLine[], title: string): number {
  let maxLine = title.length;
  let totalChars = 0;

  for (const line of lines) {
    const itemsText = line.items.map((i) => i.name).join(' · ');
    const lineLen = (line.tag ? line.tag.length + 1 : 0) + itemsText.length + line.items.length * 2;
    if (lineLen > maxLine) maxLine = lineLen;
    totalChars += lineLen;
  }

  return Math.max(14, Math.min(54, Math.round(maxLine * 0.65 + totalChars * 0.22 + lines.length * 2)));
}

function getDurationText(
  time: number | undefined,
  timeUnit: string | undefined,
  defaultUnit: 'd' | 'm'
): string | null {
  if (time == null || Number.isNaN(time) || time <= 0) return null;
  const unit =
    timeUnit === 'day' || timeUnit === 'days'
      ? 'd'
      : timeUnit === 'hour' || timeUnit === 'hours'
      ? 'h'
      : timeUnit === 'min' || timeUnit === 'minute' || timeUnit === 'minutes'
      ? 'm'
      : defaultUnit;
  return `${time}${unit}`;
}

export function buildProcessStages(
  batch: BrewfatherBatch,
  tempUnit: TempUnit
): ProcessStage[] {
  const hops: BrewfatherHop[] = (batch.recipe?.hops || []).filter((h) =>
    Boolean(h.name?.trim())
  );
  const miscs: BrewfatherMisc[] = (batch.recipe?.miscs || []).filter((m) => {
    if (!m.name?.trim()) return false;
    const typeLower = m.type?.toLowerCase() || '';
    return typeLower !== 'water agent' && typeLower !== 'fining';
  });
  const yeasts: BrewfatherYeast[] = (batch.recipe?.yeasts || []).filter((y) =>
    Boolean(y.name?.trim() || y.productId?.trim())
  );

  const mashBoilEntries: RawBucketEntry[] = [];
  const mashBoilKinds = new Set<'mash' | 'fwh' | 'boil'>();

  const whirlpoolEntries: RawBucketEntry[] = [];

  const fermentationEntries: RawBucketEntry[] = [];
  yeasts.forEach((y) => {
    const label = formatYeastLabel(y);
    if (!label) return;
    fermentationEntries.push({
      groupKey: 'yeast',
      tag: null,
      sortOrder: 0,
      sortTime: 0,
      item: { name: label, category: 'yeast' },
    });
  });

  const packagingRaw: Array<{
    name: string;
    category: ProcessCategory;
    useKind: 'bottling' | 'kegging' | 'other';
    timeText: string | null;
    rawTime: number;
  }> = [];

  const bucketAddition = (
    nameRaw: string,
    useRaw: string | undefined,
    time: number | undefined,
    timeUnit: string | undefined,
    category: ProcessCategory,
    tempC?: number
  ) => {
    const name = nameRaw.trim();
    const useLower = (useRaw || '').trim().toLowerCase();

    if (useLower === 'mash' || useLower === 'sparge') {
      mashBoilKinds.add('mash');
      const tag = useLower === 'sparge' ? 'Sparge' : 'Mash';
      mashBoilEntries.push({
        groupKey: `${tag}|${time ?? 0}`,
        tag,
        sortOrder: 0,
        sortTime: time ?? 0,
        item: { name, category },
      });
      return;
    }

    if (useLower === 'first wort' || useLower === 'fwh') {
      mashBoilKinds.add('fwh');
      mashBoilEntries.push({
        groupKey: `fwh|${time ?? 0}`,
        tag: 'FWH',
        sortOrder: 1,
        sortTime: time ?? 0,
        item: { name, category },
      });
      return;
    }

    if (useLower === 'boil' || (!useLower && category === 'hop')) {
      mashBoilKinds.add('boil');
      const timeVal = time != null && !Number.isNaN(time) ? time : -1;
      const tag = timeVal >= 0 ? `${timeVal}m` : 'Boil';
      mashBoilEntries.push({
        groupKey: `boil|${timeVal}`,
        tag,
        sortOrder: 2,
        sortTime: timeVal,
        item: { name, category },
      });
      return;
    }

    if (
      useLower === 'aroma' ||
      useLower === 'hopstand' ||
      useLower === 'whirlpool' ||
      useLower === 'flameout'
    ) {
      const timeVal = time != null && !Number.isNaN(time) ? time : 0;
      const hasTemp = tempC != null && !Number.isNaN(tempC) && tempC > 0;
      const tempText = hasTemp
        ? `${Math.round(tempUnit === 'F' ? cToF(tempC) : tempC)}°${tempUnit}`
        : null;
      const baseTime =
        timeVal > 0 ? `${timeVal}m` : useLower === 'flameout' ? 'FO' : 'WP';
      const tag = tempText ? `${baseTime} @ ${tempText}` : baseTime;
      whirlpoolEntries.push({
        groupKey: `wp|${timeVal}|${tempText || ''}`,
        tag,
        sortOrder: 0,
        sortTime: timeVal,
        item: { name, category },
      });
      return;
    }

    if (useLower === 'primary') {
      const dur = getDurationText(time, timeUnit, 'd');
      const tag = dur ? `1° ${dur}` : '1°';
      fermentationEntries.push({
        groupKey: `1|${dur || ''}`,
        tag,
        sortOrder: 1,
        sortTime: time ?? 0,
        item: { name, category },
      });
      return;
    }

    if (useLower === 'dry hop') {
      const dur = getDurationText(time, timeUnit, 'd');
      const tag = dur ? `DH ${dur}` : 'DH';
      fermentationEntries.push({
        groupKey: `dh|${dur || ''}`,
        tag,
        sortOrder: 2,
        sortTime: time ?? 0,
        item: { name, category },
      });
      return;
    }

    if (useLower === 'secondary') {
      const dur = getDurationText(time, timeUnit, 'd');
      const tag = dur ? `2° ${dur}` : '2°';
      fermentationEntries.push({
        groupKey: `2|${dur || ''}`,
        tag,
        sortOrder: 3,
        sortTime: time ?? 0,
        item: { name, category },
      });
      return;
    }

    if (useLower === 'tertiary') {
      const dur = getDurationText(time, timeUnit, 'd');
      const tag = dur ? `3° ${dur}` : '3°';
      fermentationEntries.push({
        groupKey: `3|${dur || ''}`,
        tag,
        sortOrder: 4,
        sortTime: time ?? 0,
        item: { name, category },
      });
      return;
    }

    if (
      useLower === 'bottling' ||
      useLower === 'kegging' ||
      useLower === 'packaging'
    ) {
      const dur = getDurationText(time, timeUnit, 'd');
      packagingRaw.push({
        name,
        category,
        useKind:
          useLower === 'bottling'
            ? 'bottling'
            : useLower === 'kegging'
            ? 'kegging'
            : 'other',
        timeText: dur,
        rawTime: time ?? 0,
      });
      return;
    }

    // Preserve any unrecognized use under Fermentation
    const fallbackLabel = useRaw?.trim() || null;
    const dur = getDurationText(time, timeUnit, 'd');
    const tag =
      fallbackLabel && dur
        ? `${fallbackLabel} ${dur}`
        : fallbackLabel || dur || null;
    fermentationEntries.push({
      groupKey: `other|${tag || ''}`,
      tag,
      sortOrder: 5,
      sortTime: time ?? 0,
      item: { name, category },
    });
  };

  for (const h of hops) {
    bucketAddition(h.name, h.use, h.time, h.timeUnit, 'hop', h.temp);
  }
  for (const m of miscs) {
    bucketAddition(m.name, m.use, m.time, m.timeUnit, 'misc');
  }

  const stages: ProcessStage[] = [];

  if (mashBoilEntries.length > 0) {
    const title =
      mashBoilKinds.size === 1 && mashBoilKinds.has('boil')
        ? 'BOIL'
        : mashBoilKinds.size === 1 && mashBoilKinds.has('mash')
        ? 'MASH'
        : 'MASH / BOIL';
    const lines = finalizeStageLines(mashBoilEntries);
    stages.push({
      id: 'mash_boil',
      title,
      lines,
      weight: computeStageWeight(lines, title),
    });
  }

  if (whirlpoolEntries.length > 0) {
    const title = 'WHIRLPOOL';
    const lines = finalizeStageLines(whirlpoolEntries);
    stages.push({
      id: 'whirlpool',
      title,
      lines,
      weight: computeStageWeight(lines, title),
    });
  }

  if (fermentationEntries.length > 0) {
    const title = 'FERMENTATION';
    const lines = finalizeStageLines(fermentationEntries);
    stages.push({
      id: 'fermentation',
      title,
      lines,
      weight: computeStageWeight(lines, title),
    });
  }

  if (packagingRaw.length > 0) {
    const kinds = new Set(packagingRaw.map((p) => p.useKind));
    const singleBottling = kinds.size === 1 && kinds.has('bottling');
    const singleKegging = kinds.size === 1 && kinds.has('kegging');
    const title = singleBottling
      ? 'BOTTLING'
      : singleKegging
      ? 'KEGGING'
      : 'PACKAGING';

    const mixedKinds = kinds.size > 1;
    const packagingEntries: RawBucketEntry[] = packagingRaw.map((p) => {
      const baseTag =
        mixedKinds && p.useKind === 'bottling'
          ? 'Bottle'
          : mixedKinds && p.useKind === 'kegging'
          ? 'Keg'
          : null;
      const tag =
        baseTag && p.timeText
          ? `${baseTag} ${p.timeText}`
          : baseTag || p.timeText || null;
      return {
        groupKey: `pkg|${tag || ''}`,
        tag,
        sortOrder: p.useKind === 'kegging' ? 1 : 0,
        sortTime: p.rawTime,
        item: { name: p.name, category: p.category },
      };
    });

    const lines = finalizeStageLines(packagingEntries);
    stages.push({
      id: 'packaging',
      title,
      lines,
      weight: computeStageWeight(lines, title),
    });
  }

  return stages;
}
