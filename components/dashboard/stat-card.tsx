"use client";

import { Card, CardContent } from "@/components/ui/card";
import type { LucideIcon } from "lucide-react";

interface StatCardProps {
  title: string;
  value: string | number | null;
  unit?: string;
  icon: LucideIcon;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  loading?: boolean;
}

export function StatCard({ title, value, unit, icon: Icon, trend, loading }: StatCardProps) {
  return (
    <Card className="bg-card border-border">
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <p className="text-sm font-medium text-muted-foreground">{title}</p>
            <div className="mt-2 flex items-baseline gap-2">
              {loading ? (
                <div className="h-8 w-24 animate-pulse rounded bg-muted" />
              ) : value !== null ? (
                <>
                  <span className="text-3xl font-bold text-foreground">
                    {typeof value === "number" ? value.toLocaleString("it-IT", { maximumFractionDigits: 2 }) : value}
                  </span>
                  {unit && <span className="text-lg text-muted-foreground">{unit}</span>}
                </>
              ) : (
                <span className="text-2xl text-muted-foreground">--</span>
              )}
            </div>
            {trend && (
              <p
                className={`mt-2 text-sm ${
                  trend.isPositive ? "text-success" : "text-destructive"
                }`}
              >
                {trend.isPositive ? "+" : ""}
                {trend.value}% rispetto a ieri
              </p>
            )}
          </div>
          <div className="rounded-lg bg-primary/10 p-3">
            <Icon className="h-6 w-6 text-primary" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
