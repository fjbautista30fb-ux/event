import { prisma } from "@/lib/prisma";
import { TeamManagement } from "@/components/team-management/team-management";

export default async function TeamManagementPage() {
  // Fetch initial teams data on the server
  const teams = await prisma.team.findMany({
    orderBy: {
      id: "asc",
    },
  });

  return (
    <div className="container mx-auto p-6">
      <TeamManagement initialTeams={teams} />
    </div>
  );
}
