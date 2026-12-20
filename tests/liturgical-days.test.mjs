import test from 'node:test';
import assert from 'node:assert/strict';
import { LITURGICAL_DAYS, RECORDS_REACH, bibleGatewayUrl, recordedDay } from '../src/data/liturgical-days.js';
import { bibleUrl, refInLanguage } from '../src/lib/bible.js';
import { CHURCHES } from '../src/data/churches.js';

/**
 * The days recorded from the calendars themselves: 23 August to 19 September
 * 2026 by hand in all four churches, the Russian and the Romanian by hand for
 * months after that, and the rest from `readings-table.js`. Where each church
 * stops is a fact about its source, so it is pinned here.
 */

const FOUR_CALENDARS = [];
for (let d = new Date(Date.UTC(2026, 7, 23)); d <= new Date(Date.UTC(2026, 8, 19)); d.setUTCDate(d.getUTCDate() + 1)) {
  FOUR_CALENDARS.push(d.toISOString().slice(0, 10));
}
const GREEK_UNPUBLISHED = FOUR_CALENDARS.filter((iso) => iso >= '2026-09-07');

/**
 * The last day each source served when it was read, 20 December 2026. The
 * Romanian and Greek pages print the whole of 2027; azbyka.ru was read to the
 * end of January; pravoslavno.rs serves thirty days.
 */
const LAST = { russian: '2027-01-31', romanian: '2027-12-31', greek: '2027-12-31', serbian: '2027-01-19' };

const HOSTS = /^https:\/\/(days\.pravoslavie\.ru|azbyka\.ru|doxologia\.ro|www\.saint\.gr|onlinechapel\.goarch\.org|www\.pravoslavno\.rs)\//;

const allDays = Object.keys(LITURGICAL_DAYS).sort();
const after = (iso, n = 1) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

test('each church is recorded to the end of its own source, and no day is invented past it', () => {
  assert.equal(allDays[0], '2026-08-23');
  for (let i = 1; i < allDays.length; i += 1) {
    assert.equal(allDays[i], after(allDays[i - 1]), `no gap before ${allDays[i]}`);
  }
  for (const { id } of CHURCHES) {
    assert.equal(RECORDS_REACH[id], LAST[id], `${id}: the page names the day its readings stop`);
    assert.equal(recordedDay(after(LAST[id]), id), null, `${id}: nothing past its source`);
  }
  // Days with no record inside a church's own run: the Serbian autumn, whose
  // source had already dropped it, and the Romanian weekdays of Lent and Good
  // Friday, for which doxologia.ro prints no readings.
  const gaps = {};
  for (const { id } of CHURCHES) {
    gaps[id] = allDays.filter((iso) => iso <= LAST[id] && !recordedDay(iso, id));
  }
  assert.deepEqual(gaps.russian, []);
  assert.deepEqual(gaps.greek, []);
  assert.equal(gaps.serbian[0], '2026-09-20');
  assert.deepEqual(gaps.serbian.slice(-2), ['2026-12-19', '2027-01-17'], 'and the day its page misprints');
  assert.equal(gaps.romanian.length, 32);
  for (const iso of gaps.romanian) {
    assert.ok(iso >= '2027-03-10' && iso <= '2027-04-30', `${iso} is before Pascha`);
    assert.ok(![0, 6].includes(new Date(`${iso}T00:00:00Z`).getUTCDay()), `${iso} is a weekday`);
  }
});

test('every record names its page and cites in a form the links can read', () => {
  for (const iso of allDays) {
    for (const { id } of CHURCHES) {
      const rec = recordedDay(iso, id);
      if (!rec) continue;
      if (id === 'greek' && GREEK_UNPUBLISHED.includes(iso)) {
        assert.equal(rec.readings.length, 0, `${iso} greek: nothing invented`);
        assert.match(rec.note, /saint\.gr had not yet published/, `${iso} greek says why it is empty`);
      } else {
        assert.ok(rec.readings.length >= 1, `${iso} ${id} has a reading`);
      }
      for (const { ref } of rec.readings) {
        assert.match(ref, /^([1-3] )?[A-Z][a-z]+ \d+:\d/, `${iso} ${id} "${ref}"`);
        // English letters surviving into Greek mean the book is missing from the table.
        assert.doesNotMatch(refInLanguage(ref, 'el'), /[A-Za-z]/, `${iso} ${id} "${ref}"`);
      }
      assert.match(rec.source.url, HOSTS, `${iso} ${id} names the page it was read from`);
      for (const h of rec.hymns ?? []) {
        assert.equal(h.church, id, `${iso} ${id}: a day's hymn belongs to the church whose calendar printed it`);
        assert.ok(h.text.length > 40 && h.source?.url, `${iso} ${id}: a hymn carries its text and its source`);
      }
    }
  }
});

test('the days from the table read as their calendars print them', () => {
  const read = (iso, church) => recordedDay(iso, church).readings.map((x) => [x.label, x.ref]);
  for (const church of ['romanian', 'greek']) {
    assert.deepEqual(read('2027-05-02', church).map((x) => x[1]), ['Acts 1:1-8', 'John 1:1-17'], `Pascha, ${church}`);
  }
  assert.deepEqual(read('2027-01-20', 'russian'), [
    ['Epistle (Предтечи)', 'Acts 19:1-8'],
    ['Gospel (Предтечи)', 'John 1:29-34'],
  ]);
  assert.deepEqual(read('2027-03-22', 'greek'), [
    ['Παλαιά Διαθήκη', 'Isaiah 4:2-5:7'],
    ['Παλαιά Διαθήκη', 'Genesis 3:21-4:7'],
    ['Παλαιά Διαθήκη', 'Proverbs 3:34-4:22'],
  ]);
  assert.deepEqual(read('2026-12-22', 'serbian'), [
    ['Апостол', 'Hebrews 9:8-10; 9:15-23'],
    ['Јеванђеље', 'Mark 8:22-26'],
  ]);
  assert.equal(recordedDay('2027-05-02', 'romanian').source.url, 'https://doxologia.ro/calendar-ortodox/202705');
  // A day transcribed whole keeps its title, its fast and its own source.
  assert.match(recordedDay('2027-01-13', 'russian').source.url, /days\.pravoslavie\.ru/);
});

test('an Old Testament reading links to a Bible that has the book', () => {
  assert.equal(bibleUrl('Isaiah 4:2-5:7', 'el'), 'https://www.wordproject.org/bibles/gk/23/4.htm');
  assert.equal(bibleUrl('Genesis 3:21-4:7', 'sr'), 'https://www.wordproject.org/bibles/sr/01/3.htm');
  assert.equal(bibleUrl('Matthew 19:16-26', 'el'), 'https://www.greekbible.com/matthew/19/');
});

test('the readings differ where the calendars differ, and agree where they agree', () => {
  // 23 August: the Greek reads the Leavetaking of the Dormition; the Russian
  // and the Romanian the Sunday. 28 August: the Russian reads the Dormition
  // (15 August Julian); the others the weekday.
  assert.equal(recordedDay('2026-08-23', 'greek').readings[0].ref, 'Philippians 2:5-11');
  assert.equal(recordedDay('2026-08-23', 'romanian').readings[0].ref, '1 Corinthians 15:1-11');
  assert.equal(recordedDay('2026-08-23', 'russian').readings[0].ref, '1 Corinthians 15:1-11');
  assert.equal(recordedDay('2026-08-28', 'russian').readings[0].ref, 'Philippians 2:5-11');
  assert.equal(recordedDay('2026-08-28', 'greek').readings[1].ref, 'Mark 4:1-9');
  // And a feast's hymns travel with the day where the day is the feast's.
  assert.equal(recordedDay('2026-08-23', 'greek').hymns.length, 2);
  assert.equal(recordedDay('2026-08-23', 'greek').hymns[0].kind, 'troparion');
  // The three weeks that followed: 8 September is the Nativity
  // of the Theotokos for the Romanian and Greek calendars — the feast's
  // pericopes and hymns — while the Russian reads 26 August (Julian), Adrian
  // and Natalia, with the Vladimir icon's hymns; 11 September is the Beheading
  // for the Russian and Serbian calendars, a strict fast.
  assert.equal(recordedDay('2026-09-08', 'romanian').readings[0].ref, 'Philippians 2:5-11');
  assert.ok(recordedDay('2026-09-08', 'romanian').hymns.some((h) => h.kind === 'troparion' && /Naşterea ta/.test(h.text)));
  assert.ok(recordedDay('2026-09-08', 'greek').hymns.some((h) => h.kind === 'troparion' && /γέννησίς σου/.test(h.text)), 'the Greek apolytikion of the Nativity travels with the day as a troparion');
  assert.equal(recordedDay('2026-09-08', 'russian').readings[0].ref, 'Galatians 2:21-3:7');
  assert.ok(recordedDay('2026-09-08', 'russian').hymns.some((h) => /Владимирск/.test(h.source.text)));
  assert.equal(recordedDay('2026-09-11', 'russian').readings[0].ref, 'Acts 13:25-32');
  assert.match(recordedDay('2026-09-11', 'russian').fastingNote, /Строгий пост/);
  assert.equal(recordedDay('2026-09-11', 'serbian').readings[1].ref, 'Acts 13:25-32');
  // A Russian day with several sets of pericopes keeps the set's label.
  assert.ok(recordedDay('2026-09-17', 'russian').readings.some((r) => r.label === 'Epistle (Свв)' && r.ref === 'Hebrews 11:33-12:2'));
  // 15 September (2 September Julian): the source page's second pericope pair
  // carries its own label — "за понедельник и за вторник (под зачало)" — not
  // the day's plain "Epistle"/"Gospel" the first pair uses.
  assert.ok(recordedDay('2026-09-15', 'russian').readings.some((r) => r.label === 'Epistle (за понедельник и за вторник)' && r.ref === 'Galatians 5:11-21'));
  assert.ok(recordedDay('2026-09-15', 'russian').readings.some((r) => r.label === 'Gospel (за понедельник и за вторник)' && r.ref === 'Mark 7:5-16'));
  // Serbian day troparia of feasts: the Belt (13 September), the Archangel (19 September).
  assert.ok(recordedDay('2026-09-13', 'serbian').hymns.some((h) => /Полагање појаса/.test(h.source.text)));
  assert.ok(recordedDay('2026-09-19', 'serbian').hymns.some((h) => /архангела Михаила/.test(h.source.text)));
});

test('the months past the four weeks: what the two calendars printed, and nothing else', () => {
  /*
   * Author: "Do the Romanian and Russian day records for the
   * next 6 months"). Six months was not there to be had — both sources stop
   * inside their own 2026 — but everything they do publish is here, and the
   * Daily page no longer runs dry on 19 September.
   *
   * 14 October 2026 is 1 October Julian, the Protection of the Theotokos, and
   * days.pravoslavie.ru prints it thus:
   *
   *   Седмица 20-я по Пятидесятнице.   Глас 2.
   *   День постный.                    Разрешается рыба.
   *   Утр. - Лк., 4 зач., I, 39-49, 56.
   *   Лит. - Богородицы: Евр., 320 зач., IX, 1-7.  Лк., 54 зач., X, 38-42; XI, 27-28.
   */
  const pokrov = recordedDay('2026-10-14', 'russian');
  assert.ok(pokrov, '14 October is recorded — months past where the records used to stop');
  // The Liturgy's readings, in the page's order, with the page's own set label
  // kept as printed. The Matins reading above is not one of them.
  assert.deepEqual(
    pokrov.readings.map((r) => [r.label, r.ref]),
    [
      ['Epistle (Богородицы)', 'Hebrews 9:1-7'],
      ['Gospel (Богородицы)', 'Luke 10:38-42; 11:27-28'],
    ],
  );
  assert.equal(pokrov.title, 'Седмица 20-я по Пятидесятнице');
  // Both fasting spans the page prints, joined and unaltered — the day is a
  // fast and fish is allowed, which are two different statements.
  assert.match(pokrov.fastingNote, /День постный/);
  assert.match(pokrov.fastingNote, /Разрешается рыба/);
  // The source line names the Julian date, because that is what the URL is.
  assert.match(pokrov.source.text, /1 октября ст\. ст\./);
  assert.equal(pokrov.source.url, 'https://days.pravoslavie.ru/Days/20261001.html');
  // A great feast keeps its hymns; they are the Russian's own and cite the day.
  assert.ok(pokrov.hymns?.length, 'a day the Typikon calls a great feast sings');
  for (const h of pokrov.hymns) {
    assert.equal(h.church, 'russian');
    assert.equal(h.lang, 'cu');
    assert.match(h.source.url, /days\.pravoslavie\.ru/);
  }
});

test('the hymns that travel with a day are the calendars\' own top rank, and the rest are left out on purpose', () => {
  /*
   * `liturgical-days.js` is imported eagerly, so every byte is in the first
   * download. Measured on the 28 hand-written days: readings, titles and
   * fasting notes cost 0.8 kB a day; adding the hymns of every festal service
   * costs 3.9 kB. Six months of the second is about 450 kB on a 116 kB module,
   * which is a bad trade for a page opened on a phone.
   *
   * So a day added here sings only where its own calendar gives it the top
   * rank — the Russian's T6, «Совершается служба великому празднику». That is
   * the calendar's judgement, not this repository's, and every hymn left out
   * is banked whole. An ordinary weekday carries none, and that is the point.
   */
  const ordinary = recordedDay('2026-10-15', 'russian');
  assert.ok(ordinary?.readings.length >= 2, 'an ordinary day still has its readings');
  assert.ok(!ordinary.hymns, 'and no hymns, so the six months stay a download anyone can afford');
});

test('a reference becomes a Bible Gateway link in the NKJV', () => {
  assert.equal(
    bibleGatewayUrl('1 Corinthians 15:1-11'),
    'https://www.biblegateway.com/passage/?search=1%20Corinthians%2015%3A1-11&version=NKJV',
  );
  assert.match(bibleGatewayUrl('Luke 10:38-42; 11:27-28'), /search=Luke%2010%3A38-42%3B%2011%3A27-28&version=NKJV$/);
});

test('the Romanian fish days of the Nativity Fast are the ones doxologia.ro marks', () => {
  const marked = Object.keys(LITURGICAL_DAYS)
    .filter((iso) => /Dezlegare la pește/.test(recordedDay(iso, 'romanian')?.fastingNote ?? ''));
  assert.deepEqual(marked.map((iso) => iso.slice(5)), [
    '11-21', '11-22', '11-23', '11-28', '11-29', '11-30',
    '12-01', '12-03', '12-05', '12-06', '12-07', '12-12', '12-13', '12-19',
  ]);
});
