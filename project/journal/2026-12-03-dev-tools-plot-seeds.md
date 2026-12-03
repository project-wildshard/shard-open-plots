# Moving-light seeds per plot build (meta DEV-TOOLS DT3g)

- nightMarket.mjs kept one module-level seed counter for its steam and
  fireflies, and every plot that borrows Night Market's builders drew
  from it. Sixteen more plot modules kept their own counter for their
  birds, motes and sparks. In one process the counters ran on across
  plots, so a plot's animation seeds hung on what was built before it:
  the full build (product workers bake several plots each) gave 16 of
  18 plots different seeds than a bake alone, and building a plot twice
  in one process changed it.
- Now kit.mjs owns the counters: `nextSeed(parts, name)` keys one
  golden-ratio sequence per name on the build's `parts`, and every
  writer has `seed(name)` (the four models hooks' own writers too).
  Each module keeps its own name, so a plot baked alone writes the same
  bytes as before (all 18 world GLBs byte-identical alone).
- In `pnpm build:shards` 16 plots' seeds change once, Night Market's
  among them (saltwind and the showcase template keep theirs): only the
  Glow and Pool marker colours; positions and corner counts are
  unchanged in every plot and order, so the still look holds. Two
  fixed builds came out identical.
- Guard: generators/plot-seeds.test.ts bakes Thin Ice, then Alien
  Plain, then Thin Ice again in one process and wants the same bytes
  (it fails on the old counters).
- test/open-plot-collision.test.ts builds eight Night Market layouts in
  one process and pinned each one's full hash, so rows 2 to 8 had the
  running counter baked in; they take the new per-build hashes (row 1,
  the first build, is unchanged).
