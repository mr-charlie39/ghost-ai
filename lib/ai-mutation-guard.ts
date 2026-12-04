import { designPlanSchema, type DesignPlan } from "@/lib/ai-design-schema";
import type { CanvasEdge, CanvasNode } from "@/types/canvas";

export interface AiProposalValidationResult {
  valid: boolean;
  plan?: DesignPlan;
  errors: string[];
  summary: {
    nodesAdded: number;
    nodesModified: number;
    nodesRemoved: number;
    edgesAdded: number;
    edgesRemoved: number;
  };
}

export function validateAiProposalAgainstGraph(
  rawPlan: unknown,
  currentNodes: readonly CanvasNode[],
  currentEdges: readonly CanvasEdge[]
): AiProposalValidationResult {
  const parsed = designPlanSchema.safeParse(rawPlan);
  if (!parsed.success) {
    return {
      valid: false,
      errors: parsed.error.issues.map(
        (i) => `${i.path.join(".") || "plan"}: ${i.message}`
      ),
      summary: {
        nodesAdded: 0,
        nodesModified: 0,
        nodesRemoved: 0,
        edgesAdded: 0,
        edgesRemoved: 0,
      },
    };
  }

  const plan = parsed.data;
  const knownNodeIds = new Set(currentNodes.map((n) => n.id));
  const knownEdgeIds = new Set(currentEdges.map((e) => e.id));
  const errors: string[] = [];

  let nodesAdded = 0;
  let nodesModified = 0;
  let nodesRemoved = 0;
  let edgesAdded = 0;
  let edgesRemoved = 0;

  for (const action of plan.actions) {
    switch (action.type) {
      case "add_node":
        knownNodeIds.add(action.id);
        nodesAdded += 1;
        break;
      case "move_node":
      case "resize_node":
      case "update_node_data":
        if (!knownNodeIds.has(action.id)) {
          errors.push(
            `Action "${action.type}" references unknown node ID "${action.id}".`
          );
        } else {
          nodesModified += 1;
        }
        break;
      case "delete_node":
        if (!knownNodeIds.has(action.id)) {
          errors.push(
            `Action "delete_node" references unknown node ID "${action.id}".`
          );
        } else {
          knownNodeIds.delete(action.id);
          nodesRemoved += 1;
        }
        break;
      case "add_edge":
        if (!knownNodeIds.has(action.source)) {
          errors.push(
            `Action "add_edge" references unknown source node "${action.source}".`
          );
        }
        if (!knownNodeIds.has(action.target)) {
          errors.push(
            `Action "add_edge" references unknown target node "${action.target}".`
          );
        }
        if (knownNodeIds.has(action.source) && knownNodeIds.has(action.target)) {
          if (action.id) knownEdgeIds.add(action.id);
          edgesAdded += 1;
        }
        break;
      case "delete_edge":
        if (!knownEdgeIds.has(action.id)) {
          errors.push(
            `Action "delete_edge" references unknown edge ID "${action.id}".`
          );
        } else {
          knownEdgeIds.delete(action.id);
          edgesRemoved += 1;
        }
        break;
    }
  }

  return {
    valid: errors.length === 0,
    plan: errors.length === 0 ? plan : undefined,
    errors,
    summary: {
      nodesAdded,
      nodesModified,
      nodesRemoved,
      edgesAdded,
      edgesRemoved,
    },
  };
}
