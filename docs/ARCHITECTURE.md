# Ghost AI — System Architecture & API Reference

## 1. System Architecture

```mermaid
flowchart LR
  User["Browser (React 19 + React Flow)"] --> Proxy["Next.js 16 proxy.ts (Clerk Auth)"]
  Proxy --> App["Next.js App Router & API Routes"]
  App --> Clerk["Clerk Identity & User Enrichment"]
  App --> Prisma["Prisma 7 + PostgreSQL"]
  App --> Liveblocks["Liveblocks Realtime Room & Feeds"]
  App --> Blob["Vercel Blob (Private Snapshots & Specs)"]
  App --> Trigger["Trigger.dev Durable Tasks"]
  Trigger --> Gemini["Google Gemini (@ai-sdk/google)"]
  Trigger --> Liveblocks
  Trigger --> Blob
  Trigger --> Prisma
```

## 2. Entity Relationship Diagram (Prisma Schema)

```mermaid
erDiagram
  Project ||--o{ ProjectCollaborator : has
  Project ||--o{ TaskRun : tracks
  Project ||--o{ ProjectSpec : generates
  Project ||--o{ ArchitectureReview : receives
  Project ||--o{ NodeComment : contains
  Project ||--o{ CanvasVersion : snapshots
  NodeComment ||--o{ NodeComment : replies

  Project {
    string id PK
    string ownerId
    string name
    ProjectStatus status
    string canvasJsonPath
    datetime createdAt
    datetime updatedAt
  }
  ProjectCollaborator {
    string id PK
    string projectId FK
    string email
    CollaboratorRole role
    datetime createdAt
  }
  TaskRun {
    string id PK
    string runId UK
    string projectId FK
    string userId
    TaskType taskType
    TaskRunStatus status
    string idempotencyKey
    datetime completedAt
    datetime createdAt
  }
  ProjectSpec {
    string id PK
    string projectId FK
    string filePath
    datetime createdAt
  }
  ArchitectureReview {
    string id PK
    string projectId FK
    string userId
    string runId
    int score
    string summary
    json findings
    datetime createdAt
  }
  NodeComment {
    string id PK
    string projectId FK
    string nodeId
    string parentId FK
    string authorId
    string content
    boolean resolved
    datetime createdAt
  }
  CanvasVersion {
    string id PK
    string projectId FK
    int versionNumber
    string blobPath
    string createdById
    string description
    datetime createdAt
  }
  PendingResourceCleanup {
    string id PK
    string projectId
    string resourceType
    string resourceRef
    int attempts
    string lastError
  }
```

## 3. Core Sequence Diagrams

### AI Design & Live Canvas Mutation

```mermaid
sequenceDiagram
  participant U as User (Editor)
  participant API as POST /api/ai/design
  participant Guard as Rate Limit & Active-Run Guard
  participant TD as Trigger.dev (design-agent)
  participant G as Google Gemini
  participant LB as Liveblocks Room

  U->>API: Submit prompt + roomId + projectId
  API->>Guard: checkProjectAccess + checkAiExecutionGuard
  Guard-->>API: Allowed (or 409 / 429)
  API->>TD: tasks.trigger("design-agent")
  API-->>U: 201 { runId }
  TD->>LB: setAiPresence(thinking: true) + ai-status-feed
  TD->>LB: mutateFlow (read current nodes/edges)
  TD->>G: generateText + Output.object(designPlanSchema)
  G-->>TD: Structured CanvasActions
  TD->>LB: mutateFlow (apply nodes/edges in room)
  TD->>LB: clearAiPresence + markTaskRunStatus(COMPLETED)
```

### Project Deletion & Outbox Cleanup

```mermaid
sequenceDiagram
  participant O as Owner
  participant API as DELETE /api/projects/[id]
  participant DB as PostgreSQL
  participant Ext as Vercel Blob & Liveblocks

  O->>API: DELETE /api/projects/[id]
  API->>DB: Verify ownerId & collectResourceManifest
  API->>DB: Delete Project (cascades relational rows)
  API->>Ext: Promise.allSettled(del(blobs), deleteRoom(id))
  alt Partial Failure
    API->>DB: Insert failed refs into PendingResourceCleanup
    API-->>O: 207 Multi-Status { cleanup.complete: false }
  else All Succeeded
    API-->>O: 200 OK { cleanup.complete: true }
  end
```

## 4. API Reference

| Method | Endpoint | Auth / Role | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | DB connectivity & env readiness check (`200` / `503`) |
| `GET/POST` | `/api/projects` | Authenticated | List owned/shared projects or create project |
| `PATCH/DELETE` | `/api/projects/[projectId]` | `OWNER` | Rename or delete project + clean up Blob/Liveblocks |
| `GET/PUT` | `/api/projects/[projectId]/canvas` | Member (`PUT`: `OWNER`/`EDITOR`) | Load or save canvas JSON in private Vercel Blob |
| `GET/POST` | `/api/projects/[projectId]/collaborators` | Member (`POST`: `OWNER`) | List or invite collaborators (`EDITOR` / `VIEWER`) |
| `PATCH/DELETE` | `/api/projects/[projectId]/collaborators/[collaboratorId]` | `OWNER` | Update collaborator role or remove collaborator |
| `POST` | `/api/liveblocks-auth` | Member | Issue `FULL_ACCESS` (`OWNER`/`EDITOR`) or `READ_ACCESS` (`VIEWER`) |
| `POST` | `/api/ai/design` | `OWNER`/`EDITOR` | Trigger `design-agent` (rate-limited + active-run guarded) |
| `POST` | `/api/ai/spec` | `OWNER`/`EDITOR` | Trigger `generate-spec` |
| `POST` | `/api/ai/review` | `OWNER`/`EDITOR` | Trigger `review-architecture` |
| `GET` | `/api/projects/[projectId]/reviews` | Member | Fetch persisted architecture reviews |
| `GET/POST` | `/api/projects/[projectId]/comments` | Member (`POST`: `OWNER`/`EDITOR`) | List or create node-anchored comments/replies |
| `PATCH/DELETE` | `/api/projects/[projectId]/comments/[commentId]` | Author/`OWNER` (`canEdit`) | Resolve/edit/delete node comments |
| `GET/POST` | `/api/projects/[projectId]/versions` | Member (`POST`: `OWNER`/`EDITOR`) | List or create private Blob canvas snapshots |
| `GET` | `/api/projects/[projectId]/versions/[versionId]` | Member | Fetch snapshot JSON for preview/restore |
