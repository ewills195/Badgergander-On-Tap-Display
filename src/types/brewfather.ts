export type BatchStatus =
  | 'Planning'
  | 'Brewing'
  | 'Fermenting'
  | 'Conditioning'
  | 'Completed'
  | 'Archived';

export interface BrewfatherStyle {
  name?: string;
  category?: string;
  styleGuide?: string;
  abvMin?: number;
  abvMax?: number;
  ibuMin?: number;
  ibuMax?: number;
  colorMin?: number;
  colorMax?: number;
}

export interface BrewfatherFermentable {
  _id?: string;
  name: string;
  amount?: number;
  percentage?: number;
  color?: number;
  type?: string;
}

export interface BrewfatherHop {
  _id?: string;
  name: string;
  amount?: number;
  alpha?: number;
  time?: number;
  timeUnit?: string;
  use?: string;
  temp?: number;
}

export interface BrewfatherMisc {
  _id?: string;
  name: string;
  type?: string;
  use?: string;
  amount?: number;
  unit?: string;
  time?: number;
  timeUnit?: string;
}

export interface BrewfatherYeast {
  _id?: string;
  name: string;
  laboratory?: string;
  productId?: string;
  attenuation?: number;
  type?: string;
}

export interface BrewfatherMashStep {
  name?: string;
  stepTemp?: number;
  stepTime?: number;
  type?: string;
}

export interface BrewfatherRecipe {
  _id?: string;
  name?: string;
  author?: string;
  type?: string;
  style?: BrewfatherStyle;
  abv?: number;
  ibu?: number;
  color?: number;
  og?: number;
  fg?: number;
  boilTime?: number;
  batchSize?: number;
  mash?: {
    name?: string;
    steps?: BrewfatherMashStep[];
  };
  fermentables?: BrewfatherFermentable[];
  hops?: BrewfatherHop[];
  miscs?: BrewfatherMisc[];
  yeasts?: BrewfatherYeast[];
  notes?: string;
  tasteNotes?: string;
  teaser?: string;
  teaserText?: string;
}

export interface BrewfatherNote {
  timestamp?: number;
  note?: string;
  type?: string;
  status?: string;
}

export interface BrewfatherBatch {
  _id: string;
  name?: string;
  batchNo?: number;
  status: BatchStatus;
  brewer?: string;
  brewDate?: number;
  fermentationStartDate?: number;
  bottlingDate?: number;
  style?: string;
  abv?: number;
  measuredAbv?: number;
  ibu?: number;
  measuredIbu?: number;
  estimatedIbu?: number;
  color?: number;
  measuredColor?: number;
  estimatedColor?: number;
  og?: number;
  measuredOg?: number;
  estimatedOg?: number;
  fg?: number;
  measuredFg?: number;
  estimatedFg?: number;
  batchNotes?: string;
  tasteNotes?: string;
  tastingNotes?: string;
  teaser?: string;
  teaserText?: string;
  notes?: BrewfatherNote[];
  recipe?: BrewfatherRecipe;
  readings?: BrewfatherReading[];
}

export interface BrewfatherReading {
  time: number;
  sg?: number;
  temp?: number;
  angle?: number;
  battery?: number;
  rssi?: number;
  pressure?: number;
  comment?: string;
  type?: string;
  id?: string;
}

export type TempUnit = 'F' | 'C';
export type BatchSortOrder = 'asc' | 'desc';

export interface TaproomSettings {
  breweryName: string;
  tempUnit: TempUnit;
  refreshMinutes: number;
  batchSortOrder: BatchSortOrder;
  maxOnTap: number;
  normalizeGrainNames: boolean;
  displayZoom: number;
}

export interface TaproomData {
  completed: BrewfatherBatch[];
  conditioning: BrewfatherBatch[];
  fermenting: BrewfatherBatch[];
  brewing: BrewfatherBatch[];
  planning: BrewfatherBatch[];
  readingsByBatch: Record<string, BrewfatherReading[]>;
  fetchedAt: number;
}
