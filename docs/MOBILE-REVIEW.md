# Phone review, 20 December 2026

Read at 390 px on a local build: every page, light and dark, all four churches
and languages, then at 320 px, sideways and offline, plus a script over every
day to 19 November 2027. Counts come from a script or the page; advice is my
opinion. Delete this file once its items are either
done or moved to `STRUCTURE.md` §6.

**The verdict.** It is calm, legible and unlike any other calendar app: the
week strip, the dark mode and the reading type are very good. But it is built
like a reference book and opened like a daily companion. The first screen of
each day spends most of itself on a picture and says nothing about who the
saint was.

---

## First: wrong or running out

1. **Two calendars' readings stop soon.** The Serbian source serves thirty days
   ahead, so its readings end on 19 January 2027; the Russian ones end on
   31 January. The page now says so. The Romanian and Greek run to the end of
   2027, and doxologia.ro says its 2027 pages may still be corrected when the
   printed calendar is out.
2. **No day after 7 January 2027 has hymns of its own**, Pascha included: "Christ is
   risen" is not on the Pascha page.
3. **It says a day is empty when it is not.** Russian 20 January 2027 reads
   "Nothing in the Russian calendar today". That is John the Baptist's synaxis,
   which no church has recorded here; the Romanian 7 January opens on Jerome of
   Simonopetra for the same reason.
4. **Some hymns belong to another feast.** Basil on Russian 14 January is given
   the Three Hierarchs' hymns from 30 January. Gregory the Theologian's Russian
   hymns are credited to that day too. 24 Russian saints with hymns are kept on
   more than one day, so each needs a look.

## Round one: what is wrong

### It looks unfinished

1. Two messages are from an early build: a failed search says this is "a
   corpus of ten", and a bad link says "the corpus is small". There are 6,799
   saints.
2. The Texts page lists "Athanasius life of antony" and "Jerome life of paul",
   which are file names, and holds nothing else.
3. Today's Russian readings are labelled "Epistle ((Недели 29-й) ** . Прп)".
   Two labels are garbled like this, and 362 of 903 carry Cyrillic that an
   English reader also sees.
4. In "Also commemorated", a saint with a small picture sits tight against the
   name above: 23 px where every other gap is 39.
5. On the map the end date "1995 AD" is cut off by its box, place names pile up
   unreadably over Europe, and the first view is the whole world although
   nearly every dot is in Europe and the Near East.
6. 633 of 4,730 hymn credits carry notes to ourselves, such as "it is
   therefore copied into each of the ten folders" (phrase search).
7. Pictures are cropped without looking: Niphon is cut off at the beard, and
    John of Kronstadt's is a crowd with an icon in the background.
8. Pictures from the Menologion of Basil II can carry the Vatican Library's
   watermark across the gold: Patapius does, as the main picture of Russian and
   Serbian 21 December. 91 saints have pictures credited to that library or
   book; I looked at one.
9. Some lives open on the filing, not the person: "This folder exists because
   one calendar counts three where the other counts two" (Abdicius). 2,429
   lives say "this folder", "the corpus" or similar (phrase search).
10. Three names on the Serbian page for 21 December are in English. 147 of the
    1,543 saints in the Serbian calendar have no Serbian name, and 122 of 4,076
    in the Russian have no Russian one.

### It is hard to use

11. **Search does not put the obvious saint first.** "mary" starts with Nicetas
    the Goth. "nicholas" matches 171 saints and Nicholas of Myra is not on the
    first screen; nor is Basil the Great for "basil". A date ("20 December"),
    "nikolas" and "Sfantul Nicolae" find nothing.
12. **Results arrive in a sideways carousel** three columns wide, with the outer
    two cut off. Lovely for wandering, poor for finding.
13. The saint page hides the feast day about eight screens down on Eugenia,
    under the life, the hymns and the companions.
14. The source note ends each life in full-size italics, in four alphabets,
    often ten lines long.
15. Reading links are 17 px tall and 25 px apart, so they are easy to miss with
    a thumb.
16. On a slow phone connection (1.6 Mbps, processor slowed four times) the
    first text appears in 0.75 s, which is excellent, but the main picture
    takes 6 to 10 s. The saint index is 608 KB of every first visit, and the
    Prayer picture is sent at full size, 644 KB.
17. Text does not grow when the reader sets a larger default text size in the
    browser: every size is fixed in pixels. Page zoom was not tested.

### What held up

No page scrolls sideways at 320 px. The automatic accessibility check is clean
in light and dark, apart from the tight row in 4 and one unnamed side panel on
Prayer. Offline, a day still opens, and a saint not yet read says so plainly.

---

## Round two: for everyday use

Someone opening this each morning has about a minute and four questions: *What
day is it? Can I eat fish? Who is it today? What do I read?* Today the first two are answered without scrolling. The third
is a name with no story.

`shots/review/mobile-mock-before-after.png` shows the saint page below. Its Daily
half puts the readings above the other saints, which the author turned down.

### Rearrange

- **Daily keeps its order: date, fast, saint, Also commemorated, readings,
  hymns** (author, 2026-12-20: the saints are not split by the readings). Give
  the saint two lines of their life and "Read the life". The desktop already has this
  preview; the phone does not. With the lives now opening on the saint, the
  first sentence does the job.
- **A picture has to earn its size.** Full width for a real icon, a thumbnail
  for anything else, and text alone when there is none. Only 555 saints have a
  picture, so the page should look complete without one.
- **Saint page: a small icon beside the facts.** Feast day, dates and office
  next to it, and the life starting on the first screen. A tap opens the
  picture in full.
- **Hymns: one line each, with whose hymn it is.** Today has 12 in a row,
  nearly four screens, and none says whose it is. Open the main saint's and
  fold the rest.
- **Searching turns the carousel into a list.** Keep the carousel for browsing.

### Strip away

- **Texts and Map from the bottom bar.** You have already ruled both out of the
  first app. Four tabs, Today, Saints, Prayer and About, give each one more
  room and a bigger label than 11 px.
- **The source note**, folded to one line: "Sources: 4 calendars".
- **The long gaps** on Daily: about 70 px of nothing between the dates and
  "Also commemorated".
- **The word "corpus"** wherever a reader can see it.
- **Browser-default controls** on the map, and the blue × in the search box.
  They are the only things on the site that are not in its own style.

### Add

In the order I would do them:

1. **The readings themselves, on the page.** They now open another website, so
   the site loses the reader at the moment of prayer and fails offline. Older
   translations are free to use, but each needs its licence checked.
2. **A line for tomorrow**: "Tomorrow: Juliana. Strict fast." Fasting is
   planned a day ahead, at the shop.
3. **Ordinary prayers.** The Prayer page holds only hymns to saints. Short
   morning, evening and mealtime prayers would be a reason to come back.
4. **Share**, for a saint's name day. There is no share button anywhere.
5. **My name day**: pick a saint once and have the day marked.
6. **The life in the reader's own language.** In Romanian everything is
   translated except the part people come to read.

### Reinterpret

- **Let the season change the page.** Fasts, feasts and ordinary days look
  nearly the same now. The red and gold already mean something here; a great
  feast could own the first screen as the Nativity card does, and a strict day
  could be plainer.
- **End the day.** After the hymns the page just stops. Finishing on tomorrow's
  saint makes it a page you complete rather than one you scroll away from.

### Leave alone

The week strip, the dark mode, the type, the plain tone, "Continue reading",
and going back to exactly where you were. They are the best parts.

---

## The lives

68 have been rewritten, whole or just the opening, since
November; about 4,300 still talk about their sources ("the Greek calendar keeps
him", phrase search). At a week at a time the Romanian calendar takes a year.
Doing the saints who lead a day first would reach most readers much sooner.

## Order I would work in

1. The Serbian readings again before 19 January, the Russian before the 31st.
2. The Pascha hymns, before 2 May.
3. The saint's two lines on Daily, then the saint page.
4. Search order, then the small unfinished things in one pass.
