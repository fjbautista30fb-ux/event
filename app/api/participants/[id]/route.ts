import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSocketIO } from "@/lib/socket-server";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const participantId = parseInt(id);

    if (isNaN(participantId)) {
      return NextResponse.json(
        { error: "Invalid participant ID" },
        { status: 400 }
      );
    }

    const participant = await prisma.pageantParticipant.findUnique({
      where: { id: participantId },
      include: {
        pageantCategory: {
          select: {
            id: true,
            category: true,
          },
        },
      },
    });

    if (!participant) {
      return NextResponse.json(
        { error: "Participant not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      id: participant.id,
      name: participant.name,
      candidate_no: participant.candidate_no,
      pc_id: participant.pc_id,
      category_name: participant.pageantCategory.category,
      is_active: participant.is_active,
    });
  } catch (error) {
    console.error("Error fetching participant:", error);
    return NextResponse.json(
      { error: "Failed to fetch participant" },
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
    const participantId = parseInt(id);

    if (isNaN(participantId)) {
      return NextResponse.json(
        { error: "Invalid participant ID" },
        { status: 400 }
      );
    }

    const body = await request.json();
    const { name, candidate_no, pc_id, is_active } = body;

    // Check if participant exists
    const existingParticipant = await prisma.pageantParticipant.findUnique({
      where: { id: participantId },
    });

    if (!existingParticipant) {
      return NextResponse.json(
        { error: "Participant not found" },
        { status: 404 }
      );
    }

    // If category is being changed, validate it exists
    if (pc_id !== undefined && pc_id !== existingParticipant.pc_id) {
      const category = await prisma.pageantCategory.findUnique({
        where: { id: pc_id },
      });

      if (!category) {
        return NextResponse.json(
          { error: "Pageant category not found" },
          { status: 400 }
        );
      }
    }

    // If candidate_no is being changed, check for duplicates in the category
    const categoryId = pc_id !== undefined ? pc_id : existingParticipant.pc_id;
    const candidateNumber = candidate_no !== undefined ? candidate_no : existingParticipant.candidate_no;

    if (
      (candidate_no !== undefined && candidate_no !== existingParticipant.candidate_no) ||
      (pc_id !== undefined && pc_id !== existingParticipant.pc_id)
    ) {
      // Validate candidate_no is a positive integer
      if (typeof candidateNumber !== "number" || candidateNumber <= 0) {
        return NextResponse.json(
          { error: "Candidate number must be a positive integer" },
          { status: 400 }
        );
      }

      const duplicateParticipant = await prisma.pageantParticipant.findFirst({
        where: {
          candidate_no: candidateNumber,
          pc_id: categoryId,
          id: {
            not: participantId,
          },
        },
      });

      if (duplicateParticipant) {
        return NextResponse.json(
          {
            error: `Candidate number ${candidateNumber} already exists in this category`,
          },
          { status: 400 }
        );
      }
    }

    // Prepare update data
    const updateData: {
      name?: string;
      candidate_no?: number;
      pc_id?: number;
      is_active?: boolean;
    } = {};

    if (name !== undefined) updateData.name = name;
    if (candidate_no !== undefined) updateData.candidate_no = candidate_no;
    if (pc_id !== undefined) updateData.pc_id = pc_id;
    if (is_active !== undefined) updateData.is_active = is_active;

    // Update participant
    const updatedParticipant = await prisma.pageantParticipant.update({
      where: { id: participantId },
      data: updateData,
      include: {
        pageantCategory: {
          select: {
            id: true,
            category: true,
          },
        },
      },
    });

    // Emit socket event for participant change
    try {
      const io = getSocketIO();
      io.emit("participant-changed", {
        type: "updated",
        participant: updatedParticipant,
      });
    } catch (error) {
      // Log error but don't fail the request if Socket.io is not available
      console.error("Failed to emit Socket.io event:", error);
    }

    return NextResponse.json({
      id: updatedParticipant.id,
      name: updatedParticipant.name,
      candidate_no: updatedParticipant.candidate_no,
      pc_id: updatedParticipant.pc_id,
      category_name: updatedParticipant.pageantCategory.category,
      is_active: updatedParticipant.is_active,
    });
  } catch (error) {
    console.error("Error updating participant:", error);
    return NextResponse.json(
      { error: "Failed to update participant" },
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
    const participantId = parseInt(id);

    if (isNaN(participantId)) {
      return NextResponse.json(
        { error: "Invalid participant ID" },
        { status: 400 }
      );
    }

    // Check if participant exists
    const existingParticipant = await prisma.pageantParticipant.findUnique({
      where: { id: participantId },
    });

    if (!existingParticipant) {
      return NextResponse.json(
        { error: "Participant not found" },
        { status: 404 }
      );
    }

    // Delete participant (scores will be cascade deleted if configured)
    await prisma.pageantParticipant.delete({
      where: { id: participantId },
    });

    // Emit socket event for participant deletion
    try {
      const io = getSocketIO();
      io.emit("participant-changed", {
        type: "deleted",
        participantId: participantId,
      });
    } catch (error) {
      // Log error but don't fail the request if Socket.io is not available
      console.error("Failed to emit Socket.io event:", error);
    }

    return NextResponse.json({ message: "Participant deleted successfully" });
  } catch (error) {
    console.error("Error deleting participant:", error);
    return NextResponse.json(
      { error: "Failed to delete participant" },
      { status: 500 }
    );
  }
}



