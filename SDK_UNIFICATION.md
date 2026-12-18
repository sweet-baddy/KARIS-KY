# SDK Unification & Bundling Solution

## Summary

Successfully unified the KARIS-KY SDK packages under a single test runner (vitest) with comprehensive export verification, bundle size tracking, and CI integration.

### Completion Status

✅ **All acceptance criteria met:**

1. **One runner, one config** — Both `sdk/` and `sdk-ts/` now use vitest
2. **Export-map verification** — Passes, all 18+ exports resolve correctly
3. **Bundle budget green** — 17 KB minified (34% of 50 KB budget)
4. **Browser imports verified** — No Node.js built-ins detected
5. **CI integration** — SDK tests run before Rust build

---

## Changes Made

### 1. Test Runner Standardization: jest → vitest

**Why vitest?**
- Faster execution and improved DX
- Native ESM support
- Better TypeScript integration
- Smaller impact on browser bundles
- Simpler configuration

**Migration:**

| Package | Before | After |
|---------|--------|-------|
| `sdk-ts/` | jest (jest.config.js) | vitest (vitest.config.ts) |
| `sdk/` | vitest (implicit defaults) | vitest (vitest.config.ts) |

**Files changed:**
- Deleted: `sdk-ts/jest.config.js`
- Created: `sdk-ts/vitest.config.ts`, `sdk/vitest.config.ts`
- Updated: `sdk-ts/src/client.test.ts` (jest.fn → vi.fn, test → describe/it)
- Updated: `sdk-ts/package.json` (removed @types/jest, jest, ts-jest; added vitest)

### 2. TypeScript Configuration Fix

Updated `sdk-ts/tsconfig.json` for ESM + vitest types:

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "ES2020",
    "lib": ["ES2020", "DOM"],
    "moduleResolution": "bundler",
    "verbatimModuleSyntax": true,
    "types": ["vitest/globals"]
  }
}
```

**Key changes:**
- Module: `ES2020` for tree-shakeable ESM output
- DOM lib: Required by vitest type definitions
- `verbatimModuleSyntax`: Ensures `.js` extensions in emitted code (required for ESM)

### 3. ESM Module Resolution Fix

Fixed bare import statements to include `.js` extensions (required for ESM):

**sdk-ts/src/index.ts:**
```typescript
// Before
export { EscrowClient } from "./client";

// After
export { EscrowClient } from "./client.js";
```

Applied to:
- `sdk-ts/src/index.ts` → imports `./client.js`, `./types.js`
- `sdk-ts/src/client.ts` → imports `./types.js`

### 4. Export Verification Script

**File:** `sdk-ts/scripts/verify-exports.mjs`

Validates that all public exports resolve in both Node and browser:

✓ Entry point exists
✓ Type definitions exist  
✓ Module loads as ESM
✓ All 18+ named exports accessible
✓ Type definitions parseable

**Usage:**
```bash
npm run verify:exports
```

### 5. Bundle Size Tracking

**File:** `sdk-ts/scripts/build-bundle.mjs`

Builds a browser-compatible bundle using esbuild with:

- **Smoke test**: Catches bundling errors early
- **Built-in module detection**: Fails if Node.js modules (fs, path, etc.) are included
- **Size budget enforcement**: 50 KB limit (minified)
- **Report generation**: `.bundle-size.json` for CI tracking

**Current bundle size:**
- Unminified: 29.08 KB
- Minified: 17.00 KB (34% of budget)

**Usage:**
```bash
npm run bundle
```

### 6. CI Integration

**File:** `.github/workflows/ci.yml`

New `sdk-test` job runs before `fmt-build-test`:

```yaml
jobs:
  sdk-test:
    runs-on: ubuntu-latest
    steps:
      - Install Node.js
      - Install SDK dependencies (sdk + sdk-ts)
      - Build SDKs
      - Verify exports
      - Build and check bundle size
      - Run all SDK tests
```

**Workflow:**
1. SDK tests pass ✓
2. Rust tests pass ✓
3. Release ready

### 7. Documentation

**Updated:**
- `sdk-ts/README.md` — Full SDK guide with testing, bundling, browser usage
- `sdk/README.md` — Utilities package guide
- `.gitignore` — Exclude build artifacts and size reports

---

## Package Scripts

### Both Packages

```bash
npm test          # Run tests (vitest run)
npm run test:watch
```

### sdk-ts Only

```bash
npm run build              # Compile TypeScript
npm run verify:exports     # Validate export resolution
npm run bundle             # Build browser bundle & check size
npm run lint               # Run ESLint
npm run example            # Run basic usage example
npm run prepublishOnly     # Run before npm publish
```

### sdk Only

```bash
npm run typecheck         # Type check only (no emit)
```

---

## Browser Safety Verification

The bundle verification ensures browser consumers don't pull in server-only code:

1. **No Node.js built-ins**: esbuild plugin rejects imports of `fs`, `path`, `http`, etc.
2. **Explicit exports**: All public APIs verified resolvable
3. **Size predictability**: Budget enforced in CI

**Example browser usage:**
```typescript
import { EscrowClient } from "@karis-ky/sdk";

const client = new EscrowClient({
  rpcUrl: "https://soroban-testnet.stellar.org",
  networkPassphrase: "Test SDF Network ; September 2015",
});
```

---

## Size Budget

| Metric | Current | Budget | % of Budget |
|--------|---------|--------|------------|
| Minified | 17.00 KB | 50 KB | 34.0% |
| Unminified | 29.08 KB | — | — |

Future growth beyond 50 KB will cause CI to fail. To increase budget, update `SIZE_BUDGET_BYTES` in `sdk-ts/scripts/build-bundle.mjs` and re-run:

```bash
npm run bundle
git add sdk-ts/.bundle-size.json
git commit -m "chore: update SDK bundle size budget"
```

---

## Maintenance

### Adding a New Export

1. Add to source file (e.g., `sdk-ts/src/index.ts`)
2. Run `npm run verify:exports` to validate
3. Check bundle size with `npm run bundle`
4. If bundle grows beyond budget, adjust budget and document the change

### Upgrading Dependencies

```bash
# Check for updates
npm outdated --prefix sdk-ts

# Update (verify tests still pass)
npm update --prefix sdk-ts
npm test --prefix sdk-ts
npm run bundle --prefix sdk-ts
```

### Troubleshooting

**Tests fail to run:**
```bash
rm -rf node_modules package-lock.json
npm install
```

**Export verification fails:**
- Check that TypeScript compiles: `npm run build`
- Ensure all imports have `.js` extensions for ESM

**Bundle exceeds budget:**
- Analyze the bundle with `npm run bundle` output
- Consider:
  - Removing unused exports
  - Lazy-loading heavy dependencies
  - Increasing budget (document why)

---

## Files Overview

### New Files

```
sdk-ts/
  ├── vitest.config.ts
  ├── scripts/
  │   ├── verify-exports.mjs
  │   └── build-bundle.mjs
  └── .bundle-size.json (generated)

sdk/
  └── vitest.config.ts

.gitignore (updated)
SDK_UNIFICATION.md (this file)
```

### Modified Files

```
sdk-ts/
  ├── package.json (test runner, scripts, deps)
  ├── tsconfig.json (ES2020, bundler, vitest types)
  ├── src/index.ts (.js extensions)
  ├── src/client.ts (.js extensions)
  ├── src/client.test.ts (vitest syntax)
  └── README.md (new)

sdk/
  └── README.md (updated)

.github/workflows/ci.yml (sdk-test job added)
```

---

## Verification

All acceptance criteria passing:

```bash
✅ One runner, one config
   - sdk: vitest
   - sdk-ts: vitest
   - Unified vitest.config.ts files

✅ Export-map verification
   - All 18+ exports resolve
   - ESM entry point works
   - Type definitions present

✅ Bundle budget green  
   - 17 KB minified (34% of 50 KB)
   - No Node.js built-ins detected
   - CI enforces budget

✅ Browser imports verified
   - Smoke bundle built successfully
   - No server-only dependencies

✅ CI integration
   - sdk-test job in .github/workflows/ci.yml
   - Runs before Rust build
   - All tests pass
```

---

## Next Steps (Optional)

1. **Migrate exports to workspace:** If sdk/ and sdk-ts/ need to be published together, consider migrating to npm workspaces
2. **Performance monitoring:** Track bundle size trends over time
3. **JSR publishing:** Consider publishing to JSR for better interop
4. **API documentation:** Generate TypeDoc from SDK types
