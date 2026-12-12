import * as fs from "node:fs/promises";
import * as path from "node:path";
import { walk } from "./walk.js";
import type { Finding } from "./types.js";

const UI_EXT = new Set([".tsx", ".jsx", ".html"]);
const CLICKABLE_TAGS = "div|span|li|section|article";

/** <div onClick=...> (JSX) or onclick=... (HTML) without a semantic role: should be a <button>. */
const CLICKABLE_NON_BUTTON = new RegExp(`<(${CLICKABLE_TAGS})\\b[^>]*\\bonclick\\s*=[^>]*>`, "gi");
/** <button ...>inner</button> on one logical block. */
const BUTTON_BLOCK = /<button\b([^>]*)>([\s\S]*?)<\/button>/g;

function lineOf(source: string, index: number): number {
  return source.slice(0, index).split("\n").length;
}

export function auditSource(source: string, file: string): Finding[] {
  const findings: Finding[] = [];

  for (const m of source.matchAll(CLICKABLE_NON_BUTTON)) {
    if (/\brole\s*=\s*["']button["']/.test(m[0])) continue;
    findings.push({
      file,
      line: lineOf(source, m.index ?? 0),
      rule: "clickable-non-button",
      message: `<${m[1]}> with onClick must be a semantic <button type="button">`,
    });
  }

  for (const m of source.matchAll(BUTTON_BLOCK)) {
    const attrs = m[1] ?? "";
    const inner = (m[2] ?? "").replace(/<[^>]*>/g, "").replace(/\{[^}]*\}/g, "").trim();
    const hasName = /\baria-label(?:ledby)?\s*=/.test(attrs) || /\btitle\s*=/.test(attrs);
    if (!inner && !hasName) {
      findings.push({
        file,
        line: lineOf(source, m.index ?? 0),
        rule: "button-no-accessible-name",
        message: "<button> has no text, aria-label, aria-labelledby or title",
      });
    }
  }
  return findings;
}

export async function auditDirectory(root: string): Promise<Finding[]> {
  const findings: Finding[] = [];
  for (const file of await walk(root)) {
    if (!UI_EXT.has(path.extname(file))) continue;
    const source = await fs.readFile(file, "utf8");
    findings.push(...auditSource(source, path.relative(root, file)));
  }
  return findings;
}

/** Turn `<div ... onClick=...>` into `<button type="button" ...>`; returns patched source. */
export function fixClickableDivs(source: string): string {
  const tag = `(${CLICKABLE_TAGS})`;
  const open = new RegExp(`<${tag}\\b((?:(?!>)[\\s\\S])*\\bonclick\\s*=(?:(?!>)[\\s\\S])*)>`, "gi");
  let result = source;
  const opens = [...source.matchAll(open)].filter((m) => !/\brole\s*=\s*["']button["']/.test(m[0]));
  // Replace from the end so indexes stay valid; close tag is paired by the first matching </tag> after it.
  for (const m of opens.reverse()) {
    const start = m.index ?? 0;
    const name = m[1] as string;
    const closeAt = result.indexOf(`</${name}>`, start + m[0].length);
    if (closeAt === -1) continue;
    const newOpen = `<button type="button"${m[2]}>`;
    result =
      result.slice(0, start) +
      newOpen +
      result.slice(start + m[0].length, closeAt) +
      "</button>" +
      result.slice(closeAt + `</${name}>`.length);
  }
  return result;
}

/** Minimal unified diff for a single file (line-by-line; sufficient for review). */
export function unifiedDiff(file: string, before: string, after: string): string {
  if (before === after) return "";
  const a = before.split("\n");
  const b = after.split("\n");
  const out = [`--- a/${file}`, `+++ b/${file}`];
  const max = Math.max(a.length, b.length);
  for (let i = 0; i < max; i++) {
    if (a[i] === b[i]) continue;
    out.push(`@@ line ${i + 1} @@`);
    if (a[i] !== undefined) out.push(`-${a[i]}`);
    if (b[i] !== undefined) out.push(`+${b[i]}`);
  }
  return out.join("\n");
}
