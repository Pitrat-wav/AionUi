# Rayan Agent OS Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the current RayanOS shell into a personal agent operating layer with one global Kanban board, one knowledge/memory surface, NotebookLM/Obsidian/library integrations, and controlled access to local and LAN agents such as Hermes.

**Architecture:** Keep AionUi as the base product and add a personal control plane on top of existing Team Mode, Cron, MCP, remote-agent, file-preview, and WebUI primitives. Renderer stays UI-only; persistent data and external connectors go through `aioncore` HTTP endpoints exposed by `ipcBridge`. If `aioncore` source is not in this repository during execution, implement only renderer contracts and tests here, then land backend endpoints in the aioncore repository before enabling the UI.

**Tech Stack:** Electron, React 19, Arco Design, IconPark, UnoCSS/CSS Modules, SWR, `@dnd-kit`, SQLite migrations, AionUi HTTP bridge, MCP, Obsidian Local REST API/MCP, NotebookLM Enterprise APIs where licensed, system SSH for LAN agents.

---

## Research Notes

- A practical agent OS needs an orchestrator/control plane, shared memory/data layer, message bus, policy/safety, and observability. Source: https://ai-agent-ops.com/agentic-ai/ai-agent-operating-system
- The existing open-source Agentic OS pattern is close to the target: unified dashboard, Hermes/opencode/Gemini agents, persistent shared memory, scheduler, skills, and cost analytics. Source: https://modimihir07.github.io/agentic-os/
- Memory should be hierarchical, not a single blob. The MemoryOS paper describes short-term, mid-term, and long-term personal memory with storage, update, retrieval, and generation modules. Source: https://arxiv.org/abs/2506.06326
- MCP is the right tool/data connector layer because it standardizes external tool access and resources. Source: https://github.com/modelcontextprotocol/modelcontextprotocol
- A2A is relevant for future peer-agent networking, but for this project MCP plus existing AionUi remote-agent protocols are enough for the first releases. Source: https://google-a2a.github.io/A2A/specification/
- NotebookLM Enterprise has official pre-GA APIs for notebook management and source management. The documented API supports creating/retrieving/listing/deleting/sharing notebooks and adding Google Docs, Slides, raw text, web content, YouTube URLs, and uploaded files as sources. Sources: https://docs.cloud.google.com/gemini/enterprise/notebooklm-enterprise/docs/api-notebooks and https://docs.cloud.google.com/gemini/enterprise/notebooklm-enterprise/docs/api-notebooks-sources
- Personal NotebookLM is primarily a browser product. The official help describes supported source types and limits, but not a stable personal-product chat/control API. Source: https://support.google.com/notebooklm/answer/16215270
- Obsidian can be integrated two ways: Obsidian URI for opening/creating/searching notes, and Local REST API with MCP for authenticated CRUD/search/patch access. For shared agent memory, use the REST/MCP path as primary and URI as UI convenience. Sources: https://obsidian.md/help/uri and https://community.obsidian.md/plugins/obsidian-local-rest-api

## Assumptions

- This is a personal control plane inside AionUi/RayanOS, not a full rewrite of AionUi.
- "NotebookLM fully integrated" means manage notebooks, sources, exports, and workflows from RayanOS where the account/license allows it. A real first-class integration should use NotebookLM Enterprise APIs. Personal NotebookLM browser automation is allowed only as an explicit best-effort mode because it is fragile.
- "Library" means a searchable gallery of generated files, uploaded files, videos, audio, screenshots, docs, slides, spreadsheets, and NotebookLM/Obsidian artifacts, linked back to tasks/projects/agents.
- Hermes on the Linux server is reachable either by SSH over LAN or by a remote gateway process. The first implementation should not store raw SSH private keys in SQLite.
- Existing dirty worktree changes are user work and must not be reverted.

## Current State In This Repo

- `packages/desktop/src/renderer/pages/RayanOS/index.tsx` already mounts `/projects`, `/boards`, `/knowledge`, `/notebooklm`, and `/agent-dashboard`.
- The current Kanban cards are hardcoded in `useMemo`; moving a card cannot persist because there is no board/task API call.
- `team_tasks` exists in the SQLite schema, but it is team-scoped and not exposed as a global project board in the renderer bridge.
- `@dnd-kit` is already installed and used elsewhere, so the board should use it instead of adding another drag/drop dependency.
- Existing remote-agent support exposes `/api/remote-agents/*` through `ipcBridge.remoteAgent` and currently models protocols as `openclaw | zeroclaw | acp`.
- WebUI/LAN/headless support already exists, so remote control from another device should build on existing WebUI and remote-agent paths.
- The app description and README already frame AionUi as Cowork + multi-agent + remote access + cron + Team Mode, so RayanOS is a product-aligned evolution.

## Target Model

RayanOS becomes the "control plane" over these normalized entities:

- `agent_os_projects`: project/workspace records, optionally linked to an AionUi team.
- `agent_os_tasks`: global Kanban cards with project, status, order, owner agent, priority, file links, source links, memory links, and execution metadata.
- `agent_os_sources`: external knowledge sources from Obsidian, NotebookLM, filesystem, GitHub, web, and generated research.
- `agent_os_library_items`: files/artifacts with type, path/URL, thumbnail, provider, project/task links, and source lineage.
- `agent_os_agent_endpoints`: local, remote HTTP/WS, SSH, and future A2A/MCP agent endpoints.
- `agent_os_events`: append-only activity log for task moves, sync events, source ingestion, agent launches, failures, and manual edits.

```mermaid
flowchart LR
  RayanOS["RayanOS UI"] --> Bridge["ipcBridge.agentOS"]
  Bridge --> API["/api/agent-os/*"]
  API --> DB["SQLite control-plane tables"]
  API --> Files["Workspace and library files"]
  API --> Obsidian["Obsidian REST/MCP"]
  API --> NotebookLM["NotebookLM Enterprise or personal link mode"]
  API --> Remote["Remote agents: HTTP/WS/SSH"]
  Remote --> Hermes["Hermes on LAN Linux"]
  API --> Events["agent_os_events"]
```

## Delivery Roadmap

### Phase 1: Global Kanban MVP

**Goal:** Make `/boards` real: cards can be created, edited, assigned, moved between columns, reordered, and persisted.

**Files:**

- Modify: `packages/desktop/src/common/adapter/ipcBridge.ts`
- Create: `packages/desktop/src/common/types/agentOs.ts`
- Modify: `packages/desktop/src/process/services/database/schema.ts`
- Modify: `packages/desktop/src/process/services/database/migrations.ts`
- Modify: `packages/desktop/src/renderer/pages/RayanOS/index.tsx`
- Create: `packages/desktop/src/renderer/pages/RayanOS/hooks/useAgentOsBoard.ts`
- Create: `packages/desktop/src/renderer/pages/RayanOS/components/BoardView.tsx`
- Create: `packages/desktop/src/renderer/pages/RayanOS/components/BoardColumn.tsx`
- Create: `packages/desktop/src/renderer/pages/RayanOS/components/BoardCard.tsx`
- Create: `packages/desktop/src/renderer/pages/RayanOS/components/TaskDrawer.tsx`
- Modify: `packages/desktop/src/renderer/pages/RayanOS/RayanOS.module.css`
- Modify: `packages/desktop/src/renderer/services/i18n/locales/*/rayan.json`
- Test: `tests/unit/rayan/useAgentOsBoard.dom.test.tsx`
- Test: `tests/unit/rayan/BoardView.dom.test.tsx`

- [ ] Add shared types for `AgentOsProject`, `AgentOsTask`, `AgentOsTaskStatus`, `AgentOsTaskPriority`, and mutation input types.
- [ ] Add bridge methods: `agentOS.listProjects`, `agentOS.listTasks`, `agentOS.createTask`, `agentOS.updateTask`, `agentOS.moveTask`, `agentOS.deleteTask`.
- [ ] Add SQLite migration for project/task/event tables. Use stable `position` numeric ordering for card reorder, not array order in JSON.
- [ ] Replace hardcoded `boardCards` in `RayanOS/index.tsx` with `useAgentOsBoard`.
- [ ] Implement drag/drop with `@dnd-kit`; on drop, optimistically update local state and call `moveTask`.
- [ ] Add task drawer for create/edit. Use Arco controls only, no raw interactive HTML.
- [ ] Keep existing Team Mode links, but treat teams as optional project metadata.
- [ ] Verify: cards survive reload, empty board shows usable empty state, invalid moves rollback on API failure.

**Verification:**

- `bun run i18n:types`
- `node scripts/check-i18n.js`
- `bun run test tests/unit/rayan/useAgentOsBoard.dom.test.tsx tests/unit/rayan/BoardView.dom.test.tsx`
- `bunx tsc --noEmit`

### Phase 2: Library And Gallery

**Goal:** Add `/projects?tab=files` as a real artifact library, not a derived list from hardcoded cards.

**Files:**

- Create: `packages/desktop/src/common/types/agentOsLibrary.ts`
- Modify: `packages/desktop/src/common/adapter/ipcBridge.ts`
- Create: `packages/desktop/src/renderer/pages/RayanOS/hooks/useAgentOsLibrary.ts`
- Create: `packages/desktop/src/renderer/pages/RayanOS/components/LibraryView.tsx`
- Create: `packages/desktop/src/renderer/pages/RayanOS/components/LibraryItemCard.tsx`
- Create: `packages/desktop/src/renderer/pages/RayanOS/components/LibraryFilters.tsx`
- Modify: `packages/desktop/src/process/services/database/schema.ts`
- Modify: `packages/desktop/src/process/services/database/migrations.ts`
- Test: `tests/unit/rayan/useAgentOsLibrary.dom.test.tsx`

- [ ] Add library tables for item metadata and task/project links.
- [ ] Ingest workspace files, generated Office files, images, videos, audio, NotebookLM exports, and Obsidian attachments.
- [ ] Reuse existing file preview services for Word/PPT/Excel and `sharp` for thumbnails where needed.
- [ ] Add search, type filters, project/task filters, and "open file/show in folder" actions.
- [ ] Verify: adding a file to a task makes it visible in the library and task detail.

### Phase 3: Obsidian Shared Memory

**Goal:** Make Obsidian the human-editable memory layer while SQLite remains the normalized control-plane index.

**Files:**

- Create: `packages/desktop/src/common/types/agentOsMemory.ts`
- Modify: `packages/desktop/src/common/adapter/ipcBridge.ts`
- Create: `packages/desktop/src/renderer/pages/RayanOS/hooks/useObsidianMemory.ts`
- Create: `packages/desktop/src/renderer/pages/RayanOS/components/KnowledgeView.tsx`
- Create: `packages/desktop/src/renderer/pages/RayanOS/components/MemorySourceSettings.tsx`
- Modify: `packages/desktop/src/renderer/pages/RayanOS/index.tsx`
- Test: `tests/unit/rayan/useObsidianMemory.dom.test.tsx`

- [ ] Add settings for vault path, REST API base URL, API key, and sync mode.
- [ ] Use Obsidian Local REST API/MCP for note CRUD/search/patch.
- [ ] Use Obsidian URI only for opening notes in the desktop app.
- [ ] Write agent memory notes with frontmatter fields: `aion_project_id`, `aion_task_id`, `aion_agent_id`, `aion_source_id`, `aion_kind`.
- [ ] Add sync direction rules: SQLite/task edits own IDs and links; Obsidian owns note body and human annotations.
- [ ] Add memory levels: session notes, project notes, long-term personal notes.
- [ ] Verify: a task can link to an Obsidian note, note edits are reflected in RayanOS search, and conflicts do not overwrite note bodies silently.

### Phase 4: NotebookLM Integration

**Goal:** Control NotebookLM workflows from RayanOS without making the user live in the NotebookLM UI.

**Files:**

- Create: `packages/desktop/src/common/types/notebooklm.ts`
- Modify: `packages/desktop/src/common/adapter/ipcBridge.ts`
- Create: `packages/desktop/src/renderer/pages/RayanOS/hooks/useNotebookLm.ts`
- Create: `packages/desktop/src/renderer/pages/RayanOS/components/NotebookLmView.tsx`
- Create: `packages/desktop/src/renderer/pages/RayanOS/components/NotebookSourcePicker.tsx`
- Modify: `packages/desktop/src/renderer/pages/RayanOS/index.tsx`
- Test: `tests/unit/rayan/useNotebookLm.dom.test.tsx`

- [ ] Implement official mode first: NotebookLM Enterprise project number, location, auth state, notebook list, source list, source upload, and source deletion.
- [ ] Store notebook IDs, source IDs, and RayanOS project/task links in the control-plane tables.
- [ ] Add source actions: send task files to NotebookLM, send Obsidian note to NotebookLM, send web/YouTube URL to NotebookLM, import NotebookLM source metadata into library.
- [ ] Keep a personal NotebookLM mode as limited: open notebook URL, maintain local source mirror, and route research prompts through local agents/MCP instead of pretending a stable personal chat API exists.
- [ ] If a user explicitly enables browser automation, isolate it behind a setting named "best-effort personal NotebookLM automation" and surface that it may break.
- [ ] Verify: Enterprise mode can create a notebook, add a file/text/web source, and show the new source in RayanOS.

### Phase 5: SSH And Hermes Remote Agent Access

**Goal:** Let RayanOS talk to Hermes on the LAN Linux server through a controlled remote-agent endpoint.

**Files:**

- Modify: `packages/desktop/src/common/types/agent/remoteAgentTypes.ts`
- Modify: `packages/desktop/src/common/types/agent/detectedAgent.ts`
- Modify: `packages/desktop/src/common/adapter/ipcBridge.ts`
- Modify: `packages/desktop/src/renderer/pages/settings/AgentSettings/RemoteAgentManagement.tsx`
- Create: `packages/desktop/src/renderer/pages/RayanOS/components/RemoteAgentPanel.tsx`
- Test: `tests/unit/assistants/useDetectedAgents.dom.test.ts`
- Test: `tests/unit/rayan/RemoteAgentPanel.dom.test.tsx`

- [ ] Add remote transport concept: `http`, `websocket`, `ssh`.
- [ ] Keep existing protocols `openclaw`, `zeroclaw`, `acp`; add Hermes only if backend has a concrete Hermes protocol contract. Otherwise model Hermes as an SSH-launched ACP/stdio command.
- [ ] For SSH MVP, store SSH host alias, username/host display info, remote working directory, and command. Do not store raw private keys.
- [ ] Use system SSH config and agent/keychain for authentication.
- [ ] Add connection test: run a harmless command such as `hermes --version` or a configured health command over SSH.
- [ ] Add conversation launch path: create a remote conversation backed by the SSH command or a tunnel to a remote gateway.
- [ ] Verify: RayanOS shows Hermes as available, test connection works, and a task can be assigned to Hermes.

### Phase 6: Agent Dashboard And Activity

**Goal:** Make `/agent-dashboard` and `/projects?tab=activity` reflect real state.

**Files:**

- Create: `packages/desktop/src/renderer/pages/RayanOS/hooks/useAgentOsActivity.ts`
- Create: `packages/desktop/src/renderer/pages/RayanOS/components/AgentDashboardView.tsx`
- Create: `packages/desktop/src/renderer/pages/RayanOS/components/ActivityView.tsx`
- Modify: `packages/desktop/src/renderer/pages/RayanOS/index.tsx`
- Test: `tests/unit/rayan/AgentDashboardView.dom.test.tsx`

- [ ] Read agents from local detected agents, remote agents, team agents, and SSH endpoints.
- [ ] Show availability, assigned tasks, recent events, active conversations, MCP tools, and last failure.
- [ ] Add manual refresh and per-agent "open conversation", "assign task", "test connection" actions.
- [ ] Verify: dashboard updates when remote agent list changes and when board assignment changes.

## Recommended PR Order

1. `feat(rayan): add global board data model`
2. `feat(rayan): add artifact library`
3. `feat(rayan): sync obsidian memory`
4. `feat(rayan): integrate notebooklm sources`
5. `feat(remote-agent): add ssh transport`
6. `feat(rayan): add live agent dashboard`

## Decisions Before Implementation

- NotebookLM mode: recommended default is Enterprise API plus personal link/mirror mode. Browser automation should be opt-in only.
- Obsidian vault: choose the vault in settings; do not hardcode a local path.
- Hermes access: recommended default is SSH config alias plus remote command. If Hermes exposes a stable HTTP/WS gateway, use that gateway instead of long-running SSH stdio.
- Backend ownership: confirm whether the `aioncore` source is available in the same worktree or must be modified in a separate repository.

## Acceptance Criteria

- `/boards` is a persistent, draggable, multi-project Kanban board.
- Every task can link files, Obsidian notes, NotebookLM sources, and an owner agent.
- `/knowledge` searches Obsidian-backed memory and shows project/task links.
- `/notebooklm` can manage official NotebookLM Enterprise notebooks/sources when configured and provides a clear limited mode for personal NotebookLM.
- `/projects?tab=files` shows a searchable library/gallery of generated and imported artifacts.
- `/agent-dashboard` shows local agents, remote agents, and Hermes with health and task assignments.
- All user-facing text uses i18n keys.
- Verification passes with targeted unit tests, i18n checks, and TypeScript check.
