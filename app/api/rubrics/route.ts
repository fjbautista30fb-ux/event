import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSocketIO } from "@/lib/socket-server";

export async function GET() {
  try {
    const rubrics = await prisma.rubric.findMany({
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

    return NextResponse.json(rubrics);
  } catch (error) {
    console.error("Error fetching rubrics:", error);
    return NextResponse.json(
      { error: "Failed to fetch rubrics" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { rubric, criteria } = body;

    // Validation
    if (!rubric) {
      return NextResponse.json(
        { error: "Rubric name is required" },
        { status: 400 }
      );
    }

    // Create rubric with criteria
    const createdRubric = await prisma.rubric.create({
      data: {
        rubric,
        criteria: criteria
          ? {
              create: criteria.map((c: { citerion: string; points: number; is_active: boolean }) => ({
                citerion: c.citerion,
                points: c.points,
                is_active: c.is_active ?? false,
              })),
            }
          : undefined,
      },
      include: {
        criteria: {
          orderBy: {
            id: "asc",
          },
        },
      },
    });

    // Emit socket event for rubric change
    try {
      const io = getSocketIO();
      io.emit("rubric-changed", { type: "created", rubric: createdRubric });
    } catch (error) {
      // Log error but don't fail the request if Socket.io is not available
      console.error("Failed to emit Socket.io event:", error);
    }

    return NextResponse.json(createdRubric, { status: 201 });
  } catch (error) {
    console.error("Error creating rubric:", error);
    return NextResponse.json(
      { error: "Failed to create rubric" },
      { status: 500 }
    );
  }
}

