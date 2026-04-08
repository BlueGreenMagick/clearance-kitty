## Instructions
- Before working on a task, read README.md to understand the project.

## Project Structure

```
src/
  index.ts         # Public API — exports types and defineConfig()
  types.ts         # All TypeScript types for ClearanceKitConfig, rules, policies, etc.
  internal-types.ts # Raw plist-level types (RawFAAPolicy, RawAppProtection, etc.)
  transform.ts     # Transforms ClearanceKitConfig into raw plist types
  generator.ts     # Plist generation logic
  plist.ts         # Plist serialization utilities
  cli.ts           # CLI entrypoint (clearance-kitty binary)
```

## Tools & Commands

**Toolchain:** mise, pnpm, biome (formatter & linter), tsdown (build), vitest (tests)

```bash
pnpm build       # Build with tsdown (outputs to dist/)
pnpm format      # Format code with biome
pnpm lint        # Lint with biome
pnpm lint:fix    # Fix lints and formatting
pnpm check       # Run type check
```
