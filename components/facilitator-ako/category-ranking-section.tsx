"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { Trophy } from "lucide-react";
import { OverallRankingModal } from "./overall-ranking-modal";

interface Participant {
  id: number;
  name: string;
  candidate_no: number;
  pageantCategory: {
    id: number;
    category: string;
  };
}

interface Criteria {
  id: number;
  citerion: string;
  points: number;
  rubric: {
    id: number;
    rubric: string;
  };
}

interface JudgeScore {
  id: number;
  score: number | null;
  judge_id: number;
  participant_id: number;
  criteria_id: number;
}

// Serialized format for scores
type SerializedScores = Array<{
  criteriaId: number;
  participantId: number;
  judgeId: number;
  score: JudgeScore;
}>;

interface CategoryRankingSectionProps {
  categoryId: number;
  categoryName: string;
  participants: Participant[];
  allCriteria: Criteria[];
  scoresData: SerializedScores;
  allJudges: Array<{ id: number; name: string }>;
  children: React.ReactNode;
}

export function CategoryRankingSection({
  categoryId,
  categoryName,
  participants,
  allCriteria,
  scoresData,
  allJudges,
  children,
}: CategoryRankingSectionProps) {
  const [isModalOpen, setIsModalOpen] = React.useState(false);

  return (
    <>
      <div className="space-y-6">
        <div className="border-b pb-2 pl-4 flex items-center justify-between">
          <h2 className="text-2xl font-bold">{categoryName}</h2>
          <Button
            onClick={() => setIsModalOpen(true)}
            variant="outline"
            className="flex items-center gap-2"
          >
            <Trophy className="h-4 w-4" />
            View Overall Ranking
          </Button>
        </div>
        {children}
      </div>

      <OverallRankingModal
        open={isModalOpen}
        onOpenChange={setIsModalOpen}
        categoryName={categoryName}
        participants={participants}
        criteria={allCriteria}
        scoresData={scoresData}
        allJudges={allJudges}
      />
    </>
  );
}
