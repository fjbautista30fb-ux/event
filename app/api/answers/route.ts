import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const question_id = searchParams.get("question_id");
    const team_id = searchParams.get("team_id");

    if (!question_id || !team_id) {
      return NextResponse.json(
        { error: "Question ID and Team ID are required" },
        { status: 400 }
      );
    }

    const questionId = parseInt(question_id);
    const teamId = parseInt(team_id);

    if (isNaN(questionId) || isNaN(teamId)) {
      return NextResponse.json(
        { error: "Invalid question ID or team ID" },
        { status: 400 }
      );
    }

    const answer = await prisma.answer.findUnique({
      where: {
        question_id_team_id: {
          question_id: questionId,
          team_id: teamId,
        },
      },
    });

    if (!answer) {
      return NextResponse.json(null, { status: 404 });
    }

    return NextResponse.json(answer);
  } catch (error) {
    console.error("Error fetching answer:", error);
    return NextResponse.json(
      { error: "Failed to fetch answer" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { question_id, team_id, answer } = body;

    // Validation
    if (!question_id || !team_id || answer === undefined) {
      return NextResponse.json(
        { error: "Question ID, Team ID, and answer are required" },
        { status: 400 }
      );
    }

    // Check if question exists
    const question = await prisma.question.findUnique({
      where: { id: question_id },
      include: {
        options: true,
      },
    });

    if (!question) {
      return NextResponse.json(
        { error: "Question not found" },
        { status: 404 }
      );
    }

    // Check if team exists
    const team = await prisma.team.findUnique({
      where: { id: team_id },
    });

    if (!team) {
      return NextResponse.json({ error: "Team not found" }, { status: 404 });
    }

    // Determine if the answer is correct
    let is_correct = false;
    if (question.type === "OPTION" && answer) {
      // For OPTION type, check if the answer text matches a correct option
      const correctOption = question.options.find(
        (opt) => opt.option === answer && opt.is_correct
      );
      is_correct = !!correctOption;
    }

    // Use upsert to handle create or update atomically
    // The unique constraint on (question_id, team_id) ensures one answer per team per question
    const savedAnswer = await prisma.answer.upsert({
      where: {
        question_id_team_id: {
          question_id,
          team_id,
        },
      },
      update: {
        answer,
        is_correct,
      },
      create: {
        question_id,
        team_id,
        answer,
        is_correct,
      },
    });

    // Check if this was an update or create by checking if answer changed
    // For simplicity, we'll return 200 for both (upsert handles both cases)
    return NextResponse.json(savedAnswer, { status: 200 });
  } catch (error) {
    console.error("Error saving answer:", error);
    return NextResponse.json(
      { error: "Failed to save answer" },
      { status: 500 }
    );
  }
}
