"use client";

import { useQuery } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { CriteriaCardWithRanking } from "@/components/facilitator-ako/criteria-card-with-ranking";
import { ParticipantRow } from "@/components/facilitator-ako/participant-row";
import { FacilitatorAKOListener } from "@/components/facilitator-ako/facilitator-ako-listener";
import { CategoryRankingSection } from "@/components/facilitator-ako/category-ranking-section";

interface Participant {
  id: number;
  name: string;
  candidate_no: number;
  is_active: boolean;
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

interface Rubric {
  rubricId: number;
  rubricName: string;
  criteria: Criteria[];
}

interface CategoryData {
  categoryId: number;
  categoryName: string;
  participants: Participant[];
  rubrics: Rubric[];
  criteria: Criteria[];
}

type SerializedScores = Array<{
  criteriaId: number;
  participantId: number;
  judgeId: number;
  score: {
    id: number;
    judge_id: number;
    participant_id: number;
    criteria_id: number;
    score: number | null;
    judge: {
      id: number;
      name: string;
    };
    participant: {
      id: number;
      name: string;
      candidate_no: number;
      pageantCategory: {
        id: number;
        category: string;
      };
    };
    criteria: {
      id: number;
      citerion: string;
      points: number;
      rubric: {
        id: number;
        rubric: string;
      };
    };
  };
}>;

interface FacilitatorAKOData {
  organizedData: CategoryData[];
  scoresDataMap: Record<string, SerializedScores>;
  allJudges: Array<{ id: number; name: string }>;
}

interface FacilitatorAKOClientProps {
  initialData: FacilitatorAKOData;
}

async function fetchFacilitatorAKOData(): Promise<FacilitatorAKOData> {
  const response = await fetch("/api/facilitator-ako/scoring-data", {
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Failed to fetch facilitator-ako scoring data");
  }

  return response.json();
}

export function FacilitatorAKOClient({
  initialData,
}: FacilitatorAKOClientProps) {
  const { data, isLoading, error } = useQuery<FacilitatorAKOData>({
    queryKey: ["facilitator-ako-scoring"],
    queryFn: fetchFacilitatorAKOData,
    initialData,
    staleTime: 0, // Always consider data stale to allow refetching
    refetchOnWindowFocus: false,
    refetchOnMount: true,
    refetchOnReconnect: true,
  });

  if (error) {
    return (
      <div className="min-h-screen bg-zinc-50 font-sans dark:bg-black flex items-center justify-center">
        <div className="text-center">
          <p className="text-destructive text-lg">
            Error loading facilitator-ako scoring data
          </p>
          <p className="text-muted-foreground text-sm mt-2">
            {error instanceof Error ? error.message : "Unknown error"}
          </p>
        </div>
      </div>
    );
  }

  const facilitatorData = data || initialData;
  const organizedData = facilitatorData.organizedData || [];
  const scoresDataMap = facilitatorData.scoresDataMap || {};
  const allJudges = facilitatorData.allJudges || [];

  // Create a map for quick lookup: criteria_id -> participant_id -> judge_id -> score
  const scoresMap = new Map<
    number,
    Map<number, Map<number, SerializedScores[0]["score"]>>
  >();

  Object.values(scoresDataMap).forEach((scores) => {
    scores.forEach((scoreData) => {
      const criteriaId = scoreData.criteriaId;
      const participantId = scoreData.participantId;
      const judgeId = scoreData.judgeId;

      if (!scoresMap.has(criteriaId)) {
        scoresMap.set(criteriaId, new Map());
      }
      const criteriaMap = scoresMap.get(criteriaId)!;

      if (!criteriaMap.has(participantId)) {
        criteriaMap.set(participantId, new Map());
      }
      const participantMap = criteriaMap.get(participantId)!;

      participantMap.set(judgeId, scoreData.score);
    });
  });

  return (
    <FacilitatorAKOListener>
      <div className="min-h-screen bg-zinc-50 font-sans dark:bg-black">
        <header className="border-b bg-background">
          <div className="container mx-auto px-4 py-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between">
              <div className="flex flex-col gap-1">
                <h2 className="text-lg font-semibold">Facilitator Ako</h2>
                <p className="text-sm text-muted-foreground">
                  Judge Scores Overview
                </p>
              </div>
            </div>
          </div>
        </header>
        <main className="container mx-auto px-4 py-8 sm:px-6 lg:px-8">
          {isLoading ? (
            <div className="text-center py-12">
              <p className="text-muted-foreground">Loading...</p>
            </div>
          ) : organizedData.length > 0 ? (
            <div className="space-y-8">
              {organizedData.map((categoryData) => {
                const categoryScoresData =
                  scoresDataMap[categoryData.categoryId.toString()] || [];

                return (
                  <CategoryRankingSection
                    key={categoryData.categoryId}
                    categoryId={categoryData.categoryId}
                    categoryName={categoryData.categoryName}
                    participants={categoryData.participants}
                    allCriteria={categoryData.criteria}
                    scoresData={categoryScoresData}
                    allJudges={allJudges}
                  >
                    {categoryData.rubrics.length > 0 ? (
                      <div className="space-y-6">
                        {categoryData.rubrics.map((rubric) => (
                          <div key={rubric.rubricId} className="space-y-4">
                            <div className="border-l-4 border-primary pl-4">
                              <h3 className="text-xl font-semibold">
                                {rubric.rubricName}
                              </h3>
                            </div>
                            {rubric.criteria.length > 0 ? (
                              <div className="grid grid-cols-1 gap-4 ml-4">
                                {rubric.criteria.map((criterion) => {
                                  const criteriaScoresMap =
                                    scoresMap.get(criterion.id) || new Map();

                                  // Calculate average for each participant and sort by average
                                  const participantsWithAverage =
                                    categoryData.participants
                                      .map((participant) => {
                                        const participantScoresMap =
                                          criteriaScoresMap.get(
                                            participant.id
                                          ) || new Map();

                                        // Calculate average across all judges
                                        // Missing scores count as 0, always divide by total number of judges
                                        let totalScore = 0;
                                        allJudges.forEach((judge) => {
                                          const score =
                                            participantScoresMap.get(judge.id);
                                          if (
                                            score &&
                                            score.score !== null &&
                                            score.score !== undefined
                                          ) {
                                            totalScore += score.score;
                                          }
                                          // If no score, it counts as 0 (no need to add anything)
                                        });

                                        const average =
                                          allJudges.length > 0
                                            ? totalScore / allJudges.length
                                            : 0;

                                        return {
                                          participant,
                                          average,
                                          participantScoresMap,
                                        };
                                      })
                                      .sort((a, b) => b.average - a.average); // Sort descending by average

                                  return (
                                    <CriteriaCardWithRanking
                                      key={criterion.id}
                                      criterion={criterion}
                                      participants={categoryData.participants}
                                      scoresData={categoryScoresData}
                                      allJudges={allJudges}
                                    >
                                      {categoryData.participants.length > 0 ? (
                                        <div className="overflow-x-auto">
                                          <Table>
                                            <TableHeader>
                                              <TableRow>
                                                <TableHead className="w-20">
                                                  Candidate
                                                </TableHead>
                                                <TableHead>
                                                  Participant
                                                </TableHead>
                                                {allJudges.map((judge) => (
                                                  <TableHead
                                                    key={judge.id}
                                                    className="text-center"
                                                  >
                                                    {judge.name}
                                                  </TableHead>
                                                ))}
                                                <TableHead className="text-center w-32">
                                                  Average
                                                </TableHead>
                                                <TableHead className="text-center w-32">
                                                  Status
                                                </TableHead>
                                              </TableRow>
                                            </TableHeader>
                                            <TableBody>
                                              {participantsWithAverage.map(
                                                ({
                                                  participant,
                                                  average,
                                                  participantScoresMap,
                                                }) => {
                                                  return (
                                                    <ParticipantRow
                                                      key={participant.id}
                                                      participant={participant}
                                                    >
                                                      <TableCell>
                                                        <Badge
                                                          variant="default"
                                                          className="text-lg w-8 h-8 flex items-center justify-center rounded-full"
                                                        >
                                                          {
                                                            participant.candidate_no
                                                          }
                                                        </Badge>
                                                      </TableCell>
                                                      <TableCell className="font-medium">
                                                        {participant.name}
                                                      </TableCell>
                                                      {allJudges.map(
                                                        (judge) => {
                                                          const score =
                                                            participantScoresMap.get(
                                                              judge.id
                                                            );
                                                          return (
                                                            <TableCell
                                                              key={judge.id}
                                                              className="text-center"
                                                            >
                                                              {score ? (
                                                                <div className="flex flex-col items-center gap-1">
                                                                  <Badge
                                                                    variant="outline"
                                                                    className="bg-green-50 text-green-700 border-green-200"
                                                                  >
                                                                    Scored
                                                                  </Badge>
                                                                  {score.score !==
                                                                    null &&
                                                                  score.score !==
                                                                    undefined ? (
                                                                    <span className="text-sm font-semibold text-green-700">
                                                                      {score.score.toFixed(
                                                                        1
                                                                      )}
                                                                    </span>
                                                                  ) : (
                                                                    <span className="text-xs text-muted-foreground">
                                                                      No score
                                                                    </span>
                                                                  )}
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
                                                          );
                                                        }
                                                      )}
                                                      <TableCell className="text-center">
                                                        <span className="text-lg font-bold text-primary">
                                                          {average.toFixed(2)}
                                                        </span>
                                                      </TableCell>
                                                    </ParticipantRow>
                                                  );
                                                }
                                              )}
                                            </TableBody>
                                          </Table>
                                        </div>
                                      ) : (
                                        <p className="text-sm text-muted-foreground text-center py-2">
                                          No active participants available for
                                          this category
                                        </p>
                                      )}
                                    </CriteriaCardWithRanking>
                                  );
                                })}
                              </div>
                            ) : (
                              <p className="text-sm text-muted-foreground ml-4">
                                No active criteria for this rubric
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        No rubrics with active criteria available
                      </p>
                    )}
                  </CategoryRankingSection>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-12">
              <p className="text-muted-foreground">
                No active categories available. Please create categories with
                active participants and rubrics with active criteria.
              </p>
            </div>
          )}
        </main>
      </div>
    </FacilitatorAKOListener>
  );
}
