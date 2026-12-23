import { prisma } from "@/lib/prisma";
import { QuestionManagement } from "@/components/question-management/question-management";
import type {
  Question,
  Contest,
} from "@/components/question-management/question-form";

export default async function QuestionManagementPage() {
  // Fetch initial questions data on the server
  let questions: Question[] = [];
  let contests: Contest[] = [];

  try {
    questions = await prisma.question.findMany({
      include: {
        contest: {
          select: {
            id: true,
            contest: true,
          },
        },
        options: true,
      },
      orderBy: {
        id: "asc",
      },
    });

    // Fetch initial contests data on the server
    contests = await prisma.contest.findMany({
      orderBy: {
        id: "asc",
      },
    });
  } catch (error) {
    console.error("Error fetching questions or contests:", error);
    // If tables don't exist yet, return empty arrays
    // This allows the page to load while migrations are being set up
  }

  return (
    <div className="container mx-auto p-6">
      <QuestionManagement
        initialQuestions={questions}
        initialContests={contests}
      />
    </div>
  );
}
