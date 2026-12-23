import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// Helper function to generate a random 6-character alphanumeric code
function generateAccessCode(): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

export async function GET() {
  try {
    const judges = await prisma.judge.findMany({
      orderBy: {
        id: "asc",
      },
    });

    return NextResponse.json(judges);
  } catch (error) {
    console.error("Error fetching judges:", error);
    return NextResponse.json(
      { error: "Failed to fetch judges" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, access_code } = body;

    // Validation
    if (!name) {
      return NextResponse.json(
        { error: "Name is required" },
        { status: 400 }
      );
    }

    // Generate access code if not provided
    let finalAccessCode = access_code;
    if (!finalAccessCode) {
      // Generate a unique access code
      let attempts = 0;
      let isUnique = false;
      while (!isUnique && attempts < 10) {
        finalAccessCode = generateAccessCode();
        const existingJudge = await prisma.judge.findFirst({
          where: { access_code: finalAccessCode },
        });
        if (!existingJudge) {
          isUnique = true;
        }
        attempts++;
      }
      if (!isUnique) {
        return NextResponse.json(
          { error: "Failed to generate unique access code. Please try again." },
          { status: 500 }
        );
      }
    } else {
      // Validate access_code format if provided
      if (finalAccessCode.length !== 6 || !/^[A-Za-z0-9]+$/.test(finalAccessCode)) {
        return NextResponse.json(
          { error: "Access code must be exactly 6 alphanumeric characters" },
          { status: 400 }
        );
      }

      // Check if access_code already exists
      const existingJudge = await prisma.judge.findFirst({
        where: { access_code: finalAccessCode.toUpperCase() },
      });

      if (existingJudge) {
        return NextResponse.json(
          { error: "Access code already exists" },
          { status: 400 }
        );
      }
    }

    // Create judge
    const judge = await prisma.judge.create({
      data: {
        name,
        access_code: finalAccessCode.toUpperCase(),
      },
    });

    return NextResponse.json(judge, { status: 201 });
  } catch (error) {
    console.error("Error creating judge:", error);
    return NextResponse.json(
      { error: "Failed to create judge" },
      { status: 500 }
    );
  }
}



