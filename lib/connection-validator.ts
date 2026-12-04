import { getCatalogComponent } from "@/lib/component-catalog";
import type { CanvasNode } from "@/types/canvas";

export interface ConnectionValidationResult {
  valid: boolean;
  warnings: string[];
}

export function validateNodeConnection(
  sourceNode: CanvasNode | undefined,
  targetNode: CanvasNode | undefined
): ConnectionValidationResult {
  const warnings: string[] = [];

  if (!sourceNode || !targetNode) {
    return { valid: false, warnings: ["Source or target node does not exist."] };
  }

  if (sourceNode.id === targetNode.id) {
    warnings.push("Self-referencing connection detected.");
  }

  const srcComp = sourceNode.data?.componentId
    ? getCatalogComponent(sourceNode.data.componentId)
    : undefined;
  const tgtComp = targetNode.data?.componentId
    ? getCatalogComponent(targetNode.data.componentId)
    : undefined;

  const isSrcFrontendOrExternal =
    srcComp?.category === "Frontend Technologies" ||
    srcComp?.category === "External Integrations" ||
    sourceNode.data?.shape === "actor";

  const isTgtDatabase =
    tgtComp?.category === "Databases" ||
    tgtComp?.category === "Distributed Storage" ||
    targetNode.data?.shape === "cylinder" ||
    targetNode.data?.shape === "database-stack";

  if (isSrcFrontendOrExternal && isTgtDatabase) {
    warnings.push(
      "Direct client/external connection to a database without an API gateway or backend service."
    );
  }

  if (isSrcFrontendOrExternal && tgtComp?.id === "secrets-manager") {
    warnings.push(
      "Frontend or external components should not connect directly to a Secrets Manager."
    );
  }

  return {
    valid: sourceNode.id !== targetNode.id,
    warnings,
  };
}
