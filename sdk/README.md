# KARIS-KY Escrow SDK — Utilities

Lightweight utility functions for the karis-ky escrow system.

## Usage

### Payout Calculation

Compute a pro-rata investor payout before claiming, using base units.

```typescript
import { computeProRataPayout } from "@karis-ky/escrow-sdk";

const payout = computeProRataPayout({
  contribution: "1000000000",
  totalPrincipal: "10050000000",
  effectiveYieldBps: 500,
});

console.log(payout.grossPayout); // bigint
```

Use the immutable `FundingCloseSnapshot.total_principal` as `totalPrincipal`, and the investor's effective yield (or the escrow base yield) as `effectiveYieldBps`. The result is a `bigint`; convert it only at the UI or serialization boundary.

## Testing

This package uses **vitest** (same as `/sdk-ts`).

```bash
npm test                # Run tests once
npm run test:watch     # Run tests in watch mode
```

## Build

TypeScript is emitted to ES modules; no build step is needed for consumption.

```bash
npm run typecheck      # Type check only
```
