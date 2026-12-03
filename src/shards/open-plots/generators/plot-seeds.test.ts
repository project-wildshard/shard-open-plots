// oxlint-disable-next-line import/no-nodejs-modules -- The bake's inputs are the checkout's own files.
import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import declared from '../outputs.json' with { type: 'json' };
import { readImagePixels, writeImagePixels } from '@wildshard/sdk/bake/image';
import { normalizeWorldGlb } from '@wildshard/sdk/bake/world';
import { ideaWorld } from './plotBake.mjs';

// DT3g: the moving lights' seeds (fireflies, steam, birds: kit.mjs `nextSeed`) belong to each plot's own build, so a
// plot bakes the same bytes alone as after other plots in the same process. Thin Ice draws Night Market's shared steam
// and its own birds, Alien Plain the shared steam between; the two smallest bakes (about 1 s each on a Mac).
test('a plot bakes the same world alone and after another plot in one process', async () => {
  const read = (path: string): Uint8Array => new Uint8Array(readFileSync(path));
  const bake = (slug: string): Promise<Uint8Array> => {
    const row = declared.outputs.find(output => output.slug === slug);
    if (row === undefined) throw new Error(`no output ${slug}`);
    return ideaWorld(row, read, { readImagePixels, writeImagePixels, normalizeWorldGlb });
  };
  const alone = await bake('open-plot-thin-ice');
  await bake('open-plot-alien-plain');
  const after = await bake('open-plot-thin-ice');
  expect(after.length).toBe(alone.length);
  expect(after.every((byte, at) => byte === alone[at])).toBe(true);
}, 20_000);
