import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { EntryHeader } from "@/components/entry/entry-header";
import { Timer } from "@/components/entry/timer";
import { QuestionsList } from "@/components/entry/questions-list";
import { TimerProvider } from "@/lib/timer-context";

interface PageProps {
  params: Promise<{
    access_code: string;
  }>;
}

export default async function EntryPage({ params }: PageProps) {
  const { access_code } = await params;

  // Validate access_code format (6 alphanumeric characters)
  if (
    !access_code ||
    access_code.length !== 6 ||
    !/^[A-Za-z0-9]+$/.test(access_code)
  ) {
    redirect("/?error=invalid");
  }

  // Check if access_code exists and is active
  const team = await prisma.team.findUnique({
    where: { access_code: access_code.toUpperCase() },
  });

  if (!team) {
    redirect("/?error=notfound");
  }

  if (!team.is_active) {
    redirect("/?error=inactive");
  }

  // Get active contest
  const contest = await prisma.contest.findFirst({
    where: { is_active: true },
  });

  // Fetch active OPTION type questions for the active contest
  const questions = contest
    ? await prisma.question.findMany({
        where: {
          contest_id: contest.id,
          type: "OPTION",
          is_active: true,
        },
        include: {
          options: {
            orderBy: {
              id: "asc",
            },
          },
        },
        orderBy: {
          id: "asc",
        },
      })
    : [];

  // Filter to ensure only active questions with at least one option are displayed
  // Deduplicate by question id to prevent duplicates
  const activeQuestionsWithOptions = questions
    .filter((q) => q.is_active === true && q.options.length > 0)
    .filter((q, index, self) => index === self.findIndex((t) => t.id === q.id));

  // Team is valid and active - render welcome message
  return (
    <TimerProvider>
      <div className="min-h-screen bg-zinc-50 font-sans dark:bg-black">
        <EntryHeader
          contestName={contest?.contest || "No Active Contest"}
          teamName={team.team_name}
        />
        <Timer teamId={team.id} />
        <main className="container mx-auto px-4 py-8 sm:px-6 lg:px-8">
          <QuestionsList
            initialQuestions={activeQuestionsWithOptions}
            teamId={team.id}
            teamName={team.team_name}
          />
        </main>
      </div>
    </TimerProvider>
  );
}
