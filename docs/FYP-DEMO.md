# Ghost AI — Final Year Project Live Demonstration Script

**Estimated Total Duration:** 10–12 minutes

## Prerequisites

- Running Next.js app (`npm run dev` or deployed Vercel URL) and Trigger.dev worker (`npm run trigger:dev`).
- Two browser profiles/windows: **Window A (Owner)** and **Window B (Collaborator)**.
- Valid `.env.local` keys (Clerk, Liveblocks, PostgreSQL, Trigger.dev, Gemini, Vercel Blob).
- Fallback: If external AI quota is unavailable during demo, keep a pre-generated project with saved specs, reviews, and version snapshots ready.

---

## Step-by-Step Script

1. **Authentication (1 min)** — Open Ghost AI in Window A; demonstrate Clerk sign-in and `/editor` route protection.
2. **Collaborative Workspace (1.5 min)** — Open the same project in Window B (invited as `EDITOR`). Move cursors in both windows to show live cursors and presence avatars.
3. **Architecture Creation (1 min)** — Import a starter template (or drag shapes from the bottom Shape Panel), rename a node inline, and connect services with labeled edges.
4. **AI Design Agent (1.5 min)** — Open the AI sidebar, submit `"Add a Redis cache and dead-letter queue for order processing"`, and show `ai-status-feed` + AI cursor mutating the live canvas in both windows.
5. **Auto-Layout (30 sec)** — Click **Auto-Layout (LR)** in the bottom-left control bar; show deterministic Dagre reorganization syncing to Window B.
6. **Architecture Review (1.5 min)** — Open **Review**, click **Run Review**, inspect the Architecture Health Score and severity-grouped findings, click a node chip to focus the canvas, and demonstrate **Apply with AI Architect**.
7. **Role-Based Permissions (1 min)** — Open **Share**, switch Window B's role from `Editor` to `Viewer`, refresh Window B, and show the read-only indicator + disabled editing controls.
8. **Node Comments & Version History (1 min)** — Select a node, open **Comments**, post and resolve a thread. Open **History**, save a snapshot, and demonstrate preview/restore with automatic pre-restore backup.
9. **Technical Specification (1 min)** — Open the AI sidebar **Specs** tab, click **Generate Spec**, preview the Markdown modal, and download `.md`.
10. **Multi-Format Export & Evaluation (1.5 min)** — Open **Export** to show PNG, SVG, Mermaid, Docker Compose, and Terraform outputs. Conclude by presenting the 15-prompt benchmark methodology (`docs/evaluation/README.md`).
