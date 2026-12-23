import { prisma } from "@/lib/prisma";
import { UserManagement } from "@/components/user-management/user-management";

export default async function UserManagementPage() {
  // Fetch initial users data on the server
  const users = await prisma.user.findMany({
    orderBy: {
      id: "asc",
    },
  });

  // Remove passwords from the data
  const usersWithoutPasswords = users.map(({ password, ...user }) => user);

  return (
    <div className="container mx-auto p-6">
      <UserManagement initialUsers={usersWithoutPasswords} />
    </div>
  );
}
