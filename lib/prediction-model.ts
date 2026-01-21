import * as ss from "simple-statistics";
import type {
  RollingAverages,
  MatchupPrediction,
  TeamPrediction,
  NBAGame,
} from "./types";

// Halftime coefficients derived from historical data
// Represents the typical ratio of 1st half points to full game points
const HALFTIME_COEFFICIENTS = {
  home: {
    q1Ratio: 0.24, // ~24% of total points in Q1
    q2Ratio: 0.24, // ~24% in Q2
    firstHalfRatio: 0.48,
  },
  away: {
    q1Ratio: 0.235,
    q2Ratio: 0.245,
    firstHalfRatio: 0.48,
  },
};

// Home court advantage factor (typically 2-3 points)
const HOME_COURT_ADVANTAGE = 2.5;

// Pace adjustment (league average possessions per game)
const LEAGUE_AVG_PACE = 100;

interface PredictionInput {
  homeRolling: RollingAverages;
  awayRolling: RollingAverages;
}

// Main prediction function using weighted linear combination
export function predictMatchup(
  game: NBAGame,
  homeRolling: RollingAverages,
  awayRolling: RollingAverages
): MatchupPrediction {
  const input: PredictionInput = { homeRolling, awayRolling };

  // Predict full-time scores
  const homeFullTime = predictFullTimePoints(input, "home");
  const awayFullTime = predictFullTimePoints(input, "away");

  // Predict first-half scores
  const homeFirstHalf = predictFirstHalfPoints(homeFullTime, "home");
  const awayFirstHalf = predictFirstHalfPoints(awayFullTime, "away");

  // Calculate confidence based on sample size and variance
  const confidence = calculateConfidence(homeRolling, awayRolling);

  // Determine winner and spread
  const predictedWinner = homeFullTime > awayFullTime ? "home" : "away";
  const predictedSpread = Math.abs(homeFullTime - awayFullTime);
  const predictedTotal = homeFullTime + awayFullTime;

  return {
    gameId: game.gameId,
    gameDate: game.gameDate,
    homeTeam: {
      teamId: game.homeTeam.teamId,
      teamName: game.homeTeam.teamName,
      teamCity: game.homeTeam.teamCity,
      teamTricode: game.homeTeam.teamTricode,
      predictedFullTimePoints: Math.round(homeFullTime * 10) / 10,
      predictedFirstHalfPoints: Math.round(homeFirstHalf * 10) / 10,
      rollingAverages: homeRolling,
    },
    awayTeam: {
      teamId: game.awayTeam.teamId,
      teamName: game.awayTeam.teamName,
      teamCity: game.awayTeam.teamCity,
      teamTricode: game.awayTeam.teamTricode,
      predictedFullTimePoints: Math.round(awayFullTime * 10) / 10,
      predictedFirstHalfPoints: Math.round(awayFirstHalf * 10) / 10,
      rollingAverages: awayRolling,
    },
    confidence: Math.round(confidence * 100) / 100,
    predictedWinner,
    predictedSpread: Math.round(predictedSpread * 10) / 10,
    predictedTotal: Math.round(predictedTotal * 10) / 10,
  };
}

// Predict full-time points using weighted combination of factors
function predictFullTimePoints(
  input: PredictionInput,
  side: "home" | "away"
): number {
  const { homeRolling, awayRolling } = input;

  if (side === "home") {
    // Home team scoring prediction
    // Factors: Home team's home scoring avg, away team's away defensive avg
    const offenseFactor = homeRolling.homeAvgScored;
    const defenseFactor = awayRolling.awayAvgAllowed;

    // Weighted combination (60% offense, 40% opponent defense)
    const baseScore = offenseFactor * 0.6 + defenseFactor * 0.4;

    // Apply home court advantage
    return baseScore + HOME_COURT_ADVANTAGE;
  } else {
    // Away team scoring prediction
    const offenseFactor = awayRolling.awayAvgScored;
    const defenseFactor = homeRolling.homeAvgAllowed;

    // Weighted combination
    const baseScore = offenseFactor * 0.6 + defenseFactor * 0.4;

    // Away teams typically score less
    return baseScore - HOME_COURT_ADVANTAGE * 0.5;
  }
}

// Predict first-half points based on full-time prediction
function predictFirstHalfPoints(
  fullTimePoints: number,
  side: "home" | "away"
): number {
  const coefficients = HALFTIME_COEFFICIENTS[side];
  return fullTimePoints * coefficients.firstHalfRatio;
}

// Calculate prediction confidence based on data quality
function calculateConfidence(
  homeRolling: RollingAverages,
  awayRolling: RollingAverages
): number {
  // Base confidence starts at 50%
  let confidence = 0.5;

  // Add confidence based on sample size (max 20% bonus for 10+ games each)
  const sampleBonus =
    Math.min(homeRolling.gamesAnalyzed, 10) / 10 * 0.1 +
    Math.min(awayRolling.gamesAnalyzed, 10) / 10 * 0.1;
  confidence += sampleBonus;

  // Add confidence if teams have clear offensive/defensive identities
  const homeOffenseStrength = Math.abs(homeRolling.avgPointsScored - 110) / 20;
  const awayOffenseStrength = Math.abs(awayRolling.avgPointsScored - 110) / 20;
  const identityBonus =
    Math.min(homeOffenseStrength + awayOffenseStrength, 0.2);
  confidence += identityBonus;

  return Math.min(confidence, 0.85); // Cap at 85%
}

// Advanced prediction using simple linear regression
export function predictWithRegression(
  historicalGames: Array<{
    homeOffense: number;
    homeDefense: number;
    awayOffense: number;
    awayDefense: number;
    homeScore: number;
    awayScore: number;
  }>,
  currentMatchup: PredictionInput
): { homeScore: number; awayScore: number } {
  if (historicalGames.length < 10) {
    // Fall back to simple prediction if not enough data
    return {
      homeScore: predictFullTimePoints(currentMatchup, "home"),
      awayScore: predictFullTimePoints(currentMatchup, "away"),
    };
  }

  // Prepare data for regression
  const homeX = historicalGames.map((g) => [g.homeOffense, g.awayDefense]);
  const homeY = historicalGames.map((g) => g.homeScore);

  const awayX = historicalGames.map((g) => [g.awayOffense, g.homeDefense]);
  const awayY = historicalGames.map((g) => g.awayScore);

  // Simple linear regression for home score
  const homeRegression = ss.linearRegression(
    homeX.map((x, i) => [x[0] * 0.6 + x[1] * 0.4, homeY[i]])
  );

  const awayRegression = ss.linearRegression(
    awayX.map((x, i) => [x[0] * 0.6 + x[1] * 0.4, awayY[i]])
  );

  // Predict current matchup
  const homeInput =
    currentMatchup.homeRolling.homeAvgScored * 0.6 +
    currentMatchup.awayRolling.awayAvgAllowed * 0.4;

  const awayInput =
    currentMatchup.awayRolling.awayAvgScored * 0.6 +
    currentMatchup.homeRolling.homeAvgAllowed * 0.4;

  const homePredicted =
    homeRegression.m * homeInput + homeRegression.b + HOME_COURT_ADVANTAGE;
  const awayPredicted =
    awayRegression.m * awayInput + awayRegression.b - HOME_COURT_ADVANTAGE * 0.5;

  return {
    homeScore: Math.max(80, Math.min(140, homePredicted)),
    awayScore: Math.max(80, Math.min(140, awayPredicted)),
  };
}

// Generate downloadable prediction report
export function generatePredictionReport(
  predictions: MatchupPrediction[]
): string {
  const lines: string[] = [
    "NBA PREDICTION ENGINE - GAME PREDICTIONS",
    "========================================",
    "",
    `Generated: ${new Date().toISOString()}`,
    `Date: ${predictions[0]?.gameDate || "N/A"}`,
    `Total Games: ${predictions.length}`,
    "",
    "----------------------------------------",
    "",
  ];

  for (const pred of predictions) {
    lines.push(`${pred.awayTeam.teamCity} ${pred.awayTeam.teamName} @ ${pred.homeTeam.teamCity} ${pred.homeTeam.teamName}`);
    lines.push(`Game ID: ${pred.gameId}`);
    lines.push("");
    lines.push("FULL-TIME PREDICTION:");
    lines.push(`  ${pred.awayTeam.teamTricode}: ${pred.awayTeam.predictedFullTimePoints} pts`);
    lines.push(`  ${pred.homeTeam.teamTricode}: ${pred.homeTeam.predictedFullTimePoints} pts`);
    lines.push("");
    lines.push("FIRST-HALF PREDICTION:");
    lines.push(`  ${pred.awayTeam.teamTricode}: ${pred.awayTeam.predictedFirstHalfPoints} pts`);
    lines.push(`  ${pred.homeTeam.teamTricode}: ${pred.homeTeam.predictedFirstHalfPoints} pts`);
    lines.push("");
    lines.push(`Predicted Winner: ${pred.predictedWinner === "home" ? pred.homeTeam.teamTricode : pred.awayTeam.teamTricode}`);
    lines.push(`Predicted Spread: ${pred.predictedSpread}`);
    lines.push(`Predicted Total: ${pred.predictedTotal}`);
    lines.push(`Confidence: ${(pred.confidence * 100).toFixed(0)}%`);
    lines.push("");
    lines.push("ROLLING AVERAGES (Last 10 Games):");
    lines.push(`  ${pred.homeTeam.teamTricode} (Home): ${pred.homeTeam.rollingAverages.avgPointsScored} PPG, ${pred.homeTeam.rollingAverages.gamesAnalyzed} games analyzed`);
    lines.push(`  ${pred.awayTeam.teamTricode} (Away): ${pred.awayTeam.rollingAverages.avgPointsScored} PPG, ${pred.awayTeam.rollingAverages.gamesAnalyzed} games analyzed`);
    lines.push("");
    lines.push("----------------------------------------");
    lines.push("");
  }

  return lines.join("\n");
}
