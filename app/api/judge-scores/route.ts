import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSocketIO } from "@/lib/socket-server";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const judgeId = searchParams.get("judge_id");
    const criteriaId = searchParams.get("criteria_id");

    const where: any = {};
    if (judgeId) {
      where.judge_id = parseInt(judgeId);
    }
    if (criteriaId) {
      where.criteria_id = parseInt(criteriaId);
    }

    const scores = await prisma.judgeScore.findMany({
      where,
      include: {
        judge: {
          select: {
            id: true,
            name: true,
          },
        },
        participant: {
          select: {
            id: true,
            name: true,
            candidate_no: true,
          },
        },
        criteria: {
          select: {
            id: true,
            citerion: true,
            points: true,
          },
        },
      },
      orderBy: {
        id: "asc",
      },
    });

    return NextResponse.json(scores);
  } catch (error) {
    console.error("Error fetching judge scores:", error);
    return NextResponse.json(
      { error: "Failed to fetch judge scores" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { judge_id, participant_id, criteria_id, score } = body;

    // Validation
    if (!judge_id || !participant_id || !criteria_id || score === undefined) {
      return NextResponse.json(
        { error: "Judge ID, participant ID, criteria ID, and score are required" },
        { status: 400 }
      );
    }

    // Validate score is a number
    const scoreValue = typeof score === "number" ? score : parseFloat(score);
    if (isNaN(scoreValue) || scoreValue < 0) {
      return NextResponse.json(
        { error: "Score must be a valid non-negative number" },
        { status: 400 }
      );
    }

    // Check if judge exists
    const judge = await prisma.judge.findUnique({
      where: { id: judge_id },
    });

    if (!judge) {
      return NextResponse.json(
        { error: "Judge not found" },
        { status: 404 }
      );
    }

    // Check if participant exists
    const participant = await prisma.pageantParticipant.findUnique({
      where: { id: participant_id },
    });

    if (!participant) {
      return NextResponse.json(
        { error: "Participant not found" },
        { status: 404 }
      );
    }

    // Check if criteria exists
    const criteria = await prisma.criteria.findUnique({
      where: { id: criteria_id },
    });

    if (!criteria) {
      return NextResponse.json(
        { error: "Criteria not found" },
        { status: 404 }
      );
    }

    // Validate score doesn't exceed max points
    if (scoreValue > criteria.points) {
      return NextResponse.json(
        { error: `Score cannot exceed ${criteria.points} points` },
        { status: 400 }
      );
    }

    // Check if score already exists for this judge, participant, and criteria
    const existingScore = await prisma.judgeScore.findFirst({
      where: {
        judge_id,
        participant_id,
        criteria_id,
      },
    });

    let savedScore;
    if (existingScore) {
      // Update existing score record with new score value
      savedScore = await prisma.judgeScore.update({
        where: { id: existingScore.id },
        data: {
          score: scoreValue,
        },
        include: {
          judge: {
            select: {
              id: true,
              name: true,
            },
          },
          participant: {
            select: {
              id: true,
              name: true,
              candidate_no: true,
            },
          },
          criteria: {
            select: {
              id: true,
              citerion: true,
              points: true,
            },
          },
        },
      });
    } else {
      // Create new score record
      savedScore = await prisma.judgeScore.create({
        data: {
          judge_id,
          participant_id,
          criteria_id,
          score: scoreValue,
        },
        include: {
          judge: {
            select: {
              id: true,
              name: true,
            },
          },
          participant: {
            select: {
              id: true,
              name: true,
              candidate_no: true,
            },
          },
          criteria: {
            select: {
              id: true,
              citerion: true,
              points: true,
            },
          },
        },
      });
    }

    // Emit socket event for score submission
    try {
      const io = getSocketIO();
      io.emit("score-submitted", {
        type: existingScore ? "updated" : "created",
        score: savedScore,
      });
    } catch (error) {
      // Log error but don't fail the request if Socket.io is not available
      console.error("Failed to emit Socket.io event:", error);
    }

    return NextResponse.json(savedScore, { status: 200 });
  } catch (error) {
    console.error("Error saving judge score:", error);
    return NextResponse.json(
      { error: "Failed to save judge score" },
      { status: 500 }
    );
  }
}

