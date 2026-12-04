export interface CapacityInput {
  rps: number;
  concurrentUsers: number;
  avgPayloadKb: number;
  dbStorageGb: number;
  monthlyGrowthPercent: number;
  availabilityTarget: "99.9%" | "99.99%";
  multiRegion: boolean;
}

export interface CapacityEstimate {
  label: "Estimated Architectural Projection (Not Production Telemetry)";
  bandwidthMbps: number;
  monthlyTransferTb: number;
  recommendedComputeInstances: number;
  projectedStorage12MonthsGb: number;
  estimatedMonthlyUsdRange: { min: number; max: number };
  assumptions: string[];
}

export function estimateArchitectureCapacity(
  input: CapacityInput
): CapacityEstimate {
  const safeRps = Math.max(0, input.rps);
  const safePayloadKb = Math.max(1, input.avgPayloadKb);
  const safeStorageGb = Math.max(1, input.dbStorageGb);
  const regionMultiplier = input.multiRegion ? 2 : 1;
  const haBaseInstances = input.availabilityTarget === "99.99%" ? 3 : 2;

  const bandwidthMbps = Number(
    ((safeRps * safePayloadKb * 8) / 1000).toFixed(2)
  );
  const secondsPerMonth = 30 * 24 * 3600;
  const monthlyTransferTb = Number(
    ((safeRps * safePayloadKb * secondsPerMonth) / (1024 * 1024 * 1024)).toFixed(3)
  );

  const rpsDrivenInstances = Math.ceil(safeRps / 250);
  const recommendedComputeInstances =
    Math.max(haBaseInstances, rpsDrivenInstances) * regionMultiplier;

  const growthFactor = Math.pow(1 + Math.max(0, input.monthlyGrowthPercent) / 100, 12);
  const projectedStorage12MonthsGb = Math.round(safeStorageGb * growthFactor);

  const computeCostMin = recommendedComputeInstances * 35;
  const computeCostMax = recommendedComputeInstances * 95;
  const storageCost = Math.round(safeStorageGb * 0.12 * regionMultiplier);
  const egressCost = Math.round(monthlyTransferTb * 1024 * 0.08);

  return {
    label: "Estimated Architectural Projection (Not Production Telemetry)",
    bandwidthMbps,
    monthlyTransferTb,
    recommendedComputeInstances,
    projectedStorage12MonthsGb,
    estimatedMonthlyUsdRange: {
      min: Math.round(computeCostMin + storageCost + egressCost * 0.5),
      max: Math.round(computeCostMax + storageCost * 1.5 + egressCost * 1.2),
    },
    assumptions: [
      `Assumes ~250 RPS per stateless compute instance (${haBaseInstances}x HA minimum).`,
      `Region multiplier: ${regionMultiplier}x (${input.multiRegion ? "Multi-region" : "Single-region"}).`,
      `Storage priced at ~$0.12/GB-month; egress estimated at ~$0.08/GB.`,
    ],
  };
}
