import { prisma } from "@/lib/prisma";
import { RubricManagement } from "@/components/rubric-management/rubric-management";
import type { Rubric } from "@/components/rubric-management/rubric-form";

export default async function RubricManagementPage() {
  // Fetch initial data on the server
  let rubrics: Rubric[] = [];

  try {
    const rubricsData = await prisma.rubric.findMany({
      include: {
        criteria: {
          orderBy: {
            id: "asc",
          },
        },
      },
      orderBy: {
        id: "asc",
      },
    });

    rubrics = rubricsData.map((rubric) => ({
      id: rubric.id,
      rubric: rubric.rubric,
      criteria: rubric.criteria.map((c) => ({
        id: c.id,
        citerion: c.citerion,
        points: c.points,
        is_active: c.is_active,
      })),
    }));
  } catch (error) {
    console.error("Error fetching rubrics:", error);
    // If tables don't exist yet, return empty arrays
    // This allows the page to load while migrations are being set up
  }

  return (
    <div className="container mx-auto p-6">
      <RubricManagement initialRubrics={rubrics} />
    </div>
  );
}
