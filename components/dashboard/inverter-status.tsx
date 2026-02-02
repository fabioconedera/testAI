"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CheckCircle2, AlertTriangle, XCircle, Wifi } from "lucide-react";

interface InverterStatusProps {
  inverters: Array<{
    id: string;
    name: string;
    status: "online" | "offline" | "warning" | "error";
    power: number | null;
  }>;
  loading?: boolean;
}

const statusConfig = {
  online: {
    icon: CheckCircle2,
    color: "text-success",
    bg: "bg-success/10",
    label: "Online",
  },
  offline: {
    icon: Wifi,
    color: "text-muted-foreground",
    bg: "bg-muted",
    label: "Offline",
  },
  warning: {
    icon: AlertTriangle,
    color: "text-warning",
    bg: "bg-warning/10",
    label: "Attenzione",
  },
  error: {
    icon: XCircle,
    color: "text-destructive",
    bg: "bg-destructive/10",
    label: "Errore",
  },
};

export function InverterStatus({ inverters, loading }: InverterStatusProps) {
  return (
    <Card className="bg-card border-border">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg font-semibold text-foreground">
          Stato Inverter
        </CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-16 animate-pulse rounded-lg bg-muted" />
            ))}
          </div>
        ) : inverters.length === 0 ? (
          <div className="flex h-32 items-center justify-center text-muted-foreground">
            Nessun inverter trovato
          </div>
        ) : (
          <div className="space-y-3">
            {inverters.map((inverter) => {
              const config = statusConfig[inverter.status];
              const Icon = config.icon;

              return (
                <div
                  key={inverter.id}
                  className={`flex items-center justify-between rounded-lg border border-border p-4 ${config.bg}`}
                >
                  <div className="flex items-center gap-3">
                    <Icon className={`h-5 w-5 ${config.color}`} />
                    <div>
                      <p className="font-medium text-foreground">{inverter.name}</p>
                      <p className={`text-sm ${config.color}`}>{config.label}</p>
                    </div>
                  </div>
                  {inverter.power !== null && (
                    <div className="text-right">
                      <p className="text-lg font-semibold text-foreground">
                        {inverter.power.toLocaleString("it-IT", { maximumFractionDigits: 2 })}
                      </p>
                      <p className="text-sm text-muted-foreground">kW</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
