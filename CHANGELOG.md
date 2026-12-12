# Release notes

## hashery@4.0.0 — 2026-12-12

Correct the 32-bit FNV-1 hash and map number slots from every selected hash digit.

### ⚠ BREAKING CHANGES
- Correct the 32-bit FNV-1 multiply so the hash matches the reference vectors (#127)
  Migration: Recompute stored FNV-1 hashes, cache keys, and slot assignments with version 4.0.0.

  ```js
  import { FNV1 } from "hashery";

  const bytes = new TextEncoder().encode("hello");
  // 3.0.6 returns a9b7cf6f. 4.0.0 returns b6fa7167.
  console.log(new FNV1().toHashSync(bytes));
  ```

- Use every selected hash digit in `toNumber()` and `toNumberSync()` (#130)
  Migration: Keep each stored experiment assignment, or copy shard records before you switch readers.

  A fractional range is allowed. A `0x` prefix counts toward `hashLength`. A prefix with no digits returns `min`.

  ```ts
  import { Hashery } from "hashery";

  const hashery = new Hashery();
  // 3.0.6 returns 1000. 4.0.0 returns 1120.
  await hashery.toNumber(
    { userId: "user@example.com" },
    { min: 1000, max: 1255 },
  );
  ```

### Bug Fixes
- security - vite 8.3.8 (GHSA-p4f5-76q4-ffq7) (#128)
- security - pin ws 8.23.0 for CVE-2026-140009 (#131)
- security - minimatch (CVE-2026-140008) (#132)

  The published package does not contain `vite`, `ws`, or `minimatch`. The lockfile has `ws@8.23.1` and `minimatch@11.0.9`. Later chores remove the `ws` override.

### Internal
- sync defense-in-depth files from agentic (#135)
- update the ws override to 8.23.1 (#136)
- upgrade code quality dependencies (#137)
- upgrade TypeScript and build tooling (#138)
- upgrade pnpm to 12.26.0 (#139)
- upgrade GitHub Actions (#140)
- upgrade the Dev Container image (#141)
- upgrade hookified to 3.2.0 (#142)
- upgrade docula to 3.0.3 (#143)
- upgrade dotenv to 18.0.10 (#144)
- upgrade tinybench to 6.2.5 (#145)
- upgrade wrangler to 4.171.0 (#146)
- remove the ws override (#147)

### Contributors
- @jaredwray (19)
- @bardrop (3)

### Full List of Changes
- Use Math.imul in FNV-1 so hashes match the reference vectors by @bardrop in #127
- fix: security - vite 8.3.8 (GHSA-p4f5-76q4-ffq7) by @jaredwray in #128
- fix: use all the bits of the hash in toNumber and toNumberSync by @bardrop in #130
- fix: security - ws (CVE-2026-140009) by @jaredwray in #131
- fix: security - minimatch (CVE-2026-140008) by @jaredwray in #132
- root - chore: sync defense-in-depth files from agentic by @jaredwray in #135
- root - chore: update ws override by @jaredwray in #136
- root - chore: upgrade code quality dependencies by @jaredwray in #137
- root - chore: upgrade TypeScript and build tooling by @jaredwray in #138
- root - chore: upgrade package manager tooling by @jaredwray in #139
- root - chore: upgrade GitHub Actions by @jaredwray in #140
- root - chore: upgrade Dev Container images by @jaredwray in #141
- root - chore: upgrade hookified by @jaredwray in #142
- root - chore: upgrade docula by @jaredwray in #143
- root - chore: upgrade dotenv by @jaredwray in #144
- root - chore: upgrade tinybench by @jaredwray in #145
- root - chore: upgrade wrangler by @jaredwray in #146
- root - chore: remove ws override by @jaredwray in #147

**Full diff:** https://github.com/jaredwray/hashery/compare/v3.0.6...v4.0.0
