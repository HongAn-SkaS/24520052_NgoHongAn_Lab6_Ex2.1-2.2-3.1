# AGENTS.md

Repository rules for AI coding agents (AAIF standard). The full rulebook is `project-rules.md`; this file is the short contract.

## Setup
- Node >= 20, `npm ci`
- Copy `.env.example` to `.env` (never commit it)

## Commands
- `npm run typecheck` : tsc --noEmit, 0 errors
- `npm run lint`      : ESLint, 0 errors
- `npm test`          : Vitest (unit + stdio integration)
- `npm run e2e`       : Playwright (needs `npx playwright install chromium`)

## Code style
- TypeScript strict, ESM, Zod schemas at every tool boundary
- `console.log` is forbidden in `src/` (stdout is JSON-RPC only); use `console.error`

## Boundaries
- Register MCP tools with `server.registerTool()` only
- Mutating tools (`propose_a11y_patch`) need `toolApproval: 'user-approval'`
- Every ToolLoopAgent sets `stopWhen: isStepCount(15)`
- Never read outside `MCP_ALLOWED_ROOT`

## Forbidden patterns
- `gridfs-stream`, `multer-gridfs-storage`, `ReactDOM.render`, Firebase v8 SDK
- Plaintext secrets, private keys, or `*.herokuapp.com` URLs in git
- `page.accessibility.snapshot()` (removed); use `locator.ariaSnapshot()`

## PR rules
- Conventional Commits, one logical change per commit
- All 4 commands above must pass before review
- Log every AI failure in `AI_AUDIT.md`
