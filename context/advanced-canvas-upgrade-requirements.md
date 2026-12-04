# Ghost AI — Advanced Canvas Engineering Upgrade Requirements & Implementation Blueprint

> **Document Purpose**: Authoritative engineering specification and staged implementation plan to upgrade Ghost AI's collaborative system architecture canvas into a professional-grade system architecture engineering editor, wired cleanly into all existing features without regressions.
> **Design & UI Standards**: Strictly adheres to Ghost AI's dark-only design system ([ui-context.md](file:///d:/Dummy/ghost-ai/context/ui-context.md), [globals.css](file:///d:/Dummy/ghost-ai/app/globals.css)) and applies `ui-ux-pro-max`, `ui-styling`, and `design-system` principles—semantic CSS tokens, Geist Sans / Geist Mono typography, cyan (`--accent-primary`) and purple (`--accent-ai`) accents, subtle borders, accessible contrast, and uncluttered context-aware toolbars.

---

## 1. Existing Architecture Preservation & Integration Contract

### 1.1 Non-Negotiable Preserved Foundations
Before any code is written, every stage must preserve and integrate with the following existing systems:

| System | Existing File(s) | Preservation Contract |
| :--- | :--- | :--- |
| **Canvas Engine** | [canvas-view.tsx](file:///d:/Dummy/ghost-ai/components/canvas/canvas-view.tsx) | Keep **React Flow v12** (`@xyflow/react`) wrapped in `ReactFlowProvider` with `ConnectionMode.Loose`. Do not introduce an alternative canvas library. |
| **Realtime Sync & Undo/Redo** | [canvas-wrapper.tsx](file:///d:/Dummy/ghost-ai/components/canvas/canvas-wrapper.tsx), [liveblocks.config.ts](file:///d:/Dummy/ghost-ai/liveblocks.config.ts) | Keep `useLiveblocksFlow<CanvasNode, CanvasEdge>` and Liveblocks `useUndo` / `useRedo` / `useCanUndo` / `useCanRedo` / `room.batch(...)`. |
| **Core Node Shapes** | [types/canvas.ts](file:///d:/Dummy/ghost-ai/types/canvas.ts), [shape-visual.tsx](file:///d:/Dummy/ghost-ai/components/canvas/shape-visual.tsx) | Preserve all 6 legacy `NodeShape` values (`rectangle`, `diamond`, `circle`, `pill`, `cylinder`, `hexagon`) and `SHAPE_DEFAULT_SIZES`. |
| **Color Palette** | [types/canvas.ts](file:///d:/Dummy/ghost-ai/types/canvas.ts), [node-color-toolbar.tsx](file:///d:/Dummy/ghost-ai/components/canvas/node-color-toolbar.tsx) | Preserve all 8 `NODE_COLORS` dark-mode fill/text pairs and `DEFAULT_NODE_COLOR` (`#1F1F1F`) / `DEFAULT_NODE_TEXT_COLOR` (`#EDEDED`). |
| **RBAC & Access Control** | [project-access.ts](file:///d:/Dummy/ghost-ai/lib/project-access.ts), [liveblocks-auth/route.ts](file:///d:/Dummy/ghost-ai/app/api/liveblocks-auth/route.ts) | Enforce `OWNER`, `EDITOR`, and `VIEWER` boundaries on every UI control, API route, and Liveblocks token (`FULL_ACCESS` vs `READ_ACCESS`). |
| **AI Agents** | [design-agent.ts](file:///d:/Dummy/ghost-ai/src/trigger/design-agent.ts), [review-architecture.ts](file:///d:/Dummy/ghost-ai/src/trigger/review-architecture.ts), [generate-spec.ts](file:///d:/Dummy/ghost-ai/src/trigger/generate-spec.ts) | Keep Trigger.dev durable tasks, Zod structured outputs (`ai-design-schema.ts`, `ai-review-schema.ts`, `ai-spec-schema.ts`), and `ai-chat` / `ai-status-feed`. |
| **Persistence & Snapshots** | [use-canvas-autosave.ts](file:///d:/Dummy/ghost-ai/hooks/use-canvas-autosave.ts), [canvas/route.ts](file:///d:/Dummy/ghost-ai/app/api/projects/[projectId]/canvas/route.ts), [versions/route.ts](file:///d:/Dummy/ghost-ai/app/api/projects/[projectId]/versions/route.ts) | Preserve 1500ms debounced autosave to private Vercel Blob (`canvas/{projectId}.json`) and `CanvasVersion` snapshots/restore. |
| **Exports & Auto-Layout** | [canvas-export.ts](file:///d:/Dummy/ghost-ai/lib/canvas-export.ts), [canvas-layout.ts](file:///d:/Dummy/ghost-ai/lib/canvas-layout.ts) | Keep PNG, SVG, Mermaid, Docker Compose, Terraform exports and deterministic Dagre `computeAutoLayout`. |
| **UI Primitives** | `components/ui/*` | Do not modify generated shadcn/Base UI primitives without justification; compose via Tailwind tokens from `globals.css`. |

### 1.2 Wiring Rules to Prevent Runtime & Type Errors
1. **Single Source of Canvas State**: All node/edge/group/layer/annotation mutations on the client must flow through React Flow (`onNodesChange`, `onEdgesChange`, `updateNodeData`, `updateEdgeData`) backed by `useLiveblocksFlow` so Liveblocks CRDT sync, undo/redo history, and `useCanvasAutosave` stay synchronized automatically.
2. **Backward-Compatible Type Extensions**: All new fields on `CanvasNodeData` and `CanvasEdgeData` in `types/canvas.ts` must be **optional** with deterministic runtime fallback helpers so legacy Blob snapshots (`canvasJsonPath`, `CanvasVersion`) hydrate with zero errors.
3. **Read-Only Guardrails**: Every new toolbar, context menu, drag handler, edge popover, container resize, and AI apply action must check `canEdit` (`role === "OWNER" || role === "EDITOR"`).
4. **Export Ignore Attribute**: Any new floating UI overlays inside the React Flow canvas container must include `data-export-ignore="true"` so `html-to-image` PNG/SVG exports never capture editor chrome.

---

## 2. Expand Node Shape System

### 2.1 Centralized Extensible Shape Registry
Create a centralized registry (`lib/shape-registry.ts` or `types/shapes.ts` re-exported from `types/canvas.ts`) that defines metadata, default dimensions, connection port presets, SVG/CSS renderers, Mermaid/PlantUML mappings, and search keywords for every shape.

#### Required Shapes (20 Total: 6 Existing + 14 New)
- **Existing (Preserved)**: `rectangle`, `diamond`, `circle`, `pill`, `cylinder`, `hexagon`.
- **New Shapes**:
  1. `parallelogram` (I/O, data transformation)
  2. `trapezoid` (manual operation / filter / stage)
  3. `triangle` (routing / signal / split)
  4. `shield` (security boundary, WAF, auth guard)
  5. `cloud` (cloud provider, external SaaS, managed service)
  6. `document` (config, report, artifact, spec)
  7. `folder` (package, module, repository, storage bucket)
  8. `actor` (user, client, external persona)
  9. `subroutine` (reusable function, lambda, internal module)
  10. `database-stack` (clustered / replicated database)
  11. `ring` (token ring, cluster mesh, event loop)
  12. `server-rack` (bare metal, VM host, compute node)
  13. `kubernetes-pod` (K8s pod / containerized workload)
  14. `group-container` (logical grouping / boundary frame)

### 2.2 Shape Requirements & Integration
- **Consistent SVG/CSS Rendering**: Extend `ShapeVisual` ([shape-visual.tsx](file:///d:/Dummy/ghost-ai/components/canvas/shape-visual.tsx)) to render all 20 shapes using `NODE_COLORS` fill/text tokens, `var(--border-default)` at rest, `var(--accent-primary)` when selected, and `vectorEffect="non-scaling-stroke"` for all SVG paths.
- **Connection Handles, Resizing, Inline Editing**: Wire into [canvas-node.tsx](file:///d:/Dummy/ghost-ai/components/canvas/canvas-node.tsx) with `NodeResizer`, 4-sided/multi-port handles, double-click inline `<textarea>`, and `NodeColorToolbar`.
- **AI Compatibility**: Update `NODE_SHAPES` in `types/canvas.ts` and Zod enums in [ai-design-schema.ts](file:///d:/Dummy/ghost-ai/lib/ai-design-schema.ts) and [ai-spec-schema.ts](file:///d:/Dummy/ghost-ai/lib/ai-spec-schema.ts) so the AI Design Architect can emit any of the 20 stable shape IDs.
- **Redesigned Searchable Shape Library**: Upgrade [shape-panel.tsx](file:///d:/Dummy/ghost-ai/components/canvas/shape-panel.tsx) with a compact quick-dock bar for frequent shapes plus an expandable, searchable categorized popover/drawer (`Basic`, `Flowchart`, `Infrastructure`, `Containers & Actors`).

---

## 3. Advanced Edge System

### 3.1 Backward-Compatible `CanvasEdgeData` Extension
Extend `CanvasEdgeData` in [types/canvas.ts](file:///d:/Dummy/ghost-ai/types/canvas.ts) with optional properties and deterministic defaults:

```ts
export type EdgeLineStyle = "solid" | "dashed" | "dotted";
export type EdgeRelationshipType =
  | "synchronous"
  | "asynchronous"
  | "dependency"
  | "event"
  | "replication";
export type EdgeDirection = "forward" | "backward" | "bidirectional" | "none";
export type EdgeConnectorRouting =
  | "smoothstep"
  | "straight"
  | "orthogonal"
  | "curved";

export interface CanvasEdgeData extends Record<string, unknown> {
  label?: string;
  lineStyle?: EdgeLineStyle;               // default: "solid"
  relationshipType?: EdgeRelationshipType; // default: "synchronous"
  direction?: EdgeDirection;               // default: "forward"
  routing?: EdgeConnectorRouting;          // default: "smoothstep"
  strokeWidth?: number;                    // default: 1.5
  strokeColor?: string;                    // default: "var(--text-secondary)"
  animated?: boolean;                      // default: false
  protocol?: string;                       // e.g., "HTTP/2", "gRPC", "Kafka"
  dataFormat?: string;                     // e.g., "JSON", "Protobuf", "Avro"
  communicationMode?: string;              // e.g., "Request-Response", "Pub/Sub"
  waypoints?: Array<{ x: number; y: number }>;
  layerId?: string;
}
```

### 3.2 Edge Rendering, Interactions, and Controls
- **SVG Path & Markers ([canvas-edge.tsx](file:///d:/Dummy/ghost-ai/components/canvas/canvas-edge.tsx))**:
  - Render `solid`, `dashed` (`strokeDasharray="6 4"`), and `dotted` (`strokeDasharray="2 4"`) paths.
  - Render forward, backward (`markerStart`), bidirectional (`markerStart` + `markerEnd`), or non-directional markers.
  - Optional animated data-flow particles (`<circle>` along SVG `<animateMotion>` respecting `prefers-reduced-motion`).
  - Maintain `interactionWidth={20}` on `<BaseEdge />` for effortless selection.
- **Edge Properties Popover**: Clicking a selected edge's quick-action button (or context menu) opens a compact dark-themed popover (`bg-surface border-surface-border rounded-2xl`) to edit `label`, `relationshipType`, `lineStyle`, `direction`, `routing`, `strokeWidth`, `strokeColor`, `animated`, `protocol`, `dataFormat`, and `communicationMode`.
- **Keyboard-Accessible Edge Editing**: Support `Enter`/`F2` on a focused/selected edge to edit its label, `Delete`/`Backspace` to remove, and Tab navigation inside the edge properties popover.

---

## 4. Canvas Grid, Selection, and Core Interactions

Upgrade [canvas-view.tsx](file:///d:/Dummy/ghost-ai/components/canvas/canvas-view.tsx), [canvas-controls.tsx](file:///d:/Dummy/ghost-ai/components/canvas/canvas-controls.tsx), and [useKeyboardShortcuts.ts](file:///d:/Dummy/ghost-ai/hooks/useKeyboardShortcuts.ts):
- **Grid & Rulers**:
  - Subtle dotted React Flow `<Background>` (`var(--border-subtle)`) with configurable grid spacing (`16px`, `24px`, `32px`).
  - Show/hide grid toggle and `snapToGrid` toggle (`snapGrid={[spacing, spacing]}`).
  - Optional top/left pixel rulers synchronized with React Flow `useViewport()` (`x`, `y`, `zoom`).
- **Smart Alignment Guides**: Render transient cyan (`--accent-primary`) alignment snap lines during node drag when node centers or edges align with neighboring nodes.
- **Multi-Node & Marquee Selection**: Enable React Flow box/marquee selection (`selectionOnDrag`, `SelectionMode.Partial`) and multi-node drag/delete.
- **Clipboard & Organization**:
  - Copy (`Cmd/Ctrl+C`), Paste (`Cmd/Ctrl+V`), Duplicate (`Cmd/Ctrl+D`), and Duplicate with Connections.
  - Group / Ungroup selected nodes into a parent container node.
  - Lock / Unlock (`draggable: false`, `selectable: true` or lock badge) persisted in node data.
  - Layer / Z-index ordering (`zIndex`: Bring Forward, Send Backward).
- **Minimap**: Re-introduce a toggleable, compact dark-themed `<MiniMap />` (`bg-surface/90 border-surface-border rounded-xl`, `data-export-ignore="true"`) in the bottom-right corner when enabled.
- **Collaboration & Undo/Redo**: Execute multi-node operations inside `room.batch(...)` so each action creates a single atomic undo/redo step in Liveblocks.

---

## 5. Architecture Containers & Nesting

Implement a dedicated container node type (`containerNode` in `nodeTypes`) or container mode within `CanvasNode`:
- **Supported Container Presets**:
  - System Boundary, VPC, Public Subnet, Private Subnet, Availability Zone, Kubernetes Cluster, Kubernetes Namespace, Docker Network, Microservice Group, Security Zone.
- **Capabilities**:
  - **Nested Containers**: Use React Flow's `parentId` and `extent: "parent"` (or configurable containment) with automatic `zIndex` hierarchy so child nodes move with their parent container.
  - **Container Resizing & Collapse/Expand**: `NodeResizer` support plus a header collapse/expand toggle that hides child nodes/edges cleanly and restores exact relative positions on expand.
  - **Locking & Styling**: Lock toggle preventing accidental child/container drags; customizable dashed/solid borders, subtle translucent fills, and header badges.
  - **Serialization & Hydration**: Store `containerType`, `isCollapsed`, `collapsedChildrenState`, `borderStyle`, and `parentId` inside serialized node JSON so `useCanvasAutosave`, `CanvasVersion`, and `StarterTemplates` restore nested hierarchies faithfully.

---

## 6. Technology Component Library (Extensible Catalog)

Separate **visual shape** (`shape: NodeShape`) from **semantic component type** (`componentId: string`) so, for example, both `postgresql` and `redis` can render with `cylinder` or distinct tech icons/badges while carrying distinct semantic metadata for exports, linting, and AI agents.

### 6.1 Required Categories (15 Categories)
1. `Cloud Infrastructure`
2. `Compute`
3. `Containers`
4. `Kubernetes`
5. `Databases`
6. `Distributed Storage`
7. `Messaging`
8. `Networking`
9. `API Management`
10. `Authentication & Security`
11. `Monitoring & Observability`
12. `CI/CD`
13. `AI & Machine Learning`
14. `External Integrations`
15. `Frontend Technologies`

### 6.2 Representative Components
Include stable IDs for: `postgresql`, `redis`, `mongodb`, `elasticsearch`, `opensearch`, `cassandra`, `cockroachdb`, `clickhouse`, `snowflake`, `dynamodb`, `firestore`, `minio`, `s3`, `kafka`, `rabbitmq`, `nginx`, `apache`, `traefik`, `api-gateway`, `cdn`, `dns`, `firewall`, `waf`, `vpn`, `router`, `switch`, `docker-image`, `docker-container`, `docker-registry`, `k8s-ingress`, `k8s-deployment`, `k8s-statefulset`, `k8s-service`, `aws-lambda`, `websocket-server`, `graphql-server`, `vector-database`, `embedding-service`, `llm-gateway`, `github-actions`, `jenkins`, `oauth`, `jwt`, `identity-provider`, `secrets-manager`, `prometheus`, `grafana`, `react`, `nextjs`.

### 6.3 Component Schema & Custom User Components
Each catalog entry (`lib/component-catalog.ts`) defines:
- `id` (stable slug), `name`, `description`, `category`, `icon` (Lucide or clean monochrome/accent SVG), `defaultShape`, `defaultSize`, `defaultPorts`, `defaultMetadata`, `configurableProperties` (schema-driven inspector fields), and `docsUrl`.
- **Custom Components**: Allow `OWNER`/`EDITOR` users to save configured nodes as reusable custom components (persisted in project/user storage or canvas metadata) and search/drag them alongside built-in catalog items.

---

## 7. Advanced Diagramming & Visual Engineering

### 7.1 Swimlanes & Architecture Frames
- **Swimlanes**: Vertical and horizontal swimlane containers (`Frontend`, `Backend`, `Database`, `External Systems`, `Infrastructure`, plus custom lanes) with resizable headers, lane titles/descriptions, and independent subtle backgrounds.
- **Architecture Frames**: Resizable framing nodes that move/resize contained nodes together, support collapse/expand, and integrate with `Zoom to Frame` and frame-scoped exports.

### 7.2 Layers Management
- Add a dedicated **Layers** panel/tab allowing users to:
  - Create, rename, reorder, and delete layers.
  - Assign nodes, containers, and annotations to a `layerId`.
  - Toggle layer visibility (hiding/showing elements on canvas without deleting them).
  - Lock/unlock entire layers and select all elements within a layer.
- Persist `layers` array in the versioned canvas JSON (`canvas/{projectId}.json` and `CanvasVersion`) and honor visibility during exports (with an option to include or exclude hidden layers).

### 7.3 Advanced Connectors & Validation
- Support `straight`, `smoothstep`, `orthogonal`, and `curved` (Bezier) connectors.
- Support manual edge waypoints, connection junctions (intermediate pass-through nodes), multiple named source/target ports per node, and optional SVG edge-crossing bridges.
- Add non-blocking or strict connection validation rules (e.g., warning when connecting incompatible port types or creating direct external-to-DB edges without a gateway/auth boundary).

### 7.4 Annotations, Metadata & Automatic Legend
- Add annotation node types (`sticky-note`, `text-label`, `section-header`, `warning-callout`, `freehand-stroke`).
- Support diagram-level metadata: `title`, `description`, `versionLabel`, `author` (synced in canvas metadata and shown in exports/specs).
- **Automatic Legend**: Dynamically compute a toggleable legend overlay from the active diagram's used node colors, shapes, relationship types, and line styles.

---

## 8. Architecture Intelligence, Validation, and Simulation

All deterministic analysis modules run cleanly in TypeScript (`lib/architecture-intel/`) and complement—never conflate with—AI-generated recommendations.

### 8.1 Deterministic Architecture Linter (`lib/architecture-intel/linter.ts`)
Implement fast, client/server-runnable deterministic rules distinct from Gemini AI findings:
- Orphaned nodes (zero connections).
- Databases without backup/replication indicators.
- Missing authentication/API gateway boundaries before internal services.
- Missing observability components (Prometheus/Grafana/logging).
- Circular dependency detection (Tarjan/DFS cycle detection).
- Potential Single Points of Failure (high in-degree/out-degree without redundancy).
- External systems without trust/security boundaries (WAF, Firewall, Shield, VPC).
- Invalid or mismatched connection types.
UI must clearly badge findings as **`Deterministic Rule`** vs **`AI Review Agent`**.

### 8.2 STRIDE Threat Modeling (`lib/architecture-intel/stride.ts`)
- Analyze nodes and edges across **Spoofing, Tampering, Repudiation, Information Disclosure, Denial of Service, and Elevation of Privilege**.
- Display threat badges directly on affected nodes/edges and in a Threat Model drawer.
- Allow `OWNER`/`EDITOR` to mark threats as `unresolved`, `mitigated`, or `accepted` with notes (persisted in canvas/project metadata).

### 8.3 Blast Radius Analysis (`lib/architecture-intel/blast-radius.ts`)
- Given a selected node, traverse the directed graph to compute:
  - Direct dependencies, transitive dependencies, upstream callers, downstream dependents, critical paths, and failure propagation paths.
- Provide a **Visual Impact Mode** on the canvas that dims unaffected nodes and highlights upstream/downstream impact chains.

### 8.4 Capacity & Cost Planning (`lib/architecture-intel/capacity.ts`)
- Optional estimation inputs: RPS, concurrent users, avg request payload KB, DB storage GB, monthly data growth %, availability target (e.g. `99.9%` / `99.99%`), multi-region distribution, and workload profile.
- Compute transparent, formula-based bandwidth, compute, and storage estimates with **explicitly displayed assumptions and configurable unit pricing**.
- **Invariant**: Always label outputs as *"Estimated Architectural Projection (Not Production Telemetry)"*.

### 8.5 Architecture Playground & Failure Simulation (`lib/architecture-intel/simulator.ts`)
- Interactive **Simulation Mode** (zero real infrastructure calls) supporting named scenarios:
  - `database-unavailable`, `cache-unavailable`, `queue-backlog`, `api-gateway-failure`, `network-partition`, `high-traffic`, `storage-exhaustion`, `service-instance-failure`.
- Display triggered failure, affected nodes/edges, animated propagation path, service degradation level, missing redundancy, and recovery recommendations.
- Support comparing **Baseline vs. Failure Scenario** and clearly label all results as **Simulated Architectural Analysis**.

---

## 9. Multiple Architecture Views

Introduce a **View Selector** in the editor toolbar supporting:
`System Architecture`, `C4 System Context`, `C4 Container`, `C4 Component`, `Deployment`, `Network Topology`, `Data Flow`, `UML Component`, `UML Deployment`, `Sequence Diagram`, `Event Flow`, `CI/CD Pipeline`.
- **Shared Entity Model**: Components share stable `entityId` references across topology views so renaming or updating metadata in one view can link/navigate to the same entity in another view.
- **Dedicated Sequence View Model**: For `Sequence Diagram`, render a dedicated lifeline/message-timeline view model synchronized with the project's entities.
- Persist views in the versioned canvas document (`views[]` + `activeViewId` with automatic migration of legacy single-graph projects into the default `System Architecture` view).

---

## 10. Advanced AI Engineering & Mutation Safety

Extend [design-agent.ts](file:///d:/Dummy/ghost-ai/src/trigger/design-agent.ts), [review-architecture.ts](file:///d:/Dummy/ghost-ai/src/trigger/review-architecture.ts), and [generate-spec.ts](file:///d:/Dummy/ghost-ai/src/trigger/generate-spec.ts) to support:
1. Architecture pattern recognition & missing component detection.
2. Design alternative generation & architecture comparison.
3. Architecture migration planning & optimization.
4. Infrastructure configuration recommendations.
5. AI-assisted STRIDE threat modeling, blast radius explanation, and capacity planning.
6. Dependency explanation, Architecture Decision Record (ADR) generation, and implementation task breakdown.

### Mandatory AI Mutation Safety Contract
Every AI-suggested canvas modification must pass through a **Preview-and-Approve Gate**:
1. Validate output strictly against Zod schemas (`designPlanSchema`) and reject any action referencing nonexistent node/edge IDs (except `add_node` / `add_edge`).
2. Enforce `OWNER`/`EDITOR` RBAC before triggering or applying.
3. Present a **Change Summary & Diff Preview** in the AI sidebar (nodes added/modified/removed, edges added/removed) before mutating the shared Liveblocks room.
4. Allow the user to **Accept** (applies atomically in `room.batch(...)`, participates in Liveblocks undo/redo, and optionally saves a pre-apply `CanvasVersion` checkpoint) or **Reject** without touching the canvas.

---

## 11. Import and Export Ecosystem

### 11.1 Structured Import (`lib/canvas-import/`)
Support importing:
- Mermaid flowcharts (`.mmd`), OpenAPI (JSON/YAML), AsyncAPI, Docker Compose (`docker-compose.yml`), Kubernetes YAML manifests, supported Terraform (`.tf`) blocks, and Ghost AI JSON architecture documents.
- **Safety Flow**: Parse -> Validate -> Generate Preview + Warnings for unsupported/ambiguous constructs -> Conflict Resolution (Replace vs. Merge into new frame/layer) -> Apply inside `room.batch(...)`.

### 11.2 Extended Export (`lib/canvas-export.ts`)
Preserve existing PNG, SVG, Mermaid, Docker Compose, and Terraform exports, and add:
- **PDF** (vector/print-ready export), **JSON Architecture Model** (versioned schema), **Markdown Architecture Report** (combining graph, deterministic lint, STRIDE summary, and specs), **PlantUML**, and **Structurizr DSL**.
- **Scope Options**: Export `Current View`, `Entire Architecture`, `Selected Components`, or `Specific Frame`, with toggle for `Include Hidden Layers`.

---

## 12. Professional Editing Experience & Collaboration Enhancements

### 12.1 Editing Ergonomics
- **Command Palette (`Cmd/Ctrl+K`)**: Fuzzy search across commands, nodes, technology components, views, and actions.
- **Context Menus**: Right-click menus on canvas, nodes, containers, and edges.
- **Search & Find/Replace**: Global component search and find-and-replace across node labels.
- **Multi-Node Tools**: Multi-node property editing, align (left/center/right/top/middle/bottom), distribute (horizontal/vertical), copy/paste styles, bring forward/send backward.
- **Workspace Modes**: Focus mode (hide sidebars), Presentation mode, Fullscreen canvas, Zoom to Selection, Zoom to Frame, Back/Forward navigation history, and a **Keyboard Shortcut Reference Panel** (`?`).

### 12.2 Collaboration Enhancements (Liveblocks)
Extend [liveblocks.config.ts](file:///d:/Dummy/ghost-ai/liveblocks.config.ts) `Presence` (kept strictly separate from persistent architecture data):
- Live selection outlines (`selectedNodeIds`) and active-editing indicators (`editingNodeId`) for remote collaborators.
- **User-Follow Mode** & **Collaborative Presentation Mode** (follow a presenter's viewport).
- Enhance [node-comments-modal.tsx](file:///d:/Dummy/ghost-ai/components/editor/node-comments-modal.tsx) with `@mentions`, emoji reactions, and resolution notifications.
- Lightweight **Canvas Activity Timeline** attributing significant changes (template import, AI apply, version restore, container edits) while respecting `OWNER`/`EDITOR`/`VIEWER` boundaries.

---

## 13. Performance, Accessibility, and Schema Evolution

### 13.1 Performance Targets (100 / 500 / 1,000 Nodes & 2,000 Edges)
- Memoize `CanvasNodeComponent`, `CanvasEdgeComponent`, and `ShapeVisual` with `React.memo` and shallow/stable prop selectors; never subscribe node components to high-frequency `LiveCursors` presence updates.
- Batch all multi-item Liveblocks updates in `room.batch(...)`.
- Lazy-load heavy modals, the technology component catalog, and export generators (`next/dynamic` or code-split imports).
- Run expensive graph traversals (linting, cycle detection, blast radius, Dagre layout) cleanly without blocking pointer/pan frame rates, and include a benchmark/stress test for 1,000 nodes / 2,000 edges.

### 13.2 Accessibility (WCAG AA Dark Mode)
- Full keyboard navigation, visible `--accent-primary` focus rings, `aria-label`s and tooltips on all icon-only buttons, `prefers-reduced-motion` support on animated edges/transitions, and paired icons/labels so color is never the sole indicator of status or severity.

### 13.3 Schema Versioning & Backward Compatibility (`lib/canvas-migration.ts`)
- Introduce `schemaVersion: 2` on serialized canvas documents (`CanvasDocument`).
- Write `migrateCanvasDocument(raw)` to upgrade legacy `{ nodes, edges }` v1 blobs losslessly on load, preserving unknown optional properties and filling deterministic defaults.
- **Zero Destructive Migrations**: All Prisma additions (if any are needed for custom components or threat/lint persistence) must be additive with documented rollback steps.

---

## 14. Staged Implementation Roadmap & Verification Gates

Implement strictly one stage at a time. **Do not advance to the next stage until `npx tsc --noEmit`, `npm run lint`, relevant Vitest unit/integration tests, and UI/collaboration verification pass.**

| Stage | Scope | Key Deliverables | Verification Gate |
| :--- | :--- | :--- | :--- |
| **Stage 1** | Schema Versioning & Migration | `schemaVersion: 2`, `migrateCanvasDocument()`, backward-compatible `CanvasNodeData` / `CanvasEdgeData` | Legacy snapshot hydration unit tests + `tsc` + `lint` |
| **Stage 2** | Expanded Shape System (20 Shapes) | Centralized shape registry, 14 new SVG/CSS shapes, searchable `ShapePanel`, AI schema enum sync | Unit tests per shape + render/drag-drop/AI compatibility check |
| **Stage 3** | Advanced Edge System | Line styles, relationship types, bidirectional arrows, animated particles, edge properties popover, keyboard editing | Edge serialization + legacy edge unit tests + UI check |
| **Stage 4** | Grid, Snapping, Alignment & Multi-Select | Configurable grid, snap-to-grid, alignment guides, copy/paste/duplicate, lock, z-order, minimap, rulers | Grid/snap/undo-redo tests + Liveblocks multi-tab sync |
| **Stage 5** | Architecture Containers, Swimlanes & Frames | `containerNode`, nested `parentId` movement, collapse/expand, VPC/K8s/Swimlane presets | Nesting/collapse/autosave/restore tests + RBAC check |
| **Stage 6** | Layers Management & Annotations | Layers panel (visibility, lock, reorder), sticky notes, callouts, titles/metadata, automatic legend | Layer persistence/export tests + multi-user sync |
| **Stage 7** | Technology Component Library | 15-category searchable catalog (50+ components), custom components, metadata inspector | Catalog search/instantiation tests + lazy-load check |
| **Stage 8** | Connectors, Ports & Validation | Orthogonal/curved/straight routing, manual waypoints, named ports, connection validation | Routing/port serialization + validation tests |
| **Stage 9** | Architecture Intelligence & Simulation | Deterministic linter, STRIDE threat modeling, Blast Radius mode, Capacity planner, Failure Simulator | Graph traversal/lint/STRIDE/simulation determinism tests |
| **Stage 10** | Multiple Architecture Views | View selector (C4, UML, Deployment, Sequence, etc.), shared `entityId` navigation | Cross-view sync + snapshot restore tests |
| **Stage 11** | AI Safety Gate & Extended Capabilities | AI diff preview + accept/reject gate, pattern recognition, ADRs, migration plans | Zod rejection + RBAC + undo/redo AI safety tests |
| **Stage 12** | Import & Export Ecosystem | Mermaid/OpenAPI/AsyncAPI/Compose/K8s/Terraform/JSON importers; PDF/PlantUML/Structurizr/Report exporters | Round-trip import/export + warning tests |
| **Stage 13** | Pro UX, Collaboration & Performance | Command palette, context menus, follow mode, remote selection outlines, 1,000-node optimization, E2E suite | `vitest`, `playwright`, accessibility audit, 1k-node perf check |
