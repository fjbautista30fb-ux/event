import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ access_code: string }> }
) {
  try {
    const { access_code } = await params;

    // Validate access_code format (6 alphanumeric characters)
    if (
      !access_code ||
      access_code.length !== 6 ||
      !/^[A-Za-z0-9]+$/.test(access_code)
    ) {
      return NextResponse.json(
        { error: "Invalid access code format" },
        { status: 400 }
      );
    }

    // Check if access_code exists
    const judge = await prisma.judge.findFirst({
      where: { access_code: access_code.toUpperCase() },
    });

    if (!judge) {
      return NextResponse.json({ error: "Judge not found" }, { status: 404 });
    }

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

    // Fetch all active criteria from rubrics
    const activeCriteria = await prisma.criteria.findMany({
      where: {
        is_active: true,
      },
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

    // Fetch all active participants from all categories
    const allParticipants = await prisma.pageantParticipant.findMany({
      where: {
        is_active: true,
      },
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

    // Fetch existing scores for this judge
    const existingScores = await prisma.judgeScore.findMany({
      where: {
        judge_id: judge.id,
      },
    });

    // Create a map for quick lookup: criteria_id -> participant_id -> score value
    const scoresMap: Record<string, Record<string, number>> = {};
    existingScores.forEach((score) => {
      const criteriaKey = score.criteria_id.toString();
      const participantKey = score.participant_id.toString();
      if (!scoresMap[criteriaKey]) {
        scoresMap[criteriaKey] = {};
      }
      const scoreRecord = score as typeof score & { score?: number | null };
      if (scoreRecord.score !== null && scoreRecord.score !== undefined) {
        scoresMap[criteriaKey][participantKey] = scoreRecord.score;
      }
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
          candidate_no: p.candidate_no,
          name: p.name,
          category: p.pageantCategory.category,
        })),
        rubrics: Array.from(rubricMap.values()).map((rubric) => ({
          rubricId: rubric.rubricId,
          rubricName: rubric.rubricName,
          criteria: rubric.criteria.map((c) => ({
            id: c.id,
            citerion: c.citerion,
            points: c.points,
          })),
        })),
      };
    });

    return NextResponse.json({
      judge: {
        id: judge.id,
        name: judge.name,
        access_code: judge.access_code,
      },
      organizedData,
      scoresMap,
    });
  } catch (error) {
    console.error("Error fetching judge scoring data:", error);
    return NextResponse.json(
      { error: "Failed to fetch judge scoring data" },
      { status: 500 }
    );
  }
}
