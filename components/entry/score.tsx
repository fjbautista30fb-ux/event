"use client";

import { useState, useEffect } from "react";
import { Badge } from "@/components/ui/badge";

interface ScoreProps {
  teamId: number;
}

export function Score({ teamId }: ScoreProps) {
  const [score, setScore] = useState<number>(0);
  const [isLoading, setIsLoading] = useState(true);

  const fetchScore = async () => {
    try {
      const response = await fetch(`/api/teams/${teamId}/score`);
      if (response.ok) {
        const data = await response.json();
        setScore(data.score || 0);
      }
    } catch (error) {
      console.error("Error fetching score:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchScore();

    // Listen for score updates from other components
    const handleScoreUpdate = () => {
      fetchScore();
    };

    window.addEventListener("score-updated", handleScoreUpdate);
    return () => {
      window.removeEventListener("score-updated", handleScoreUpdate);
    };
  }, [teamId]);

  if (isLoading) {
    return (
      <Badge variant="outline" className="text-sm font-semibold">
        Score: 0
      </Badge>
    );
  }

  return (
    <Badge variant="outline" className="text-sm font-semibold">
      Score: {score}
    </Badge>
  );
}
