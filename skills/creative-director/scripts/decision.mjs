// Validate a private comparison without shipping past choices to future builders.
import { createHash } from "node:crypto";
import { createReadStream, readFileSync, realpathSync, statSync } from "node:fs";
import { dirname, isAbsolute, relative, resolve, sep } from "node:path";

const field = (record, keys) => {
  for (const key of keys) {
    if (typeof record?.[key] !== "string" || !record[key].trim()) throw Error("Missing " + key);
  }
};
const normalized = s => s.toLowerCase().trim().replace(/\s+/g, " ");
async function digest(base, name) {
  const target = realpathSync(resolve(base, name)), rel = relative(base, target);
  if (isAbsolute(name) || isAbsolute(rel) || rel.split(sep)[0] === "..") throw Error("Evidence must be local to the record");
  const info = statSync(target);
  if (!info.isFile() || !info.size) throw Error("Empty or invalid evidence " + name);
  const hash = createHash("sha256");
  for await (const chunk of createReadStream(target)) hash.update(chunk);
  return hash.digest("hex");
}

async function inspect(filename) {
  const full = realpathSync(filename), base = dirname(full);
  const data = JSON.parse(readFileSync(full, "utf8"));
  const { directions, choice, switchTo, strength, references = [], feedback = [] } = data;
  if (!Array.isArray(directions) || directions.length < 2 || !Array.isArray(references) ||
      !Array.isArray(feedback)) throw Error("Supply an array of at least two directions");
  field(data, ["choice","reason"]);
  field(switchTo, ["id","when"]);
  field(strength, ["decision","loss","evidence"]);
  const options = [], review = [];
  for (const row of directions) {
    field(row, ["id","premise","change","evidence"]);
    const hash = await digest(base,row.evidence);
    for (const other of options) {
      if (other.id === row.id) throw Error("Duplicate ID " + row.id);
      for (const key of ["premise","change"]) {
        if (normalized(other[key]) === normalized(row[key])) review.push({ pair: [other.id,row.id], repeated: key });
      }
      if (other.hash === hash) review.push({ pair: [other.id,row.id], repeated: "identical evidence" });
    }
    options.push({ ...row, hash });
  }
  if (switchTo.id === choice || ![choice,switchTo.id].every(id=>options.some(o=>o.id===id))) {
    throw Error("The recommendation and alternative must identify two different studies");
  }
  for (const r of references) field(r,["source","state","adapt","avoid"]);
  const feedbackHashes = [];
  for (const item of feedback) {
    field(item,["scope","target","state","action","expected","observed","neighbor","evidence"]);
    feedbackHashes.push(await digest(base,item.evidence));
  }
  return { choice, status: review.length ? "REVIEW" : "RECORDED", review,
    options: options.map(({id,hash})=>({id,hash})), strength: await digest(base,strength.evidence),
    references: references.length, feedbackHashes };
}

try {
  if (process.argv.length !== 3) throw Error("Use node decision.mjs decision.json");
  console.log(JSON.stringify(await inspect(process.argv[2]), null, 2));
} catch (err) {
  console.error("Unverified:", err.message);
  process.exitCode = 2;
}
