export interface Review {
  id: string;
  source: 'AppStore' | 'PlayStore' | 'Unknown';
  date: Date;
  rating: number;
  title?: string;
  text: string;
  version?: string;
}

export interface ThemingResult {
  topThemes: string[];
  quotes: string[];
  actionIdeas: string[];
}

