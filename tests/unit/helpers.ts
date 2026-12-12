import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";

/** Build a throwaway project in the OS temp dir so no secret is ever committed to git. */
export async function makeProject(files: Record<string, string>): Promise<string> {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "mcp-audit-"));
  for (const [name, content] of Object.entries(files)) {
    const full = path.join(root, name);
    await fs.mkdir(path.dirname(full), { recursive: true });
    await fs.writeFile(full, content, "utf8");
  }
  return root;
}

// Built at runtime so scanners (and our own check_env_leaks) never see a contiguous fake secret in this repo.
export const FAKE_AWS_KEY = ["AKIA", "IOSFODNN7EXAMPLE"].join("");
export const FAKE_API_KEY = ["sk_live_", "abcdefghij1234567890"].join("");
export const FAKE_HEROKU_URL = ["https://old-app.", "herokuapp", ".com/x"].join("");
