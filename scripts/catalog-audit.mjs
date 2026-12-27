// Audit the 26-package migration without Git history or network access.
// node scripts/catalog-audit.mjs [--skills /project/.agents/skills] [--changes]
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const catalog = join(root, "benchmarks/catalog");
const { revision, executable, skills } = JSON.parse(readFileSync(join(catalog, "inventory.json"), "utf8"));
const navigation = readFileSync(join(catalog, "README.md"), "utf8");
const sourceDigest = "3d316c8ce07f2fb76db2889f7a077fc3b2e20d4eb70cee7df804a8656d907d27";

function requireThat(ok, message) {
  if (!ok) throw Error(message);
}

function blob(bytes) {
  return createHash("sha1").update(`blob ${bytes.length}\0`).update(bytes).digest("hex");
}

// Recover a retired entry from its guide in order. Blank slots preserve blank
// lines. Short line keys locate candidates. The whole Git blob ID proves equality.
function recover(name, item, guide) {
  const lines = guide.split(/\r?\n/);
  let cursor = 0;
  const body = item.lines.split(" ").map((key, i) => {
    if (!key) return "";
    const edit = item.edits?.[i + 1];
    while (cursor < lines.length) {
      let line = lines[cursor++];
      if (edit) {
        if (!line.includes(edit[0])) continue;
        line = line.replace(edit[0], () => edit[1]);
      }
      line = line.replace(/\]\(([\w-]+\.md)\)/g, "](references/$1)");
      if (createHash("sha256").update(line).digest("base64url").startsWith(key)) return line;
    }
    throw Error(`${name} body line ${i + 1} missing or revised in ${item.current}/${item.guide}`);
  });
  return Buffer.from(`---\n${item.frontmatter}\n---\n\n${body.join("\n")}\n`);
}

function audit(directory, details) {
  // Pin original inputs independently of the editable destination paths and
  // reviewed wording changes. Each files map comes from git ls-tree -r.
  const original = Object.entries(skills).map(([name, { frontmatter, interface: profile, files }]) =>
    [name, frontmatter, profile, files]);
  const snapshot = JSON.stringify({ revision, executable, skills: original });
  requireThat(createHash("sha256").update(snapshot).digest("hex") === sourceDigest,
    "Historical paths, content IDs or original metadata changed. Check the pinned inventory.");

  const migrated = new Set(["portable-3d", ...Object.values(skills).map(entry => entry.current)]);
  // Newly published packages count toward the live distribution. An installation
  // may also contain unrelated packages, so use the repository as the manifest.
  const active = new Set(readdirSync(join(root, "skills"), {withFileTypes:true})
    .filter(e => e.isDirectory() && !e.name.startsWith(".")).map(e => e.name));
  for (const name of migrated) requireThat(active.has(name), "Missing migration owner: " + name);
  const entries = new Map();
  const seen = new Set(), changed = [];
  const totals = { files: 0, scripts: 0, fixtures: 0, images: 0, retiredEntries: 0, retiredPrompts: 0 };
  for (const name of active) {
    const entry = readFileSync(join(directory, name, "SKILL.md"), "utf8");
    requireThat(entry.split(/\r?\n/).includes("name: " + name), `Wrong entry for ${name}`);
    entries.set(name, entry);
  }
  for (const [name, item] of Object.entries(skills)) {
    const moved = name !== item.current;
    const entry = entries.get(item.current);
    if (moved) {
      requireThat(!existsSync(join(directory, name)), `Retired directory still present: ${name}`);
      requireThat(item.guide === `references/${name}.md` && entry.includes(item.guide),
        `${item.current}/SKILL.md must name ${item.guide}`);
      requireThat(navigation.includes(`(../../skills/${item.current}/${item.guide})`),
        `Missing navigation link for ${name}`);
    }
    for (const [path, id] of Object.entries(item.files)) {
      totals.files++;
      if (moved && path === "agents/openai.yaml") {
        requireThat(blob(Buffer.from(item.interface)) === id, `Lost former prompt for ${name}`);
        totals.retiredPrompts++;
        continue;
      }
      const local = path === "SKILL.md" ? item.guide : path;
      const target = item.current + "/" + local;
      requireThat(!seen.has(target), `Two originals mapped to ${target}`);
      seen.add(target);
      const file = join(directory, target);
      const bytes = readFileSync(file);
      requireThat(bytes.length > 0, `Empty file: ${target}`);
      if (local.startsWith("references/")) {
        requireThat(entry.includes(local), `${item.current}/SKILL.md omits ${local}`);
      }
      if (moved && path === "SKILL.md") {
        requireThat(blob(recover(name, item, bytes.toString())) === id, `Incomplete workflow: ${name}`);
        totals.retiredEntries++;
      } else if (path.endsWith(".md") || path.endsWith(".yaml")) {
        requireThat(bytes.toString().trim(), `Blank text: ${target}`);
        if (blob(bytes) !== id) changed.push(target);
      } else {
        requireThat(blob(bytes) === id, `Original bytes changed: ${target}`);
        if (executable.includes(name + "/" + path) && process.platform !== "win32") {
          requireThat(statSync(file).mode & 0o111, `Lost executable mode: ${target}`);
        }
        if (path.startsWith("scripts/")) totals.scripts++;
        else if (path.startsWith("examples/")) totals.fixtures++;
        else totals.images++;
      }
    }
  }
  requireThat(migrated.size === 18 && totals.retiredEntries === 10 && totals.retiredPrompts === 10,
    "Expected 18 migration packages and 10 migrated workflows and prompts");
  return { revision, previous: original.length, current: active.size, ...totals,
    changedText: changed.length, ...(details && { review: changed }) };
}

try {
  const args = process.argv.slice(2), details = args.includes("--changes");
  if (details) args.splice(args.indexOf("--changes"), 1);
  requireThat(!args.length || (args.length === 2 && args[0] === "--skills" && args[1]),
    "Usage: node scripts/catalog-audit.mjs [--skills DIRECTORY] [--changes]");
  console.log(JSON.stringify(audit(args.length ? resolve(args[1]) : join(root, "skills"), details)));
} catch (error) {
  console.error("Catalog audit failed:", error.message);
  process.exitCode = 1;
}
