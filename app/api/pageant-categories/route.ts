import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const categories = await prisma.pageantCategory.findMany({
      where: {
        is_active: true,
      },
      orderBy: {
        id: "asc",
      },
    });

    return NextResponse.json(categories);
  } catch (error) {
    console.error("Error fetching pageant categories:", error);
    return NextResponse.json(
      { error: "Failed to fetch pageant categories" },
      { status: 500 }
    );
  }
}



