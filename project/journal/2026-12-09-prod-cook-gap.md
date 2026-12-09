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
