"use client";

import { useState, useCallback, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  ChevronRight,
  ChevronDown,
  Folder,
  FolderOpen,
  Settings,
  Zap,
  RefreshCw,
  Check,
  X,
  Search,
  Loader2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { JSX } from "react/jsx-runtime"; // Import JSX from react/jsx-runtime

interface Credentials {
  username: string;
  password: string;
}

interface NodeItem {
  id: string;
  label?: {
    default?: string;
    [key: string]: string | undefined;
  };
  tenant?: string;
  parents?: string[];
}

interface NodeBrowserProps {
  credentials: Credentials;
  onSelectPlantNode?: (nodeId: string, nodeName: string) => void;
  onSelectInverterNodes?: (nodes: Array<{ id: string; name: string }>) => void;
  selectedPlantNodeId?: string;
  selectedInverterIds?: string[];
}

interface TreeNodeData extends NodeItem {
  children?: TreeNodeData[];
  isLoading?: boolean;
  isLoaded?: boolean;
}

export function NodeBrowser({
  credentials,
  onSelectPlantNode,
  onSelectInverterNodes,
  selectedPlantNodeId,
  selectedInverterIds = [],
}: NodeBrowserProps) {
  const [rootNodes, setRootNodes] = useState<TreeNodeData[]>([]);
  const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set());
  const [isLoadingRoot, setIsLoadingRoot] = useState(false);
  const [selectedInverters, setSelectedInverters] = useState<
    Array<{ id: string; name: string }>
  >([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [searchResults, setSearchResults] = useState<NodeItem[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showSearchResults, setShowSearchResults] = useState(false);

  // Initialize selected inverters from props
  useEffect(() => {
    if (selectedInverterIds.length > 0 && selectedInverters.length === 0) {
      // We don't have the names, so we'll just use IDs for now
      setSelectedInverters(
        selectedInverterIds.map((id) => ({ id, name: id.slice(0, 8) }))
      );
    }
  }, [selectedInverterIds, selectedInverters.length]);

  const fetchRootNodes = useCallback(async (): Promise<NodeItem[]> => {
    const params = new URLSearchParams({
      username: credentials.username,
      password: credentials.password,
      rootOnly: "true",
    });

    const res = await fetch(`/api/cns3/nodes?${params}`);
    if (!res.ok) throw new Error("Failed to fetch root nodes");
    const data = await res.json();
    return data.items || [];
  }, [credentials]);

  const fetchChildNodes = useCallback(
    async (parentId: string): Promise<NodeItem[]> => {
      const params = new URLSearchParams({
        username: credentials.username,
        password: credentials.password,
        parentId,
      });

      const res = await fetch(`/api/cns3/nodes?${params}`);
      if (!res.ok) throw new Error("Failed to fetch child nodes");
      const data = await res.json();
      return data.items || [];
    },
    [credentials]
  );

  const searchNodesApi = useCallback(
    async (term: string): Promise<NodeItem[]> => {
      const params = new URLSearchParams({
        username: credentials.username,
        password: credentials.password,
        search: term,
      });

      const res = await fetch(`/api/cns3/nodes?${params}`);
      if (!res.ok) throw new Error("Failed to search nodes");
      const data = await res.json();
      return data.items || [];
    },
    [credentials]
  );

  const loadRootNodes = useCallback(async () => {
    setIsLoadingRoot(true);
    setShowSearchResults(false);
    try {
      const nodes = await fetchRootNodes();
      setRootNodes(
        nodes.map((node) => ({
          ...node,
          isLoaded: false,
          isLoading: false,
        }))
      );
    } catch (error) {
      console.error("Error loading root nodes:", error);
    } finally {
      setIsLoadingRoot(false);
    }
  }, [fetchRootNodes]);

  const loadChildren = useCallback(
    async (nodeId: string) => {
      const updateNodeChildren = (
        nodes: TreeNodeData[],
        targetId: string,
        children: TreeNodeData[]
      ): TreeNodeData[] => {
        return nodes.map((node) => {
          if (node.id === targetId) {
            return { ...node, children, isLoaded: true, isLoading: false };
          }
          if (node.children) {
            return {
              ...node,
              children: updateNodeChildren(node.children, targetId, children),
            };
          }
          return node;
        });
      };

      const setNodeLoading = (
        nodes: TreeNodeData[],
        targetId: string,
        isLoading: boolean
      ): TreeNodeData[] => {
        return nodes.map((node) => {
          if (node.id === targetId) {
            return { ...node, isLoading };
          }
          if (node.children) {
            return {
              ...node,
              children: setNodeLoading(node.children, targetId, isLoading),
            };
          }
          return node;
        });
      };

      setRootNodes((prev) => setNodeLoading(prev, nodeId, true));

      try {
        const children = await fetchChildNodes(nodeId);
        const childrenWithMeta = children.map((child) => ({
          ...child,
          isLoaded: false,
          isLoading: false,
        }));
        setRootNodes((prev) =>
          updateNodeChildren(prev, nodeId, childrenWithMeta)
        );
      } catch (error) {
        console.error("Error loading children:", error);
        setRootNodes((prev) => setNodeLoading(prev, nodeId, false));
      }
    },
    [fetchChildNodes]
  );

  const handleSearch = useCallback(async () => {
    if (!searchTerm.trim()) {
      setShowSearchResults(false);
      return;
    }

    setIsSearching(true);
    setShowSearchResults(true);
    try {
      const results = await searchNodesApi(searchTerm);
      setSearchResults(results);
    } catch (error) {
      console.error("Error searching nodes:", error);
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  }, [searchTerm, searchNodesApi]);

  const clearSearch = useCallback(() => {
    setSearchTerm("");
    setSearchResults([]);
    setShowSearchResults(false);
  }, []);

  const toggleExpand = useCallback(
    (nodeId: string, node: TreeNodeData) => {
      setExpandedNodes((prev) => {
        const next = new Set(prev);
        if (next.has(nodeId)) {
          next.delete(nodeId);
        } else {
          next.add(nodeId);
          if (!node.isLoaded && !node.isLoading) {
            loadChildren(nodeId);
          }
        }
        return next;
      });
    },
    [loadChildren]
  );

  const handleSelectAsPlant = (nodeId: string, nodeName: string) => {
    onSelectPlantNode?.(nodeId, nodeName);
  };

  const toggleInverterSelection = (nodeId: string, nodeName: string) => {
    setSelectedInverters((prev) => {
      const exists = prev.find((inv) => inv.id === nodeId);
      if (exists) {
        return prev.filter((inv) => inv.id !== nodeId);
      }
      return [...prev, { id: nodeId, name: nodeName }];
    });
  };

  const confirmInverterSelection = () => {
    onSelectInverterNodes?.(selectedInverters);
  };

  const getNodeName = (node: NodeItem): string => {
    return node.label?.default || node.label?.it || node.id.slice(0, 8);
  };

  const renderNode = (node: TreeNodeData, depth: number = 0): JSX.Element => {
    const isExpanded = expandedNodes.has(node.id);
    const nodeName = getNodeName(node);
    const isSelectedPlant = selectedPlantNodeId === node.id;
    const isSelectedInverter =
      selectedInverterIds.includes(node.id) ||
      selectedInverters.some((inv) => inv.id === node.id);
    const hasChildren = node.children && node.children.length > 0;

    return (
      <div key={node.id} className="select-none">
        <div
          className={cn(
            "flex items-center gap-1 py-1.5 px-2 rounded-md hover:bg-secondary/50 transition-colors",
            isSelectedPlant && "bg-primary/10 border border-primary/30",
            isSelectedInverter && "bg-accent/20 border border-accent/30"
          )}
          style={{ paddingLeft: `${depth * 16 + 8}px` }}
        >
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6 p-0"
            onClick={() => toggleExpand(node.id, node)}
          >
            {node.isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
            ) : isExpanded ? (
              <ChevronDown className="h-4 w-4 text-muted-foreground" />
            ) : (
              <ChevronRight className="h-4 w-4 text-muted-foreground" />
            )}
          </Button>

          {isExpanded ? (
            <FolderOpen className="h-4 w-4 text-primary" />
          ) : (
            <Folder className="h-4 w-4 text-muted-foreground" />
          )}

          <span className="flex-1 text-sm truncate" title={nodeName}>
            {nodeName}
          </span>

          {hasChildren && (
            <Badge variant="outline" className="text-xs px-1.5 py-0">
              {node.children?.length}
            </Badge>
          )}

          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              className={cn(
                "h-6 w-6",
                isSelectedPlant && "text-primary bg-primary/20"
              )}
              onClick={(e) => {
                e.stopPropagation();
                handleSelectAsPlant(node.id, nodeName);
              }}
              title="Seleziona come Impianto"
            >
              <Settings className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className={cn(
                "h-6 w-6",
                isSelectedInverter && "text-accent bg-accent/20"
              )}
              onClick={(e) => {
                e.stopPropagation();
                toggleInverterSelection(node.id, nodeName);
              }}
              title="Seleziona come Inverter"
            >
              <Zap className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>

        {isExpanded && node.children && (
          <div>
            {node.children.map((child) => renderNode(child, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  const renderSearchResult = (node: NodeItem): JSX.Element => {
    const nodeName = getNodeName(node);
    const isSelectedPlant = selectedPlantNodeId === node.id;
    const isSelectedInverter =
      selectedInverterIds.includes(node.id) ||
      selectedInverters.some((inv) => inv.id === node.id);

    return (
      <div
        key={node.id}
        className={cn(
          "flex items-center gap-2 py-2 px-3 rounded-md hover:bg-secondary/50 transition-colors",
          isSelectedPlant && "bg-primary/10 border border-primary/30",
          isSelectedInverter && "bg-accent/20 border border-accent/30"
        )}
      >
        <Folder className="h-4 w-4 text-muted-foreground flex-shrink-0" />

        <div className="flex-1 min-w-0">
          <span className="text-sm font-medium truncate block">{nodeName}</span>
          <span className="text-xs text-muted-foreground truncate block">
            ID: {node.id.slice(0, 16)}...
          </span>
        </div>

        <div className="flex items-center gap-1 flex-shrink-0">
          <Button
            variant="ghost"
            size="icon"
            className={cn(
              "h-7 w-7",
              isSelectedPlant && "text-primary bg-primary/20"
            )}
            onClick={() => handleSelectAsPlant(node.id, nodeName)}
            title="Seleziona come Impianto"
          >
            <Settings className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className={cn(
              "h-7 w-7",
              isSelectedInverter && "text-accent bg-accent/20"
            )}
            onClick={() => toggleInverterSelection(node.id, nodeName)}
            title="Seleziona come Inverter"
          >
            <Zap className="h-4 w-4" />
          </Button>
        </div>
      </div>
    );
  };

  return (
    <Card className="h-full">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg">Esplora Nodi</CardTitle>
          <Button
            variant="outline"
            size="sm"
            onClick={loadRootNodes}
            disabled={isLoadingRoot}
          >
            {isLoadingRoot ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4" />
            )}
            <span className="ml-2">Carica</span>
          </Button>
        </div>

        {/* Search box */}
        <div className="flex gap-2 mt-3">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Cerca nodi..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleSearch();
              }}
              className="pl-9"
            />
          </div>
          {showSearchResults ? (
            <Button variant="ghost" size="icon" onClick={clearSearch}>
              <X className="h-4 w-4" />
            </Button>
          ) : (
            <Button
              variant="secondary"
              size="icon"
              onClick={handleSearch}
              disabled={isSearching || !searchTerm.trim()}
            >
              {isSearching ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Search className="h-4 w-4" />
              )}
            </Button>
          )}
        </div>

        <p className="text-xs text-muted-foreground mt-2">
          <Settings className="h-3 w-3 inline mr-1" />
          Seleziona Impianto |{" "}
          <Zap className="h-3 w-3 inline mr-1" />
          Seleziona Inverter
        </p>
      </CardHeader>
      <CardContent className="p-0">
        <ScrollArea className="h-[350px] px-4 pb-4">
          {showSearchResults ? (
            // Search results view
            <div className="space-y-1">
              {isSearching ? (
                <div className="flex flex-col items-center justify-center h-32 text-muted-foreground">
                  <Loader2 className="h-8 w-8 animate-spin mb-2" />
                  <p className="text-sm">Ricerca in corso...</p>
                </div>
              ) : searchResults.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-32 text-muted-foreground">
                  <Search className="h-8 w-8 mb-2" />
                  <p className="text-sm">Nessun risultato per "{searchTerm}"</p>
                </div>
              ) : (
                <>
                  <p className="text-xs text-muted-foreground mb-2">
                    {searchResults.length} risultati trovati
                  </p>
                  {searchResults.map((node) => renderSearchResult(node))}
                </>
              )}
            </div>
          ) : rootNodes.length === 0 ? (
            // Empty state
            <div className="flex flex-col items-center justify-center h-32 text-muted-foreground">
              <Folder className="h-8 w-8 mb-2" />
              <p className="text-sm">Clicca "Carica" per esplorare i nodi</p>
            </div>
          ) : (
            // Tree view
            <div className="space-y-0.5">
              {rootNodes.map((node) => renderNode(node))}
            </div>
          )}
        </ScrollArea>

        {selectedInverters.length > 0 && (
          <div className="border-t px-4 py-3 bg-secondary/30">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium">
                Inverter selezionati: {selectedInverters.length}
              </span>
              <div className="flex gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setSelectedInverters([])}
                >
                  <X className="h-4 w-4 mr-1" />
                  Annulla
                </Button>
                <Button size="sm" onClick={confirmInverterSelection}>
                  <Check className="h-4 w-4 mr-1" />
                  Conferma
                </Button>
              </div>
            </div>
            <div className="flex flex-wrap gap-1">
              {selectedInverters.map((inv) => (
                <Badge key={inv.id} variant="secondary">
                  {inv.name}
                </Badge>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
