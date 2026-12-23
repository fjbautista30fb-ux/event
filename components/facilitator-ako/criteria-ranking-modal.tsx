"use client";

import * as React from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Printer } from "lucide-react";
import { CriteriaRankingPrint } from "./criteria-ranking-print";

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

interface CriteriaRankingModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  criterion: Criteria;
  participants: Participant[];
  scoresData: SerializedScores;
  allJudges: Array<{ id: number; name: string }>;
}

export function CriteriaRankingModal({
  open,
  onOpenChange,
  criterion,
  participants,
  scoresData,
  allJudges,
}: CriteriaRankingModalProps) {
  // Reconstruct scoresMap from serialized data for this criteria only
  const participantScoresMap = React.useMemo(() => {
    const map = new Map<number, Map<number, JudgeScore>>();

    scoresData
      .filter(({ criteriaId }) => criteriaId === criterion.id)
      .forEach(({ participantId, judgeId, score }) => {
        if (!map.has(participantId)) {
          map.set(participantId, new Map());
        }
        const judgeMap = map.get(participantId)!;
        judgeMap.set(judgeId, score);
      });

    return map;
  }, [scoresData, criterion.id]);

  // Calculate ranking for each participant
  const participantsWithRanking = React.useMemo(() => {
    return participants.map((participant) => {
      const judgeScoresMap =
        participantScoresMap.get(participant.id) || new Map();

      // Calculate average across all judges
      let totalScore = 0;
      const scores: Array<{
        judgeId: number;
        judgeName: string;
        score: number | null;
      }> = [];

      allJudges.forEach((judge) => {
        const score = judgeScoresMap.get(judge.id);
        const scoreValue = score?.score ?? null;
        scores.push({
          judgeId: judge.id,
          judgeName: judge.name,
          score: scoreValue,
        });
        if (scoreValue !== null && scoreValue !== undefined) {
          totalScore += scoreValue;
        }
      });

      const average = allJudges.length > 0 ? totalScore / allJudges.length : 0;

      return {
        participant,
        average,
        scores,
      };
    });
  }, [participants, participantScoresMap, allJudges]);

  // Sort by average descending
  const sortedRankings = React.useMemo(() => {
    return [...participantsWithRanking].sort((a, b) => b.average - a.average);
  }, [participantsWithRanking]);

  const printContentRef = React.useRef<HTMLDivElement>(null);

  const handlePrint = () => {
    if (!printContentRef.current) return;

    const printContent = printContentRef.current.innerHTML;
    const printWindow = window.open("", "_blank");
    if (printWindow) {
      printWindow.document.write(`
        <!DOCTYPE html>
        <html>
          <head>
            <title>Criteria Ranking - ${criterion.citerion}</title>
            <style>
              @page {
                size: A4;
                margin: 1cm;
              }
              body {
                font-family: Arial, sans-serif;
                margin: 0;
                padding: 20px;
              }
              table {
                width: 100%;
                border-collapse: collapse;
                margin-bottom: 20px;
              }
              th, td {
                border: 1px solid #000;
                padding: 8px;
                text-align: left;
              }
              th {
                background-color: #f0f0f0;
                font-weight: bold;
              }
              .text-center {
                text-align: center;
              }
              .font-bold {
                font-weight: bold;
              }
            </style>
          </head>
          <body>
            ${printContent}
          </body>
        </html>
      `);
      printWindow.document.close();
      printWindow.focus();
      setTimeout(() => {
        printWindow.print();
        printWindow.close();
      }, 250);
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="!max-w-[98vw] !w-[98vw] max-h-[95vh] h-[95vh] p-0 gap-0 flex flex-col">
          <div className="p-6 pb-4 border-b flex items-center justify-between no-print">
            <DialogHeader>
              <DialogTitle>Criteria Ranking - {criterion.citerion}</DialogTitle>
              <DialogDescription>
                Participants ranked by average score across all judges (Max
                Points: {criterion.points})
              </DialogDescription>
            </DialogHeader>
            <Button
              onClick={handlePrint}
              variant="outline"
              className="flex items-center gap-2"
            >
              <Printer className="h-4 w-4" />
              Print
            </Button>
          </div>

          {/* Hidden print content */}
          <div ref={printContentRef} className="hidden">
            <CriteriaRankingPrint
              criterion={criterion}
              participants={participants}
              scoresData={scoresData}
              allJudges={allJudges}
            />
          </div>

          <div className="flex-1 overflow-auto px-6 pb-6 no-print">
            {sortedRankings.length > 0 ? (
              <div className="overflow-x-auto">
                <div className="min-w-full inline-block">
                  <Table>
                    <TableHeader className="sticky top-0 bg-background z-10">
                      <TableRow>
                        <TableHead className="w-20 sticky left-0 bg-background z-20">
                          Rank
                        </TableHead>
                        <TableHead className="w-24 sticky left-20 bg-background z-20">
                          Candidate
                        </TableHead>
                        <TableHead className="min-w-[200px]">
                          Participant
                        </TableHead>
                        {allJudges.map((judge) => (
                          <TableHead
                            key={judge.id}
                            className="text-center min-w-[120px]"
                          >
                            {judge.name}
                          </TableHead>
                        ))}
                        <TableHead className="text-center font-bold w-32 sticky right-0 bg-background z-20">
                          Average
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {sortedRankings.map((ranking, index) => (
                        <TableRow key={ranking.participant.id}>
                          <TableCell className="sticky left-0 bg-background z-10">
                            <Badge
                              variant={
                                index === 0
                                  ? "default"
                                  : index === 1
                                  ? "secondary"
                                  : index === 2
                                  ? "outline"
                                  : "outline"
                              }
                              className={
                                index === 0
                                  ? "bg-yellow-500 text-white"
                                  : index === 1
                                  ? "bg-gray-400 text-white"
                                  : index === 2
                                  ? "bg-amber-600 text-white"
                                  : ""
                              }
                            >
                              {index + 1}
                            </Badge>
                          </TableCell>
                          <TableCell className="sticky left-20 bg-background z-10">
                            <Badge
                              variant="default"
                              className="text-lg w-8 h-8 flex items-center justify-center rounded-full"
                            >
                              {ranking.participant.candidate_no}
                            </Badge>
                          </TableCell>
                          <TableCell className="font-medium">
                            {ranking.participant.name}
                          </TableCell>
                          {ranking.scores.map((scoreData) => (
                            <TableCell
                              key={scoreData.judgeId}
                              className="text-center"
                            >
                              {scoreData.score !== null &&
                              scoreData.score !== undefined ? (
                                <div className="flex flex-col items-center gap-1">
                                  <Badge
                                    variant="outline"
                                    className="bg-green-50 text-green-700 border-green-200"
                                  >
                                    Scored
                                  </Badge>
                                  <span className="text-sm font-semibold text-green-700">
                                    {scoreData.score.toFixed(1)}
                                  </span>
                                </div>
                              ) : (
                                <Badge
                                  variant="outline"
                                  className="bg-gray-50 text-gray-500 border-gray-200"
                                >
                                  Pending
                                </Badge>
                              )}
                            </TableCell>
                          ))}
                          <TableCell className="text-center sticky right-0 bg-background z-10">
                            <span className="text-lg font-bold text-primary">
                              {ranking.average.toFixed(2)}
                            </span>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-8">
                No participants available for ranking
              </p>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
