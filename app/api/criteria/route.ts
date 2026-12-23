import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSocketIO } from "@/lib/socket-server";

export async function GET() {
  try {
    const criteria = await prisma.criteria.findMany({
      include: {
        rubric: {
          select: {
            id: true,
            rubric: true,
          },
        },
      },
      orderBy: {
        id: "asc",
      },
    });

    return NextResponse.json(criteria);
  } catch (error) {
    console.error("Error fetching criteria:", error);
    return NextResponse.json(
      { error: "Failed to fetch criteria" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { rubric_id, citerion, points, is_active } = body;

    // Validation
    if (!rubric_id || !citerion || points === undefined) {
      return NextResponse.json(
        { error: "Rubric, criterion, and points are required" },
        { status: 400 }
      );
    }

    // Validate points is a positive number
    if (typeof points !== "number" || points <= 0) {
      return NextResponse.json(
        { error: "Points must be a positive number" },
        { status: 400 }
      );
    }

    // Check if rubric exists
    const rubric = await prisma.rubric.findUnique({
      where: { id: rubric_id },
    });

    if (!rubric) {
      return NextResponse.json(
        { error: "Rubric not found" },
        { status: 404 }
      );
    }

    // Create criteria
    const createdCriteria = await prisma.criteria.create({
      data: {
        rubric_id,
        citerion,
        points,
        is_active: is_active ?? false,
      },
      include: {
        rubric: {
          select: {
            id: true,
            rubric: true,
          },
        },
      },
    });

    // Emit socket event for criteria change
    try {
      const io = getSocketIO();
      io.emit("criteria-changed", { type: "created", criteria: createdCriteria });
    } catch (error) {
      // Log error but don't fail the request if Socket.io is not available
      console.error("Failed to emit Socket.io event:", error);
    }

    return NextResponse.json(createdCriteria, { status: 201 });
  } catch (error) {
    console.error("Error creating criteria:", error);
    return NextResponse.json(
      { error: "Failed to create criteria" },
      { status: 500 }
    );
  }
}



