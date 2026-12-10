# Why ten open plots have no prod pin

HOST-AUDIT, lane ha-sdk. Ten of the 0.0.5 r5 prod uploads (ember-forge, fossil-badlands, frostline-peaks,
jungle-ziggurat, lantern-bayou, mosslight-ruins, night-market, patchwork-fairground, saltwind-lighthouse, sky-harbor)
went live, but engine's shard-pin refused each after 40 minutes: "0.0.5 at cook 1.39.0 404".

The upload wasn't at fault. The box runs one cook worker, and it follows staging's build. At 20:25Z it restarted on
v0.1.132 (`admin.mjs status production`: build dc3aa845, since 20:25). Production's signed release still named
v0.1.131's cook (7a449209). These ten went up after 20:25, so they were cooked at v0.1.132's cook (002713, a 200 at
staging's address) and never at production's (404). The three uploaded before then (alien-plain, clockwork-canyon,
coral-drift) were cooked at both and pinned.

Nothing cooks a new head at an older cook, so a re-dispatch can't help until production runs the box's build. The
coordinator's rule from this: upload only while staging and production run the same engine release. Once v0.1.133 is
live on both, its cook covers every head and the ten shard-pins go again.

## After v0.1.133 (2026-12-10)

v0.1.133 went live on both channels at about 00:48Z, one cook (002713) for both. All ten passed the cooked-index
check at production's cook, and their shard-pins went again by hand in two batches of five (the sweep doesn't retry
a pin that already failed). All ten succeeded. Then Sky Race, Starfall Observatory (0.0.5 r5) and Thin Ice (0.0.5 r6)
went up to prod together at the green tip 389b7b8 and pinned. Desert Ruin r5 pinned too, once staging's grid
placed it (api-server journal 2026-12-10-staging-grid-hidden-plots.md). That's all 17 open plots at 0.0.5 on prod,
each with an engine pin branch.
