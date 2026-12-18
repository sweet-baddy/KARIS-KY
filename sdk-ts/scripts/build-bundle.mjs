#!/usr/bin/env node

/**
 * Build a minimal browser bundle of the SDK and report its size.
 * Used to verify:
 * 1. The SDK is bundleable without errors
 * 2. Bundle size stays within budget
 * 3. No server-only dependencies are included
 */

import esbuild from "esbuild";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const packageRoot = path.resolve(__dirname, "..");

const bundleOutPath = path.join(packageRoot, "dist", "bundle.js");
const bundleMinPath = path.join(packageRoot, "dist", "bundle.min.js");
const sizeReportPath = path.join(packageRoot, ".bundle-size.json");

// Size budget in bytes (50 KB)
const SIZE_BUDGET_BYTES = 50 * 1024;

console.log("Building browser bundle...\n");

try {
  // Build unminified bundle for analysis
  const unminifiedResult = await esbuild.build({
    entryPoints: [path.join(packageRoot, "dist", "index.js")],
    bundle: true,
    format: "esm",
    outfile: bundleOutPath,
    minify: false,
    sourcemap: true,
    external: [],
    // Reject any require() calls that would indicate Node.js-specific code
    plugins: [
      {
        name: "forbid-node-builtins",
        setup(build) {
          build.onResolve({ filter: /^(fs|path|http|https|net|stream|crypto|os|events)$/ }, () => {
            return {
              errors: [
                {
                  text: `Attempted to import a Node.js built-in module. This should not happen in a browser bundle. The SDK should not depend on Node-only APIs.`,
                },
              ],
            };
          });
        },
      },
    ],
  });

  if (unminifiedResult.errors.length > 0) {
    console.error("❌ Bundle build failed:");
    unminifiedResult.errors.forEach((e) => console.error(`   ${e.text}`));
    process.exit(1);
  }

  // Build minified version
  const minifiedResult = await esbuild.build({
    entryPoints: [path.join(packageRoot, "dist", "index.js")],
    bundle: true,
    format: "esm",
    outfile: bundleMinPath,
    minify: true,
    sourcemap: false,
    external: [],
  });

  if (minifiedResult.errors.length > 0) {
    console.error("❌ Minified bundle build failed:");
    minifiedResult.errors.forEach((e) => console.error(`   ${e.text}`));
    process.exit(1);
  }

  // Check file sizes
  const unminifiedSize = fs.statSync(bundleOutPath).size;
  const minifiedSize = fs.statSync(bundleMinPath).size;

  console.log("✓ Bundle built successfully");
  console.log(`  Unminified: ${(unminifiedSize / 1024).toFixed(2)} KB`);
  console.log(`  Minified:   ${(minifiedSize / 1024).toFixed(2)} KB`);
  console.log(`  Budget:     ${(SIZE_BUDGET_BYTES / 1024).toFixed(2)} KB`);

  // Check against budget
  if (minifiedSize > SIZE_BUDGET_BYTES) {
    const overage = minifiedSize - SIZE_BUDGET_BYTES;
    const percent = ((overage / SIZE_BUDGET_BYTES) * 100).toFixed(1);
    console.error(`\n❌ Bundle exceeds size budget by ${(overage / 1024).toFixed(2)} KB (+${percent}%)`);
    process.exit(1);
  }

  console.log(
    `\n✓ Bundle within budget (${((minifiedSize / SIZE_BUDGET_BYTES) * 100).toFixed(1)}% of limit)`
  );

  // Save size report for CI tracking
  const report = {
    timestamp: new Date().toISOString(),
    unminifiedBytes: unminifiedSize,
    minifiedBytes: minifiedSize,
    budgetBytes: SIZE_BUDGET_BYTES,
    percentOfBudget: (minifiedSize / SIZE_BUDGET_BYTES) * 100,
  };

  fs.writeFileSync(sizeReportPath, JSON.stringify(report, null, 2));
  console.log(`\n📊 Size report saved to: ${path.relative(packageRoot, sizeReportPath)}`);

  process.exit(0);
} catch (err) {
  console.error("❌ Bundle build failed with error:");
  console.error(err.message);
  process.exit(1);
}
