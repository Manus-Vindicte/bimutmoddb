"use client";
/** Geteilte Demo-Gewichtung (PT-BMD-004-A1): localStorage-backed, Default 50/50. */
import { useEffect, useState } from "react";
import { DISCOVERY_PRESETS, type DiscoveryWeights } from "@/services/weighted-discovery";

const STORAGE_KEY = "bismut-discovery-weights-v1";

export function useDiscoveryWeights() {
  const [weights, setWeights] = useState<DiscoveryWeights>(DISCOVERY_PRESETS.balanced);
  /** True, sobald eine persönliche Gewichtung tatsächlich abgegeben wurde. */
  const [hasCustomWeights, setHasCustomWeights] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (!saved) return;
      const parsed = JSON.parse(saved) as DiscoveryWeights;
      if (Number.isFinite(parsed.community) && parsed.community >= 0 && parsed.community <= 100) {
        setWeights({ community: parsed.community, reach: 100 - parsed.community });
        setHasCustomWeights(true);
      }
    } catch { /* Local demo preference is optional. */ }
  }, []);

  function updateWeights(community: number) {
    const next = { community, reach: 100 - community };
    setWeights(next);
    setHasCustomWeights(true);
    try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch { /* The control remains usable without storage. */ }
  }

  return { weights, updateWeights, hasCustomWeights };
}
