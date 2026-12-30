#!/usr/bin/env node
/**
 * Nonprofit Social Networking Platform: Allowing Users and Organizations to Collaborate.
 * Copyright (C) 2023  ASCENDynamics NFP
 *
 * This file is part of Nonprofit Social Networking Platform.
 *
 * Nonprofit Social Networking Platform is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as published
 * by the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * Nonprofit Social Networking Platform is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU Affero General Public License for more details.
 *
 * You should have received a copy of the GNU Affero General Public License
 * along with Nonprofit Social Networking Platform.  If not, see <https://www.gnu.org/licenses/>.
 */
/**
 * Checks that source files carry the AGPL-3.0 license header.
 *
 * Usage:
 *   node scripts/check-license-headers.js            # check all tracked source files
 *   node scripts/check-license-headers.js --changed  # check only files changed vs. the merge base
 *
 * The --changed mode is intended for CI on pull requests, so new code is
 * checked without requiring a backfill of legacy files.
 */

const {execSync} = require("child_process");
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const HEADER_MARKER = "Allowing Users and Organizations to Collaborate";
const SOURCE_EXTENSIONS = new Set([
  ".ts",
  ".js",
  ".mjs",
  ".cjs",
  ".tsx",
  ".jsx",
]);
const SKIP_DIRECTORIES = new Set([
  "node_modules",
  "dist",
  "coverage",
  ".angular",
  ".git",
]);

function collectTrackedFiles() {
  const output = execSync("git ls-files", {cwd: ROOT, encoding: "utf8"});
  return output.split("\n").filter(Boolean);
}

function collectChangedFiles() {
  // Compare against the merge base with the default branch so only PR changes are checked.
  let base = process.env.GITHUB_BASE_REF
    ? `origin/${process.env.GITHUB_BASE_REF}`
    : "main";
  try {
    execSync(`git rev-parse --verify ${base}`, {cwd: ROOT, stdio: "ignore"});
  } catch {
    base = "HEAD";
  }
  const output = execSync(
    `git diff --name-only --diff-filter=AM ${base}...HEAD`,
    {
      cwd: ROOT,
      encoding: "utf8",
    },
  );
  return output.split("\n").filter(Boolean);
}

function hasLicenseHeader(filePath) {
  const absolute = path.join(ROOT, filePath);
  if (!fs.existsSync(absolute)) return false;
  const content = fs.readFileSync(absolute, "utf8");
  // Allow a shebang followed by the header block.
  const withoutShebang = content.replace(/^#![^\n]*\n/, "");
  return withoutShebang.includes(HEADER_MARKER);
}

function main() {
  const mode = process.argv.includes("--changed") ? "changed" : "all";
  const files =
    mode === "changed" ? collectChangedFiles() : collectTrackedFiles();

  const offenders = files.filter((file) => {
    const ext = path.extname(file);
    if (!SOURCE_EXTENSIONS.has(ext)) return false;
    if (file.split("/").some((part) => SKIP_DIRECTORIES.has(part)))
      return false;
    return !hasLicenseHeader(file);
  });

  if (offenders.length > 0) {
    console.error(`❌ Missing license header in ${offenders.length} file(s):`);
    for (const file of offenders) {
      console.error(`   - ${file}`);
    }
    console.error(
      "\nAdd the AGPL-3.0 header to each file. See any existing source file for the template.",
    );
    process.exit(1);
  }

  console.log(
    `✅ License header check passed (${mode} mode, ${files.length} file(s) scanned).`,
  );
}

main();
