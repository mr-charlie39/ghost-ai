import {
  getBezierPath,
  getSmoothStepPath,
  getStraightPath,
  type Position,
} from "@xyflow/react";
import type {
  EdgeConnectorRouting,
  EdgeDirection,
  EdgeLineStyle,
  EdgeRelationshipType,
} from "@/types/canvas";

export const EDGE_PROTOCOLS = [
  "HTTP",
  "HTTPS",
  "REST",
  "GraphQL",
  "gRPC",
  "WebSocket",
  "TCP",
  "UDP",
  "AMQP",
  "MQTT",
  "Kafka",
  "JDBC",
  "SFTP",
] as const;

export const EDGE_DATA_FORMATS = [
  "JSON",
  "Protobuf",
  "Avro",
  "XML",
  "CSV",
  "Binary",
  "Custom",
] as const;

export const EDGE_COLORS = [
  { label: "Default", value: "var(--text-secondary)" },
  { label: "Cyan", value: "#00C8D4" },
  { label: "AI Purple", value: "#8B82FF" },
  { label: "Green", value: "#34D399" },
  { label: "Amber", value: "#FBBF24" },
  { label: "Red", value: "#FF4D4F" },
] as const;

export function getEdgeStrokeDasharray(lineStyle?: EdgeLineStyle): string | undefined {
  switch (lineStyle) {
    case "dashed":
      return "6 4";
    case "dotted":
      return "2 4";
    case "solid":
    default:
      return undefined;
  }
}

export function computeEdgePath(params: {
  routing?: EdgeConnectorRouting;
  sourceX: number;
  sourceY: number;
  targetX: number;
  targetY: number;
  sourcePosition: Position;
  targetPosition: Position;
}): [path: string, labelX: number, labelY: number] {
  const {
    routing = "smoothstep",
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
  } = params;

  switch (routing) {
    case "straight": {
      const [path, labelX, labelY] = getStraightPath({
        sourceX,
        sourceY,
        targetX,
        targetY,
      });
      return [path, labelX, labelY];
    }
    case "curved": {
      const [path, labelX, labelY] = getBezierPath({
        sourceX,
        sourceY,
        sourcePosition,
        targetX,
        targetY,
        targetPosition,
      });
      return [path, labelX, labelY];
    }
    case "orthogonal": {
      const [path, labelX, labelY] = getSmoothStepPath({
        sourceX,
        sourceY,
        sourcePosition,
        targetX,
        targetY,
        targetPosition,
        borderRadius: 0,
      });
      return [path, labelX, labelY];
    }
    case "smoothstep":
    default: {
      const [path, labelX, labelY] = getSmoothStepPath({
        sourceX,
        sourceY,
        sourcePosition,
        targetX,
        targetY,
        targetPosition,
        borderRadius: 8,
      });
      return [path, labelX, labelY];
    }
  }
}

export interface EdgeSuggestion {
  protocols: readonly string[];
  relationshipType: EdgeRelationshipType;
  lineStyle: EdgeLineStyle;
}

export function suggestEdgeProperties(
  sourceComponentId?: string,
  targetComponentId?: string
): EdgeSuggestion {
  const src = (sourceComponentId ?? "").toLowerCase();
  const tgt = (targetComponentId ?? "").toLowerCase();

  if (/kafka|rabbit|sqs|pubsub/.test(tgt) || /kafka|rabbit|sqs|pubsub/.test(src)) {
    return {
      protocols: ["Kafka", "AMQP", "MQTT"],
      relationshipType: "asynchronous",
      lineStyle: "dashed",
    };
  }
  if (/postgres|mysql|mongo|cockroach|dynamodb|redis|clickhouse|snowflake/.test(tgt)) {
    return {
      protocols: ["JDBC", "TCP"],
      relationshipType: "synchronous",
      lineStyle: "solid",
    };
  }
  if (/api-gateway|nginx|traefik|react|nextjs/.test(src)) {
    return {
      protocols: ["HTTPS", "REST", "GraphQL", "gRPC"],
      relationshipType: "synchronous",
      lineStyle: "solid",
    };
  }
  return {
    protocols: ["HTTPS", "gRPC", "REST"],
    relationshipType: "synchronous",
    lineStyle: "solid",
  };
}

export function resolveMarkerConfig(direction: EdgeDirection = "forward"): {
  hasStart: boolean;
  hasEnd: boolean;
} {
  return {
    hasStart: direction === "backward" || direction === "bidirectional",
    hasEnd: direction === "forward" || direction === "bidirectional",
  };
}
