"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface Ranking {
  team_id: number;
  team_name: string;
  access_code: string;
  score: number;
  correct_answers: number;
}

export default function RankingPage() {
  const [rankings, setRankings] = useState<Ranking[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchRankings = async () => {
    try {
      setIsLoading(true);
      const response = await fetch("/api/ranking");
      if (response.ok) {
        const data = await response.json();
        setRankings(data);
      } else {
        console.error("Failed to fetch rankings");
      }
    } catch (error) {
      console.error("Error fetching rankings:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    // Fetch rankings on mount
    fetchRankings();

    // Listen for answer-submitted event via localStorage (works across tabs)
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === "answer-submitted-timestamp") {
        console.log(
          "Answer submitted event received (from another tab), refetching rankings..."
        );
        fetchRankings();
      }
    };

    // Listen for localStorage changes (works across tabs)
    window.addEventListener("storage", handleStorageChange);

    // Also listen for same-tab custom events
    const handleAnswerSubmitted = () => {
      console.log(
        "Answer submitted event received (same tab), refetching rankings..."
      );
      fetchRankings();
    };

    window.addEventListener("answer-submitted", handleAnswerSubmitted);

    // Poll localStorage for changes in the same tab (since storage event doesn't fire in same tab)
    const pollInterval = setInterval(() => {
      const lastUpdate = localStorage.getItem("answer-submitted-timestamp");
      const lastKnownUpdate = sessionStorage.getItem("last-ranking-update");

      if (lastUpdate && lastUpdate !== lastKnownUpdate) {
        console.log(
          "Answer submitted detected (same tab polling), refetching rankings..."
        );
        sessionStorage.setItem("last-ranking-update", lastUpdate);
        fetchRankings();
      }
    }, 500); // Check every 500ms

    return () => {
      window.removeEventListener("storage", handleStorageChange);
      window.removeEventListener("answer-submitted", handleAnswerSubmitted);
      clearInterval(pollInterval);
    };
  }, []);

  const getSoftColor = (index: number) => {
    if (index === 0) return "bg-amber-50 border-amber-100";
    if (index === 1) return "bg-slate-50 border-slate-100";
    if (index === 2) return "bg-orange-50 border-orange-100";
    return "bg-white border-gray-100";
  };

  return (
    <div className="container mx-auto p-4 max-w-2xl">
      <Card className="border border-gray-200 shadow-sm">
        <CardHeader className="pb-4">
          <CardTitle className="text-xl font-medium text-gray-700">
            Rankings
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8">
              <div className="inline-block animate-spin rounded-full h-6 w-6 border-2 border-gray-300 border-t-gray-600"></div>
              <p className="mt-3 text-sm text-gray-500">Loading...</p>
            </div>
          ) : rankings.length === 0 ? (
            <div className="text-center py-8 text-gray-400 text-sm">
              No rankings available yet
            </div>
          ) : (
            <div className="space-y-2">
              {rankings.map((team, index) => (
                <div
                  key={team.team_id}
                  className={`flex items-center justify-between px-4 py-3 rounded-md border ${getSoftColor(
                    index
                  )} transition-colors hover:border-gray-200`}
                >
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <span className="text-sm font-medium text-gray-500 w-6">
                      {index + 1}
                    </span>
                    <span className="text-base text-gray-700 truncate">
                      {team.team_name}
                    </span>
                  </div>
                  <span className="text-lg font-semibold text-gray-800 ml-4">
                    {team.score}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
