import { prisma } from "@/lib/prisma";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  QuestionControlButtons,
  CollectButton,
} from "@/components/question-control/question-control-buttons";
import { TimerDisplay } from "@/components/question-control/timer-display";
import { TabSwitchAlerts } from "@/components/question-control/tab-switch-alerts";

// Force dynamic rendering to always fetch fresh data
export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function QuestionControlPage() {
  // Fetch all questions ordered by id
  const allQuestions = await prisma.question.findMany({
    include: {
      contest: {
        select: {
          id: true,
          contest: true,
        },
      },
      options: {
        orderBy: {
          id: "asc",
        },
      },
    },
    orderBy: {
      id: "asc",
    },
  });

  // Find active question (lowest id if many active)
  const activeQuestion = allQuestions.find((q) => q.is_active) || null;

  // Find next question (next id after active, regardless of status)
  let nextQuestion = null;
  if (activeQuestion) {
    nextQuestion = allQuestions.find((q) => q.id > activeQuestion.id) || null;
  } else if (allQuestions.length > 0) {
    // If no active question, show the first question as next
    nextQuestion = allQuestions[0];
  }

  // Find previous question (previous id before active, regardless of status)
  let previousQuestion = null;
  if (activeQuestion) {
    // Find the question with the highest id that is less than the active question id
    const previousQuestions = allQuestions.filter(
      (q) => q.id < activeQuestion.id
    );
    if (previousQuestions.length > 0) {
      previousQuestion =
        previousQuestions.reduce((prev, curr) =>
          curr.id > prev.id ? curr : prev
        ) || null;
    }
  }

  // Fetch all teams
  const teams = await prisma.team.findMany({
    where: {
      is_active: true,
    },
    orderBy: {
      id: "asc",
    },
  });

  // Fetch answers for the active question if it exists
  const teamAnswers = activeQuestion
    ? await (prisma as any).answer.findMany({
        where: {
          question_id: activeQuestion.id,
        },
        include: {
          team: {
            select: {
              id: true,
              team_name: true,
              access_code: true,
            },
          },
        },
      })
    : [];

  // Create a map of team_id to answer for quick lookup
  type AnswerWithTeam = {
    id: number;
    question_id: number;
    answer: string;
    team_id: number;
    is_correct: boolean;
    team: {
      id: number;
      team_name: string;
      access_code: string;
    };
  };

  const answerMap = new Map<number, AnswerWithTeam>(
    (teamAnswers as AnswerWithTeam[]).map((answer: AnswerWithTeam) => [
      answer.team_id,
      answer,
    ])
  );

  // Calculate statistics
  const participantsCount = teamAnswers.length;
  const correctCount = (teamAnswers as AnswerWithTeam[]).filter(
    (answer) => answer.is_correct
  ).length;

  return (
    <div className="flex h-full w-full gap-4 p-4">
      <TabSwitchAlerts />
      {/* Left 2/3 section */}
      <div className="flex w-2/3 flex-col gap-4">
        {/* Top half: Active Question */}
        <div className="flex h-[45%]">
          <Card className="flex w-full flex-col">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Active Question</CardTitle>
                  {activeQuestion && (
                    <CardDescription>
                      Question #{activeQuestion.id} • {activeQuestion.points}{" "}
                      points
                      {activeQuestion.contest && (
                        <span> • {activeQuestion.contest.contest}</span>
                      )}
                    </CardDescription>
                  )}
                </div>
                {activeQuestion && (
                  <Badge
                    variant={activeQuestion.is_active ? "default" : "secondary"}
                  >
                    {activeQuestion.is_active ? "Active" : "Inactive"}
                  </Badge>
                )}
              </div>
            </CardHeader>
            <CardContent className="flex-1 overflow-y-auto">
              {activeQuestion ? (
                <div className="space-y-4">
                  <div>
                    <p className="text-lg font-medium">
                      {activeQuestion.question}
                    </p>
                  </div>
                  {activeQuestion.type === "OPTION" &&
                    activeQuestion.options.length > 0 && (
                      <div className="space-y-2">
                        <p className="text-sm font-semibold text-muted-foreground">
                          Options:
                        </p>
                        <ul className="grid grid-cols-2 gap-2 space-y-1">
                          {activeQuestion.options.map((option) => (
                            <li
                              key={option.id}
                              className={`flex items-center gap-2 rounded-md p-2 ${
                                option.is_correct
                                  ? "bg-green-50 dark:bg-green-950"
                                  : "bg-muted"
                              }`}
                            >
                              <span
                                className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-semibold ${
                                  option.is_correct
                                    ? "bg-green-500 text-white"
                                    : "bg-muted-foreground/20 text-muted-foreground"
                                }`}
                              >
                                👉🏻
                              </span>
                              <span>{option.option}</span>
                              {option.is_correct && (
                                <Badge variant="outline" className="ml-auto">
                                  Correct
                                </Badge>
                              )}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  {activeQuestion.type === "TEXT" && (
                    <div className="rounded-md bg-muted p-3">
                      <p className="text-sm text-muted-foreground">
                        Text Answer Required
                      </p>
                    </div>
                  )}
                  {activeQuestion.type === "FILE" && (
                    <div className="rounded-md bg-muted p-3">
                      <p className="text-sm text-muted-foreground">
                        File Upload Required
                      </p>
                    </div>
                  )}
                  {/* Action Buttons */}
                  <div className="pt-2">
                    <QuestionControlButtons
                      activeQuestionId={activeQuestion.id}
                      nextQuestionId={nextQuestion?.id}
                      previousQuestionId={previousQuestion?.id}
                    />
                  </div>
                </div>
              ) : (
                <div className="flex h-full flex-col items-center justify-center space-y-4">
                  <p className="text-muted-foreground">No active question</p>
                  {nextQuestion && (
                    <QuestionControlButtons
                      activeQuestionId={null}
                      nextQuestionId={nextQuestion.id}
                      previousQuestionId={null}
                    />
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Bottom half: Teams List */}
        <div className="flex h-1/2">
          <Card className="flex w-full flex-col">
            <CardHeader>
              <div className="flex items-start justify-between">
                <div>
                  <CardTitle>Teams</CardTitle>
                  <CardDescription>
                    {teams.length} active team{teams.length !== 1 ? "s" : ""}
                    {activeQuestion && (
                      <>
                        {" • "}
                        {participantsCount} participant
                        {participantsCount !== 1 ? "s" : ""}
                        {participantsCount > 0 && ` • ${correctCount} correct`}
                      </>
                    )}
                  </CardDescription>
                </div>
                {activeQuestion && (
                  <div className="flex items-center gap-2">
                    <TimerDisplay />
                    <CollectButton activeQuestionId={activeQuestion.id} />
                  </div>
                )}
              </div>
            </CardHeader>
            <CardContent className="flex-1 overflow-y-auto">
              {teams.length > 0 ? (
                <div className="grid grid-cols-2 gap-3">
                  {teams.map((team) => {
                    const answer = answerMap.get(team.id);
                    const hasAnswer = answer !== undefined;
                    const isCorrect = answer?.is_correct ?? false;
                    return (
                      <div
                        key={team.id}
                        className={`rounded-lg border p-3 ${
                          hasAnswer
                            ? isCorrect
                              ? "border-green-500 bg-green-50 dark:bg-green-950"
                              : "border-orange-500 bg-orange-50 dark:bg-orange-950"
                            : "border-border bg-card"
                        }`}
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <p className="font-semibold">{team.team_name}</p>
                            <p className="text-xs text-muted-foreground">
                              Code: {team.access_code}
                            </p>
                          </div>
                          {hasAnswer && (
                            <Badge
                              variant={isCorrect ? "default" : "secondary"}
                              className="ml-2"
                            >
                              {isCorrect ? "✓" : "✗"}
                            </Badge>
                          )}
                        </div>
                        {hasAnswer && (
                          <div className="mt-2 rounded-md bg-background p-2">
                            <p className="text-xs font-medium text-muted-foreground">
                              Answer:
                            </p>
                            <p className="text-sm">{answer.answer}</p>
                          </div>
                        )}
                        {!hasAnswer && activeQuestion && (
                          <div className="mt-2 text-xs text-muted-foreground">
                            No answer yet
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="flex h-full items-center justify-center">
                  <p className="text-muted-foreground">No teams found</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Right 1/3 section: Next Question */}
      <div className="relative flex w-1/3">
        {/* Grayed out overlay */}
        <div className="absolute inset-0 z-10 bg-background/30 pointer-events-none rounded-xl" />
        <Card className="flex w-full flex-col opacity-75">
          <CardHeader>
            <CardTitle>Next Question</CardTitle>
            {nextQuestion && (
              <CardDescription>
                Question #{nextQuestion.id} • {nextQuestion.points} points
                {nextQuestion.contest && (
                  <span> • {nextQuestion.contest.contest}</span>
                )}
              </CardDescription>
            )}
          </CardHeader>
          <CardContent className="flex-1 overflow-y-auto">
            {nextQuestion ? (
              <div className="space-y-4">
                <div>
                  <p className="text-base font-medium">
                    {nextQuestion.question}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge
                    variant={nextQuestion.is_active ? "default" : "secondary"}
                  >
                    {nextQuestion.is_active ? "Active" : "Inactive"}
                  </Badge>
                  <Badge variant="outline">{nextQuestion.type}</Badge>
                </div>
                {nextQuestion.type === "OPTION" &&
                  nextQuestion.options.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-sm font-semibold text-muted-foreground">
                        Options:
                      </p>
                      <ul className="space-y-1">
                        {nextQuestion.options.map((option) => (
                          <li
                            key={option.id}
                            className={`flex items-center gap-2 rounded-md p-2 ${
                              option.is_correct
                                ? "bg-green-50 dark:bg-green-950"
                                : "bg-muted"
                            }`}
                          >
                            <span
                              className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold ${
                                option.is_correct
                                  ? "bg-green-500 text-white"
                                  : "bg-muted-foreground/20 text-muted-foreground"
                              }`}
                            >
                              {String.fromCharCode(
                                65 + nextQuestion.options.indexOf(option)
                              )}
                            </span>
                            <span className="text-sm">{option.option}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                {nextQuestion.type === "TEXT" && (
                  <div className="rounded-md bg-muted p-3">
                    <p className="text-sm text-muted-foreground">
                      Text Answer Required
                    </p>
                  </div>
                )}
                {nextQuestion.type === "FILE" && (
                  <div className="rounded-md bg-muted p-3">
                    <p className="text-sm text-muted-foreground">
                      File Upload Required
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex h-full items-center justify-center">
                <p className="text-muted-foreground">No next question</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
