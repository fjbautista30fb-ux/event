import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { JudgeScoringForm } from "@/components/judge-scoring/judge-scoring-form";

interface PageProps {
  params: Promise<{ access_code: string }>;
}

export const dynamic = "force-dynamic";

export default async function JudgeAccessCodePage({ params }: PageProps) {
  const { access_code } = await params;

  // Validate access_code format (6 alphanumeric characters)
  if (
    !access_code ||
    access_code.length !== 6 ||
    !/^[A-Za-z0-9]+$/.test(access_code)
  ) {
    redirect("/judge?error=invalid");
  }

  // Check if access_code exists
  const judge = await prisma.judge.findFirst({
    where: { access_code: access_code.toUpperCase() },
  });

  if (!judge) {
    redirect("/judge?error=notfound");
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
  const scoresMap = new Map<string, Map<string, number>>();
  existingScores.forEach((score) => {
    const criteriaKey = score.criteria_id.toString();
    const participantKey = score.participant_id.toString();
    if (!scoresMap.has(criteriaKey)) {
      scoresMap.set(criteriaKey, new Map());
    }
    // Store the actual score value (using type assertion since schema may not be regenerated)
    const scoreRecord = score as typeof score & { score?: number | null };
    if (scoreRecord.score !== null && scoreRecord.score !== undefined) {
      scoresMap.get(criteriaKey)!.set(participantKey, scoreRecord.score);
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
      participants: categoryParticipants,
      rubrics: Array.from(rubricMap.values()),
    };
  });

  return (
    <div className="min-h-screen bg-zinc-50 font-sans dark:bg-black">
      <header className="border-b bg-background">
        <div className="container mx-auto px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <div className="flex flex-col gap-1">
              <h2 className="text-lg font-semibold">Judge Portal</h2>
              <p className="text-sm text-muted-foreground">
                Welcome, {judge.name}
              </p>
            </div>
          </div>
        </div>
      </header>
      <main className="container mx-auto px-4 py-8 sm:px-6 lg:px-8">
        {organizedData.length > 0 ? (
          <div className="space-y-8">
            {organizedData.map((categoryData) => (
              <div key={categoryData.categoryId} className="space-y-6">
                <div className="border-b pb-2">
                  <h2 className="text-2xl font-bold">
                    {categoryData.categoryName}
                  </h2>
                </div>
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
                          <div className="grid grid-cols-1 gap-4">
                            {rubric.criteria.map((criterion) => (
                              <Card
                                key={criterion.id}
                                className="hover:shadow-md transition-shadow"
                              >
                                <CardHeader>
                                  <CardTitle className="text-lg">
                                    {criterion.citerion}
                                  </CardTitle>
                                  <CardDescription>
                                    Max Points: {criterion.points}
                                  </CardDescription>
                                </CardHeader>
                                <CardContent>
                                  {categoryData.participants.length > 0 ? (
                                    <JudgeScoringForm
                                      judgeId={judge.id}
                                      criteriaId={criterion.id}
                                      maxPoints={criterion.points}
                                      participants={categoryData.participants.map(
                                        (p) => ({
                                          id: p.id,
                                          candidate_no: p.candidate_no,
                                          name: p.name,
                                          category: p.pageantCategory.category,
                                        })
                                      )}
                                      existingScores={
                                        scoresMap.get(
                                          criterion.id.toString()
                                        ) || new Map()
                                      }
                                    />
                                  ) : (
                                    <p className="text-sm text-muted-foreground text-center py-2">
                                      No active participants available for this
                                      category
                                    </p>
                                  )}
                                </CardContent>
                              </Card>
                            ))}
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
              </div>
            ))}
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
  );
}
