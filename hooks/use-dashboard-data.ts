"use client";

import useSWR from "swr";
import type { Credentials, DashboardData, Variable, DataPoint, AlarmInstance } from "@/lib/types";

const PLANT_LABEL = "test fotovoltaico";
const IMPIANTO_LABEL = "Impianto";
const INVERTER_LABELS = ["Inverter 1", "Inverter 2"];

interface NodeResponse {
  id: string;
  tenant: string;
  label?: {
    default: string;
    [key: string]: string;
  };
}

interface ChildNodesResponse {
  items: NodeResponse[];
  total: number;
}

interface VariableResponse {
  items: Array<{
    id: string;
    key: string;
    label?: { default: string };
    format?: { type: string; unit?: string };
    tags?: string[];
  }>;
}

interface DatapointResponse {
  items: Array<{
    variable: string;
    key: string;
    unit?: string;
    items: Array<[number, number, Array<[number, number, number | null, string]>]>;
  }>;
}

interface AlarmResponse {
  items: Array<{
    id: string;
    alarm: string;
    severity: number;
    startTimestamp: number;
    stopTimestamp?: number;
    ackTimestamp?: number;
    label?: { default: string };
  }>;
}

async function fetchNode(credentials: Credentials): Promise<NodeResponse | null> {
  const params = new URLSearchParams({
    username: credentials.username,
    password: credentials.password,
    label: PLANT_LABEL,
  });

  const res = await fetch(`/api/cns3/nodes?${params}`);
  if (!res.ok) {
    if (res.status === 404) return null;
    throw new Error("Failed to fetch node");
  }
  return res.json();
}

async function fetchChildNode(
  credentials: Credentials,
  parentId: string,
  childLabel: string
): Promise<NodeResponse | null> {
  const params = new URLSearchParams({
    username: credentials.username,
    password: credentials.password,
    parentId,
    childLabel,
  });

  const res = await fetch(`/api/cns3/nodes?${params}`);
  if (!res.ok) {
    if (res.status === 404) return null;
    throw new Error("Failed to fetch child node");
  }
  return res.json();
}

async function fetchChildNodes(
  credentials: Credentials,
  parentId: string
): Promise<ChildNodesResponse> {
  const params = new URLSearchParams({
    username: credentials.username,
    password: credentials.password,
    parentId,
  });

  const res = await fetch(`/api/cns3/nodes?${params}`);
  if (!res.ok) throw new Error("Failed to fetch child nodes");
  return res.json();
}

async function fetchVariables(credentials: Credentials, nodeId: string): Promise<VariableResponse> {
  const params = new URLSearchParams({
    username: credentials.username,
    password: credentials.password,
    nodeId,
  });

  const res = await fetch(`/api/cns3/variables?${params}`);
  if (!res.ok) throw new Error("Failed to fetch variables");
  return res.json();
}

async function fetchDatapoints(
  credentials: Credentials,
  queries: Array<{
    variable?: string;
    node?: string;
    key?: string;
    interval?: string;
    bucket?: string;
    function?: string;
  }>
): Promise<DatapointResponse> {
  const res = await fetch("/api/cns3/datapoints", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      username: credentials.username,
      password: credentials.password,
      queries,
    }),
  });
  if (!res.ok) throw new Error("Failed to fetch datapoints");
  return res.json();
}

async function fetchAlarms(credentials: Credentials, nodeId: string): Promise<AlarmResponse> {
  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const interval = `${thirtyDaysAgo.toISOString()}/${now.toISOString()}`;

  const params = new URLSearchParams({
    username: credentials.username,
    password: credentials.password,
    nodeId,
    interval,
  });

  const res = await fetch(`/api/cns3/alarms?${params}`);
  if (!res.ok) throw new Error("Failed to fetch alarms");
  return res.json();
}

function parseVariables(data: VariableResponse): Variable[] {
  return data.items.map((v) => ({
    id: v.id,
    key: v.key,
    label: v.label?.default || v.key,
    unit: v.format?.unit,
    type: v.format?.type,
    tags: v.tags,
  }));
}

function extractDatapoints(items: DatapointResponse["items"]): DataPoint[] {
  const points: DataPoint[] = [];
  for (const item of items) {
    for (const bucket of item.items) {
      const datapoints = bucket[2];
      for (const dp of datapoints) {
        points.push({
          timestamp: dp[0],
          value: typeof dp[2] === "number" ? dp[2] : null,
          unit: dp[3],
        });
      }
    }
  }
  return points.sort((a, b) => a.timestamp - b.timestamp);
}

function getLatestValue(items: DatapointResponse["items"]): number | null {
  if (!items || items.length === 0) return null;
  const lastItem = items[items.length - 1];
  if (!lastItem.items || lastItem.items.length === 0) return null;
  const lastBucket = lastItem.items[lastItem.items.length - 1];
  if (!lastBucket || !lastBucket[2] || lastBucket[2].length === 0) return null;
  const lastDatapoint = lastBucket[2][lastBucket[2].length - 1];
  return typeof lastDatapoint[2] === "number" ? lastDatapoint[2] : null;
}

export function useDashboardData(
  credentials: Credentials | null,
  customPlantNodeId?: string,
  customInverterNodes?: Array<{ id: string; name: string }>
) {
  const { data, error, isLoading, mutate } = useSWR<DashboardData>(
    credentials ? ["dashboard", credentials.username, customPlantNodeId, customInverterNodes?.map(n => n.id).join(",")] : null,
    async () => {
      if (!credentials) throw new Error("No credentials");

      let plantNodeId: string;
      let plantNodeLabel: string;
      let mainNode: NodeResponse | null;
      let impiantoNode: NodeResponse | null;
      let impiantoChildren: ChildNodesResponse;

      // Use custom plant node if provided, otherwise search by label
      if (customPlantNodeId) {
        plantNodeId = customPlantNodeId;
        plantNodeLabel = "Impianto Selezionato";
      } else {
        // Fetch main plant node by label
        mainNode = await fetchNode(credentials);
        if (!mainNode) {
          return {
            plant: null,
            variables: [],
            currentPower: null,
            dailyEnergy: null,
            monthlyEnergy: null,
            totalEnergy: null,
            powerHistory: [],
            energyHistory: [],
            inverterStatus: [],
            activeAlarms: [],
            loading: false,
            error: `Impianto "${PLANT_LABEL}" non trovato. Usa il pulsante Configurazione per selezionare manualmente il nodo.`,
          };
        }
        plantNodeId = mainNode.id;
        plantNodeLabel = mainNode.label?.default || PLANT_LABEL;
      }

      console.log("[v0] Using plant node:", plantNodeId, plantNodeLabel);

      const plant = {
        id: plantNodeId,
        label: plantNodeLabel,
        tenant: "",
      };

      // Fetch variables from the selected plant node
      const variablesData = await fetchVariables(credentials, plantNodeId);
      const variables = parseVariables(variablesData);
      console.log("[v0] Plant variables:", variables.map((v) => `${v.key}: ${v.label}`));

      // Use custom inverter nodes if provided
      let inverterNodes: NodeResponse[] = [];
      if (customInverterNodes && customInverterNodes.length > 0) {
        // Create mock node objects from custom config
        inverterNodes = customInverterNodes.map((inv) => ({
          id: inv.id,
          tenant: "",
          label: { default: inv.name },
        }));
        console.log("[v0] Using custom inverter nodes:", inverterNodes.map((n) => n.label?.default));
      } else {
        // Try to find inverter nodes automatically
        const childNodes = await fetchChildNodes(credentials, plantNodeId);
        console.log("[v0] Child nodes of plant:", childNodes.items.map((n) => `${n.label?.default} (${n.id})`));
        
        inverterNodes = childNodes.items.filter(
          (n) =>
            INVERTER_LABELS.some(
              (label) => n.label?.default?.toLowerCase() === label.toLowerCase()
            ) ||
            n.label?.default?.toLowerCase().includes("inverter")
        );
        console.log("[v0] Auto-detected inverter nodes:", inverterNodes.map((n) => n.label?.default));
      }

      console.log("[v0] Inverter nodes found:", inverterNodes.map((n) => n.label?.default));

      // Fetch variables from each inverter node
      const inverterVariablesMap: Map<string, Variable[]> = new Map();
      for (const invNode of inverterNodes) {
        const invVars = await fetchVariables(credentials, invNode.id);
        inverterVariablesMap.set(invNode.id, parseVariables(invVars));
        console.log(`[v0] ${invNode.label?.default} variables:`, invVars.items.map((v) => `${v.key}: ${v.label?.default}`));
      }

      // Collect power and energy variables from ALL inverters
      const allInverterPowerVars: Array<{ inverterId: string; inverterName: string; variable: Variable }> = [];
      const allInverterEnergyVars: Array<{ inverterId: string; inverterName: string; variable: Variable }> = [];

      for (const invNode of inverterNodes) {
        const invVars = inverterVariablesMap.get(invNode.id) || [];
        
        // Find "Potenza" variable
        const potenzaVar = invVars.find(
          (v) => v.key.toLowerCase() === "potenza" || v.label.toLowerCase() === "potenza"
        );
        if (potenzaVar) {
          allInverterPowerVars.push({
            inverterId: invNode.id,
            inverterName: invNode.label?.default || "Inverter",
            variable: potenzaVar,
          });
        }

        // Find "Energia" variable
        const energiaVar = invVars.find(
          (v) => v.key.toLowerCase() === "energia" || v.label.toLowerCase() === "energia"
        );
        if (energiaVar) {
          allInverterEnergyVars.push({
            inverterId: invNode.id,
            inverterName: invNode.label?.default || "Inverter",
            variable: energiaVar,
          });
        }
      }

      console.log("[v0] Inverter power variables:", allInverterPowerVars.map((v) => `${v.inverterName}: ${v.variable.id}`));
      console.log("[v0] Inverter energy variables:", allInverterEnergyVars.map((v) => `${v.inverterName}: ${v.variable.id}`));

      // Prepare time intervals
      const now = new Date();
      const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
      const dayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

      const todayInterval = `${todayStart.toISOString()}/${now.toISOString()}`;
      const monthInterval = `${monthStart.toISOString()}/${now.toISOString()}`;
      const dayInterval = `${dayAgo.toISOString()}/${now.toISOString()}`;

      // Fetch current power from all inverters and sum them
      let currentPower: number | null = null;
      let dailyEnergy: number | null = null;
      let monthlyEnergy: number | null = null;
      let powerHistory: DataPoint[] = [];
      let energyHistory: DataPoint[] = [];

      // Fetch current power (sum from all inverters)
      if (allInverterPowerVars.length > 0) {
        try {
          const powerQueries = allInverterPowerVars.map((pv) => ({ variable: pv.variable.id }));
          const powerResult = await fetchDatapoints(credentials, powerQueries);
          
          let totalPower = 0;
          let hasValidPower = false;
          for (const item of powerResult.items || []) {
            const val = getLatestValue([item]);
            if (val !== null) {
              totalPower += val;
              hasValidPower = true;
            }
          }
          currentPower = hasValidPower ? totalPower : null;
          console.log("[v0] Total current power:", currentPower);
        } catch (e) {
          console.error("Error fetching current power:", e);
        }
      }

      // Fetch power history (sum from all inverters, 15min buckets)
      if (allInverterPowerVars.length > 0) {
        try {
          const powerHistoryQueries = allInverterPowerVars.map((pv) => ({
            variable: pv.variable.id,
            interval: dayInterval,
            bucket: "PT15M",
            function: "avg",
          }));
          const powerHistoryResult = await fetchDatapoints(credentials, powerHistoryQueries);
          
          // Combine power history from all inverters by timestamp
          const powerByTimestamp: Map<number, number> = new Map();
          for (const item of powerHistoryResult.items || []) {
            const points = extractDatapoints([item]);
            for (const point of points) {
              if (point.value !== null) {
                const existing = powerByTimestamp.get(point.timestamp) || 0;
                powerByTimestamp.set(point.timestamp, existing + point.value);
              }
            }
          }
          
          powerHistory = Array.from(powerByTimestamp.entries())
            .map(([timestamp, value]) => ({ timestamp, value, unit: "W" }))
            .sort((a, b) => a.timestamp - b.timestamp);
          
          console.log("[v0] Power history points:", powerHistory.length);
        } catch (e) {
          console.error("Error fetching power history:", e);
        }
      }

      // Fetch energy data (hourly buckets for chart, daily and monthly totals)
      if (allInverterEnergyVars.length > 0) {
        try {
          // Energy history with 1-hour buckets
          const energyHistoryQueries = allInverterEnergyVars.map((ev) => ({
            variable: ev.variable.id,
            interval: dayInterval,
            bucket: "PT1H",
            function: "diff",
          }));
          const energyHistoryResult = await fetchDatapoints(credentials, energyHistoryQueries);
          
          // Combine energy history from all inverters by timestamp
          const energyByTimestamp: Map<number, number> = new Map();
          for (const item of energyHistoryResult.items || []) {
            const points = extractDatapoints([item]);
            for (const point of points) {
              if (point.value !== null) {
                const existing = energyByTimestamp.get(point.timestamp) || 0;
                energyByTimestamp.set(point.timestamp, existing + point.value);
              }
            }
          }
          
          energyHistory = Array.from(energyByTimestamp.entries())
            .map(([timestamp, value]) => ({ timestamp, value, unit: "kWh" }))
            .sort((a, b) => a.timestamp - b.timestamp);
          
          console.log("[v0] Energy history points:", energyHistory.length);

          // Daily energy (sum diff for today)
          const dailyEnergyQueries = allInverterEnergyVars.map((ev) => ({
            variable: ev.variable.id,
            interval: todayInterval,
            function: "diff",
          }));
          const dailyEnergyResult = await fetchDatapoints(credentials, dailyEnergyQueries);
          
          let totalDailyEnergy = 0;
          let hasDailyEnergy = false;
          for (const item of dailyEnergyResult.items || []) {
            const val = getLatestValue([item]);
            if (val !== null) {
              totalDailyEnergy += val;
              hasDailyEnergy = true;
            }
          }
          dailyEnergy = hasDailyEnergy ? totalDailyEnergy : null;
          console.log("[v0] Daily energy:", dailyEnergy);

          // Monthly energy (sum diff for month)
          const monthlyEnergyQueries = allInverterEnergyVars.map((ev) => ({
            variable: ev.variable.id,
            interval: monthInterval,
            function: "diff",
          }));
          const monthlyEnergyResult = await fetchDatapoints(credentials, monthlyEnergyQueries);
          
          let totalMonthlyEnergy = 0;
          let hasMonthlyEnergy = false;
          for (const item of monthlyEnergyResult.items || []) {
            const val = getLatestValue([item]);
            if (val !== null) {
              totalMonthlyEnergy += val;
              hasMonthlyEnergy = true;
            }
          }
          monthlyEnergy = hasMonthlyEnergy ? totalMonthlyEnergy : null;
          console.log("[v0] Monthly energy:", monthlyEnergy);
        } catch (e) {
          console.error("Error fetching energy data:", e);
        }
      }

      // Fetch alarms
      let activeAlarms: AlarmInstance[] = [];
      try {
        const alarmsResult = await fetchAlarms(credentials, plantNodeId);
        activeAlarms = (alarmsResult.items || [])
          .filter((a) => !a.stopTimestamp) // Only active alarms
          .map((a) => ({
            id: a.id,
            alarmId: a.alarm,
            severity: a.severity,
            startTime: a.startTimestamp,
            endTime: a.stopTimestamp,
            acknowledged: !!a.ackTimestamp,
            label: a.label?.default || "Allarme",
          }));
      } catch (e) {
        console.error("Error fetching alarms:", e);
      }

      // Build inverter status - fetch individual power for each inverter
      const inverterStatus: Array<{
        id: string;
        name: string;
        status: "online" | "offline" | "warning";
        power: number | null;
      }> = [];

      for (const pv of allInverterPowerVars) {
        try {
          const invDataResult = await fetchDatapoints(credentials, [{ variable: pv.variable.id }]);
          const invPower = getLatestValue(invDataResult.items || []);
          
          inverterStatus.push({
            id: pv.inverterId,
            name: pv.inverterName,
            status: invPower !== null && invPower > 0 ? "online" : "offline",
            power: invPower,
          });
        } catch (e) {
          console.error(`Error fetching power for ${pv.inverterName}:`, e);
          inverterStatus.push({
            id: pv.inverterId,
            name: pv.inverterName,
            status: "offline",
            power: null,
          });
        }
      }

      console.log("[v0] Inverter status:", inverterStatus);

      return {
        plant,
        variables,
        currentPower,
        dailyEnergy,
        monthlyEnergy,
        totalEnergy: null, // Would need separate query
        powerHistory,
        energyHistory,
        inverterStatus,
        activeAlarms,
        loading: false,
        error: null,
      };
    },
    {
      refreshInterval: 60000, // Refresh every minute
      revalidateOnFocus: false,
    }
  );

  return {
    data: data || {
      plant: null,
      variables: [],
      currentPower: null,
      dailyEnergy: null,
      monthlyEnergy: null,
      totalEnergy: null,
      powerHistory: [],
      energyHistory: [],
      inverterStatus: [],
      activeAlarms: [],
      loading: isLoading,
      error: error?.message || null,
    },
    isLoading,
    error,
    refresh: mutate,
  };
}
