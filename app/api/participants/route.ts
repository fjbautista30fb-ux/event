import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSocketIO } from "@/lib/socket-server";

export async function GET() {
  try {
    const participants = await prisma.pageantParticipant.findMany({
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

    // Transform to include category info in response
    const participantsWithCategory = participants.map((participant) => ({
      id: participant.id,
      name: participant.name,
      candidate_no: participant.candidate_no,
      pc_id: participant.pc_id,
      category_name: participant.pageantCategory.category,
      is_active: participant.is_active,
    }));

    return NextResponse.json(participantsWithCategory);
  } catch (error) {
    console.error("Error fetching participants:", error);
    return NextResponse.json(
      { error: "Failed to fetch participants" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, candidate_no, pc_id, is_active } = body;

    // Validation
    if (!name || candidate_no === undefined || !pc_id) {
      return NextResponse.json(
        { error: "Name, candidate number, and category are required" },
        { status: 400 }
      );
    }

    // Validate candidate_no is a positive integer
    if (typeof candidate_no !== "number" || candidate_no <= 0) {
      return NextResponse.json(
        { error: "Candidate number must be a positive integer" },
        { status: 400 }
      );
    }

    // Check if category exists
    const category = await prisma.pageantCategory.findUnique({
      where: { id: pc_id },
    });

    if (!category) {
      return NextResponse.json(
        { error: "Pageant category not found" },
        { status: 400 }
      );
    }

    // Check if candidate number already exists in the same category
    const existingParticipant = await prisma.pageantParticipant.findFirst({
      where: {
        candidate_no: candidate_no,
        pc_id: pc_id,
      },
    });

    if (existingParticipant) {
      return NextResponse.json(
        {
          error: `Candidate number ${candidate_no} already exists in this category`,
        },
        { status: 400 }
      );
    }

    // Create participant
    const participant = await prisma.pageantParticipant.create({
      data: {
        name,
        candidate_no,
        pc_id,
        is_active: is_active !== undefined ? is_active : true,
      },
      include: {
        pageantCategory: {
          select: {
            id: true,
            category: true,
          },
        },
      },
    });

    // Emit socket event for participant creation
    try {
      const io = getSocketIO();
      io.emit("participant-changed", {
        type: "created",
        participant: participant,
      });
    } catch (error) {
      // Log error but don't fail the request if Socket.io is not available
      console.error("Failed to emit Socket.io event:", error);
    }

    return NextResponse.json(
      {
        id: participant.id,
        name: participant.name,
        candidate_no: participant.candidate_no,
        pc_id: participant.pc_id,
        category_name: participant.pageantCategory.category,
        is_active: participant.is_active,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error creating participant:", error);
    return NextResponse.json(
      { error: "Failed to create participant" },
      { status: 500 }
    );
  }
}



