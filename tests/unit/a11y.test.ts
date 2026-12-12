import { describe, it, expect } from "vitest";
import { auditSource, fixClickableDivs, unifiedDiff } from "../../src/lib/a11y.js";

describe("auditSource", () => {
  it("flags a clickable div", () => {
    const f = auditSource(`<div onClick={go}>Like</div>`, "a.tsx");
    expect(f.map((x) => x.rule)).toEqual(["clickable-non-button"]);
  });

  it("accepts a div that declares role=button", () => {
    expect(auditSource(`<div role="button" onClick={go}>Like</div>`, "a.tsx")).toEqual([]);
  });

  it("flags an icon-only button without a name", () => {
    const f = auditSource(`<button onClick={go}><Icon /></button>`, "a.tsx");
    expect(f.map((x) => x.rule)).toEqual(["button-no-accessible-name"]);
  });

  it("accepts aria-label and visible text", () => {
    expect(auditSource(`<button aria-label="Like"><Icon /></button>`, "a.tsx")).toEqual([]);
    expect(auditSource(`<button>Like</button>`, "a.tsx")).toEqual([]);
  });

  it("also detects lowercase onclick in plain HTML", () => {
    const f = auditSource(`<div onclick="go()">Like</div>`, "a.html");
    expect(f.map((x) => x.rule)).toEqual(["clickable-non-button"]);
  });

  it("reports the correct line number", () => {
    const f = auditSource(`<p>x</p>\n<p>y</p>\n<span onClick={go}>z</span>`, "a.tsx");
    expect(f[0]?.line).toBe(3);
  });
});

describe("fixClickableDivs / unifiedDiff", () => {
  it("converts a clickable div to a button", () => {
    const after = fixClickableDivs(`<div className="o" onClick={go}>Like</div>`);
    expect(after).toBe(`<button type="button" className="o" onClick={go}>Like</button>`);
  });

  it("leaves compliant code untouched and yields an empty diff", () => {
    const src = `<button type="button" onClick={go}>Like</button>`;
    expect(fixClickableDivs(src)).toBe(src);
    expect(unifiedDiff("a.tsx", src, src)).toBe("");
  });

  it("produces a diff that mentions the changed line", () => {
    const before = `<div onClick={go}>Like</div>`;
    const diff = unifiedDiff("a.tsx", before, fixClickableDivs(before));
    expect(diff).toContain("--- a/a.tsx");
    expect(diff).toContain("-<div onClick={go}>Like</div>");
  });
});
