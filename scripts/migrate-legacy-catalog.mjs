#!/usr/bin/env node
import { readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { resolve } from "node:path";

const root = process.cwd();
const sourceDir = resolve(root, process.argv[2] ?? "legacy-source");
const outputDir = resolve(root, "src/data");
const [indicatorsSource, schoolsSource, starterSource] = await Promise.all(
  ["indicators.js", "schools.js", "starter.js"].map(name => readFile(resolve(sourceDir, name), "utf8"))
);
function gitBlobSha(source) {
  const bytes = Buffer.from(source, "utf8");
  return createHash("sha1").update(`blob ${bytes.length}\0`).update(bytes).digest("hex");
}
function extractLiteral(source, declaration) {
  const marker = `const ${declaration}`, at = source.indexOf(marker);
  if (at < 0) throw new Error(`Could not find ${marker}`);
  let start = source.indexOf("=", at) + 1;
  while (/\s/.test(source[start] ?? "")) start++;
  const opening = source[start], closing = opening === "{" ? "}" : opening === "[" ? "]" : null;
  if (!closing) throw new Error(`Expected object/array after ${declaration}`);
  let depth = 0, quote = "", escaped = false;
  for (let i = start; i < source.length; i++) {
    const ch = source[i];
    if (quote) {
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === quote) quote = "";
      continue;
    }
    if (ch === "\"" || ch === "'") { quote = ch; continue; }
    if (ch === opening) depth++;
    if (ch === closing) { depth--; if (depth === 0) return source.slice(start, i + 1); }
  }
  throw new Error(`Unclosed literal for ${declaration}`);
}
function stripComments(source) {
  let output = "", quote = "", escaped = false, line = false, block = false;
  for (let i = 0; i < source.length; i++) {
    const ch = source[i], next = source[i + 1];
    if (line) { if (ch === "\n") { line = false; output += "\n"; } continue; }
    if (block) { if (ch === "*" && next === "/") { block = false; i++; } continue; }
    if (quote) {
      output += ch;
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === quote) quote = "";
      continue;
    }
    if (ch === "\"" || ch === "'") { quote = ch; output += ch; continue; }
    if (ch === "/" && next === "/") { line = true; i++; continue; }
    if (ch === "/" && next === "*") { block = true; i++; continue; }
    output += ch;
  }
  return output;
}
function parseLegacyObject(source, declaration) {
  const literal = stripComments(extractLiteral(source, declaration))
    .replace(/([{,]\s*)([A-Za-z_$][\w$]*)(\s*:)/g, '$1"$2"$3')
    .replace(/,\s*([}\]])/g, "$1");
  return JSON.parse(literal);
}
function parseLegacyJson(source, declaration) { return JSON.parse(extractLiteral(source, declaration)); }

const structures = parseLegacyJson(indicatorsSource, "STRUCTURES");
const outcomes = parseLegacyJson(indicatorsSource, "OUTCOMES");
const schoolRows = parseLegacyJson(schoolsSource, "AKLAN_SCHOOLS");
const starterEntries = parseLegacyObject(starterSource, "STARTER");
const aliases = parseLegacyObject(starterSource, "STARTER_ALIAS");
const importedAt = new Date().toISOString().slice(0, 10);
const sourceRepository = "antoninotolentino2022-boop/aklandedp";
const catalog = { metadata: { sourceRepository, sourceFiles: {
  "indicators.js": { blobSha: gitBlobSha(indicatorsSource), sourceSchoolYear: null }
}, importedAt, status: "source-preserved; requires policy/content review" }, outcomes, levels: structures };
const directory = { metadata: { sourceRepository, sourceFile: "schools.js", blobSha: gitBlobSha(schoolsSource),
  sourceSchoolYear: "SY 2024-2025", verificationStatus: "needs-review", importedAt },
  schools: schoolRows.map(([schoolId, name, district]) => ({ schoolId, name, district,
    sourceSchoolYear: "SY 2024-2025", verificationStatus: "needs-review" })) };
const narratives = { metadata: { sourceRepository, sourceFile: "starter.js", blobSha: gitBlobSha(starterSource),
  importedAt, note: "Starter narratives are editable examples, not verified school facts." }, aliases, entries: starterEntries };
const checks = { K6: structures.K6.length, K10: structures.K10.length, K12: structures.K12.length,
  SEC: structures.SEC.length, schools: schoolRows.length, districts: new Set(schoolRows.map(row => row[2])).size,
  starterNarratives: Object.keys(starterEntries).length, aliases: Object.keys(aliases).length };
if (checks.K6 !== 92 || checks.K10 !== 137 || checks.K12 !== 179 || checks.SEC !== 179 ||
  checks.schools !== 380 || checks.districts !== 19 || checks.starterNarratives !== 70) {
  throw new Error(`Unexpected migration counts: ${JSON.stringify(checks)}`);
}
await Promise.all([
  writeFile(resolve(outputDir, "indicator-catalog.json"), JSON.stringify(catalog, null, 2) + "\n"),
  writeFile(resolve(outputDir, "school-directory.json"), JSON.stringify(directory, null, 2) + "\n"),
  writeFile(resolve(outputDir, "starter-narratives.json"), JSON.stringify(narratives, null, 2) + "\n")
]);
console.log("Legacy migration validated:", checks);
