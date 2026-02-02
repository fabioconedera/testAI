export interface Credentials {
  username: string;
  password: string;
}

export interface PlantNode {
  id: string;
  label: string;
  tenant: string;
}

export interface Variable {
  id: string;
  key: string;
  label: string;
  unit?: string;
  type?: string;
  tags?: string[];
}

export interface DataPoint {
  timestamp: number;
  value: number | null;
  unit?: string;
}

export interface AlarmInstance {
  id: string;
  alarmId: string;
  severity: number;
  startTime: number;
  endTime?: number;
  acknowledged?: boolean;
  label: string;
}

export interface DashboardData {
  plant: PlantNode | null;
  variables: Variable[];
  currentPower: number | null;
  dailyEnergy: number | null;
  monthlyEnergy: number | null;
  totalEnergy: number | null;
  powerHistory: DataPoint[];
  energyHistory: DataPoint[];
  inverterStatus: Array<{
    id: string;
    name: string;
    status: "online" | "offline" | "warning" | "error";
    power: number | null;
  }>;
  activeAlarms: AlarmInstance[];
  loading: boolean;
  error: string | null;
}
