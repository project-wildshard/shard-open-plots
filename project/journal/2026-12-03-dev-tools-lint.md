# sdk 0.9.13, the author lint base (meta DEV-TOOLS DT3b)

- Moved the sdk pins from 0.9.1 to 0.9.13 with `wildshard upgrade` (no
  codemods in between). 0.9.13 owns the author lint rules and ships the
  base `@wildshard/sdk/lint/author.json`. The upgrade re-stamped
  hero.json's look hash; check passes on all 18 outputs. CLAUDE.md,
  which the upgrade writes again, stays out (repo-kit dropped it).
- The config conversion waits. On the base, `no-hand-graph` refuses the
  13 `data/*.graph.json` imports in generators/shardfile.ts. Eight of
  them (glowFlicker, poolFlicker, poolStreaks, paving, kit, kitPlanks,
  lava, lagoon) can be written in TSL with `graph()` today, effectState
  spread on as the sdk's own fire does. Five can't: landmark and its
  Dusk, Noon and Crimson twins, and poster, read
  `meshMap` named `colourOrVertex`, and the sdk's `meshMap` export has
  no name. The bake keys the runtime colour binding off that name, so
  dropping it would change how the gate and the poster draw.
