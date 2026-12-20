// Module boundary check (spec 020, AC-10): code outside `modules/<X>/` may only
// import `modules/<X>` through its public `index.ts`.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const SRC_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const MODULES_ROOT = join(SRC_ROOT, "modules");

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return sourceFiles(full);
    return /\.tsx?$/.test(name) ? [full] : [];
  });
}

function importSpecifiers(code: string): string[] {
  const specs: string[] = [];
  const pattern = /(?:\bfrom\s+|\bimport\s*\(\s*|\bimport\s+|\brequire\s*\(\s*)["']([^"']+)["']/g;
  for (const match of code.matchAll(pattern)) specs.push(match[1]);
  return specs;
}

/** Returns "<module>/<inner path>" when `target` is inside modules/<module>/ and not its index. */
function internalTarget(importer: string, spec: string): { module: string; inner: string } | null {
  if (!spec.startsWith(".")) return null;
  const target = resolve(dirname(importer), spec);
  const rel = relative(MODULES_ROOT, target);
  if (rel.startsWith("..") || rel === "") return null;
  const [module, ...rest] = rel.split(sep);
  const inner = rest.join("/");
  if (inner === "" || inner === "index" || inner === "index.ts") return null;
  return { module, inner };
}

test("no file imports another module's internals (only its index.ts)", () => {
  const violations: string[] = [];
  for (const file of sourceFiles(SRC_ROOT)) {
    if (file.includes(`${sep}node_modules${sep}`)) continue;
    const rel = relative(SRC_ROOT, file);
    const ownModule = rel.startsWith(`modules${sep}`) ? rel.split(sep)[1] : null;
    for (const spec of importSpecifiers(readFileSync(file, "utf8"))) {
      const hit = internalTarget(file, spec);
      if (hit && hit.module !== ownModule) {
        violations.push(`${rel} -> ${spec} (internal of modules/${hit.module})`);
      }
    }
  }
  assert.deepEqual(violations, [], `Boundary violations:\n${violations.join("\n")}`);
});
