import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

import { CHURCHES_BY_ID } from '../src/data/churches.js';
import { pickHero } from '../src/lib/calendar-page.js';
import { buildFeastIndex } from '../src/lib/feasts.js';

const root = new URL('../saints/', import.meta.url);

test('one saint at most leads a church’s day', () => {
  const led = new Map();
  for (const slug of readdirSync(root)) {
    const raw = readFileSync(new URL(`${slug}/saint.json`, root), 'utf8');
    if (!raw.includes('"leads"')) continue;
    for (const a of JSON.parse(raw).attestations.filter((x) => x.leads)) {
      const day = `${a.church} ${a.feast.month}-${a.feast.day}`;
      assert.equal(led.get(day), undefined, `${day}: ${led.get(day)} and ${slug}`);
      led.set(day, slug);
    }
  }
  assert.equal(led.get('romanian 12-6'), 'nicholas-of-myra');
  assert.equal(led.get('russian 12-6'), 'nicholas-of-myra');
});

test('the saint who leads a day opens it, in the church that says so and on its own date', () => {
  const att = (church, calendar, leads) => ({
    church, status: 'venerated', feast: { month: 12, day: 6, calendar }, ...(leads && { leads }),
  });
  const lead = {
    slug: 'zed',
    attestations: [att('romanian', 'revised-julian', true), att('russian', 'julian', true), att('greek', 'revised-julian')],
  };
  const rival = {
    slug: 'abe', image: 'x', hymned: ['romanian', 'russian', 'greek'],
    attestations: lead.attestations.map(({ leads, ...rest }) => rest),
  };
  const saints = [rival, lead];
  const bySlug = new Map(saints.map((s) => [s.slug, s]));
  const index = buildFeastIndex(saints, 2026, CHURCHES_BY_ID);
  const heroOf = (iso, church) =>
    pickHero(iso, index.get(iso).filter((e) => e.church === church), bySlug, church);

  assert.equal(heroOf('2026-12-06', 'romanian'), 'zed');
  assert.equal(heroOf('2026-12-19', 'russian'), 'zed');
  assert.equal(heroOf('2026-12-06', 'greek'), 'abe', 'nobody leads there');
});
