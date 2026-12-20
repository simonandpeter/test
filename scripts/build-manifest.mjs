#!/usr/bin/env node
/**
 * Discovers every folder under /saints, validates it, and regenerates
 * data/manifest.json, data/manifest.meta.json and data/mentions.json.
 *
 * The contract this enforces: adding a saint means adding one folder, and
 * nothing else is ever edited by hand. The corollary is that this script must
 * never skip a folder quietly. A saint that vanishes from the manifest because
 * of a typo is the worst failure this project has, so every problem is an
 * error, every error names its folder, and all of them are reported at once
 * rather than one run at a time.
 *
 * Warnings are different: they are for gaps in what we know (an image whose
 * licence has not been recorded), not for malformed data. Those are counted
 * into manifest.meta.json so the About page can publish them, because a
 * coverage gap that only the build sees is a coverage gap that never gets
 * filled.
 */

import { readdir, readFile, writeFile, mkdir } from 'node:fs/promises';
import { pickNameForms } from '../src/lib/saint-name.js';
import { existsSync, readFileSync } from 'node:fs';
import { imageSize } from 'image-size';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
// The 2020-12 build, not ajv's default draft-07 one: the schema uses
// dependentRequired, and draft-07 would ignore it rather than fail.
import Ajv from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';

import { CHURCHES_BY_ID } from '../src/data/churches.js';
import { isValidDate } from '../src/lib/jdn.js';
import { makeInterval, primaryCentury } from '../src/lib/dates.js';
import { regionOf } from '../src/lib/regions.js';
import { isPlaceholderSource, licenceIsSettled, requiresAttribution } from '../src/lib/licence.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SAINTS_DIR = path.join(ROOT, 'saints');
const DATA_DIR = path.join(ROOT, 'data');

export const SCHEMA_VERSION = 1;

/** Card thumbnails are the blurred placeholders make_thumbs.py writes. */
const thumbFor = (file) => file.replace(/\.(jpe?g|png)$/i, '') + '-thumb.jpg';

/**
 * The sharp, card-sized derivative make_thumbs.py writes beside the thumb
 * (2026-09-06). A carousel card is 150-300 CSS px and was being handed the
 * original: a median of 283 kB and up to 1.04 MB to draw a picture the width
 * of a thumbnail. The thumb itself is blurred by design and cannot stand in.
 */
const cardFor = (file) => file.replace(/\.(jpe?g|png)$/i, '') + '-card.jpg';

/**
 * The same picture at half that again (2026-09-12). `-card.jpg` is sized for
 * the widest card at two device pixels; a phone drawing a 150 CSS px card at
 * one was being handed all of it — 525 kB of pictures for a screenful showing
 * two, measured on the production build at 360 px
 * (`scripts/screenful-bytes.mjs`). Both are named in the markup's `srcset`
 * with the card's own width as `sizes`, so the browser chooses and the build
 * does not have to guess which reader it is talking to.
 */
const cardSmFor = (file) => file.replace(/\.(jpe?g|png)$/i, '') + '-card-sm.jpg';

/**
 * The picture the saint page and the Daily hero paint (2026-10-01). Those two
 * were being handed `src`, the original as fetched: a median of 283 kB at 939
 * px to draw a figure 328 CSS px wide, which on a 1.6 Mbps link completes 2.0
 * s after the 560 card does and 5.1 s after it at the largest icon in the
 * corpus. `HERO_W_PX` in make_thumbs.py has the cap and why it is on the
 * width.
 */
const heroFor = (file) => file.replace(/\.(jpe?g|png)$/i, '') + '-hero.jpg';

/**
 * The two caps make_thumbs.py writes the card derivatives at, on the *longer*
 * edge. Repeated here rather than read, because the script is Python and this
 * is the only arithmetic that needs them; `tests/manifest-image.test.mjs`
 * holds the pair to the pixels the files actually have, so a change to one
 * without the other fails rather than mis-declaring a `srcset`.
 */
const CARD_MAX_PX = 560;
const CARD_SM_MAX_PX = 280;

/** The hero cap, which is on the width — make_thumbs.py's `HERO_W_PX`. */
const HERO_W_PX = 1000;

/** The width a derivative capped at `longest` on its long edge really has. */
const derivedWidth = (width, height, longest) =>
  Math.max(1, Math.round(width * Math.min(1, longest / Math.max(width, height))));

/**
 * JSON.parse rejects a byte-order mark, and Windows editors add one freely —
 * PowerShell's Set-Content does it by default. A BOM carries no information
 * here, so failing a folder over one would be pedantry rather than validation.
 */
async function readJson(file) {
  return JSON.parse((await readFile(file, 'utf8')).replace(/^﻿/, ''));
}

/** Which location a card and the map's default view should use. */
const LOCATION_PREFERENCE = ['death', 'relics', 'see', 'ministry', 'birth'];

/** Feast (month, day) pairs carry no year, so "possible at all" is the test. */
function feastDayIsPossible({ calendar, month, day }) {
  for (let y = 2024; y < 2032; y++) {
    if (isValidDate(calendar, y, month, day)) return true;
  }
  return false;
}

function formatAjvError(err) {
  const at = err.instancePath || '(root)';
  if (err.keyword === 'additionalProperties') {
    return `${at}: unknown field "${err.params.additionalProperty}"`;
  }
  if (err.keyword === 'enum') {
    return `${at}: ${err.message} (${err.params.allowedValues.join(', ')})`;
  }
  if (err.keyword === 'required') {
    return `${at}: missing required field "${err.params.missingProperty}"`;
  }
  return `${at}: ${err.message}`;
}

/**
 * Runs every check and returns what it found rather than printing or exiting,
 * so the failure modes can be asserted in tests. Reporting and the exit code
 * are the CLI's job, at the bottom of this file.
 */
export async function build({ saintsDir = SAINTS_DIR, dataDir = DATA_DIR, write = true } = {}) {
  const errors = [];
  const warnings = [];
  const fail = (folder, msg) => errors.push({ folder, msg });
  const warn = (folder, msg) => warnings.push({ folder, msg });

  const ajv = new Ajv({ allErrors: true, strict: false });
  addFormats(ajv);
  const schema = await readJson(path.join(ROOT, 'schema/saint.schema.json'));
  const validate = ajv.compile(schema);

  if (!existsSync(saintsDir)) {
    throw new Error(`No saints directory at ${saintsDir}`);
  }

  const folders = (await readdir(saintsDir, { withFileTypes: true }))
    .filter((e) => e.isDirectory())
    .map((e) => e.name)
    .sort();

  const loaded = [];
  /* Every published picture's licence, as its own meta file states it. The
     About page publishes the tally rather than a sentence someone typed, for
     the same reason the corpus counts are read there and not written. */
  const licences = {};
  const seenSlugs = new Map();
  /* alias -> the folder claiming it. Checked against every slug after the loop,
     since a slug later in the walk is still a slug (2026-10-03, TODO item 13). */
  const seenAliases = new Map();

  for (const folder of folders) {
    const dir = path.join(saintsDir, folder);
    const jsonPath = path.join(dir, 'saint.json');

    if (!existsSync(jsonPath)) {
      fail(folder, 'no saint.json — every saint folder must contain one');
      continue;
    }

    let saint;
    try {
      saint = await readJson(jsonPath);
    } catch (e) {
      fail(folder, `saint.json is not valid JSON: ${e.message}`);
      continue;
    }

    if (!validate(saint)) {
      for (const err of validate.errors) fail(folder, formatAjvError(err));
      continue;
    }

    if (saint.slug !== folder) {
      fail(folder, `slug "${saint.slug}" does not match the folder name — the folder name is the permanent id`);
    }

    // Case-insensitive filesystems make two folders differing only in case
    // collapse into one slug, which would silently drop a saint.
    const key = saint.slug.toLowerCase();
    if (seenSlugs.has(key)) {
      fail(folder, `duplicate slug "${saint.slug}", already used by folder "${seenSlugs.get(key)}"`);
    } else {
      seenSlugs.set(key, folder);
    }

    for (const alias of saint.aliases ?? []) {
      const a = alias.toLowerCase();
      if (a === key) fail(folder, `alias "${alias}" is this folder's own slug`);
      else if (seenAliases.has(a)) {
        fail(folder, `alias "${alias}" is already claimed by folder "${seenAliases.get(a)}"`);
      } else seenAliases.set(a, folder);
    }

    for (const [which, raw] of Object.entries(saint.dates ?? {})) {
      const iv = makeInterval(raw);
      if (iv.earliest !== null && iv.latest !== null && iv.latest < iv.earliest) {
        fail(folder, `dates.${which}: latest (${iv.latest}) is earlier than earliest (${iv.earliest})`);
      }
    }

    for (const att of saint.attestations) {
      const church = CHURCHES_BY_ID[att.church];
      if (!church) {
        fail(folder, `attestation names an unregistered church "${att.church}" — add it to src/data/churches.js or correct the id`);
        continue;
      }
      if (!att.feast) continue;

      if (att.feast.calendar === 'paschal') {
        if (!att.feast.computus && !church.paschal_computus) {
          fail(folder, `paschal feast for ${att.church} has no computus, and that church has no default`);
        }
      } else if (!feastDayIsPossible(att.feast)) {
        fail(folder, `feast ${att.feast.day}/${att.feast.month} does not exist in the ${att.feast.calendar} calendar`);
      }
    }

    for (const loc of saint.locations ?? []) {
      if (loc.lat === undefined) {
        warn(folder, `location "${loc.historical_name ?? loc.kind}" has no coordinates — it will not plot, and counts toward the unlocated tray`);
      }
    }

    for (const rel of [saint.text?.life, ...(saint.text?.sources ?? [])].filter(Boolean)) {
      if (!existsSync(path.join(dir, rel))) fail(folder, `text file "${rel}" is referenced but does not exist`);
    }

    for (const img of saint.images ?? []) {
      if (!existsSync(path.join(dir, img.file))) {
        fail(folder, `image "${img.file}" is referenced but does not exist`);
        continue;
      }
      for (const derived of [thumbFor(img.file), cardFor(img.file), cardSmFor(img.file), heroFor(img.file)]) {
        if (!existsSync(path.join(dir, derived))) {
          fail(folder, `image "${img.file}" has no derivative "${derived}" — run: npm run thumbs`);
        }
      }
      if (!img.meta) {
        warn(folder, `image "${img.file}" has no meta file, so its credit and licence are unrecorded`);
        continue;
      }
      const metaPath = path.join(dir, img.meta);
      if (!existsSync(metaPath)) {
        fail(folder, `image meta "${img.meta}" is referenced but does not exist`);
        continue;
      }
      try {
        const meta = await readJson(metaPath);
        if (meta.licence) licences[meta.licence] = (licences[meta.licence] ?? 0) + 1;
        for (const field of ['credit', 'licence', 'source_url']) {
          if (!(field in meta)) fail(folder, `image meta "${img.meta}" is missing "${field}"`);
        }
        // "Resolved" means publishable: a specific licence, plus whatever that
        // licence obliges. What each one obliges is decided in lib/licence.js,
        // which the detail page reads too — the site must not print a claim the
        // build has not checked.
        const missing = [];
        if (!licenceIsSettled(meta.licence)) missing.push('licence variant');
        if (requiresAttribution(meta.licence) && !meta.credit) missing.push('credit');
        // The source link is provenance rather than attribution: it is how a
        // reader checks a licence claim instead of taking it on trust, so it is
        // wanted whatever the licence says. A placeholder is not an answer, and
        // saying so is the only thing keeping it from becoming one.
        if (!meta.source_url) missing.push('source_url');
        else if (isPlaceholderSource(meta.source_url)) missing.push('a real source_url in place of the placeholder');
        if (missing.length) {
          warn(folder, `image "${img.file}" needs ${missing.join(' and ')} — must be resolved before publication`);
        }
      } catch (e) {
        fail(folder, `image meta "${img.meta}" is not valid JSON: ${e.message}`);
      }
    }

    loaded.push({ folder, saint });
  }

  /*
   * An alias is a slug that must *not* resolve, so the one thing that breaks it
   * is a live folder of that name: the saint page would never reach the
   * redirect, and the reader would land on whichever of the two the walk found.
   * Checked here because a colliding slug may come later in the walk than the
   * alias claiming it.
   */
  for (const [alias, folder] of seenAliases) {
    if (seenSlugs.has(alias)) {
      fail(folder, `alias "${alias}" is folder "${seenSlugs.get(alias)}"'s own slug — an alias may only name a folder that is gone`);
    }
  }

  for (const { folder, saint } of loaded) {
    for (const rel of saint.related ?? []) {
      if (!seenSlugs.has(rel.toLowerCase())) {
        fail(folder, `related saint "${rel}" does not exist — add the folder or remove the reference`);
      }
    }
  }

  if (errors.length) return { errors, warnings, manifest: null, meta: null };

  const manifest = loaded.map(({ folder, saint }) => toCard(saint, path.join(saintsDir, folder)));

  /*
   * **`mentionedIn` is `related` read backwards** (author, 2026-09-09: reverse
   * links, and cross-reference as widely as the sources allow). A saint named
   * in another's life appears on both pages — in the list of the life that
   * names them, and in a list of their own.
   *
   * **Derived from `related`, never from the raw hyperlinks.** A church,
   * lavra, chapel, feast or ship named for a saint is not an association with
   * them, and 23 of the 86 links the corpus produces are exactly that. Built
   * from links, this would put six twentieth-century martyrs on Alexander
   * Nevsky's page. `related` is the filtered relation and is the only honest
   * input; widening the reverse index is done by widening `related`, which is
   * PLAN's cross-reference sweep.
   *
   * It is computed here rather than stored, because a fact held in two folders
   * is a fact that can disagree with itself.
   */
  const inbound = reverseRelated(loaded.map(({ saint }) => saint));
  /*
   * **In its own file, not on the card** (3 October 2026). It was a field on
   * every card, and at 2,971 of them it was 51 kB gzipped of the 419 kB the
   * first paint waits for — the single largest line after the attestations.
   * Nothing drawn before a reader asks for a saint reads it: the Prayer page's
   * companions and the saint page's Related do, and both run long after boot.
   * `loadManifestMeta` was split off this path for the same reason and says so.
   *
   * Still not written into the saints' own folders: a fact held in two folders
   * is a fact that can disagree with itself.
   */
  const mentions = {};
  for (const card of manifest) {
    const from = inbound.get(card.slug);
    if (from?.length) mentions[card.slug] = from;
  }
  const meta = buildMeta(manifest, warnings, loaded, licences);
  const manifestJson = JSON.stringify(manifest);

  if (write) {
    await mkdir(dataDir, { recursive: true });
    await writeFile(path.join(dataDir, 'manifest.json'), manifestJson);
    await writeFile(path.join(dataDir, 'manifest.meta.json'), JSON.stringify(meta, null, 2));
    await writeFile(path.join(dataDir, 'mentions.json'), JSON.stringify(mentions));
  }

  return { errors, warnings, manifest, meta, bytes: manifestJson.length, gzipped: gzipSync(manifestJson).length };
}

/** Prints a build result and returns the process exit code. */
/**
 * `related` read backwards: slug → the slugs whose `related` names it.
 *
 * Its own function so it can be tested without a manifest — `npm test` runs on
 * CI before `build:manifest` and `/data/` is gitignored, so a test that needed
 * the built file would only ever pass on a desk that had built it.
 */
export function reverseRelated(saints) {
  const inbound = new Map();
  for (const saint of saints) {
    for (const rel of saint.related ?? []) {
      const target = String(rel).toLowerCase();
      if (target === saint.slug) continue;
      if (!inbound.has(target)) inbound.set(target, new Set());
      inbound.get(target).add(saint.slug);
    }
  }
  return new Map([...inbound].map(([k, v]) => [k, [...v].sort()]));
}

export function report({ errors, warnings, manifest, gzipped, bytes }, { write = true } = {}) {
  if (errors.length) {
    const byFolder = new Map();
    for (const { folder, msg } of errors) {
      if (!byFolder.has(folder)) byFolder.set(folder, []);
      byFolder.get(folder).push(msg);
    }
    console.error(`\nBuild failed: ${errors.length} problem(s) in ${byFolder.size} folder(s).\n`);
    for (const [folder, msgs] of byFolder) {
      console.error(`  saints/${folder}/`);
      for (const m of msgs) console.error(`    - ${m}`);
      console.error('');
    }
    return 1;
  }

  if (warnings.length) {
    console.warn(`\n${warnings.length} warning(s) — data gaps, not errors:\n`);
    for (const { folder, msg } of warnings) console.warn(`  saints/${folder}/ — ${msg}`);
    console.warn('');
  }

  const gz = gzipped;
  const budget = 400 * 1024;
  const perSaint = gz / Math.max(manifest.length, 1);
  console.log(`${write ? 'Built' : 'Validated'} ${manifest.length} saints.`);
  console.log(`manifest.json  ${(bytes / 1024).toFixed(1)} KB raw, ${(gz / 1024).toFixed(1)} KB gzipped`);
  /*
   * The brief's ceiling is ~400 KB gzipped at 5,000 saints, and sharding is
   * explicitly not to be built before it is needed. Projecting the current
   * per-saint cost is how we find out when that stops being true.
   *
   * **This is a projection and a printed line, not a gate** (author, 2026-10-03).
   * `report` returns 0 whether or not the figure is over, and no test asserts
   * it. A sitting read it as a blocker on the image programme and planned a
   * re-representation of the icon declarations around it; the ruling is that the
   * programme runs on. The floors that do fail a build are
   * `ENTRY_CSS_CEILING` in `scripts/lighthouse-floor.mjs` and
   * `PICTURE_BUDGET` in `scripts/screenful-bytes.mjs`, and manifest growth
   * touches neither.
   */
  const projected = (perSaint * 5000) / 1024;
  console.log(`projected at 5,000 saints: ${projected.toFixed(0)} KB gzipped (budget ${budget / 1024} KB)`);
  if (manifest.length < 200) {
    // gzip's window barely fills at this size, so the per-saint cost is far
    // higher than it will be once field names and church ids repeat thousands
    // of times. Treat the projection as an upper bound until the corpus grows.
    console.log('  (projection is pessimistic below ~200 saints — gzip has little to work with yet)');
  } else if (projected > budget / 1024) {
    console.log('  over budget: consider sharding by century, per the brief.');
  }
  return 0;
}

/**
 * Card-level fields only. The detail payload — life text, sources, place
 * names, alternative name forms — stays in the saint's folder and is fetched
 * on open.
 *
 * Locations are the one deliberate widening of the brief's "primary location":
 * the map lets the reader choose which kind of place to plot, and it plots from
 * the manifest alone, so all of them have to be here. Place names are not —
 * map labels use the saint's name, and the names are detail-level.
 *
 * Titles travel with venerated attestations because the calendar page shows
 * each tradition's own style for a saint on its feast day, and the calendar
 * must render from the manifest alone. They are short; watch the size
 * projection if that stops being true.
 */
function toCard(saint, dir) {
  const locations = (saint.locations ?? [])
    .filter((l) => typeof l.lat === 'number')
    .map((l) => ({
      kind: l.kind,
      lat: l.lat,
      lon: l.lon,
      uncertainty_km: l.uncertainty_km,
      region: regionOf(l.lat, l.lon),
    }));

  /*
   * The dated journey, coordinates and years only. The place names and the
   * notes stay in the folder for the same reason `locations` drops
   * `historical_name`: the map labels a track with the saint's own name, and
   * everything else on a waypoint is reading, which the saint's page fetches.
   * Ten saints carry a track since 2026-09-07 (it was one, then two), about
   * seventy waypoints in the whole manifest — the projection at 5,000 saints
   * moved from 354 to 360 KB gzipped for them, against the 400 KB budget.
   * `scripts/track-candidates.mjs` is where the next ones come from; watch
   * the projection as they do.
   */
  const track = (saint.track ?? []).map((w) => ({
    from: w.from ?? null,
    to: w.to ?? null,
    lat: w.lat,
    lon: w.lon,
    uncertainty_km: w.uncertainty_km,
  }));

  let primary = null;
  for (const kind of LOCATION_PREFERENCE) {
    const i = locations.findIndex((l) => l.kind === kind);
    if (i !== -1) {
      primary = i;
      break;
    }
  }

  const base = `saints/${saint.slug}/`;
  // Pixel dimensions ride in the manifest so cards can reserve the box with
  // aspect-ratio before a byte of image arrives (Addendum C1) — the
  // no-layout-shift rule satisfied at the source. image-size reads headers
  // only; it is the sanctioned exception to the parser-plus-ajv dependency
  // rule, and a full image pipeline remains out of bounds.
  let image = null;
  const file = saint.images?.[0]?.file;
  if (file) {
    const { width, height } = imageSize(readFileSync(path.join(dir, file)));
    image = {
      src: base + file,
      lqip: base + thumbFor(file),
      /*
       * The picture a *card* shows. `src` stays the original — nothing paints
       * it since 2026-10-01, and it stays in the manifest because it is the
       * file the folder holds and the one a licence note points at; `w`/`h`
       * stay the original's too, because their job is the aspect ratio that
       * reserves the box before a byte arrives, and every derivative
       * preserves it exactly.
       */
      card: base + cardFor(file),
      // The narrow half of the card's `srcset`. `CARD_SM_MAX_PX` in
      // make_thumbs.py is the width it was written at, and `cardW`/`cardSmW`
      // below are what the markup declares in the descriptor.
      cardSm: base + cardSmFor(file),
      /*
       * **The two `w` descriptors, which are widths and not long edges.** A
       * srcset descriptor states the file's own pixel width; make_thumbs.py
       * caps the *longer* edge, so a portrait icon capped at 560 is 560 tall
       * and rather less than that wide. Computed here from the original's
       * shape rather than by opening two more files per saint, which is the
       * same arithmetic the script does and is exact because it never
       * upscales.
       */
      cardW: derivedWidth(width, height, CARD_MAX_PX),
      cardSmW: derivedWidth(width, height, CARD_SM_MAX_PX),
      // The hero's cap is on the width, so its descriptor needs no shape
      // arithmetic — only the refusal to upscale that `heroFor` shares.
      hero: base + heroFor(file),
      heroW: Math.min(width, HERO_W_PX),
      w: width,
      h: height,
      aspect: Math.round((width / height) * 10000) / 10000,
    };
  }

  return {
    slug: saint.slug,
    /*
     * The slugs this folder used to be, carried so the saint page can redirect
     * one without fetching anything (2026-10-03, TODO item 13). Absent rather
     * than empty: one folder in the corpus has any, and the manifest's gzipped
     * weight is what the Lighthouse FCP floor is measured against.
     */
    ...(saint.aliases?.length ? { aliases: saint.aliases } : {}),
    display_name: saint.display_name,
    /*
     * One display form per language, chosen from the folder's recorded
     * `names` (author, 2026-08-26: the saints' names in the chosen language).
     * The array itself stays detail-level — it holds every recorded form,
     * with its notes and its scripts — and this is the card-level pick, made
     * here so the runtime is a lookup and the choosing has a unit test.
     * Languages with no usable form are absent rather than English, so a
     * caller can tell "not recorded" from "the same in both".
     */
    names: pickNameForms(saint.names, saint.display_name),
    // What they held, printed on the subtext line beside the dates. Absent
    // rather than empty where there is none, so a card can tell "no office
    // recorded" from a blank one; 340 of 742 carry one.
    ...(saint.office ? { office: saint.office } : {}),
    // A folder is a saint unless it says otherwise, and only a feast does.
    // Carried so `lib/honorific.js` can keep a rank off it without fetching
    // the detail payload; nothing in the corpus sets it yet.
    ...(saint.kind && saint.kind !== 'saint' ? { kind: saint.kind } : {}),
    sex: saint.sex ?? 'unknown',
    types: saint.types ?? [],
    historicity: saint.historicity ?? null,
    dates: {
      birth: makeInterval(saint.dates?.birth),
      death: makeInterval(saint.dates?.death),
      floruit: makeInterval(saint.dates?.floruit),
    },
    // Which churches have hymns recorded for the figure (author, 2026-08-22):
    // the texts stay in the folder and arrive with the detail payload; the
    // calendar needs only to know they exist, to prefer as the day's hero the
    // saint the chosen church sings for that day.
    hymned: [...new Set((saint.hymns ?? []).map((h) => h.church))],
    // Only positive findings travel in the manifest. A church absent from this
    // list is undocumented, which is exactly what an explicit "undocumented"
    // entry means, so dropping them loses nothing a reader could see — the
    // badge renders both as the same small centred mark. The distinction
    // between "recorded as undocumented" and "never mentioned" is a
    // data-quality signal, and it survives in manifest.meta.json where the
    // About page can publish it.
    attestations: saint.attestations
      .filter((a) => a.status !== 'undocumented')
      .map((a) => ({
        church: a.church,
        status: a.status,
        ...(a.feast ? { feast: a.feast } : {}),
        ...(a.leads ? { leads: true } : {}),
        ...(a.titles?.length ? { titles: a.titles } : {}),
      })),
    locations,
    ...(track.length ? { track } : {}),
    primary_location: primary,
    image,
  };
}

/**
 * Coverage statistics, rendered by the About page. Counting refusals and
 * undocumented cells separately is the point: a church with 400 attestations
 * and one with 12 attestations and 388 unchecked traditions look identical in
 * a plain total, and that difference is exactly what this project claims to
 * show.
 */
/**
 * Which publications the corpus actually cites, per church.
 *
 * Read from the saints' own files rather than from the registry's prose,
 * because the two are different facts and the About page needs the one that
 * cannot drift. `src/data/churches.js` names the source each church's *daily
 * calendar* comes from; this counts the source each *attestation* was taken
 * from, and they are not always the same publication — 121 of the 127 Romanian
 * attestations cite doxologia.ro while the registry note names Basilica, and
 * both statements are true about different things.
 *
 * The host, not the URL: a page's address is a fact about one saint, and what
 * the About page is answering is "where does this come from", which is a fact
 * about the publication.
 */
function sourcesByChurch(loaded) {
  const byChurch = {};
  for (const { saint } of loaded) {
    for (const a of saint.attestations ?? []) {
      const url = a.source?.url;
      if (!url) continue;
      let host;
      try {
        host = new URL(url).host;
      } catch {
        continue;
      }
      byChurch[a.church] ??= {};
      byChurch[a.church][host] = (byChurch[a.church][host] ?? 0) + 1;
    }
  }
  // Commonest first, so a page printing only the leaders prints the right ones.
  return Object.fromEntries(
    Object.entries(byChurch).map(([church, hosts]) => [
      church,
      Object.entries(hosts)
        .map(([host, count]) => ({ host, count }))
        .sort((a, b) => b.count - a.count),
    ]),
  );
}

function buildMeta(manifest, warnings, loaded = [], licences = {}) {
  const byChurch = {};
  for (const id of Object.keys(CHURCHES_BY_ID)) {
    byChurch[id] = { venerated: 0, 'not-venerated': 0, undocumented: 0, unattested: 0 };
  }
  const byCentury = {};
  const byHistoricity = {};
  const byRegion = {};
  const bySource = sourcesByChurch(loaded);
  let unlocated = 0;

  for (const card of manifest) {
    const named = new Set();
    /*
     * **One count per saint per church, not one per attestation** (2026-10-03).
     * A church may keep a saint on two days now, and this counted rows: the
     * Romanian came to 1,680 for 1,679 saints the moment Matthew's 16 noiembrie
     * was written, and `e2e/helpers.js`'s `VENERATED` reads these numbers while
     * the page counts cards, so the Index's own count went red against them.
     * The four statuses are a partition of the corpus per church and have to
     * add up to it.
     *
     * Veneration carries, which is `lib/church.js`'s `churchStatus`: a refusal
     * recorded beside a feast is a refusal of that other day.
     */
    const status = new Map();
    for (const a of card.attestations) {
      named.add(a.church);
      if (!byChurch[a.church]) continue;
      if (a.status === 'venerated' || !status.has(a.church)) status.set(a.church, a.status);
    }
    for (const [church, resolved] of status) byChurch[church][resolved]++;
    // A church a saint's file never mentions is not the same as one it records
    // as undocumented: the first is a gap in our sourcing, the second is a
    // finding that we looked. Both are counted, separately.
    for (const id of Object.keys(byChurch)) {
      if (!named.has(id)) byChurch[id].unattested++;
    }

    const century = primaryCentury(card.dates);
    const centuryKey = century === null ? 'undated' : String(century);
    byCentury[centuryKey] = (byCentury[centuryKey] ?? 0) + 1;

    const h = card.historicity ?? 'unrecorded';
    byHistoricity[h] = (byHistoricity[h] ?? 0) + 1;

    if (card.locations.length === 0) {
      unlocated++;
    } else {
      for (const r of new Set(card.locations.map((l) => l.region))) {
        const key = r ?? 'unclassified';
        byRegion[key] = (byRegion[key] ?? 0) + 1;
      }
    }
  }

  return {
    schema_version: SCHEMA_VERSION,
    built_at: new Date().toISOString(),
    total: manifest.length,
    unlocated,
    by_church: byChurch,
    by_century: byCentury,
    by_historicity: byHistoricity,
    by_region: byRegion,
    by_source: bySource,
    by_licence: Object.fromEntries(Object.entries(licences).sort((a, b) => b[1] - a[1])),
    warnings: warnings.map(({ folder, msg }) => ({ slug: folder, message: msg })),
  };
}

const invokedDirectly =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (invokedDirectly) {
  build()
    .then((result) => process.exit(report(result)))
    .catch((e) => {
      console.error(e);
      process.exit(1);
    });
}
