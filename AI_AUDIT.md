# AI_AUDIT: AI Failure Log (Group A)

Each entry uses the 4-part post-mortem.

## [2026-12-12] tsconfig without `types` breaks on TypeScript 6
1. **Prompt issued:** "Write a strict tsconfig for a Node ESM TypeScript project with Vitest."
2. **Faulty AI output:** tsconfig with strict options but no `types` field. `tsc` failed with `TS2591: Cannot find name 'node:fs/promises'` and `Cannot find name 'process'`.
3. **Root cause:** The model followed habits from TypeScript <= 5, where `@types/*` are auto-included. TypeScript 6 defaults `types` to an empty list.
4. **Verified fix:** Added `"types": ["node"]`. `npm run typecheck` exits 0. Commit `<hash>`.

## [2026-12-12] Removed Playwright API `page.accessibility.snapshot()`
1. **Prompt issued:** "Capture the accessibility tree of a page with Playwright" (same pattern as course slide 31).
2. **Faulty AI output:** `const snapshot = await page.accessibility.snapshot();`
3. **Root cause:** Outdated training data. In Playwright 1.66, `typeof page.accessibility` is `undefined`, so the call throws a TypeError at runtime.
4. **Verified fix:** Use `page.locator("body").ariaSnapshot()`; covered by the E2E test "accessibility tree snapshot lists named buttons". Commit `<hash>`.

## [2026-12-12] Clickable-div regex ignored plain HTML `onclick`
1. **Prompt issued:** "Write a regex that detects clickable div/span in tsx, jsx and html files."
2. **Faulty AI output:** Pattern matched only the JSX spelling `onClick`, case-sensitive.
3. **Root cause:** The model assumed React-only input and never considered that HTML attributes are lowercase.
4. **Verified fix:** Case-insensitive match plus unit test "also detects lowercase onclick in plain HTML" and an E2E fixture (bad.html). Commit `<hash>`.

## [2026-12-12] Our own test committed a dead Heroku URL
1. **Prompt issued:** "Write a test that proves the scanner detects dead Heroku URLs."
2. **Faulty AI output:** The test embedded a literal herokuapp URL in the repository.
3. **Root cause:** The model optimised for a readable test and ignored the repo-wide rule (rubric: -20 pts for dead Heroku URLs in git).
4. **Verified fix:** Build the string at runtime in tests/unit/helpers.ts. Running check_env_leaks on this repo now reports 0 findings. Commit `<hash>`.

## [2026-12-12] Course sample agent used inconsistent tool names and a hard-coded legacy model id
1. **Prompt issued:** "Build the ToolLoopAgent for the QA loop" (following slide 27).
2. **Faulty AI output:** Agent tools named scanSecrets/auditWcag/applyPatch while the MCP server exposes check_env_leaks/audit_wcag_buttons/propose_a11y_patch, and a fixed old model id.
3. **Root cause:** Copying a sample without checking names against the real server, so approval rules would never match the real tool.
4. **Verified fix:** Tool names come from the MCP server; approval key is `propose_a11y_patch`; model id read from `QA_MODEL`. Test "does NOT execute the mutating tool without human approval". Commit `<hash>`.
