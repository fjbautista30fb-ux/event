import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSocketIO } from "@/lib/socket-server";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const criteriaId = parseInt(id);

    if (isNaN(criteriaId)) {
      return NextResponse.json(
        { error: "Invalid criteria ID" },
        { status: 400 }
      );
    }

    const criteria = await prisma.criteria.findUnique({
      where: { id: criteriaId },
      include: {
        rubric: {
          select: {
            id: true,
            rubric: true,
          },
        },
      },
    });

    if (!criteria) {
      return NextResponse.json(
        { error: "Criteria not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(criteria);
  } catch (error) {
    console.error("Error fetching criteria:", error);
    return NextResponse.json(
      { error: "Failed to fetch criteria" },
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
    const criteriaId = parseInt(id);
    const body = await request.json();
    const { citerion, points, is_active } = body;

    if (isNaN(criteriaId)) {
      return NextResponse.json(
        { error: "Invalid criteria ID" },
        { status: 400 }
      );
    }

    // Check if criteria exists
    const existingCriteria = await prisma.criteria.findUnique({
      where: { id: criteriaId },
    });

    if (!existingCriteria) {
      return NextResponse.json(
        { error: "Criteria not found" },
        { status: 404 }
      );
    }

    // Update criteria
    const updatedCriteria = await prisma.criteria.update({
      where: { id: criteriaId },
      data: {
        ...(citerion !== undefined && { citerion }),
        ...(points !== undefined && { points }),
        ...(is_active !== undefined && { is_active }),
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
      io.emit("criteria-changed", {
        type: "updated",
        criteria: updatedCriteria,
      });
    } catch (error) {
      // Log error but don't fail the request if Socket.io is not available
      console.error("Failed to emit Socket.io event:", error);
    }

    return NextResponse.json(updatedCriteria);
  } catch (error) {
    console.error("Error updating criteria:", error);
    return NextResponse.json(
      { error: "Failed to update criteria" },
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
    const criteriaId = parseInt(id);

    if (isNaN(criteriaId)) {
      return NextResponse.json(
        { error: "Invalid criteria ID" },
        { status: 400 }
      );
    }

    // Check if criteria exists
    const criteria = await prisma.criteria.findUnique({
      where: { id: criteriaId },
    });

    if (!criteria) {
      return NextResponse.json(
        { error: "Criteria not found" },
        { status: 404 }
      );
    }

    // Delete criteria
    await prisma.criteria.delete({
      where: { id: criteriaId },
    });

    // Emit socket event for criteria change
    try {
      const io = getSocketIO();
      io.emit("criteria-changed", { type: "deleted", criteriaId });
    } catch (error) {
      // Log error but don't fail the request if Socket.io is not available
      console.error("Failed to emit Socket.io event:", error);
    }

    return NextResponse.json({ message: "Criteria deleted successfully" });
  } catch (error) {
    console.error("Error deleting criteria:", error);
    return NextResponse.json(
      { error: "Failed to delete criteria" },
      { status: 500 }
    );
  }
}
