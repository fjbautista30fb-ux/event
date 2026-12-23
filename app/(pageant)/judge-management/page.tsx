import { prisma } from "@/lib/prisma";
import { JudgeManagement } from "@/components/judge-management/judge-management";
import type { Judge } from "@/components/judge-management/judge-form";

export default async function JudgeManagementPage() {
  // Fetch initial judges data on the server
  let judges: Judge[] = [];

  try {
    judges = await prisma.judge.findMany({
      orderBy: {
        id: "asc",
      },
    });
  } catch (error) {
    console.error("Error fetching judges:", error);
    // If tables don't exist yet, return empty arrays
    // This allows the page to load while migrations are being set up
  }

  return (
    <div className="container mx-auto p-6">
      <JudgeManagement initialJudges={judges} />
    </div>
  );
}


