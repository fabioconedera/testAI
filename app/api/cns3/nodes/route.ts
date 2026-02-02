import { NextResponse } from "next/server";
import { getNodes, getNodeByLabel, getChildNodes, getChildNodeByLabel, getRootNodes, searchNodes, type CNS3Client } from "@/lib/cns3-api";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const username = searchParams.get("username");
  const password = searchParams.get("password");
  const label = searchParams.get("label");
  const parentId = searchParams.get("parentId");
  const childLabel = searchParams.get("childLabel");
  const rootOnly = searchParams.get("rootOnly");
  const search = searchParams.get("search");

  if (!username || !password) {
    return NextResponse.json(
      { error: "Missing credentials" },
      { status: 400 }
    );
  }

  const client: CNS3Client = { username, password };

  try {
    // Search nodes by term
    if (search) {
      const result = await searchNodes(client, search);
      return NextResponse.json(result);
    }

    // Get root nodes only
    if (rootOnly === "true") {
      const result = await getRootNodes(client);
      return NextResponse.json(result);
    }

    // Get child nodes of a parent
    if (parentId) {
      if (childLabel) {
        const node = await getChildNodeByLabel(client, parentId, childLabel);
        if (!node) {
          return NextResponse.json(
            { error: `Child node with label "${childLabel}" not found` },
            { status: 404 }
          );
        }
        return NextResponse.json(node);
      }
      const result = await getChildNodes(client, parentId);
      return NextResponse.json(result);
    }

    // Get node by label
    if (label) {
      const node = await getNodeByLabel(client, label);
      if (!node) {
        return NextResponse.json(
          { error: `Node with label "${label}" not found` },
          { status: 404 }
        );
      }
      return NextResponse.json(node);
    }

    const result = await getNodes(client, { limit: 1000 });
    return NextResponse.json(result);
  } catch (error) {
    console.error("Error fetching nodes:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}
