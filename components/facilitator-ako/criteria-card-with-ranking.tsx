"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { Trophy } from "lucide-react";
import { CriteriaCard } from "./criteria-card";
import { CriteriaRankingModal } from "./criteria-ranking-modal";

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
  is_active: boolean;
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

interface CriteriaCardWithRankingProps {
  criterion: Criteria;
  participants: Participant[];
  scoresData: SerializedScores;
  allJudges: Array<{ id: number; name: string }>;
  children: React.ReactNode;
}

export function CriteriaCardWithRanking({
  criterion,
  participants,
  scoresData,
  allJudges,
  children,
}: CriteriaCardWithRankingProps) {
  const [isModalOpen, setIsModalOpen] = React.useState(false);

  return (
    <>
      <div className="relative">
        <CriteriaCard criterion={criterion}>
          <div className="flex items-center justify-between mb-4">
            <div className="flex-1"></div>
            <Button
              onClick={() => setIsModalOpen(true)}
              variant="outline"
              size="sm"
              className="flex items-center gap-2"
            >
              <Trophy className="h-4 w-4" />
              View Ranking
            </Button>
          </div>
          {children}
        </CriteriaCard>
      </div>

      <CriteriaRankingModal
        open={isModalOpen}
        onOpenChange={setIsModalOpen}
        criterion={criterion}
        participants={participants}
        scoresData={scoresData}
        allJudges={allJudges}
      />
    </>
  );
}
