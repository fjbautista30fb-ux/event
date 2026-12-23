import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const teams = await prisma.team.findMany({
      orderBy: {
        id: "asc",
      },
    });

    return NextResponse.json(teams);
  } catch (error) {
    console.error("Error fetching teams:", error);
    return NextResponse.json(
      { error: "Failed to fetch teams" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { team_name, access_code, is_active } = body;

    // Validation
    if (!team_name || !access_code) {
      return NextResponse.json(
        { error: "Team name and access code are required" },
        { status: 400 }
      );
    }

    // Validate access_code format (6 alphanumeric characters)
    if (access_code.length !== 6 || !/^[A-Za-z0-9]+$/.test(access_code)) {
      return NextResponse.json(
        { error: "Access code must be exactly 6 alphanumeric characters" },
        { status: 400 }
      );
    }

    // Check if access_code already exists
    const existingTeam = await prisma.team.findUnique({
      where: { access_code: access_code.toUpperCase() },
    });

    if (existingTeam) {
      return NextResponse.json(
        { error: "Access code already exists" },
        { status: 400 }
      );
    }

    // Create team
    const team = await prisma.team.create({
      data: {
        team_name,
        access_code: access_code.toUpperCase(),
        is_active: is_active !== undefined ? is_active : true,
      },
    });

    return NextResponse.json(team, { status: 201 });
  } catch (error) {
    console.error("Error creating team:", error);
    return NextResponse.json(
      { error: "Failed to create team" },
      { status: 500 }
    );
  }
}

