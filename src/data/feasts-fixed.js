/**
 * The feasts the corpus cannot hold.
 *
 * `saints/` is a register of *persons*: a folder is a slug, a life, a set of
 * attestations and a name in five languages, and the Daily page's hero is one
 * of those folders. On some days that printed nothing, or printed the
 * wrong subject, because the day's principal commemoration is not a person —
 * it is a feast of the Lord, of the Theotokos or of the bodiless powers. No
 * amount of saint-shaped data can carry one, and a folder invented to carry it
 * would have to be counted among the saints, searched among them and linked
 * like them, all three of which would be false.
 *
 * So they live here, as records of a different kind, with three properties the
 * corpus does not have:
 *
 *   - **They are not clickable and have no route.** There is no page behind a
 *     feast, so there is no link to one: the hero prints the title, the icon
 *     and the lede and stops. A "read more" would be a promise the site cannot
 *     keep.
 *   - **They are not saints and are never counted as any.** Nothing here
 *     reaches the manifest, so the All Saints register, its facets and every
 *     count on the site are untouched by this file.
 *   - **They lead the day over any saint of it.** See `lib/fixed-feasts.js`,
 *     which argues the ranking and is the only reader of this array.
 *
 * `observance` is recorded per church **in that church's own calendar**,
 * exactly as a saint's attestation is (`lib/feasts.js` converts both): Greek
 * and Romanian keep these on the revised-Julian reckoning, Russian and Serbian
 * on the Julian, which is why the Nativity stands on the civil 25 December for
 * two churches and on the civil 7 January for the other two. Pascha and the
 * days counted from it are stored as an offset in days, and each church's own
 * computus dates them. Nothing pre-converted is stored.
 *
 * The titles are the same words `STRINGS.calendar.feasts.names` prints in the
 * Great Feast chip, carried here as well on purpose: the chip's words belong to
 * the reader's language pack and are keyed by `lib/liturgy.js`'s own table,
 * which excludes the Synaxis of the Archangels, not being a Great Feast, and
 * every movable day. A record that owns its title does not have to agree with
 * that table about what a Great Feast is.
 */

/** Every church keeps them all; only the reckoning differs. */
const inAllChurches = (day, month) => [
  { church: 'greek', feast: { day, month, calendar: 'revised-julian' } },
  { church: 'romanian', feast: { day, month, calendar: 'revised-julian' } },
  { church: 'russian', feast: { day, month, calendar: 'julian' } },
  { church: 'serbian', feast: { day, month, calendar: 'julian' } },
];

/** Days from Pascha: negative is before it. */
const fromPascha = (offset) =>
  ['greek', 'romanian', 'russian', 'serbian'].map((church) => ({
    church,
    feast: { calendar: 'paschal', offset },
  }));

/** Kept on the same menologion date every year. */
export const FIXED_FEASTS = [
  {
    id: 'theophany',
    title: {
      en: 'Theophany',
      el: 'Τα Θεοφάνεια',
      ro: 'Botezul Domnului',
      ru: 'Богоявление',
      sr: 'Богојављење',
    },
    lede:
      'The baptism of Christ in the Jordan at the hands of John the Forerunner, and the showing of God as Trinity at it: the Father speaks from heaven, the Spirit descends as a dove, the Son stands in the water. The name means the showing-forth of God, and the feast is kept for that showing rather than for the washing, which Christ did not need. Its waters are blessed on the day in every one of the four churches.',
    observance: inAllChurches(6, 1),
    image: {
      file: 'feasts/theophany/icon.jpg',
      meta: 'feasts/theophany/icon.meta.json',
      w: 1000,
      h: 1500,
    },
  },
  {
    id: 'meeting-of-the-lord',
    title: {
      en: 'The Meeting of the Lord',
      el: 'Η Υπαπαντή του Κυρίου',
      ro: 'Întâmpinarea Domnului',
      ru: 'Сретение Господне',
      sr: 'Сретење Господње',
    },
    lede:
      'Forty days after his birth, Mary and Joseph bring Christ to the temple in Jerusalem, as the law of Moses asked for a firstborn son. An old man named Simeon is waiting there: he had been promised that he would not die before he saw the Messiah. He takes the child in his arms and thanks God. His words, "Now lettest thou thy servant depart in peace", are part of every Vespers.',
    observance: inAllChurches(2, 2),
    image: {
      file: 'feasts/meeting-of-the-lord/icon.jpg',
      meta: 'feasts/meeting-of-the-lord/icon.meta.json',
      w: 1000,
      h: 1320,
    },
  },
  {
    id: 'annunciation',
    title: {
      en: 'The Annunciation',
      el: 'Ο Ευαγγελισμός της Θεοτόκου',
      ro: 'Buna Vestire',
      ru: 'Благовещение Пресвятой Богородицы',
      sr: 'Благовести',
    },
    lede:
      'The archangel Gabriel brings the Virgin Mary word that she will bear the Son of God, and she consents: "Behold the handmaid of the Lord." The Church keeps the day as the beginning of the Incarnation itself, nine months before the Nativity, which is why it falls inside Lent and is never moved out of it.',
    observance: inAllChurches(25, 3),
    image: {
      file: 'feasts/annunciation/icon.jpg',
      meta: 'feasts/annunciation/icon.meta.json',
      w: 1000,
      h: 1340,
    },
  },
  {
    id: 'transfiguration',
    title: {
      en: 'The Transfiguration',
      el: 'Η Μεταμόρφωσις του Σωτήρος',
      ro: 'Schimbarea la Față',
      ru: 'Преображение Господне',
      sr: 'Преображење Господње',
    },
    lede:
      'On a mountain before Peter, James and John, Christ is changed in appearance and shines, and Moses and Elijah stand with him. The three disciples are shown the glory that was always his before they are asked to watch him crucified, and the feast is kept for that: not a change in Christ, but a change in what the eyes of the disciples were allowed to see.',
    observance: inAllChurches(6, 8),
    image: {
      file: 'feasts/transfiguration/icon.jpg',
      meta: 'feasts/transfiguration/icon.meta.json',
      w: 1000,
      h: 1264,
    },
  },
  {
    id: 'dormition-of-the-theotokos',
    title: {
      en: 'The Dormition of the Theotokos',
      el: 'Η Κοίμησις της Θεοτόκου',
      ro: 'Adormirea Maicii Domnului',
      ru: 'Успение Пресвятой Богородицы',
      sr: 'Успење Пресвете Богородице',
    },
    lede:
      'The falling-asleep of the Mother of God, and her being taken up by her Son, who is shown in the icon receiving her soul as a child in his arms. The word is deliberate: the Church says she slept rather than that she died, and keeps the day as the last of the twelve Great Feasts of the church year. A fourteen-day fast leads up to it.',
    observance: inAllChurches(15, 8),
    image: {
      file: 'feasts/dormition-of-the-theotokos/icon.jpg',
      meta: 'feasts/dormition-of-the-theotokos/icon.meta.json',
      w: 1000,
      h: 1238,
    },
  },
  {
    id: 'nativity-of-the-theotokos',
    title: {
      en: 'The Nativity of the Theotokos',
      el: 'Το Γενέθλιον της Θεοτόκου',
      ro: 'Nașterea Maicii Domnului',
      ru: 'Рождество Пресвятой Богородицы',
      sr: 'Рођење Пресвете Богородице',
    },
    lede:
      'The birth of the Virgin Mary to Joachim and Anna, who were old and childless. It is the first Great Feast of the church year, which opens on the first of September, and the Church keeps it as the beginning of the Incarnation’s long preparation rather than as a family occasion.',
    observance: inAllChurches(8, 9),
    image: {
      file: 'feasts/nativity-of-the-theotokos/icon.jpg',
      meta: 'feasts/nativity-of-the-theotokos/icon.meta.json',
      w: 1000,
      h: 1419,
    },
  },
  {
    id: 'exaltation-of-the-cross',
    title: {
      en: 'The Exaltation of the Cross',
      el: 'Η Ύψωσις του Τιμίου Σταυρού',
      ro: 'Înălțarea Sfintei Cruci',
      ru: 'Воздвижение Креста Господня',
      sr: 'Воздвижење Часног Крста',
    },
    lede:
      'The Cross on which Christ died was found in Jerusalem in the fourth century, by tradition by the empress Helena, and lifted up so that the whole crowd could see it. It was lifted up again in the seventh century, when the emperor Heraclius brought it back from Persia. In church the priest raises a cross to each of the four directions while the people sing "Lord, have mercy". The day is a strict fast, because it is also a day of the Crucifixion.',
    observance: inAllChurches(14, 9),
    image: {
      file: 'feasts/exaltation-of-the-cross/icon.jpg',
      meta: 'feasts/exaltation-of-the-cross/icon.meta.json',
      w: 810,
      h: 1077,
    },
  },
  {
    id: 'synaxis-of-the-archangels',
    title: {
      en: 'The Synaxis of the Archangels Michael and Gabriel',
      el: 'Η Σύναξις των Αρχαγγέλων Μιχαήλ και Γαβριήλ',
      ro: 'Soborul Sfinților Arhangheli Mihail și Gavriil',
      ru: 'Собор Архистратига Михаила и прочих Небесных Сил бесплотных',
      sr: 'Сабор Светог Архангела Михаила и Гаврила',
    },
    lede:
      'A common commemoration of the bodiless powers, led by the archangels Michael and Gabriel: the day the Church gathers to honour the angels as a whole rather than any one of them. It is not counted among the Twelve Great Feasts, but it is the principal commemoration of its day in all four churches, and its subject is not a person who ever lived on earth.',
    observance: inAllChurches(8, 11),
    image: {
      file: 'feasts/synaxis-of-the-archangels/icon.jpg',
      meta: 'feasts/synaxis-of-the-archangels/icon.meta.json',
      w: 1000,
      h: 1218,
    },
  },
  {
    id: 'entry-of-the-theotokos',
    title: {
      en: 'The Entry of the Theotokos into the Temple',
      el: 'Τα Εισόδια της Θεοτόκου',
      ro: 'Intrarea în Biserică a Maicii Domnului',
      ru: 'Введение во храм Пресвятой Богородицы',
      sr: 'Ваведење Пресвете Богородице',
    },
    lede:
      'Joachim and Anna bring their daughter, three years old, to the temple in Jerusalem and give her to God, and the high priest leads her into the Holy of Holies. The Church reads the child who is brought into the temple as the temple that is to come, and the feast opens the hymns of the Nativity: it is from this day that the Church begins to sing "Christ is born".',
    observance: inAllChurches(21, 11),
    image: {
      file: 'feasts/entry-of-the-theotokos/icon.jpg',
      meta: 'feasts/entry-of-the-theotokos/icon.meta.json',
      w: 1000,
      h: 1218,
    },
  },
  {
    id: 'nativity-of-christ',
    title: {
      en: 'The Nativity of Christ',
      el: 'Η Γέννησις του Χριστού',
      ro: 'Nașterea Domnului',
      ru: 'Рождество Христово',
      sr: 'Рођење Христово',
    },
    lede:
      'The birth of Christ at Bethlehem, which the Church calls the feast of feasts after Pascha alone. What is kept is the Incarnation: that God was born as a child of a particular mother in a particular place, and not that a teacher appeared. A forty-day fast leads up to it, and the twelve days after it are kept as one festal season.',
    observance: inAllChurches(25, 12),
    image: {
      file: 'feasts/nativity-of-christ/icon.jpg',
      meta: 'feasts/nativity-of-christ/icon.meta.json',
      w: 1000,
      h: 1440,
    },
  },
];

/** Pascha and the days counted from it. */
export const MOVABLE_FEASTS = [
  {
    id: 'palm-sunday',
    title: {
      en: 'Palm Sunday, the Entry into Jerusalem',
      el: 'Η Κυριακή των Βαΐων',
      ro: 'Duminica Floriilor - Intrarea Domnului în Ierusalim',
      ru: 'Вход Господень в Иерусалим',
      sr: 'Цвети - Улазак Господњи у Јерусалим',
    },
    lede:
      'Christ rides into Jerusalem on a donkey. The crowd lays clothes and branches on the road and shouts "Hosanna", and before the week is over he is crucified. People bring palms to church, or willow in the countries where palms do not grow. Holy Week begins this evening.',
    observance: fromPascha(-7),
    image: {
      file: 'feasts/palm-sunday/icon.jpg',
      meta: 'feasts/palm-sunday/icon.meta.json',
      w: 1000,
      h: 1257,
    },
  },
  {
    id: 'great-thursday',
    title: {
      en: 'Great and Holy Thursday',
      el: 'Η Μεγάλη Πέμπτη',
      ro: 'Joia Mare',
      ru: 'Великий Четверг',
      sr: 'Велики четвртак',
    },
    lede:
      'On the night before he dies, Christ washes his disciples’ feet and eats a last supper with them. He gives them bread and wine as his body and his blood, and every Liturgy does again what he did at that table. Judas hands him over the same night. In the evening the church reads twelve passages from the Gospels, which tell the whole story of his suffering.',
    observance: fromPascha(-3),
    image: {
      file: 'feasts/great-thursday/icon.jpg',
      meta: 'feasts/great-thursday/icon.meta.json',
      w: 1000,
      h: 1344,
    },
  },
  {
    id: 'great-friday',
    title: {
      en: 'Great and Holy Friday',
      el: 'Η Μεγάλη Παρασκευή',
      ro: 'Vinerea Mare',
      ru: 'Великая Пятница',
      sr: 'Велики петак',
    },
    lede:
      'Christ is crucified outside Jerusalem and dies in the middle of the afternoon. It is the strictest fast of the year, and the Liturgy is not normally served. In the afternoon a cloth showing his body is carried out and laid in the middle of the church, and people come to kiss it as they would at a burial.',
    observance: fromPascha(-2),
    image: {
      file: 'feasts/great-friday/icon.jpg',
      meta: 'feasts/great-friday/icon.meta.json',
      w: 1000,
      h: 1255,
    },
  },
  {
    id: 'great-saturday',
    title: {
      en: 'Great and Holy Saturday',
      el: 'Το Μέγα Σάββατο',
      ro: 'Sâmbăta Mare',
      ru: 'Великая Суббота',
      sr: 'Велика субота',
    },
    lede:
      'Christ’s body lies in the tomb, and the Church keeps watch beside it. She also sings of what nobody could see: that he has gone down among the dead to set them free. The Gospel of the empty tomb is already read at the Liturgy of this day, hours before the night service of Pascha begins.',
    observance: fromPascha(-1),
    image: {
      file: 'feasts/great-saturday/icon.jpg',
      meta: 'feasts/great-saturday/icon.meta.json',
      w: 1000,
      h: 1271,
    },
  },
  {
    id: 'pascha',
    title: {
      en: 'Pascha, the Resurrection of Christ',
      el: 'Πάσχα - η Ανάσταση του Κυρίου',
      ro: 'Sfintele Paști - Învierea Domnului',
      ru: 'Пасха - Воскресение Христово',
      sr: 'Васкрс - Васкрсење Христово',
    },
    lede:
      'Christ rises from the dead on the third day after he was crucified. It is the greatest feast of the year, and the dates of Lent, the Ascension and Pentecost are all counted from it. The icon shows him among the dead: he stands on the broken gates of hell and pulls Adam and Eve up out of their graves. The service begins in the dark of the night, and for forty days people greet each other with "Christ is risen" and answer "Truly he is risen".',
    observance: fromPascha(0),
    image: {
      file: 'feasts/pascha/icon.jpg',
      meta: 'feasts/pascha/icon.meta.json',
      w: 1000,
      h: 1328,
    },
  },
  {
    id: 'ascension',
    title: {
      en: 'The Ascension of the Lord',
      el: 'Η Ανάληψη του Κυρίου',
      ro: 'Înălțarea Domnului',
      ru: 'Вознесение Господне',
      sr: 'Вазнесење Господње',
    },
    lede:
      'On the fortieth day of Pascha, Christ leads his disciples out to the Mount of Olives, blesses them and is taken up into heaven. Two angels tell them that he will come back in the same way. He does not leave his human body behind him: the feast is kept because a human being now sits at the right hand of God. It always falls on a Thursday.',
    observance: fromPascha(39),
    image: {
      file: 'feasts/ascension/icon.jpg',
      meta: 'feasts/ascension/icon.meta.json',
      w: 1000,
      h: 1217,
    },
  },
  {
    id: 'pentecost',
    title: {
      en: 'Pentecost',
      el: 'Η Πεντηκοστή',
      ro: 'Pogorârea Sfântului Duh - Rusaliile',
      ru: 'Пятидесятница - День Святой Троицы',
      sr: 'Педесетница - Духови',
    },
    lede:
      'On the fiftieth day of Pascha the Holy Spirit comes down on the apostles in Jerusalem, with a sound like a strong wind and with tongues of fire. They begin to speak, and people from many countries each hear them in their own language. About three thousand are baptised that day. In the evening the people kneel in church to pray, for the first time since Pascha.',
    observance: fromPascha(49),
    image: {
      file: 'feasts/pentecost/icon.jpg',
      meta: 'feasts/pentecost/icon.meta.json',
      w: 1000,
      h: 1183,
    },
  },
];

export const FIXED_FEASTS_BY_ID = new Map(FIXED_FEASTS.map((f) => [f.id, f]));
