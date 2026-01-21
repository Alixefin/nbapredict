"use client";

import { useState, useCallback } from "react";
import { format } from "date-fns";
import { usePredictions } from "@/lib/hooks";
import type { MatchupPrediction } from "@/lib/types";

// Skeleton loader for game cards
function GameCardSkeleton() {
  return (
    <div className="card p-5">
      <div className="flex justify-between items-start mb-4">
        <div className="skeleton h-4 w-24 rounded" />
        <div className="skeleton h-5 w-16 rounded" />
      </div>

      <div className="space-y-4">
        {/* Away team */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="skeleton h-10 w-10 rounded" />
            <div>
              <div className="skeleton h-4 w-20 rounded mb-1" />
              <div className="skeleton h-3 w-12 rounded" />
            </div>
          </div>
          <div className="text-right">
            <div className="skeleton h-6 w-12 rounded mb-1" />
            <div className="skeleton h-3 w-8 rounded" />
          </div>
        </div>

        {/* Home team */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="skeleton h-10 w-10 rounded" />
            <div>
              <div className="skeleton h-4 w-20 rounded mb-1" />
              <div className="skeleton h-3 w-12 rounded" />
            </div>
          </div>
          <div className="text-right">
            <div className="skeleton h-6 w-12 rounded mb-1" />
            <div className="skeleton h-3 w-8 rounded" />
          </div>
        </div>
      </div>

      <div className="mt-4 pt-4 border-t border-[var(--border)]">
        <div className="skeleton h-3 w-full rounded" />
      </div>
    </div>
  );
}

// Team display component
function TeamRow({
  tricode,
  city,
  name,
  predictedFT,
  predictedHT,
  isWinner,
  isHome,
}: {
  tricode: string;
  city: string;
  name: string;
  predictedFT: number;
  predictedHT: number;
  isWinner: boolean;
  isHome: boolean;
}) {
  return (
    <div className="flex items-center justify-between py-2">
      <div className="flex items-center gap-3">
        <div
          className={`
            w-10 h-10 rounded flex items-center justify-center text-sm font-bold
            ${isWinner ? "bg-[var(--accent)] text-white" : "bg-[var(--surface-elevated)] text-[var(--text-secondary)]"}
          `}
        >
          {tricode}
        </div>
        <div>
          <p className={`font-semibold ${isWinner ? "text-[var(--text-primary)]" : "text-[var(--text-secondary)]"}`}>
            {city} {name}
          </p>
          <p className="text-xs text-[var(--text-muted)]">
            {isHome ? "Home" : "Away"}
          </p>
        </div>
      </div>
      <div className="text-right">
        <p className={`text-xl font-bold ${isWinner ? "text-[var(--text-primary)]" : "text-[var(--text-secondary)]"}`}>
          {predictedFT.toFixed(1)}
        </p>
        <p className="text-xs text-[var(--text-muted)]">
          HT: {predictedHT.toFixed(1)}
        </p>
      </div>
    </div>
  );
}

// Game card component
function GameCard({ prediction }: { prediction: MatchupPrediction }) {
  const homeWins = prediction.predictedWinner === "home";

  return (
    <div className="card card-hover p-5">
      <div className="flex justify-between items-start mb-3">
        <span className="text-xs text-[var(--text-muted)] uppercase tracking-wide">
          Game #{prediction.gameId.slice(-4)}
        </span>
        <span
          className={`
            text-xs font-medium px-2 py-0.5 rounded
            ${prediction.confidence >= 0.7 ? "bg-[var(--success)]/20 text-[var(--success)]" : prediction.confidence >= 0.5 ? "bg-[var(--warning)]/20 text-[var(--warning)]" : "bg-[var(--text-muted)]/20 text-[var(--text-muted)]"}
          `}
        >
          {(prediction.confidence * 100).toFixed(0)}% conf.
        </span>
      </div>

      <div className="space-y-1">
        <TeamRow
          tricode={prediction.awayTeam.teamTricode}
          city={prediction.awayTeam.teamCity}
          name={prediction.awayTeam.teamName}
          predictedFT={prediction.awayTeam.predictedFullTimePoints}
          predictedHT={prediction.awayTeam.predictedFirstHalfPoints}
          isWinner={!homeWins}
          isHome={false}
        />
        <TeamRow
          tricode={prediction.homeTeam.teamTricode}
          city={prediction.homeTeam.teamCity}
          name={prediction.homeTeam.teamName}
          predictedFT={prediction.homeTeam.predictedFullTimePoints}
          predictedHT={prediction.homeTeam.predictedFirstHalfPoints}
          isWinner={homeWins}
          isHome={true}
        />
      </div>

      <div className="mt-4 pt-4 border-t border-[var(--border)] flex justify-between text-xs text-[var(--text-muted)]">
        <span>Spread: {prediction.predictedSpread.toFixed(1)}</span>
        <span>Total: {prediction.predictedTotal.toFixed(1)}</span>
      </div>
    </div>
  );
}

// Loading spinner
function LoadingSpinner({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
  const sizeClasses = {
    sm: "w-4 h-4",
    md: "w-6 h-6",
    lg: "w-8 h-8",
  };

  return (
    <svg
      className={`animate-spin ${sizeClasses[size]}`}
      fill="none"
      viewBox="0 0 24 24"
    >
      <circle
        className="opacity-25"
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="4"
      />
      <path
        className="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
      />
    </svg>
  );
}

// Empty state component
function EmptyState({ message }: { message: string }) {
  return (
    <div className="card p-12 text-center">
      <svg
        className="w-16 h-16 mx-auto mb-4 text-[var(--text-muted)]"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={1.5}
          d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
        />
      </svg>
      <p className="text-[var(--text-secondary)]">{message}</p>
    </div>
  );
}

// Error state component
function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="card p-12 text-center border-[var(--error)]/30">
      <svg
        className="w-16 h-16 mx-auto mb-4 text-[var(--error)]"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={1.5}
          d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
        />
      </svg>
      <p className="text-[var(--error)] mb-4">{message}</p>
      <button onClick={onRetry} className="btn btn-primary">
        Try Again
      </button>
    </div>
  );
}

// Main page component
export default function Home() {
  const [selectedDate, setSelectedDate] = useState<Date>(() => new Date());
  const formattedDate = format(selectedDate, "yyyy-MM-dd");

  const {
    data: predictions,
    isLoading,
    isError,
    error,
    refetch,
  } = usePredictions(selectedDate);

  const handleDateChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const newDate = new Date(e.target.value + "T12:00:00");
      setSelectedDate(newDate);
    },
    []
  );

  return (
    <main className="min-h-screen py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <header className="mb-8">
          <h1 className="text-3xl font-bold text-[var(--text-primary)] mb-2">
            NBA Prediction Engine
          </h1>
          <p className="text-[var(--text-secondary)]">
            Statistical score predictions based on rolling team performance
          </p>
        </header>

        {/* Controls */}
        <div className="card p-4 mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-3">
              <label
                htmlFor="date-picker"
                className="text-sm font-medium text-[var(--text-secondary)]"
              >
                Select Date:
              </label>
              <input
                id="date-picker"
                type="date"
                value={formattedDate}
                onChange={handleDateChange}
                className="input"
              />
            </div>

            <button
              onClick={() => refetch()}
              disabled={isLoading}
              className="btn btn-primary"
            >
              {isLoading ? (
                <>
                  <LoadingSpinner size="sm" />
                  Loading...
                </>
              ) : (
                <>
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                    />
                  </svg>
                  Refresh
                </>
              )}
            </button>
          </div>
        </div>

        {/* Stats Summary */}
        {predictions && predictions.games.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
            <div className="card p-4 text-center">
              <p className="text-2xl font-bold text-[var(--accent)]">
                {predictions.games.length}
              </p>
              <p className="text-xs text-[var(--text-muted)] uppercase tracking-wide">
                Games
              </p>
            </div>
            <div className="card p-4 text-center">
              <p className="text-2xl font-bold text-[var(--text-primary)]">
                {(
                  predictions.games.reduce((sum, g) => sum + g.predictedTotal, 0) /
                  predictions.games.length
                ).toFixed(1)}
              </p>
              <p className="text-xs text-[var(--text-muted)] uppercase tracking-wide">
                Avg Total
              </p>
            </div>
            <div className="card p-4 text-center">
              <p className="text-2xl font-bold text-[var(--text-primary)]">
                {(
                  predictions.games.reduce((sum, g) => sum + g.predictedSpread, 0) /
                  predictions.games.length
                ).toFixed(1)}
              </p>
              <p className="text-xs text-[var(--text-muted)] uppercase tracking-wide">
                Avg Spread
              </p>
            </div>
            <div className="card p-4 text-center">
              <p className="text-2xl font-bold text-[var(--success)]">
                {(
                  (predictions.games.reduce((sum, g) => sum + g.confidence, 0) /
                    predictions.games.length) *
                  100
                ).toFixed(0)}%
              </p>
              <p className="text-xs text-[var(--text-muted)] uppercase tracking-wide">
                Avg Confidence
              </p>
            </div>
          </div>
        )}

        {/* Game Cards Grid */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-[var(--text-primary)]">
              Game Predictions
            </h2>
            {predictions && (
              <span className="text-sm text-[var(--text-muted)]">
                Generated at {new Date(predictions.generatedAt).toLocaleTimeString()}
              </span>
            )}
          </div>

          {/* Loading State */}
          {isLoading && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <GameCardSkeleton key={i} />
              ))}
            </div>
          )}

          {/* Error State */}
          {isError && (
            <ErrorState
              message={error?.message || "Failed to load predictions"}
              onRetry={() => refetch()}
            />
          )}

          {/* Empty State */}
          {!isLoading && !isError && predictions?.games.length === 0 && (
            <EmptyState message="No games scheduled for this date" />
          )}

          {/* Game Cards */}
          {!isLoading && !isError && predictions && predictions.games.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {predictions.games.map((prediction) => (
                <GameCard key={prediction.gameId} prediction={prediction} />
              ))}
            </div>
          )}
        </section>

        {/* Footer */}
        <footer className="mt-12 pt-8 border-t border-[var(--border)] text-center">
          <p className="text-sm text-[var(--text-muted)]">
            Predictions based on rolling 10-game averages with home/away splits.
            <br />
            Data sourced from NBA Stats API. For informational purposes only.
          </p>
        </footer>
      </div>
    </main>
  );
}
