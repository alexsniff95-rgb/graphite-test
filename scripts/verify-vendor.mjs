// Verifies vendor/devin-ds-kit.tgz against its committed SHA-512 checksum and
// the integrity recorded in package-lock.json. Uses Node built-ins only so it
// can run before dependencies are installed.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const tarballPath = "vendor/devin-ds-kit.tgz";
const checksumPath = `${tarballPath}.sha512`;
const lockKey = "node_modules/@devin/ds-kit";

function fail(message) {
  console.error(`verify-vendor: ${message}`);
  process.exit(1);
}

function read(path) {
  try {
    return readFileSync(join(root, path));
  } catch (error) {
    fail(`cannot read ${path}: ${error.message}`);
  }
}

const digest = createHash("sha512").update(read(tarballPath)).digest();
const actualHex = digest.toString("hex");

const [expectedHex, fileName] = read(checksumPath).toString("utf8").trim().split(/\s+/);
if (fileName !== "devin-ds-kit.tgz" || !/^[0-9a-f]{128}$/.test(expectedHex ?? "")) {
  fail(`${checksumPath} must contain "<sha512 hex>  devin-ds-kit.tgz"`);
}
if (actualHex !== expectedHex) {
  fail(
    `${tarballPath} does not match ${checksumPath}\n  expected ${expectedHex}\n  actual   ${actualHex}`,
  );
}

let lock;
try {
  lock = JSON.parse(read("package-lock.json").toString("utf8"));
} catch (error) {
  fail(`cannot parse package-lock.json: ${error.message}`);
}
const lockIntegrity = lock.packages?.[lockKey]?.integrity;
const expectedIntegrity = `sha512-${digest.toString("base64")}`;
if (lockIntegrity !== expectedIntegrity) {
  fail(
    `package-lock.json integrity for ${lockKey} does not match ${tarballPath}\n  expected ${expectedIntegrity}\n  actual   ${lockIntegrity}\n` +
      `If the tarball was intentionally updated, run: npm install --ignore-scripts ./${tarballPath}`,
  );
}

console.log(`verify-vendor: ${tarballPath} OK (sha512 ${actualHex.slice(0, 16)}…)`);
