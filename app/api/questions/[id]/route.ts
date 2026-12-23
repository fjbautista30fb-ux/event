import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSocketIO } from "@/lib/socket-server";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const questionId = parseInt(id);

    if (isNaN(questionId)) {
      return NextResponse.json(
        { error: "Invalid question ID" },
        { status: 400 }
      );
    }

    const question = await prisma.question.findUnique({
      where: { id: questionId },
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

    if (!question) {
      return NextResponse.json(
        { error: "Question not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(question);
  } catch (error) {
    console.error("Error fetching question:", error);
    return NextResponse.json(
      { error: "Failed to fetch question" },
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
    const questionId = parseInt(id);

    if (isNaN(questionId)) {
      return NextResponse.json(
        { error: "Invalid question ID" },
        { status: 400 }
      );
    }

    const body = await request.json();
    const { contest_id, question, type, points, is_active, options, timer } = body;

    // Check if question exists
    const existingQuestion = await prisma.question.findUnique({
      where: { id: questionId },
      include: { options: true },
    });

    if (!existingQuestion) {
      return NextResponse.json(
        { error: "Question not found" },
        { status: 404 }
      );
    }

    // Validate question type if provided
    if (type && !["OPTION", "TEXT", "FILE"].includes(type)) {
      return NextResponse.json(
        { error: "Invalid question type" },
        { status: 400 }
      );
    }

    // Validate points if provided
    if (points !== undefined && (typeof points !== "number" || points <= 0)) {
      return NextResponse.json(
        { error: "Points must be a positive number" },
        { status: 400 }
      );
    }

    // Check if contest exists if contest_id is being changed
    if (contest_id !== undefined) {
      const contest = await prisma.contest.findUnique({
        where: { id: contest_id },
      });

      if (!contest) {
        return NextResponse.json(
          { error: "Contest not found" },
          { status: 404 }
        );
      }
    }

    const newType = type || existingQuestion.type;

    // For OPTION type, validate options only if options are being provided
    if (newType === "OPTION" && options !== undefined) {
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
        if (
          !opt.option ||
          typeof opt.option !== "string" ||
          !opt.option.trim()
        ) {
          return NextResponse.json(
            { error: "All options must have non-empty text" },
            { status: 400 }
          );
        }
      }
    }

    // Prepare update data
    const updateData: {
      contest_id?: number;
      question?: string;
      type?: "OPTION" | "TEXT" | "FILE";
      points?: number;
      is_active?: boolean;
    } = {};

    if (contest_id !== undefined) updateData.contest_id = contest_id;
    if (question !== undefined) updateData.question = question;
    if (type !== undefined) updateData.type = type;
    if (points !== undefined) updateData.points = points;
    if (is_active !== undefined) updateData.is_active = is_active;

    // Handle options: delete all existing options and create new ones if type is OPTION
    // If changing from OPTION to another type, delete all options
    // Only process options if they are being provided in the request
    if (options !== undefined) {
      if (newType === "OPTION" && options) {
        // Delete all existing options
        await prisma.option.deleteMany({
          where: { question_id: questionId },
        });

        // Create new options
        await prisma.option.createMany({
          data: options.map((opt: { option: string; is_correct: boolean }) => ({
            question_id: questionId,
            option: opt.option,
            is_correct: opt.is_correct || false,
          })),
        });
      } else if (newType !== "OPTION" && existingQuestion.type === "OPTION") {
        // If changing from OPTION to another type, delete all options
        await prisma.option.deleteMany({
          where: { question_id: questionId },
        });
      }
    }

    // Update question
    const updatedQuestion = await prisma.question.update({
      where: { id: questionId },
      data: updateData,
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

    // Emit Socket.io event if is_active status changed
    if (is_active !== undefined && is_active !== existingQuestion.is_active) {
      try {
        const io = getSocketIO();
        io.emit("question-status-changed", {
          questionId: questionId,
          is_active: is_active,
        });
        
        // If activating a question and timer is provided, emit timer event
        if (is_active && timer !== undefined && typeof timer === "number" && timer > 0) {
          io.emit("timer-started", {
            questionId: questionId,
            seconds: timer,
          });
        }
      } catch (error) {
        // Log error but don't fail the request if Socket.io is not available
        console.error("Failed to emit Socket.io event:", error);
      }
    }

    return NextResponse.json(updatedQuestion);
  } catch (error) {
    console.error("Error updating question:", error);
    return NextResponse.json(
      { error: "Failed to update question" },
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
    const questionId = parseInt(id);

    if (isNaN(questionId)) {
      return NextResponse.json(
        { error: "Invalid question ID" },
        { status: 400 }
      );
    }

    // Check if question exists
    const existingQuestion = await prisma.question.findUnique({
      where: { id: questionId },
    });

    if (!existingQuestion) {
      return NextResponse.json(
        { error: "Question not found" },
        { status: 404 }
      );
    }

    // Delete question (options will be cascade deleted)
    await prisma.question.delete({
      where: { id: questionId },
    });

    return NextResponse.json({ message: "Question deleted successfully" });
  } catch (error) {
    console.error("Error deleting question:", error);
    return NextResponse.json(
      { error: "Failed to delete question" },
      { status: 500 }
    );
  }
}
