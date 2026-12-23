import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { access_code } = body;

    // Validation
    if (!access_code) {
      return NextResponse.json(
        { error: "Access code is required" },
        { status: 400 }
      );
    }

    // Validate access_code format (6 alphanumeric characters)
    if (access_code.length !== 6 || !/^[A-Za-z0-9]+$/.test(access_code)) {
      return NextResponse.json(
        { error: "Access code must be exactly 6 alphanumeric characters" },
        { status: 400 }
      );
    }

    // Check if access_code exists in Judge table
    const judge = await prisma.judge.findFirst({
      where: { access_code: access_code.toUpperCase() },
    });

    if (!judge) {
      return NextResponse.json(
        { error: "Invalid access code" },
        { status: 404 }
      );
    }

    return NextResponse.json({ 
      valid: true, 
      judge: {
        id: judge.id,
        name: judge.name,
        access_code: judge.access_code,
      }
    });
  } catch (error) {
    console.error("Error validating judge access code:", error);
    return NextResponse.json(
      { error: "Failed to validate access code" },
      { status: 500 }
    );
  }
}

