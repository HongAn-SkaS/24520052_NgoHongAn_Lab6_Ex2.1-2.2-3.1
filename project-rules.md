# Project Rules (Group A, Lab 6)

## Stack
- TypeScript strict, Node >= 20, ESM
- MCP: @modelcontextprotocol/server (v2) + zod (v4 schemas)
- Agent: ToolLoopAgent (AI SDK), Playwright MCP, Chrome DevTools MCP
- Quality: ESLint, Vitest, Playwright, GitHub Actions

## Mandatory verification before every PR
1. npm run typecheck (0 errors)
2. npm run lint (0 errors)
3. npm test (Vitest passes)
4. npx playwright test (E2E passes)

## MCP rules
- Register tools only with server.registerTool(); never use the removed v1 server.tool()
- stdout carries JSON-RPC only; every log goes to console.error
- Expected failures return { isError: true, content: [...] }; never crash the process
- Streamable HTTP: validate Origin (403 on mismatch), bind to 127.0.0.1 only
- Every tool declares inputSchema + outputSchema and returns structuredContent

## Agent rules
- Every ToolLoopAgent sets stopWhen: isStepCount(15)
- Mutating tools require toolApproval: 'user-approval'
- Read-only tools set readOnlyHint: true

## Security rules
- No secrets in git; .env is gitignored, .env.example is committed
- No *.herokuapp.com URLs, no gridfs-stream, no ReactDOM.render, no Firebase v8

## Git workflow
- Conventional Commits, one logical change per commit
- Commit message format: type(scope): summary
- Never commit AI output that was not run and verified locally

## AI usage
- AI writes drafts; humans own architecture, security and verification
- Every AI failure goes into AI_AUDIT.md with the 4-part post-mortem

## Tool contract decisions
- Audit tools return isError:true whenever findings exist (defect detection), plus structuredContent with the findings
- Operational failures (bad path, unreadable dir) return isError:true with text only; the process never crashes
- Tools read only inside MCP_ALLOWED_ROOT; secrets are masked in every output
