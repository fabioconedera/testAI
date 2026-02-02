"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertTriangle, Bell, CheckCircle2 } from "lucide-react";
import type { AlarmInstance } from "@/lib/types";

interface AlarmsPanelProps {
  alarms: AlarmInstance[];
  loading?: boolean;
}

const severityConfig: Record<number, { color: string; bg: string; label: string }> = {
  1: { color: "text-muted-foreground", bg: "bg-muted", label: "Info" },
  2: { color: "text-warning", bg: "bg-warning/10", label: "Attenzione" },
  3: { color: "text-destructive", bg: "bg-destructive/10", label: "Critico" },
};

export function AlarmsPanel({ alarms, loading }: AlarmsPanelProps) {
  return (
    <Card className="bg-card border-border">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-semibold text-foreground">
            Allarmi Attivi
          </CardTitle>
          {alarms.length > 0 && (
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-destructive text-xs font-bold text-destructive-foreground">
              {alarms.length}
            </span>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="space-y-3">
            {[1, 2].map((i) => (
              <div key={i} className="h-16 animate-pulse rounded-lg bg-muted" />
            ))}
          </div>
        ) : alarms.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <CheckCircle2 className="mb-2 h-12 w-12 text-success" />
            <p className="font-medium text-foreground">Nessun allarme attivo</p>
            <p className="text-sm text-muted-foreground">
              L&apos;impianto sta funzionando correttamente
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {alarms.map((alarm) => {
              const config = severityConfig[alarm.severity] || severityConfig[1];

              return (
                <div
                  key={alarm.id}
                  className={`flex items-start gap-3 rounded-lg border border-border p-4 ${config.bg}`}
                >
                  <AlertTriangle className={`mt-0.5 h-5 w-5 flex-shrink-0 ${config.color}`} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-medium text-foreground truncate">{alarm.label}</p>
                      {alarm.acknowledged && (
                        <Bell className="h-4 w-4 text-muted-foreground" />
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {new Date(alarm.startTime).toLocaleString("it-IT")}
                    </p>
                    <span
                      className={`mt-1 inline-block rounded-full px-2 py-0.5 text-xs font-medium ${config.color} ${config.bg}`}
                    >
                      {config.label}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
