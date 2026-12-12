# TASK_DECOMPOSITION: Group A (Lab 6: Ex 2.1 + 2.2 + 3.1)

**Goal:** Build a custom MCP Server v2 (Ex 2.1), a bounded ToolLoopAgent with Playwright/DevTools MCP (Ex 2.2), and repo governance + CI gates (Ex 3.1).
**Rule:** 1 task = at least 1 atomic commit (Conventional Commits). A task is DONE only when its Definition of Done is verified.

| ID | Task | Deliverable | Ex | Definition of Done | Commit message | Status |
|----|------|-------------|----|--------------------|----------------|--------|
| T0.1 | Init repo and tooling | package.json, tsconfig (strict), eslint, vitest, .gitignore | Setup | `typecheck`, `lint`, `test` all pass | `chore: init typescript strict tooling` | ⬜ |
| T0.2 | Docs skeleton | project-rules.md, TASK_DECOMPOSITION.md, AI_AUDIT.md | All | Files exist and are pushed | `docs: add project rules, WBS and audit skeleton` | ⬜ |
| T1.1 | MCP server skeleton (stdio) | src/index.ts | 2.1 | Server starts, stdout has JSON-RPC only | `feat(mcp): add stdio server skeleton` | ⬜ |
| T1.2 | Tool `check_env_leaks` | src/tools/checkEnvLeaks.ts | 2.1 | Detects planted secret, returns `isError` on failure | `feat(mcp): add check_env_leaks tool` | ⬜ |
| T1.3 | Tool `audit_wcag_buttons` | src/tools/auditWcagButtons.ts | 2.1 | Detects clickable `<div>` and unlabelled button | `feat(mcp): add audit_wcag_buttons tool` | ⬜ |
| T1.4 | Output contracts | `outputSchema` + `structuredContent` on both tools | 2.1 | Both tools return valid structuredContent | `feat(mcp): add output schemas` | ⬜ |
| T1.5 | Unit tests for tools | tests/*.test.ts | 2.1, 3.1 | Bug-reproduction tests pass | `test(mcp): add tool unit tests` | ⬜ |
| T2.1 | Bounded QA agent | agent/qaAgent.ts (ToolLoopAgent) | 2.2 | `stopWhen: isStepCount(15)` present | `feat(agent): add bounded ToolLoopAgent` | ⬜ |
| T2.2 | Approval gate for mutating tool | `propose_a11y_patch` + `toolApproval` | 2.2 | Patch tool blocked without user-approval | `feat(agent): gate mutating tool with approval` | ⬜ |
| T2.3 | Playwright MCP + DevTools MCP wiring | mcp config + sample audit | 2.2 | `browser_snapshot` returns a11y tree for sample page | `feat(agent): connect playwright and devtools mcp` | ⬜ |
| T3.1 | AGENTS.md | root AGENTS.md | 3.1 | Stack, commands, forbidden patterns listed | `docs: add AGENTS.md governance` | ⬜ |
| T3.2 | Playwright E2E | tests/e2e/*.spec.ts | 3.1 | E2E passes headless locally | `test(e2e): add playwright smoke suite` | ⬜ |
| T3.3 | CI pipeline | .github/workflows/ci.yml | 3.1 | Green run: tsc, ESLint, Vitest, Playwright | `ci: add quality gate workflow` | ⬜ |
| T4.1 | AI_AUDIT entries | AI_AUDIT.md (at least 3 real failures, 4-part post-mortem) | All | Each entry has prompt, faulty output, root cause, verified fix | `docs: log ai failures` | ⬜ |
| T4.2 | Final verification | All gates green, README, tag | All | Clean clone passes all 4 gates | `chore: release lab-06` | ⬜ |