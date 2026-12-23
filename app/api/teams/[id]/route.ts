import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const teamId = parseInt(id);

    if (isNaN(teamId)) {
      return NextResponse.json({ error: "Invalid team ID" }, { status: 400 });
    }

    const team = await prisma.team.findUnique({
      where: { id: teamId },
    });

    if (!team) {
      return NextResponse.json({ error: "Team not found" }, { status: 404 });
    }

    return NextResponse.json(team);
  } catch (error) {
    console.error("Error fetching team:", error);
    return NextResponse.json(
      { error: "Failed to fetch team" },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const teamId = parseInt(id);

    if (isNaN(teamId)) {
      return NextResponse.json({ error: "Invalid team ID" }, { status: 400 });
    }

    const body = await request.json();
    const { team_name, access_code, is_active } = body;

    // Check if team exists
    const existingTeam = await prisma.team.findUnique({
      where: { id: teamId },
    });

    if (!existingTeam) {
      return NextResponse.json({ error: "Team not found" }, { status: 404 });
    }

    // Check if access_code is being changed and if it's already taken
    if (access_code && access_code.toUpperCase() !== existingTeam.access_code) {
      // Validate access_code format (6 alphanumeric characters)
      if (access_code.length !== 6 || !/^[A-Za-z0-9]+$/.test(access_code)) {
        return NextResponse.json(
          { error: "Access code must be exactly 6 alphanumeric characters" },
          { status: 400 }
        );
      }

      const accessCodeTaken = await prisma.team.findUnique({
        where: { access_code: access_code.toUpperCase() },
      });

      if (accessCodeTaken) {
        return NextResponse.json(
          { error: "Access code already exists" },
          { status: 400 }
        );
      }
    }

    // Prepare update data
    const updateData: {
      team_name?: string;
      access_code?: string;
      is_active?: boolean;
    } = {};

    if (team_name !== undefined) updateData.team_name = team_name;
    if (is_active !== undefined) updateData.is_active = is_active;
    if (access_code !== undefined) {
      // Validate access_code format if provided
      if (access_code.length !== 6 || !/^[A-Za-z0-9]+$/.test(access_code)) {
        return NextResponse.json(
          { error: "Access code must be exactly 6 alphanumeric characters" },
          { status: 400 }
        );
      }
      updateData.access_code = access_code.toUpperCase();
    }

    // Update team
    const team = await prisma.team.update({
      where: { id: teamId },
      data: updateData,
    });

    return NextResponse.json(team);
  } catch (error) {
    console.error("Error updating team:", error);
    return NextResponse.json(
      { error: "Failed to update team" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const teamId = parseInt(id);

    if (isNaN(teamId)) {
      return NextResponse.json({ error: "Invalid team ID" }, { status: 400 });
    }

    // Check if team exists
    const existingTeam = await prisma.team.findUnique({
      where: { id: teamId },
    });

    if (!existingTeam) {
      return NextResponse.json({ error: "Team not found" }, { status: 404 });
    }

    // Delete team
    await prisma.team.delete({
      where: { id: teamId },
    });

    return NextResponse.json({ message: "Team deleted successfully" });
  } catch (error) {
    console.error("Error deleting team:", error);
    return NextResponse.json(
      { error: "Failed to delete team" },
      { status: 500 }
    );
  }
}
