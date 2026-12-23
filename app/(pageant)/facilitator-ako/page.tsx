import { prisma } from "@/lib/prisma";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
export const dynamic = "force-dynamic";
export default async function FacilitatorAKOPage() {
  // Fetch all active categories
  const categories = await prisma.pageantCategory.findMany({
    where: {
      is_active: true,
    },
    orderBy: {
      id: "asc",
    },
  });

  // Fetch all CategoryRubric relationships to know which rubrics belong to which categories
  // Note: Run `npx prisma generate` if you get a TypeScript error here
  const categoryRubrics = await (prisma as any).categoryRubric.findMany({
    include: {
      rubric: {
        select: {
          id: true,
          rubric: true,
        },
      },
      pageantCategory: {
        select: {
          id: true,
        },
      },
    },
  });

  // Create a map: category_id -> Set of rubric_ids
  const categoryRubricMap = new Map<number, Set<number>>();
  categoryRubrics.forEach(
    (cr: { rubric: { id: number }; pageantCategory: { id: number } }) => {
      const categoryId = cr.pageantCategory.id;
      if (!categoryRubricMap.has(categoryId)) {
        categoryRubricMap.set(categoryId, new Set());
      }
      categoryRubricMap.get(categoryId)!.add(cr.rubric.id);
    }
  );

  // Fetch all criteria from rubrics (including inactive)
  const activeCriteria = await prisma.criteria.findMany({
    include: {
      rubric: {
        select: {
          id: true,
          rubric: true,
        },
      },
    },
    orderBy: {
      id: "asc",
    },
  });

  // Fetch all participants from all categories (including inactive)
  const allParticipants = await prisma.pageantParticipant.findMany({
    include: {
      pageantCategory: {
        select: {
          id: true,
          category: true,
        },
      },
    },
    orderBy: {
      candidate_no: "asc",
    },
  });

  // Fetch all judge scores
  const allScores = await prisma.judgeScore.findMany({
    include: {
      judge: {
        select: {
          id: true,
          name: true,
        },
      },
      participant: {
        select: {
          id: true,
          name: true,
          candidate_no: true,
          pageantCategory: {
            select: {
              id: true,
              category: true,
            },
          },
        },
      },
      criteria: {
        select: {
          id: true,
          citerion: true,
          points: true,
          rubric: {
            select: {
              id: true,
              rubric: true,
            },
          },
        },
      },
    },
    orderBy: {
      id: "asc",
    },
  });

  // Get all judges
  const allJudges = await prisma.judge.findMany({
    orderBy: {
      id: "asc",
    },
  });

  // Create a map for quick lookup: criteria_id -> participant_id -> judge_id -> score
  const scoresMap = new Map<
    number,
    Map<number, Map<number, (typeof allScores)[0]>>
  >();
  allScores.forEach((score) => {
    const criteriaId = score.criteria_id;
    const participantId = score.participant_id;
    const judgeId = score.judge_id;

    if (!scoresMap.has(criteriaId)) {
      scoresMap.set(criteriaId, new Map());
    }
    const criteriaMap = scoresMap.get(criteriaId)!;

    if (!criteriaMap.has(participantId)) {
      criteriaMap.set(participantId, new Map());
    }
    const participantMap = criteriaMap.get(participantId)!;

    participantMap.set(judgeId, score);
  });

  // Organize data by category -> rubric -> criteria
  const organizedData = categories.map((category) => {
    // Get participants for this category
    const categoryParticipants = allParticipants.filter(
      (p) => p.pageantCategory.id === category.id
    );

    // Get rubric IDs for this category
    const categoryRubricIds =
      categoryRubricMap.get(category.id) || new Set<number>();

    // Filter criteria to only include those from rubrics that belong to this category
    const categoryCriteria = activeCriteria.filter((criterion) =>
      categoryRubricIds.has(criterion.rubric.id)
    );

    // Group criteria by rubric
    const rubricMap = new Map<
      number,
      {
        rubricId: number;
        rubricName: string;
        criteria: typeof categoryCriteria;
      }
    >();

    categoryCriteria.forEach((criterion) => {
      const rubricId = criterion.rubric.id;
      if (!rubricMap.has(rubricId)) {
        rubricMap.set(rubricId, {
          rubricId,
          rubricName: criterion.rubric.rubric,
          criteria: [],
        });
      }
      rubricMap.get(rubricId)!.criteria.push(criterion);
    });

    return {
      categoryId: category.id,
      categoryName: category.category,
      participants: categoryParticipants,
      rubrics: Array.from(rubricMap.values()),
      criteria: categoryCriteria,
    };
  });

  // Serialize scoresMap for each category to pass to client components
  const serializedScoresByCategory = organizedData.map((categoryData) => {
    const serializedScores: Array<{
      criteriaId: number;
      participantId: number;
      judgeId: number;
      score: (typeof allScores)[0];
    }> = [];

    // Only include scores for criteria in this category
    const categoryCriteriaIds = new Set(categoryData.criteria.map((c) => c.id));
    const categoryParticipantIds = new Set(
      categoryData.participants.map((p) => p.id)
    );

    allScores.forEach((score) => {
      if (
        categoryCriteriaIds.has(score.criteria_id) &&
        categoryParticipantIds.has(score.participant_id)
      ) {
        serializedScores.push({
          criteriaId: score.criteria_id,
          participantId: score.participant_id,
          judgeId: score.judge_id,
          score,
        });
      }
    });

    return {
      categoryId: categoryData.categoryId,
      scoresData: serializedScores,
    };
  });

  const scoresDataMap = new Map(
    serializedScoresByCategory.map((item) => [item.categoryId, item.scoresData])
  );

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
          {organizedData.length > 0 ? (
            <div className="space-y-8">
              {organizedData.map((categoryData) => {
                const categoryScoresData =
                  scoresDataMap.get(categoryData.categoryId) || [];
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
