"use client";

import { useQuery, useMutation } from "@tanstack/react-query";
import type { PredictionResponse } from "./types";
import { format } from "date-fns";

// Fetch predictions for a given date
export function usePredictions(date: Date | null) {
  return useQuery<PredictionResponse>({
    queryKey: ["predictions", date ? format(date, "yyyy-MM-dd") : null],
    queryFn: async () => {
      if (!date) throw new Error("No date selected");

      const formattedDate = format(date, "yyyy-MM-dd");
      const response = await fetch(`/api/predict?date=${formattedDate}`);

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to fetch predictions");
      }

      return response.json();
    },
    enabled: !!date,
    retry: 1,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}

// Generate and download predictions report
export function useDownloadReport() {
  return useMutation({
    mutationFn: async ({
      predictions,
      date,
    }: {
      predictions: PredictionResponse;
      date: string;
    }) => {
      const response = await fetch("/api/predict/report", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ predictions }),
      });

      if (!response.ok) {
        throw new Error("Failed to generate report");
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `nba-predictions-${date}.txt`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    },
  });
}
