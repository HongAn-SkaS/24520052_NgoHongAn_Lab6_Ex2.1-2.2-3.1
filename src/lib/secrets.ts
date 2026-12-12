import * as fs from "node:fs/promises";
import * as path from "node:path";
import { walk } from "./walk.js";
import type { Finding } from "./types.js";

type Rule = { id: string; regex: RegExp; message: string };

const RULES: Rule[] = [
  { id: "aws-access-key", regex: /AKIA[0-9A-Z]{16}/g, message: "AWS access key id" },
  {
    id: "private-key",
    regex: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/g,
    message: "Private key block",
  },
  {
    id: "hardcoded-secret",
    regex: /(?:api[_-]?key|secret|token|password)\s*[:=]\s*["'][A-Za-z0-9_\-/+=]{12,}["']/gi,
    message: "Hardcoded credential assignment",
  },
  {
    id: "heroku-url",
    regex: /https?:\/\/[a-z0-9-]+\.herokuapp\.com/gi,
    message: "Dead *.herokuapp.com endpoint",
  },
];

const SCANNED_EXT = new Set([".ts", ".tsx", ".js", ".jsx", ".mjs", ".json", ".html", ".env", ".yml", ".yaml"]);

/** Never echo a full secret back to the LLM or logs. */
export function mask(value: string): string {
  return value.length <= 8 ? "****" : `${value.slice(0, 4)}****`;
}

export async function scanForSecrets(root: string): Promise<Finding[]> {
  const findings: Finding[] = [];
  const files = await walk(root);

  for (const file of files) {
    const base = path.basename(file);
    const rel = path.relative(root, file);
    const isEnvFile = base === ".env" || base.startsWith(".env.");
    if (!isEnvFile && !SCANNED_EXT.has(path.extname(file))) continue;
    if (base === ".env.example") continue; // template without real values

    if (isEnvFile) {
      findings.push({
        file: rel,
        line: 1,
        rule: "env-file-present",
        message: "Environment file found; make sure it is gitignored and never committed",
      });
    }

    const lines = (await fs.readFile(file, "utf8")).split("\n");
    lines.forEach((text, index) => {
      for (const rule of RULES) {
        rule.regex.lastIndex = 0;
        const match = rule.regex.exec(text);
        if (match) {
          findings.push({
            file: rel,
            line: index + 1,
            rule: rule.id,
            message: `${rule.message}: ${mask(match[0])}`,
          });
        }
      }
    });
  }

  // .env must be ignored by git
  const hasEnv = findings.some((f) => f.rule === "env-file-present");
  if (hasEnv) {
    const gitignore = await fs.readFile(path.join(root, ".gitignore"), "utf8").catch(() => "");
    if (!/^\.env/m.test(gitignore)) {
      findings.push({
        file: ".gitignore",
        line: 1,
        rule: "env-not-gitignored",
        message: ".env files exist but .gitignore does not ignore them",
      });
    }
  }
  return findings;
}
