import { describe, it, expect } from "vitest";
import { scanForSecrets, mask } from "../../src/lib/secrets.js";
import { makeProject, FAKE_AWS_KEY, FAKE_API_KEY, FAKE_HEROKU_URL } from "./helpers.js";

describe("scanForSecrets", () => {
  it("detects a planted AWS key and masks the value", async () => {
    const root = await makeProject({ "src/a.ts": `const k = "${FAKE_AWS_KEY}";\n` });
    const findings = await scanForSecrets(root);
    expect(findings).toHaveLength(1);
    expect(findings[0]?.rule).toBe("aws-access-key");
    expect(findings[0]?.message).not.toContain(FAKE_AWS_KEY);
  });

  it("detects hardcoded api keys and dead Heroku URLs", async () => {
    const root = await makeProject({
      "src/b.ts": `export const apiKey = "${FAKE_API_KEY}";\nfetch("${FAKE_HEROKU_URL}");\n`,
    });
    const rules = (await scanForSecrets(root)).map((f) => f.rule);
    expect(rules).toContain("hardcoded-secret");
    expect(rules).toContain("heroku-url");
  });

  it("flags a .env file that is not gitignored", async () => {
    const root = await makeProject({ ".env": "FOO=bar\n", ".gitignore": "node_modules\n" });
    const rules = (await scanForSecrets(root)).map((f) => f.rule);
    expect(rules).toContain("env-file-present");
    expect(rules).toContain("env-not-gitignored");
  });

  it("does not flag env-not-gitignored when .env is ignored", async () => {
    const root = await makeProject({ ".env": "FOO=bar\n", ".gitignore": ".env\n" });
    const rules = (await scanForSecrets(root)).map((f) => f.rule);
    expect(rules).not.toContain("env-not-gitignored");
  });

  it("returns no findings for a clean project", async () => {
    const root = await makeProject({ "src/ok.ts": "export const n = 1;\n", ".env.example": "KEY=\n" });
    expect(await scanForSecrets(root)).toEqual([]);
  });

  it("mask never returns the full value", () => {
    expect(mask("supersecretvalue")).toBe("supe****");
    expect(mask("short")).toBe("****");
  });
});
