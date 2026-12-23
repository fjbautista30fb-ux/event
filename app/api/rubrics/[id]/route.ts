import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSocketIO } from "@/lib/socket-server";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const rubricId = parseInt(id);

    if (isNaN(rubricId)) {
      return NextResponse.json({ error: "Invalid rubric ID" }, { status: 400 });
    }

    const rubric = await prisma.rubric.findUnique({
      where: { id: rubricId },
      include: {
        criteria: {
          orderBy: {
            id: "asc",
          },
        },
      },
    });

    if (!rubric) {
      return NextResponse.json({ error: "Rubric not found" }, { status: 404 });
    }

    return NextResponse.json(rubric);
  } catch (error) {
    console.error("Error fetching rubric:", error);
    return NextResponse.json(
      { error: "Failed to fetch rubric" },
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
    const rubricId = parseInt(id);
    const body = await request.json();
    const { rubric } = body;

    if (isNaN(rubricId)) {
      return NextResponse.json({ error: "Invalid rubric ID" }, { status: 400 });
    }

    // Check if rubric exists
    const existingRubric = await prisma.rubric.findUnique({
      where: { id: rubricId },
    });

    if (!existingRubric) {
      return NextResponse.json({ error: "Rubric not found" }, { status: 404 });
    }

    // Update rubric
    const updatedRubric = await prisma.rubric.update({
      where: { id: rubricId },
      data: {
        rubric,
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
      io.emit("rubric-changed", { type: "updated", rubric: updatedRubric });
    } catch (error) {
      // Log error but don't fail the request if Socket.io is not available
      console.error("Failed to emit Socket.io event:", error);
    }

    return NextResponse.json(updatedRubric);
  } catch (error) {
    console.error("Error updating rubric:", error);
    return NextResponse.json(
      { error: "Failed to update rubric" },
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
    const rubricId = parseInt(id);

    if (isNaN(rubricId)) {
      return NextResponse.json({ error: "Invalid rubric ID" }, { status: 400 });
    }

    // Check if rubric exists
    const rubric = await prisma.rubric.findUnique({
      where: { id: rubricId },
    });

    if (!rubric) {
      return NextResponse.json({ error: "Rubric not found" }, { status: 404 });
    }

    // Delete rubric (cascade will delete criteria)
    await prisma.rubric.delete({
      where: { id: rubricId },
    });

    // Emit socket event for rubric change
    try {
      const io = getSocketIO();
      io.emit("rubric-changed", { type: "deleted", rubricId });
    } catch (error) {
      // Log error but don't fail the request if Socket.io is not available
      console.error("Failed to emit Socket.io event:", error);
    }

    return NextResponse.json({ message: "Rubric deleted successfully" });
  } catch (error) {
    console.error("Error deleting rubric:", error);
    return NextResponse.json(
      { error: "Failed to delete rubric" },
      { status: 500 }
    );
  }
}

