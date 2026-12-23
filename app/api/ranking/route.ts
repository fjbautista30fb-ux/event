import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    // Get all active teams
    const teams = await prisma.team.findMany({
      where: {
        is_active: true,
      },
      include: {
        answers: {
          where: {
            is_correct: true,
          },
          include: {
            question: {
              select: {
                points: true,
              },
            },
          },
        },
      },
    });

    // Calculate scores for each team
    const rankings = teams.map((team) => {
      const totalScore = team.answers.reduce(
        (sum, answer) => sum + answer.question.points,
        0
      );

      return {
        team_id: team.id,
        team_name: team.team_name,
        access_code: team.access_code,
        score: totalScore,
        correct_answers: team.answers.length,
      };
    });

    // Sort by score (highest to lowest)
    rankings.sort((a, b) => b.score - a.score);

    return NextResponse.json(rankings);
  } catch (error) {
    console.error("Error fetching rankings:", error);
    return NextResponse.json(
      { error: "Failed to fetch rankings" },
      { status: 500 }
    );
  }
}





