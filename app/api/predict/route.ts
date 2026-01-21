import { NextRequest, NextResponse } from "next/server";
import { parseISO, isValid, format } from "date-fns";
import {
  fetchSchedule,
  fetchRollingAveragesForTeam,
} from "@/lib/nba-api";
import { predictMatchup } from "@/lib/prediction-model";
import type { PredictionResponse, MatchupPrediction } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const dateParam = searchParams.get("date");

    // Validate date parameter
    if (!dateParam) {
      return NextResponse.json(
        { error: "Date parameter is required (format: YYYY-MM-DD)" },
        { status: 400 }
      );
    }

    const targetDate = parseISO(dateParam);

    if (!isValid(targetDate)) {
      return NextResponse.json(
        { error: "Invalid date format. Use YYYY-MM-DD" },
        { status: 400 }
      );
    }

    // Fetch schedule for the target date
    const games = await fetchSchedule(targetDate);

    if (games.length === 0) {
      return NextResponse.json<PredictionResponse>({
        date: dateParam,
        games: [],
        generatedAt: new Date().toISOString(),
      });
    }

    // Generate predictions for each game
    const predictions: MatchupPrediction[] = [];

    for (const game of games) {
      try {
        // Fetch rolling averages for both teams (before the target date to prevent data leakage)
        const [homeRolling, awayRolling] = await Promise.all([
          fetchRollingAveragesForTeam(
            game.homeTeam.teamId,
            game.homeTeam.teamTricode,
            targetDate,
            10 // Last 10 games
          ),
          fetchRollingAveragesForTeam(
            game.awayTeam.teamId,
            game.awayTeam.teamTricode,
            targetDate,
            10
          ),
        ]);

        // Generate prediction
        const prediction = predictMatchup(game, homeRolling, awayRolling);
        predictions.push(prediction);
      } catch (gameError) {
        console.error(`Error predicting game ${game.gameId}:`, gameError);
        // Continue with other games even if one fails
      }
    }

    const response: PredictionResponse = {
      date: dateParam,
      games: predictions,
      generatedAt: new Date().toISOString(),
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error("Prediction API error:", error);
    return NextResponse.json(
      { error: "Failed to generate predictions. Please try again." },
      { status: 500 }
    );
  }
}
