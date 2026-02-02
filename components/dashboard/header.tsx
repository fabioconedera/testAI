"use client";

import React from "react"

import { Sun, RefreshCw, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";

interface HeaderProps {
  plantName: string | null;
  onRefresh: () => void;
  onLogout: () => void;
  isRefreshing?: boolean;
  children?: React.ReactNode;
}

export function Header({ plantName, onRefresh, onLogout, isRefreshing, children }: HeaderProps) {
  return (
    <header className="sticky top-0 z-10 border-b border-border bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/60">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary">
            <Sun className="h-6 w-6 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-foreground">
              {plantName || "Dashboard Fotovoltaico"}
            </h1>
            <p className="text-sm text-muted-foreground">
              Monitoraggio in tempo reale
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {children}
          <Button
            variant="outline"
            size="sm"
            onClick={onRefresh}
            disabled={isRefreshing}
            className="gap-2 bg-transparent"
          >
            <RefreshCw className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`} />
            <span className="hidden sm:inline">Aggiorna</span>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={onLogout}
            className="gap-2 text-muted-foreground hover:text-foreground"
          >
            <LogOut className="h-4 w-4" />
            <span className="hidden sm:inline">Esci</span>
          </Button>
        </div>
      </div>
    </header>
  );
}
