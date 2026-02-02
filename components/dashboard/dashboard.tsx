"use client";

import { useState, useCallback, useEffect } from "react";
import { Zap, Battery, Calendar, TrendingUp, Settings } from "lucide-react";
import { Header } from "./header";
import { LoginForm } from "./login-form";
import { StatCard } from "./stat-card";
import { PowerChart } from "./power-chart";
import { EnergyChart } from "./energy-chart";
import { InverterStatus } from "./inverter-status";
import { AlarmsPanel } from "./alarms-panel";
import { NodeBrowser } from "./node-browser";
import { useDashboardData } from "@/hooks/use-dashboard-data";
import type { Credentials } from "@/lib/types";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

const STORAGE_KEY = "cns3_credentials";
const CONFIG_KEY = "cns3_node_config";

interface NodeConfig {
  plantNodeId?: string;
  plantNodeName?: string;
  inverterNodes?: Array<{ id: string; name: string }>;
}

export function Dashboard() {
  const [credentials, setCredentials] = useState<Credentials | null>(null);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [nodeConfig, setNodeConfig] = useState<NodeConfig>({});
  const [isConfigOpen, setIsConfigOpen] = useState(false);

  // Load credentials and config from sessionStorage on mount
  useEffect(() => {
    const stored = sessionStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        setCredentials(JSON.parse(stored));
      } catch {
        sessionStorage.removeItem(STORAGE_KEY);
      }
    }

    const storedConfig = sessionStorage.getItem(CONFIG_KEY);
    if (storedConfig) {
      try {
        setNodeConfig(JSON.parse(storedConfig));
      } catch {
        sessionStorage.removeItem(CONFIG_KEY);
      }
    }
  }, []);

  const { data, isLoading, refresh } = useDashboardData(
    credentials,
    nodeConfig.plantNodeId,
    nodeConfig.inverterNodes
  );

  const handleSelectPlantNode = useCallback((nodeId: string, nodeName: string) => {
    const newConfig = { ...nodeConfig, plantNodeId: nodeId, plantNodeName: nodeName };
    setNodeConfig(newConfig);
    sessionStorage.setItem(CONFIG_KEY, JSON.stringify(newConfig));
  }, [nodeConfig]);

  const handleSelectInverterNodes = useCallback((nodes: Array<{ id: string; name: string }>) => {
    const newConfig = { ...nodeConfig, inverterNodes: nodes };
    setNodeConfig(newConfig);
    sessionStorage.setItem(CONFIG_KEY, JSON.stringify(newConfig));
    setIsConfigOpen(false);
  }, [nodeConfig]);

  const handleLogin = useCallback(async (creds: Credentials) => {
    setIsLoggingIn(true);
    setLoginError(null);

    try {
      // Test credentials by fetching root nodes
      const params = new URLSearchParams({
        username: creds.username,
        password: creds.password,
      });

      const res = await fetch(`/api/cns3/nodes?${params}`);
      
      if (!res.ok) {
        if (res.status === 401) {
          throw new Error("Credenziali non valide");
        }
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || "Errore durante l'accesso");
      }

      // Save credentials and proceed
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(creds));
      setCredentials(creds);
    } catch (error) {
      setLoginError(error instanceof Error ? error.message : "Errore sconosciuto");
    } finally {
      setIsLoggingIn(false);
    }
  }, []);

  const handleLogout = useCallback(() => {
    sessionStorage.removeItem(STORAGE_KEY);
    setCredentials(null);
    setLoginError(null);
  }, []);

  const handleRefresh = useCallback(() => {
    refresh();
  }, [refresh]);

  // Show login form if no credentials
  if (!credentials) {
    return <LoginForm onLogin={handleLogin} error={loginError} isLoading={isLoggingIn} />;
  }

  // Show error state with config option
  if (data.error && !data.plant) {
    return (
      <div className="min-h-screen bg-background">
        <Header
          plantName={null}
          onRefresh={handleRefresh}
          onLogout={handleLogout}
          isRefreshing={isLoading}
        >
          <Sheet open={isConfigOpen} onOpenChange={setIsConfigOpen}>
            <SheetTrigger asChild>
              <Button variant="outline" size="icon">
                <Settings className="h-4 w-4" />
              </Button>
            </SheetTrigger>
            <SheetContent className="w-[400px] sm:w-[540px]">
              <SheetHeader>
                <SheetTitle>Configurazione Nodi</SheetTitle>
                <SheetDescription>
                  Esplora la struttura dei nodi e seleziona l&apos;impianto e gli inverter da monitorare.
                </SheetDescription>
              </SheetHeader>
              <div className="mt-4">
                {credentials && (
                  <NodeBrowser
                    credentials={credentials}
                    onSelectPlantNode={handleSelectPlantNode}
                    onSelectInverterNodes={handleSelectInverterNodes}
                    selectedPlantNodeId={nodeConfig.plantNodeId}
                    selectedInverterIds={nodeConfig.inverterNodes?.map((n) => n.id)}
                  />
                )}
              </div>
            </SheetContent>
          </Sheet>
        </Header>
        <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="flex flex-col items-center justify-center rounded-lg border border-primary/50 bg-primary/10 p-8 text-center">
            <Settings className="h-12 w-12 text-primary mb-4" />
            <p className="text-lg font-semibold text-foreground">Configura il tuo impianto</p>
            <p className="mt-2 text-muted-foreground max-w-md">{data.error}</p>
            <Button 
              className="mt-4" 
              onClick={() => setIsConfigOpen(true)}
            >
              <Settings className="h-4 w-4 mr-2" />
              Apri Configurazione
            </Button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header
        plantName={nodeConfig.plantNodeName || data.plant?.label || "Dashboard Fotovoltaico"}
        onRefresh={handleRefresh}
        onLogout={handleLogout}
        isRefreshing={isLoading}
      >
        <Sheet open={isConfigOpen} onOpenChange={setIsConfigOpen}>
          <SheetTrigger asChild>
            <Button variant="outline" size="icon">
              <Settings className="h-4 w-4" />
            </Button>
          </SheetTrigger>
          <SheetContent className="w-[400px] sm:w-[540px]">
            <SheetHeader>
              <SheetTitle>Configurazione Nodi</SheetTitle>
              <SheetDescription>
                Esplora la struttura dei nodi e seleziona l&apos;impianto e gli inverter da monitorare.
              </SheetDescription>
            </SheetHeader>
            <div className="mt-4">
              {credentials && (
                <NodeBrowser
                  credentials={credentials}
                  onSelectPlantNode={handleSelectPlantNode}
                  onSelectInverterNodes={handleSelectInverterNodes}
                  selectedPlantNodeId={nodeConfig.plantNodeId}
                  selectedInverterIds={nodeConfig.inverterNodes?.map((n) => n.id)}
                />
              )}
            </div>
            {nodeConfig.plantNodeId && (
              <div className="mt-4 rounded-lg border bg-secondary/30 p-4">
                <h4 className="font-medium">Configurazione attuale</h4>
                <p className="mt-1 text-sm text-muted-foreground">
                  Impianto: {nodeConfig.plantNodeName || nodeConfig.plantNodeId}
                </p>
                {nodeConfig.inverterNodes && nodeConfig.inverterNodes.length > 0 && (
                  <p className="mt-1 text-sm text-muted-foreground">
                    Inverter: {nodeConfig.inverterNodes.map((n) => n.name).join(", ")}
                  </p>
                )}
              </div>
            )}
          </SheetContent>
        </Sheet>
      </Header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {/* Stats Grid */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            title="Potenza Istantanea"
            value={data.currentPower}
            unit="W"
            icon={Zap}
            loading={isLoading}
          />
          <StatCard
            title="Energia Oggi"
            value={data.dailyEnergy}
            unit="kWh"
            icon={Battery}
            loading={isLoading}
          />
          <StatCard
            title="Energia Mese"
            value={data.monthlyEnergy}
            unit="kWh"
            icon={Calendar}
            loading={isLoading}
          />
          <StatCard
            title="Energia Totale"
            value={data.totalEnergy}
            unit="MWh"
            icon={TrendingUp}
            loading={isLoading}
          />
        </div>

        {/* Charts Row */}
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <PowerChart data={data.powerHistory} loading={isLoading} />
          <EnergyChart data={data.energyHistory} loading={isLoading} />
        </div>

        {/* Status Row */}
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <InverterStatus inverters={data.inverterStatus} loading={isLoading} />
          <AlarmsPanel alarms={data.activeAlarms} loading={isLoading} />
        </div>

        {/* Footer */}
        <footer className="mt-8 border-t border-border pt-6 text-center text-sm text-muted-foreground">
          <p>
            Dashboard CNS3 - Impianto {data.plant?.label || "FEDE"}
          </p>
          <p className="mt-1">
            Ultimo aggiornamento: {new Date().toLocaleString("it-IT")}
          </p>
        </footer>
      </main>
    </div>
  );
}
