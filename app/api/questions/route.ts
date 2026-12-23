import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const questions = await prisma.question.findMany({
      include: {
        contest: {
          select: {
            id: true,
            contest: true,
          },
        },
        options: true,
      },
      orderBy: {
        id: "asc",
      },
    });

    return NextResponse.json(questions);
  } catch (error) {
    console.error("Error fetching questions:", error);
    return NextResponse.json(
      { error: "Failed to fetch questions" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { contest_id, question, type, points, is_active, options } = body;

    // Validation
    if (!contest_id || !question || !type || points === undefined) {
      return NextResponse.json(
        { error: "Contest, question, type, and points are required" },
        { status: 400 }
      );
    }

    // Validate question type
    if (!["OPTION", "TEXT", "FILE"].includes(type)) {
      return NextResponse.json(
        { error: "Invalid question type" },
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

    // Check if contest exists
    const contest = await prisma.contest.findUnique({
      where: { id: contest_id },
    });

    if (!contest) {
      return NextResponse.json(
        { error: "Contest not found" },
        { status: 404 }
      );
    }

    // For OPTION type, validate options
    if (type === "OPTION") {
      if (!options || !Array.isArray(options) || options.length < 2) {
        return NextResponse.json(
          { error: "OPTION type questions require at least 2 options" },
          { status: 400 }
        );
      }

      const hasCorrectOption = options.some(
        (opt: { option: string; is_correct: boolean }) => opt.is_correct
      );
      if (!hasCorrectOption) {
        return NextResponse.json(
          { error: "At least one option must be marked as correct" },
          { status: 400 }
        );
      }

      // Validate each option
      for (const opt of options) {
        if (!opt.option || typeof opt.option !== "string" || !opt.option.trim()) {
          return NextResponse.json(
            { error: "All options must have non-empty text" },
            { status: 400 }
          );
        }
      }
    }

    // Create question with options if type is OPTION
    const createdQuestion = await prisma.question.create({
      data: {
        contest_id,
        question,
        type,
        points,
        is_active: is_active !== undefined ? is_active : true,
        ...(type === "OPTION" && options
          ? {
              options: {
                create: options.map((opt: { option: string; is_correct: boolean }) => ({
                  option: opt.option,
                  is_correct: opt.is_correct || false,
                })),
              },
            }
          : {}),
      },
      include: {
        contest: {
          select: {
            id: true,
            contest: true,
          },
        },
        options: true,
      },
    });

    return NextResponse.json(createdQuestion, { status: 201 });
  } catch (error) {
    console.error("Error creating question:", error);
    return NextResponse.json(
      { error: "Failed to create question" },
      { status: 500 }
    );
  }
}

