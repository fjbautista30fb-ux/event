import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    // Fetch all active categories
    const categories = await prisma.pageantCategory.findMany({
      where: {
        is_active: true,
      },
      orderBy: {
        id: "asc",
      },
    });

    // Fetch all CategoryRubric relationships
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
        participants: categoryParticipants.map((p) => ({
          id: p.id,
          name: p.name,
          candidate_no: p.candidate_no,
          is_active: p.is_active,
          pageantCategory: {
            id: p.pageantCategory.id,
            category: p.pageantCategory.category,
          },
        })),
        rubrics: Array.from(rubricMap.values()).map((rubric) => ({
          rubricId: rubric.rubricId,
          rubricName: rubric.rubricName,
          criteria: rubric.criteria.map((c) => ({
            id: c.id,
            citerion: c.citerion,
            points: c.points,
            is_active: c.is_active,
            rubric: {
              id: c.rubric.id,
              rubric: c.rubric.rubric,
            },
          })),
        })),
        criteria: categoryCriteria.map((c) => ({
          id: c.id,
          citerion: c.citerion,
          points: c.points,
          is_active: c.is_active,
          rubric: {
            id: c.rubric.id,
            rubric: c.rubric.rubric,
          },
        })),
      };
    });

    // Serialize scoresMap for each category to pass to client components
    const serializedScoresByCategory = organizedData.map((categoryData) => {
      const serializedScores: Array<{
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
      }> = [];

      // Only include scores for criteria in this category
      const categoryCriteriaIds = new Set(
        categoryData.criteria.map((c) => c.id)
      );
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
            score: {
              id: score.id,
              judge_id: score.judge_id,
              participant_id: score.participant_id,
              criteria_id: score.criteria_id,
              score: (score as any).score,
              judge: {
                id: score.judge.id,
                name: score.judge.name,
              },
              participant: {
                id: score.participant.id,
                name: score.participant.name,
                candidate_no: score.participant.candidate_no,
                pageantCategory: {
                  id: score.participant.pageantCategory.id,
                  category: score.participant.pageantCategory.category,
                },
              },
              criteria: {
                id: score.criteria.id,
                citerion: score.criteria.citerion,
                points: score.criteria.points,
                rubric: {
                  id: score.criteria.rubric.id,
                  rubric: score.criteria.rubric.rubric,
                },
              },
            },
          });
        }
      });

      return {
        categoryId: categoryData.categoryId,
        scoresData: serializedScores,
      };
    });

    const scoresDataMap = new Map(
      serializedScoresByCategory.map((item) => [
        item.categoryId,
        item.scoresData,
      ])
    );

    return NextResponse.json({
      organizedData,
      scoresDataMap: Object.fromEntries(scoresDataMap),
      allJudges: allJudges.map((j) => ({
        id: j.id,
        name: j.name,
      })),
    });
  } catch (error) {
    console.error("Error fetching facilitator-ako scoring data:", error);
    return NextResponse.json(
      { error: "Failed to fetch facilitator-ako scoring data" },
      { status: 500 }
    );
  }
}
