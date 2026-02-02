import { NextResponse } from "next/server";
import { getAlarmInstances, getNodeAlarms, type CNS3Client } from "@/lib/cns3-api";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const username = searchParams.get("username");
  const password = searchParams.get("password");
  const nodeId = searchParams.get("nodeId");
  const interval = searchParams.get("interval");
  const type = searchParams.get("type");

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
    if (type === "definitions") {
      const result = await getNodeAlarms(client, nodeId);
      return NextResponse.json(result);
    }

    const result = await getAlarmInstances(client, nodeId, {
      interval: interval || undefined,
      limit: 100,
    });
    return NextResponse.json(result);
  } catch (error) {
    console.error("Error fetching alarms:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}
