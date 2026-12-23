import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const judgeId = parseInt(id);

    if (isNaN(judgeId)) {
      return NextResponse.json(
        { error: "Invalid judge ID" },
        { status: 400 }
      );
    }

    const judge = await prisma.judge.findUnique({
      where: { id: judgeId },
    });

    if (!judge) {
      return NextResponse.json(
        { error: "Judge not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(judge);
  } catch (error) {
    console.error("Error fetching judge:", error);
    return NextResponse.json(
      { error: "Failed to fetch judge" },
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
    const judgeId = parseInt(id);

    if (isNaN(judgeId)) {
      return NextResponse.json(
        { error: "Invalid judge ID" },
        { status: 400 }
      );
    }

    const body = await request.json();
    const { name, access_code } = body;

    // Check if judge exists
    const existingJudge = await prisma.judge.findUnique({
      where: { id: judgeId },
    });

    if (!existingJudge) {
      return NextResponse.json(
        { error: "Judge not found" },
        { status: 404 }
      );
    }

    // Check if access_code is being changed and if it's already taken
    if (access_code && access_code !== existingJudge.access_code) {
      // Validate access_code format
      if (access_code.length !== 6 || !/^[A-Za-z0-9]+$/.test(access_code)) {
        return NextResponse.json(
          { error: "Access code must be exactly 6 alphanumeric characters" },
          { status: 400 }
        );
      }

      const accessCodeTaken = await prisma.judge.findFirst({
        where: { access_code: access_code.toUpperCase() },
      });

      if (accessCodeTaken) {
        return NextResponse.json(
          { error: "Access code already exists" },
          { status: 400 }
        );
      }
    }

    // Prepare update data
    const updateData: {
      name?: string;
      access_code?: string;
    } = {};

    if (name !== undefined) updateData.name = name;
    if (access_code !== undefined) updateData.access_code = access_code.toUpperCase();

    // Update judge
    const updatedJudge = await prisma.judge.update({
      where: { id: judgeId },
      data: updateData,
    });

    return NextResponse.json(updatedJudge);
  } catch (error) {
    console.error("Error updating judge:", error);
    return NextResponse.json(
      { error: "Failed to update judge" },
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
    const judgeId = parseInt(id);

    if (isNaN(judgeId)) {
      return NextResponse.json(
        { error: "Invalid judge ID" },
        { status: 400 }
      );
    }

    // Check if judge exists
    const existingJudge = await prisma.judge.findUnique({
      where: { id: judgeId },
    });

    if (!existingJudge) {
      return NextResponse.json(
        { error: "Judge not found" },
        { status: 404 }
      );
    }

    // Delete judge (scores will be cascade deleted if configured)
    await prisma.judge.delete({
      where: { id: judgeId },
    });

    return NextResponse.json({ message: "Judge deleted successfully" });
  } catch (error) {
    console.error("Error deleting judge:", error);
    return NextResponse.json(
      { error: "Failed to delete judge" },
      { status: 500 }
    );
  }
}



