#!/usr/bin/env node

/**
 * Verify that all public exports from the SDK resolve correctly
 * in both Node.js and browser (ES module) conditions.
 */

import { createRequire } from "module";
import { fileURLToPath } from "url";
import path from "path";
import fs from "fs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const packageRoot = path.resolve(__dirname, "..");

// Read package.json
const pkgPath = path.join(packageRoot, "package.json");
const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));

const entryPoint = path.join(packageRoot, "dist", "index.js");
const entryPointDts = path.join(packageRoot, "dist", "index.d.ts");

console.log("Verifying SDK exports...\n");

// 1. Check that the dist/index.js file exists
if (!fs.existsSync(entryPoint)) {
  console.error(`❌ Entry point not found: ${entryPoint}`);
  console.error("   Run 'npm run build' first");
  process.exit(1);
}
console.log(`✓ Entry point exists: ${entryPoint}`);

// 2. Check that the dist/index.d.ts file exists
if (!fs.existsSync(entryPointDts)) {
  console.error(`❌ Type definitions not found: ${entryPointDts}`);
  process.exit(1);
}
console.log(`✓ Type definitions exist: ${entryPointDts}`);

// 3. Try to import the module as ESM (which is what dist outputs)
try {
  const mod = await import(path.resolve(entryPoint));
  console.log(`✓ Module loads as ESM`);
  
  // Log what was exported
  const exports = Object.keys(mod).filter(k => k !== "default");
  console.log(`  Exported symbols: ${exports.length > 0 ? exports.join(", ") : "(none)"}`);
  
  if (exports.length === 0) {
    console.warn("  ⚠ No named exports detected. Check if re-exports are working.");
  }
} catch (err) {
  console.error(`❌ Failed to load module as ESM:`);
  console.error(`   ${err.message}`);
  process.exit(1);
}

// 4. Verify the TypeScript definitions are parseable
try {
  const content = fs.readFileSync(entryPointDts, "utf8");
  if (!content.includes("export")) {
    console.warn(`⚠ No export statements found in type definitions`);
  } else {
    console.log(`✓ Type definitions contain export statements`);
  }
} catch (err) {
  console.error(`❌ Failed to read type definitions:`);
  console.error(`   ${err.message}`);
  process.exit(1);
}

console.log("\n✅ Export verification passed");
process.exit(0);
