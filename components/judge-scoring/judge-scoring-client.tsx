"use client";

import { useQuery } from "@tanstack/react-query";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { JudgeScoringForm } from "@/components/judge-scoring/judge-scoring-form";
import { JudgeScoringListener } from "@/components/judge-scoring/judge-scoring-listener";

interface Participant {
  id: number;
  candidate_no: number;
  name: string;
  category: string;
}

interface Criterion {
  id: number;
  citerion: string;
  points: number;
}

interface Rubric {
  rubricId: number;
  rubricName: string;
  criteria: Criterion[];
}

interface CategoryData {
  categoryId: number;
  categoryName: string;
  participants: Participant[];
  rubrics: Rubric[];
}

interface JudgeScoringData {
  judge: {
    id: number;
    name: string;
    access_code: string;
  };
  organizedData: CategoryData[];
  scoresMap: Record<string, Record<string, number>>;
}

interface JudgeScoringClientProps {
  accessCode: string;
  initialData: JudgeScoringData;
}

async function fetchJudgeScoringData(
  accessCode: string
): Promise<JudgeScoringData> {
  const response = await fetch(`/api/judge/${accessCode}/scoring-data`, {
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Failed to fetch judge scoring data");
  }

  return response.json();
}

export function JudgeScoringClient({
  accessCode,
  initialData,
}: JudgeScoringClientProps) {
  const { data, isLoading, error } = useQuery<JudgeScoringData>({
    queryKey: ["judge-scoring", accessCode],
    queryFn: () => fetchJudgeScoringData(accessCode),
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
            Error loading judge scoring data
          </p>
          <p className="text-muted-foreground text-sm mt-2">
            {error instanceof Error ? error.message : "Unknown error"}
          </p>
        </div>
      </div>
    );
  }

  const judgeData = data || initialData;
  const organizedData = judgeData.organizedData || [];
  const scoresMap = judgeData.scoresMap || {};

  return (
    <JudgeScoringListener accessCode={accessCode}>
      <div className="min-h-screen bg-zinc-50 font-sans dark:bg-black">
        <header className="border-b bg-background">
          <div className="container mx-auto px-4 py-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between">
              <div className="flex flex-col gap-1">
                <h2 className="text-lg font-semibold">Judge Portal</h2>
                <p className="text-sm text-muted-foreground">
                  Welcome, {judgeData.judge.name}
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
                                        judgeId={judgeData.judge.id}
                                        criteriaId={criterion.id}
                                        maxPoints={criterion.points}
                                        participants={categoryData.participants}
                                        existingScores={
                                          new Map(
                                            Object.entries(
                                              scoresMap[
                                                criterion.id.toString()
                                              ] || {}
                                            ).map(([key, value]) => [
                                              key,
                                              value,
                                            ])
                                          )
                                        }
                                      />
                                    ) : (
                                      <p className="text-sm text-muted-foreground text-center py-2">
                                        No active participants available for
                                        this category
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
    </JudgeScoringListener>
  );
}
