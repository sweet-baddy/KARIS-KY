# KARIS-KY Escrow SDK

TypeScript SDK for the karis-ky escrow smart contract on Stellar Soroban.

## Usage

### Installation

```bash
npm install @karis-ky/sdk
```

### Import

```typescript
import {
  EscrowClient,
  EscrowStatus,
  classifyError,
} from "@karis-ky/sdk";
```

## Development

### Project Structure

This SDK is published as a standard npm package. The build output is in `dist/`:

- `dist/index.js` — ES Module entry point
- `dist/index.d.ts` — Type definitions
- All sources transpiled to ES2020

### Testing

We standardize on **vitest** as the test runner for all SDK packages.

```bash
npm test                # Run tests once
npm run test:watch     # Run tests in watch mode
```

### Building

```bash
npm run build          # Compile TypeScript
```

### Export Verification

Verifies that all public exports resolve correctly in both Node and browser (ES module) conditions.

```bash
npm run verify:exports
```

This validates:
- Entry point exists (`dist/index.js` and `dist/index.d.ts`)
- Module loads as ESM
- All named exports are available
- Type definitions are parseable

### Bundle Verification

Builds a minimal browser bundle and checks it against a size budget (50 KB minified).

```bash
npm run bundle
```

This:
- Builds an unminified and minified bundle using esbuild
- Verifies no Node.js built-in modules are included
- Fails the build if the bundle exceeds 50 KB
- Saves a `.bundle-size.json` report for CI tracking

## Architecture

### Single Test Runner (vitest)

Both `sdk/` and `sdk-ts/` use **vitest** with consistent configuration:

- **Environment**: Node.js (no DOM/browser globals by default)
- **Globals**: Enabled (`describe`, `it`, `expect` available without imports)
- **Config**: `vitest.config.ts` in each package root

Vitest was chosen over jest for:
- Faster execution and improved DX
- Native ESM support
- Better integration with TypeScript
- Smaller bundle impact

### Export Map & Type Verification

Every public export is verified to resolve correctly:

1. **Build verification**: TypeScript compiles all types
2. **ESM resolution**: Module loads as ESM and exports are accessible
3. **Type definitions**: `.d.ts` files are generated and validated

### Bundle & Size Tracking

The SDK builds a browser-compatible bundle to verify:

1. **No Node.js dependencies**: The bundle fails if it tries to import built-in modules like `fs`, `path`, etc.
2. **Size budget**: Minified bundle must stay ≤ 50 KB (currently ~17 KB)
3. **Smoke test**: Catches bundling errors early

The `.bundle-size.json` report is generated on each build and can be tracked in CI.

## CI Integration

The `.github/workflows/ci.yml` includes:

- **SDK test job** (`sdk-test`) that:
  - Installs dependencies
  - Builds both SDKs
  - Verifies exports
  - Checks bundle size
  - Runs all tests
- Runs before the main Rust build

## Browser Usage

The SDK is designed to be safe for browser consumers. The bundle verification ensures:

- No server-only dependencies are pulled in
- Only ES module syntax is used
- Size impact is predictable and monitored

```typescript
// Browser-safe imports
import { EscrowClient } from "@karis-ky/sdk";

const client = new EscrowClient({
  rpcUrl: "https://soroban-testnet.stellar.org",
  networkPassphrase: "Test SDF Network ; September 2015",
});
```

## See Also

- `/sdk` — Utility functions (payout calculation)
- `/frontend` — Frontend consumer example
