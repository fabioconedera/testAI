import { NextResponse } from "next/server";
import { getNodeVariables, type CNS3Client } from "@/lib/cns3-api";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const username = searchParams.get("username");
  const password = searchParams.get("password");
  const nodeId = searchParams.get("nodeId");

  if (!username || !password) {
    return NextResponse.json(
      { error: "Missing credentials" },
      { status: 400 }
    );
  }

  if (!nodeId) {
    return NextResponse.json(
      { error: "Missing nodeId" },
      { status: 400 }
    );
  }

  const client: CNS3Client = { username, password };

  try {
    const result = await getNodeVariables(client, nodeId);
    return NextResponse.json(result);
  } catch (error) {
    console.error("Error fetching variables:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}
