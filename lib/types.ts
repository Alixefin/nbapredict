// NBA API Response Types
export interface NBAGame {
  gameId: string;
  gameDate: string;
  gameStatus: number;
  gameStatusText: string;
  homeTeam: NBATeam;
  awayTeam: NBATeam;
}

export interface NBATeam {
  teamId: number;
  teamName: string;
  teamCity: string;
  teamTricode: string;
  wins: number;
  losses: number;
  score: number;
}

export interface TeamStats {
  teamId: number;
  teamName: string;
  teamTricode: string;
  games: GameStats[];
}

export interface GameStats {
  gameDate: string;
  pointsScored: number;
  pointsAllowed: number;
  q1Points: number;
  q2Points: number;
  q3Points: number;
  q4Points: number;
  q1PointsAllowed: number;
  q2PointsAllowed: number;
  isHome: boolean;
}

export interface RollingAverages {
  teamId: number;
  teamTricode: string;
  avgPointsScored: number;
  avgPointsAllowed: number;
  avgFirstHalfScored: number;
  avgFirstHalfAllowed: number;
  homeAvgScored: number;
  homeAvgAllowed: number;
  awayAvgScored: number;
  awayAvgAllowed: number;
  gamesAnalyzed: number;
}

// Prediction Types
export interface MatchupPrediction {
  gameId: string;
  gameDate: string;
  homeTeam: TeamPrediction;
  awayTeam: TeamPrediction;
  confidence: number;
  predictedWinner: "home" | "away";
  predictedSpread: number;
  predictedTotal: number;
}

export interface TeamPrediction {
  teamId: number;
  teamName: string;
  teamCity: string;
  teamTricode: string;
  predictedFullTimePoints: number;
  predictedFirstHalfPoints: number;
  rollingAverages: RollingAverages;
}

// API Request/Response Types
export interface PredictionRequest {
  date: string; // YYYY-MM-DD format
}

export interface PredictionResponse {
  date: string;
  games: MatchupPrediction[];
  generatedAt: string;
}

// UI State Types
export interface DateSelection {
  date: Date;
  formatted: string;
}
