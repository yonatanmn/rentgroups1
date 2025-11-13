export interface GroupInfo {
  keyword: string;
  name: string;
  url: string;
  memberCount?: number;
  description?: string;
  topics: string[];
}

export interface ScraperOptions {
  keywords: string[];
  maxResultsPerKeyword: number;
  headful: boolean;
  slowMo: number;
}

export type OutputFormat = 'json' | 'csv';
