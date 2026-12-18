#!/usr/bin/env node
/** Audit deterministic mini-tool package and text-file size limits. */

import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

const MIB = 1024 * 1024;
const ZIP_LIMIT = 10 * MIB;
const ZIP_RECOMMENDED = 2 * MIB;
const TEXT_FILE_WARNING = 2 * MIB;
const TEXT_TOTAL_WARNING = 5 * MIB;
const TEXT_SUFFIXES = new Set([".html", ".css", ".js", ".json"]);

function formatSize(size) {
  return `${(size / MIB).toFixed(2)} MiB`;
}

function walkDirectory(root) {
  const files = [];
  function walk(current) {
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      if (entry.name === ".git") continue;
      const target = path.join(current, entry.name);
      if (entry.isDirectory()) walk(target);
      else if (entry.isFile()) files.push(target);
    }
  }
  walk(root);
  return files;
}

function auditDirectory(root) {
  const errors = [];
  const warnings = [];
  const files = walkDirectory(root);
  let textTotal = 0;

  for (const file of files) {
    if (!TEXT_SUFFIXES.has(path.extname(file).toLowerCase())) continue;
    const size = fs.statSync(file).size;
    const name = path.relative(root, file).split(path.sep).join("/");
    textTotal += size;
    if (size > TEXT_FILE_WARNING) {
      warnings.push(`${name}: text file is ${formatSize(size)}; review parse and memory cost`);
    }
  }
  if (textTotal > TEXT_TOTAL_WARNING) {
    warnings.push(`uncompressed HTML/CSS/JS/JSON total is ${formatSize(textTotal)}; review for embedded databases or generated content`);
  }
  return { errors, warnings, count: files.length };
}

export function auditZip(file) {
  const errors = [];
  const warnings = [];
  const size = fs.statSync(file).size;
  if (size > ZIP_LIMIT) errors.push(`${path.basename(file)}: zip is ${formatSize(size)}; hard limit is 10 MiB`);
  else if (size > ZIP_RECOMMENDED) warnings.push(`${path.basename(file)}: zip is ${formatSize(size)}; recommended target is 2 MiB`);
  if (!size) errors.push("empty ZIP");
  if (errors.length) return { errors, warnings, count: 0 };
  const info = flag => execFileSync("zipinfo", [flag, file], {
    encoding: "utf8", env: { ...process.env, LC_ALL: "C" },
  });
  const entries = info("-1").split("\n").filter(Boolean);
  const totals = info("-t").match(/(\d+) bytes? uncompressed/);
  if (!totals) throw new Error("Cannot read uncompressed ZIP size");
  if (Number(totals[1]) > 30 * MIB) errors.push("uncompressed ZIP exceeds 30 MiB");
  if (entries.length > 2000) errors.push("ZIP exceeds 2000 entries");
  if (!entries.includes("index.html") || entries.filter(e => /\.html$/i.test(e)).length !== 1) {
    errors.push("ZIP requires a single root index.html");
  }
  if (new Set(entries).size !== entries.length) errors.push("duplicate ZIP entries");
  if (entries.some(e => /^(\/|[a-z]:)|\\|(^|\/)(\.\.|node_modules|\.git)(\/|$)|\.map$/i.test(e))) {
    errors.push("invalid ZIP path or development file");
  }
  if (/^l[rwx-]{9}/m.test(info("-l"))) errors.push("symlink in ZIP");
  if (!errors.length) execFileSync("unzip", ["-tqq", file], { stdio: "pipe" });
  return { errors, warnings, count: entries.length };
}

function main() {
  const target = process.argv[2];
  if (!target) {
    console.error("Usage: node audit_artifact.mjs <artifact-directory-or-zip>");
    return 2;
  }
  const resolved = path.resolve(target);
  if (!fs.existsSync(resolved)) {
    console.error(`ERROR: path not found: ${resolved}`);
    return 2;
  }

  let result;
  try {
    result = fs.statSync(resolved).isDirectory()
      ? auditDirectory(resolved)
      : auditZip(resolved);
  } catch (error) {
    console.error(`ERROR: cannot inspect ${resolved}: ${error.message}`);
    return 2;
  }

  for (const message of result.errors) console.log(`ERROR: ${message}`);
  for (const message of result.warnings) console.log(`WARN: ${message}`);
  if (result.errors.length) {
    console.log(`FAILED: ${result.errors.length} error(s), ${result.warnings.length} warning(s)`);
    return 1;
  }
  const unit = fs.statSync(resolved).isDirectory() ? "file(s)" : "ZIP entries (including directories)";
  console.log(`PASS: ${result.count} ${unit}, ${result.warnings.length} warning(s)`);
  return 0;
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) process.exitCode = main();
