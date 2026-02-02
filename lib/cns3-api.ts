const API_BASE_URL = "https://staging.cns3.higeco.com/api/public";

// Encode credentials for Basic Auth
function getAuthHeader(username: string, password: string): string {
  const credentials = Buffer.from(`${username}:${password}`).toString("base64");
  return `Basic ${credentials}`;
}

export interface Node {
  id: string;
  tenant: string;
  tags?: string[];
  label?: {
    default: string;
    [key: string]: string;
  };
  attributes?: Record<string, unknown>;
  parents?: string[];
}

export interface NodeVariable {
  id: string;
  node: string;
  key: string;
  tags?: string[];
  label?: {
    default: string;
    [key: string]: string;
  };
  attributes?: Record<string, unknown>;
  format?: {
    type: string;
    unit?: string;
  };
}

export interface DatapointBucket {
  0: number; // start timestamp
  1: number; // end timestamp
  2: [number, number, number | boolean | string | null, string][]; // datapoints array
}

export interface DatapointResult {
  node: string;
  variable: string;
  key: string;
  interval?: string;
  bucket?: string;
  function?: string;
  unit?: string;
  items: DatapointBucket[];
}

export interface AlarmInstance {
  id: string;
  alarm: string;
  node: string;
  installation?: string;
  tenant: string;
  severity: number;
  startTimestamp: number;
  stopTimestamp?: number;
  ackTimestamp?: number;
  ackUser?: string;
  label?: {
    default: string;
    [key: string]: string;
  };
}

export interface CNS3Client {
  username: string;
  password: string;
}

async function fetchWithAuth<T>(
  client: CNS3Client,
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      ...options.headers,
      Authorization: getAuthHeader(client.username, client.password),
      "Content-Type": "application/json",
    },
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`API Error ${response.status}: ${errorText}`);
  }

  return response.json();
}

export async function getNodes(
  client: CNS3Client,
  params?: { tags?: string[]; limit?: number }
): Promise<{ items: Node[]; total: number }> {
  const searchParams = new URLSearchParams();
  if (params?.tags) {
    searchParams.set("tags", params.tags.join(","));
  }
  if (params?.limit) {
    searchParams.set("limit", params.limit.toString());
  }

  const query = searchParams.toString();
  return fetchWithAuth(client, `/nodes${query ? `?${query}` : ""}`);
}

export async function getNodeByLabel(
  client: CNS3Client,
  labelName: string
): Promise<Node | null> {
  const result = await getNodes(client, { limit: 1000 });
  const node = result.items.find(
    (n) =>
      n.label?.default?.toLowerCase() === labelName.toLowerCase() ||
      Object.values(n.label || {}).some(
        (l) => typeof l === "string" && l.toLowerCase() === labelName.toLowerCase()
      )
  );
  return node || null;
}

export async function getNodeVariables(
  client: CNS3Client,
  nodeId: string
): Promise<{ items: NodeVariable[]; total: number }> {
  return fetchWithAuth(client, `/nodes/variables?node=${nodeId}&limit=500`);
}

export async function getChildNodes(
  client: CNS3Client,
  parentId: string
): Promise<{ items: Node[]; total: number }> {
  return fetchWithAuth(client, `/nodes?parents=${parentId}&limit=100`);
}

export async function getRootNodes(
  client: CNS3Client
): Promise<{ items: Node[]; total: number }> {
  // Get all nodes and filter those with empty or no parents
  const result = await getNodes(client, { limit: 1000 });
  const rootNodes = result.items.filter(
    (n) => !n.parents || n.parents.length === 0
  );
  return { items: rootNodes, total: rootNodes.length };
}

export async function searchNodes(
  client: CNS3Client,
  searchTerm: string
): Promise<{ items: Node[]; total: number }> {
  // Get all nodes and filter by label
  const result = await getNodes(client, { limit: 1000 });
  const searchLower = searchTerm.toLowerCase();
  const matchingNodes = result.items.filter((n) => {
    const defaultLabel = n.label?.default?.toLowerCase() || "";
    const allLabels = Object.values(n.label || {}).filter(
      (l): l is string => typeof l === "string"
    );
    return (
      defaultLabel.includes(searchLower) ||
      allLabels.some((l) => l.toLowerCase().includes(searchLower)) ||
      n.id.toLowerCase().includes(searchLower)
    );
  });
  return { items: matchingNodes, total: matchingNodes.length };
}

export async function getChildNodeByLabel(
  client: CNS3Client,
  parentId: string,
  labelName: string
): Promise<Node | null> {
  const result = await getChildNodes(client, parentId);
  const node = result.items.find(
    (n) =>
      n.label?.default?.toLowerCase() === labelName.toLowerCase() ||
      Object.values(n.label || {}).some(
        (l) => typeof l === "string" && l.toLowerCase() === labelName.toLowerCase()
      )
  );
  return node || null;
}

export async function queryDatapoints(
  client: CNS3Client,
  queries: Array<{
    variable?: string;
    node?: string;
    key?: string;
    interval?: string;
    bucket?: string;
    function?: string;
    unit?: string;
  }>
): Promise<{ items: DatapointResult[] }> {
  return fetchWithAuth(client, "/nodes/variables/datapoints/query", {
    method: "POST",
    body: JSON.stringify(queries),
  });
}

export async function getAlarmInstances(
  client: CNS3Client,
  nodeId: string,
  params?: { interval?: string; severity?: number[]; limit?: number }
): Promise<{ items: AlarmInstance[]; total: number }> {
  const searchParams = new URLSearchParams();
  searchParams.set("node", nodeId);
  if (params?.interval) {
    searchParams.set("interval", params.interval);
  }
  if (params?.severity) {
    searchParams.set("severity", params.severity.join(","));
  }
  if (params?.limit) {
    searchParams.set("limit", params.limit.toString());
  }

  return fetchWithAuth(client, `/nodes/alarms/instances?${searchParams.toString()}`);
}

export async function getNodeAlarms(
  client: CNS3Client,
  nodeId: string
): Promise<{ items: Array<{ id: string; key: string; severity: number; label?: { default: string } }> }> {
  return fetchWithAuth(client, `/nodes/alarms?node=${nodeId}`);
}
