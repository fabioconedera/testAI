import { NextResponse } from "next/server";
import { queryDatapoints, type CNS3Client } from "@/lib/cns3-api";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { username, password, queries } = body;

    if (!username || !password) {
      return NextResponse.json(
        { error: "Missing credentials" },
        { status: 400 }
      );
    }

    if (!queries || !Array.isArray(queries)) {
      return NextResponse.json(
        { error: "Missing or invalid queries" },
        { status: 400 }
      );
    }

    const client: CNS3Client = { username, password };
    const result = await queryDatapoints(client, queries);
    return NextResponse.json(result);
  } catch (error) {
    console.error("Error fetching datapoints:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}
