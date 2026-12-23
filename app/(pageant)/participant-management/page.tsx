import { prisma } from "@/lib/prisma";
import { ParticipantManagement } from "@/components/participant-management/participant-management";
import type {
  Participant,
  PageantCategory,
} from "@/components/participant-management/participant-form";

export default async function ParticipantManagementPage() {
  // Fetch initial participants data on the server
  let participants: Participant[] = [];
  let categories: PageantCategory[] = [];

  try {
    const participantsData = await prisma.pageantParticipant.findMany({
      include: {
        pageantCategory: {
          select: {
            id: true,
            category: true,
          },
        },
      },
      orderBy: {
        id: "asc",
      },
    });

    participants = participantsData.map((participant) => ({
      id: participant.id,
      name: participant.name,
      candidate_no: participant.candidate_no,
      pc_id: participant.pc_id,
      category_name: participant.pageantCategory.category,
      is_active: participant.is_active,
    }));

    const categoriesData = await prisma.pageantCategory.findMany({
      where: {
        is_active: true,
      },
      orderBy: {
        id: "asc",
      },
    });

    categories = categoriesData.map((category) => ({
      id: category.id,
      category: category.category,
      is_active: category.is_active,
    }));
  } catch (error) {
    console.error("Error fetching participants or categories:", error);
    // If tables don't exist yet, return empty arrays
    // This allows the page to load while migrations are being set up
  }

  return (
    <div className="container mx-auto p-6">
      <ParticipantManagement
        initialParticipants={participants}
        initialCategories={categories}
      />
    </div>
  );
}
