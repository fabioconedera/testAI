"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { DataPoint } from "@/lib/types";

interface EnergyChartProps {
  data: DataPoint[];
  loading?: boolean;
}

export function EnergyChart({ data, loading }: EnergyChartProps) {
  const chartData = data.map((point) => {
    const date = new Date(point.timestamp);
    return {
      time: date.toLocaleTimeString("it-IT", {
        hour: "2-digit",
      }),
      hour: date.getHours(),
      value: point.value ?? 0,
      fullTime: `${date.toLocaleDateString("it-IT")} ore ${date.getHours()}:00 - ${date.getHours() + 1}:00`,
    };
  });

  return (
    <Card className="bg-card border-border">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg font-semibold text-foreground">
          Produzione Oraria (24h)
        </CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex h-[300px] items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          </div>
        ) : data.length === 0 ? (
          <div className="flex h-[300px] items-center justify-center text-muted-foreground">
            Nessun dato disponibile
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <XAxis
                dataKey="time"
                axisLine={false}
                tickLine={false}
                tick={{ fill: "oklch(0.5 0.02 230)", fontSize: 12 }}
                interval="preserveStartEnd"
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fill: "oklch(0.5 0.02 230)", fontSize: 12 }}
                tickFormatter={(value) => `${value} kWh`}
                width={70}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "oklch(1 0 0)",
                  border: "1px solid oklch(0.9 0.02 230)",
                  borderRadius: "8px",
                  boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
                }}
                labelFormatter={(_, payload) => payload[0]?.payload?.fullTime || ""}
                formatter={(value: number) => [`${value.toFixed(2)} kWh`, "Energia"]}
              />
              <Bar
                dataKey="value"
                fill="oklch(0.65 0.15 200)"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
}
