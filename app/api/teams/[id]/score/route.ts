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

    // Check if team exists
    const team = await prisma.team.findUnique({
      where: { id: teamId },
    });

    if (!team) {
      return NextResponse.json({ error: "Team not found" }, { status: 404 });
    }

    // Get all correct answers for this team
    const correctAnswers = await prisma.answer.findMany({
      where: {
        team_id: teamId,
        is_correct: true,
      },
      include: {
        question: {
          select: {
            points: true,
          },
        },
      },
    });

    // Calculate total score
    const totalScore = correctAnswers.reduce(
      (sum, answer) => sum + answer.question.points,
      0
    );

    return NextResponse.json({
      score: totalScore,
      correctAnswers: correctAnswers.length,
      totalAnswers: await prisma.answer.count({
        where: { team_id: teamId },
      }),
    });
  } catch (error) {
    console.error("Error fetching team score:", error);
    return NextResponse.json(
      { error: "Failed to fetch team score" },
      { status: 500 }
    );
  }
}
