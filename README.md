# Group A: MCP Audit Server + Bounded QA Agent (Lab 6, Ex 2.1 + 2.2 + 3.1)

- `src/`: MCP server v2 (stdio) with `check_env_leaks`, `audit_wcag_buttons`, `propose_a11y_patch`
- `agent/`: ToolLoopAgent (`stopWhen: isStepCount(15)`, `toolApproval` for the mutating tool), Playwright MCP and Chrome DevTools MCP wiring
- `tests/`: Vitest unit and stdio integration, Playwright E2E
- Governance: `project-rules.md`, `AGENTS.md`, `TASK_DECOMPOSITION.md`, `AI_AUDIT.md`

## Run
    npm ci
    npm run typecheck && npm run lint && npm test
    npx playwright install chromium && npm run e2e
    cp .env.example .env   # add ANTHROPIC_API_KEY, then: npm run agent -- <dir> [url]
