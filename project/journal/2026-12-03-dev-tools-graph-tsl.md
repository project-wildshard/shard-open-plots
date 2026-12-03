# sdk 0.9.14, the 13 graphs in TSL, the author lint extend (meta DEV-TOOLS DT3c)

- `wildshard upgrade` to 0.9.14: `namedMeshMap('colourOrVertex')` and
  `effectState` in `graph()` close the gaps that held the five landmark
  and poster graphs and the two pool graphs.
- The 13 `data/*.graph.json` files are TSL now, compiled by `graph()`:
  generators/ruledGraphs.ts ports src/scripts/open-plots/ruled-graphs.py
  (paving, kit, kitPlanks, landmark and its Dusk, Noon and Crimson
  lights), and generators/lightGraphs.ts writes the hand-made ones
  (glowFlicker, poolFlicker, poolStreaks, lava, lagoon, poster). The
  JSON files and the Python script that wrote seven of them are gone.
- Proof, per graph: each TSL graph against the JSON it replaces has the
  same params, model, effectState and stages, every stage output the
  same expression tree, and the same node count (glow 93, pools 62 and
  133, poster 2, paving 57, kit and kitPlanks 158, landmarks 39 and 48,
  lava 45, lagoon 41); only node ids and key order differ. Built before
  and after (build:shards' six products): every graph in the built
  output is the same tree, every image and binary is byte-identical,
  and only hashes and graph-blob byte counts moved.
- `.oxlintrc.author.json` is the 5-line extend, every author rule on;
  pnpm lint and the type-aware lint `wildshard check` runs are clean.

## The poster test read a node id (ci 47070030417)

The conversion's push went red in author-tests: the poster test asked
for the hand graph's node id `picture`, and graph() names its nodes
n0, n1, ... The look is the same, so the test now asks that some node
reads the mesh map named colourOrVertex, at any id.

Its build-twice and products jobs stay red on the tile bake: sdk
0.9.13's same-bytes pass left each tile row on the old PNG's bytes.
That fix is in sharddev (fix(sdk): packed images lower their tile
rows); this repo goes green on the SDK release after it and its bump.
