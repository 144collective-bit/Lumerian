// The guide's craft chapters: the dignities, the cycles of the sky, and how to read a chart.
import type { Article, Block } from './types';

export const DIGNITIES_INTRO: Block[] = [
  {
    p: [
      'A planet means the same thing wherever it stands, but it does not work equally well everywhere. Essential dignity is the old measure of how well a planet is resourced by the sign it occupies. The traditional image is a guest in someone’s house. Mars in Aries is under its own roof with its own tools to hand. Mars in Libra is lodging with Venus, whose house is arranged for quite different purposes, and has to manage on what it is lent.',
      'Five dignities were counted, each with a score that medieval and Renaissance astrologers added up: domicile 5, exaltation 4, triplicity 3, term 2 and face 1. Against them stand the debilities: detriment, in the sign opposite a planet’s domicile, and fall, in the sign opposite its exaltation. A planet with no dignity at all where it stands is called peregrine, a wanderer with no claim on the place. The scores are a way of weighing, not a verdict on a person. A dignified planet tends to act plainly and in character. A debilitated one works harder, by roundabout means, and often learns more on the way.',
    ],
  },
  {
    h: 'Essential and accidental',
    p: [
      'Essential dignity comes from zodiacal position alone. Accidental dignity is everything else about a planet’s circumstances: the house it is in (the angular houses make it prominent, the sixth, eighth and twelfth keep it out of sight), whether it is moving fast or slowly, direct or retrograde, and how near it stands to the Sun. A planet within about 8.5 degrees of the Sun is combust, lost in the glare and traditionally weakened. Within 17 minutes of arc it is cazimi, in the heart of the Sun, and counted as greatly strengthened.',
      'The first describes the quality of a planet, the second how much room it has to act. A king in exile and a clerk in exactly the right office are both common in real charts. The Dignities tab of the app’s Sky sheet shows the dignities of every planet live, so you can watch them change as the planets cross from sign to sign.',
    ],
  },
];

export const DIGNITIES: Article[] = [
  {
    id: 'rulership',
    title: 'Rulership',
    kicker: 'Every sign has a planet that owns it, and a planet in its own sign is at home.',
    keywords: 'Domicile · home · lord of the sign · dispositor',
    facts: [
      ['Score', '+5 (domicile)'],
      ['Sun', 'Leo'],
      ['Moon', 'Cancer'],
      ['Mercury', 'Gemini, Virgo'],
      ['Venus', 'Taurus, Libra'],
      ['Mars', 'Aries, Scorpio'],
      ['Jupiter', 'Sagittarius, Pisces'],
      ['Saturn', 'Capricorn, Aquarius'],
      ['Modern co-rulers', 'Uranus Aquarius, Neptune Pisces, Pluto Scorpio'],
    ],
    body: [
      {
        h: 'What it is',
        p: [
          'Rulership, or domicile, is the strongest of the essential dignities. The scheme is symmetrical. The two lights take the signs of high summer in the northern hemisphere, the Moon in Cancer and the Sun in Leo, and the five visible planets fan out from them on either side in order of speed: Mercury has Gemini and Virgo, Venus Taurus and Libra, Mars Aries and Scorpio, Jupiter Pisces and Sagittarius, and Saturn, slowest and farthest, the two winter signs opposite the lights. A planet in its own sign has everything it needs and answers to no one.',
        ],
      },
      {
        h: 'How to use it',
        p: [
          'Rulership does two jobs. First it tells you about condition: Venus in Taurus behaves like Venus, without strain or apology. Second, and more useful, it links the chart together. Every planet answers to the ruler of the sign it is in, called its dispositor, and every house answers to the ruler of the sign on its cusp. If your seventh house begins in Gemini, Mercury speaks for your partnerships wherever Mercury is. Follow the chain from planet to ruler to ruler and you will often arrive at one or two planets that run the whole chart.',
        ],
      },
      {
        h: 'Traditional and modern rulers',
        p: [
          'After their discovery Uranus, Neptune and Pluto were assigned to Aquarius, Pisces and Scorpio. Most modern astrologers treat them as rulers or co-rulers of those signs, and the app shows both. Traditional astrologers keep the seven-planet scheme for dignity and for house rulership, and read the outer planets by their aspects alone. When you trace a ruler, start with the traditional one: the symmetry of the old scheme is what makes the method hold together.',
        ],
      },
    ],
    see: ['astrology/dignities/detriment-fall', 'astrology/dignities/reception', 'astrology/reading/chart-ruler', 'astrology/reading/placements'],
  },
  {
    id: 'exaltation',
    title: 'Exaltation',
    kicker: 'One sign where each planet is an honoured guest, raised up and given the best seat.',
    keywords: 'Honour · elevation · the exaltation degree',
    facts: [
      ['Score', '+4'],
      ['Sun', 'Aries, 19°'],
      ['Moon', 'Taurus, 3°'],
      ['Mercury', 'Virgo, 15°'],
      ['Venus', 'Pisces, 27°'],
      ['Mars', 'Capricorn, 28°'],
      ['Jupiter', 'Cancer, 15°'],
      ['Saturn', 'Libra, 21°'],
    ],
    body: [
      {
        h: 'What it is',
        p: [
          'Each of the seven traditional planets has one sign of exaltation, second only to its domicile in strength. The list is very old and probably Mesopotamian in origin. Some of its logic can still be seen. The Sun is exalted in Aries, where the days begin to outlast the nights, and Saturn opposite in Libra, where the nights begin to win. The day planets, the Sun, Jupiter and Saturn, are exalted in a sign that trines one of their own. The night planets, the Moon, Venus and Mars, are exalted in a sign that sextiles one of theirs. Mercury alone is exalted in a sign it also rules.',
        ],
      },
      {
        h: 'How to use it',
        p: [
          'If domicile is a planet at home, exaltation is a planet as guest of honour: well treated, visible, expected to perform. An exalted planet is read as confident and effective, sometimes a little grand. Mars in Capricorn has its heat harnessed to a long plan. Venus in Pisces loves without keeping accounts. Jupiter in Cancer is generous in the way a good household is generous. Count the whole sign as exalted. A planet is also said to receive any other that stands in the sign of its exaltation, which matters when you study reception.',
        ],
      },
      {
        h: 'The degrees',
        p: [
          'Tradition also hands down one degree in each sign as the point of deepest exaltation: 19 Aries for the Sun, 3 Taurus for the Moon, and so on. Their source is obscure, and astrologers have never agreed on how much weight they carry. Most practitioners treat the sign as what counts and regard a planet near its degree as a small extra testimony, worth a note and no more.',
        ],
      },
    ],
    see: ['astrology/dignities/rulership', 'astrology/dignities/detriment-fall', 'astrology/dignities/reception', 'astrology/dignities/sect'],
  },
  {
    id: 'detriment-fall',
    title: 'Detriment and fall',
    kicker: 'The signs opposite a planet’s home and its place of honour, where it has to work against the grain.',
    keywords: 'Debility · exile · working against the grain · peregrine',
    facts: [
      ['Scores', 'Detriment −5, fall −4'],
      ['Sun', 'Detriment Aquarius, fall Libra'],
      ['Moon', 'Detriment Capricorn, fall Scorpio'],
      ['Mercury', 'Detriment Sagittarius and Pisces, fall Pisces'],
      ['Venus', 'Detriment Aries and Scorpio, fall Virgo'],
      ['Mars', 'Detriment Taurus and Libra, fall Cancer'],
      ['Jupiter', 'Detriment Gemini and Virgo, fall Capricorn'],
      ['Saturn', 'Detriment Cancer and Leo, fall Aries'],
    ],
    body: [
      {
        h: 'What it is',
        p: [
          'A planet is in detriment in the sign opposite its domicile and in fall in the sign opposite its exaltation. The reasoning is simple: the opposite sign is ruled by a planet of contrary nature, so the guest finds the house arranged for everything it is not. Mars, who cuts and competes, is in detriment in the two signs of Venus, who joins and pleases. The Moon, exalted in the pasture of Taurus, falls in Scorpio, where nothing is taken on trust.',
        ],
      },
      {
        h: 'How to use it',
        p: [
          'Read debility as difficulty of means, not absence of the thing. A planet in detriment still does its job, but in an unfamiliar style and often with more thought than a dignified planet ever needs to give it. Saturn in Cancer builds its walls around feeling. Venus in Aries pursues where Venus usually attracts. Fall is traditionally the quieter condition: the planet is not opposed so much as overlooked, unheard where exaltation would be applauded. Many accomplished people have a debilitated planet at the centre of their work, precisely because it never came easily and so had to be learnt.',
        ],
      },
      {
        h: 'Peregrine and repair',
        p: [
          'A planet with no essential dignity of any kind is peregrine. Older texts treat this as a debility in itself, a traveller with no standing in the country it is passing through. Before judging any planet weak, check what helps it: a dignity by triplicity, term or face, a strong house, a kind aspect from Venus or Jupiter, or reception from the ruler of the sign it is in. In practice very few planets are without resources altogether.',
        ],
      },
    ],
    see: ['astrology/dignities/rulership', 'astrology/dignities/exaltation', 'astrology/dignities/reception', 'astrology/reading/placements'],
  },
  {
    id: 'triplicity',
    title: 'Triplicity',
    kicker: 'Each element has a team of three rulers, led by one planet in a day chart and another at night.',
    keywords: 'Element rulers · day and night · support',
    facts: [
      ['Score', '+3'],
      ['Fire', 'Day Sun, night Jupiter, participating Saturn'],
      ['Earth', 'Day Venus, night Moon, participating Mars'],
      ['Air', 'Day Saturn, night Mercury, participating Jupiter'],
      ['Water', 'Day Venus, night Mars, participating Moon'],
    ],
    body: [
      {
        h: 'What it is',
        p: [
          'The three signs of one element stand in trine to each other and were called a triplicity, or trigon. Each triplicity has three rulers of its own: one that leads by day, one that leads by night, and a third that assists in both. The scheme shown here is the one recorded by Dorotheus of Sidon in the first century and used through the Hellenistic and medieval periods. Ptolemy gave a simpler version with two rulers for each element and Mars chief over Water, and William Lilly followed him, giving Water to Mars alone, so English texts of the seventeenth century differ from the table here.',
        ],
      },
      {
        h: 'How to use it',
        p: [
          'A planet in a sign of an element it helps to rule has dignity by triplicity, worth three points on the old scale. Many astrologers give the full credit only to the ruler that matches the chart’s sect: the Sun in Sagittarius has it by day, Jupiter in Leo by night. The image is of belonging to a party or a family. The planet is not the owner of the house, but it is among friends, and that is often enough to steady a placement that would otherwise be peregrine.',
        ],
      },
      {
        h: 'An older technique',
        p: [
          'Hellenistic astrologers also used the triplicity rulers to judge how well a life is supported overall. They took the element of the sect light, the Sun by day or the Moon by night, and looked at the condition of its three rulers in order, the first for the earlier part of life, the second for the later and the third as a helper throughout. Well-placed rulers in strong houses were read as steady backing. It remains one of the quickest ways to see sect and triplicity working together.',
        ],
      },
    ],
    see: ['astrology/dignities/sect', 'astrology/elements/fire', 'astrology/elements/earth', 'astrology/elements/air', 'astrology/elements/water'],
  },
  {
    id: 'terms',
    title: 'Terms',
    kicker: 'Each sign is cut into five unequal stretches, each handed to one of the five planets.',
    keywords: 'Bounds · confines · the Egyptian terms',
    facts: [
      ['Score', '+2'],
      ['Also called', 'Bounds, confines'],
      ['Rulers', 'Mercury, Venus, Mars, Jupiter, Saturn (never the Sun or Moon)'],
      ['Per sign', 'Five terms of unequal length'],
      ['Example: Aries', 'Jupiter 0 to 6°, Venus 6 to 12°, Mercury 12 to 20°, Mars 20 to 25°, Saturn 25 to 30°'],
    ],
    body: [
      {
        h: 'What it is',
        p: [
          'The terms, called bounds by translators of the Greek, divide every sign into five unequal pieces and give each piece to one of the five planets. The Sun and Moon rule none. Several tables survive. The Egyptian terms are the oldest in general use and were preferred by most Hellenistic and medieval authors. Ptolemy recorded a variant, and Lilly printed a version of it. In the Egyptian table the benefics, Jupiter and Venus, tend to take the opening degrees and a malefic, Mars or Saturn, always takes the last. Added up around the whole zodiac, each planet’s share equals a number the tradition called its greater years: 57 degrees for Saturn, 79 for Jupiter, 66 for Mars, 82 for Venus and 76 for Mercury, making 360.',
        ],
      },
      {
        h: 'How to use it',
        p: [
          'A planet in its own term has a minor dignity worth two points. The sign ruler owns the house, and the term ruler sets the local rules for the few degrees in question, so it colours how the planet goes about its business. Jupiter in the terms of Saturn is a more sober Jupiter. The Ascendant’s term ruler was traditionally noted as a small signature on manner and appearance.',
        ],
      },
      {
        h: 'Why the edges matter',
        p: [
          'Terms come into their own in timing. In the old technique of directing a point through the bounds, the Ascendant is moved forward at roughly a degree a year, and each change of term ruler opens a chapter several years long under a new planet. The last degrees of every sign, always held by Mars or Saturn, are the source of the old caution about planets at the end of a sign.',
        ],
      },
    ],
    see: ['astrology/dignities/faces', 'astrology/dignities/triplicity', 'astrology/dignities/rulership', 'astrology/cycles/progressions'],
  },
  {
    id: 'faces',
    title: 'Faces',
    kicker: 'Thirty-six ten-degree decans, each with a planetary ruler, and each with a tarot card.',
    keywords: 'Decans · Chaldean order · the smallest dignity',
    facts: [
      ['Score', '+1'],
      ['Also called', 'Decans, decanates'],
      ['Size', '10°, three to a sign, thirty-six in all'],
      ['Chaldean order', 'Saturn, Jupiter, Mars, Sun, Venus, Mercury, Moon'],
      ['Aries', 'Mars, Sun, Venus'],
      ['Taurus', 'Mercury, Moon, Saturn'],
      ['Pisces', 'Saturn, Jupiter, Mars'],
    ],
    body: [
      {
        h: 'What it is',
        p: [
          'Each sign divides into three faces of ten degrees. Their rulers follow the Chaldean order, the seven planets ranked from slowest to fastest: Saturn, Jupiter, Mars, Sun, Venus, Mercury, Moon. The sequence starts with Mars in the first ten degrees of Aries and simply repeats around the zodiac. So the Sun has the second face of Aries and Venus the third, Mercury opens Taurus, and thirty-six faces later the cycle closes with Mars in the last face of Pisces. Mars therefore both ends the year and begins it.',
        ],
      },
      {
        h: 'How to use it',
        p: [
          'Face is the least of the five dignities, worth a single point. The traditional picture is of someone with barely a foothold: enough to keep them from being put out of doors, not enough for comfort. Its real use is as a last resort. A planet that would otherwise be peregrine but stands in its own face has something to hold on to. Note that many modern books use a different set of decan rulers, taken from the three signs of the same element. That is a separate system and carries no dignity score.',
        ],
      },
      {
        h: 'The faces in the tarot',
        p: [
          'The Golden Dawn gave each face to one of the thirty-six numbered Minor Arcana from Two to Ten, which is why those cards carry a planet and a sign. The Two, Three and Four of a suit take the three faces of its element’s cardinal sign, the Five to Seven the fixed sign, the Eight to Ten the mutable. The Two of Wands is Mars in Aries, the Three the Sun in Aries, the Four Venus in Aries. Much of each card’s meaning can be read straight from the pairing of planet and sign.',
        ],
      },
    ],
    see: ['tarot/structure/decans', 'astrology/dignities/terms', 'tarot/wands/wands-02', 'tarot/history/golden-dawn'],
  },
  {
    id: 'sect',
    title: 'Sect',
    kicker: 'Whether you were born by day or by night decides which planets are on your side.',
    keywords: 'Day and night · diurnal · nocturnal · the sect light',
    facts: [
      ['Day chart', 'Sun above the horizon (houses 7 to 12)'],
      ['Night chart', 'Sun below the horizon (houses 1 to 6)'],
      ['Diurnal team', 'Sun, Jupiter, Saturn'],
      ['Nocturnal team', 'Moon, Venus, Mars'],
      ['Mercury', 'Diurnal as a morning star, nocturnal as an evening star'],
      ['Sect light', 'Sun by day, Moon by night'],
    ],
    body: [
      {
        h: 'What it is',
        p: [
          'Sect divides the planets into two teams. If the Sun was above the horizon at your birth, anywhere above the line from Ascendant to Descendant, you have a day chart. If it was below, you have a night chart. The diurnal team is the Sun, Jupiter and Saturn. The nocturnal team is the Moon, Venus and Mars. Mercury joins whichever side its phase suggests: diurnal when it rises before the Sun as a morning star, nocturnal when it sets after the Sun as an evening star. The logic is one of temperament. The cold of Saturn is tempered by the warmth of day, and the heat of Mars is cooled by the night.',
        ],
      },
      {
        h: 'How to use it',
        p: [
          'Sect changes how the benefics and malefics are weighed. The benefic of the chart’s sect, Jupiter by day and Venus by night, is read as the most reliably helpful planet in the chart. The malefic contrary to the sect, Mars by day and Saturn by night, is read as the one whose lessons arrive more roughly. The malefic that belongs to the sect is more constructive: Saturn in a day chart tends to show as discipline that pays. The luminary of the sect, called the sect light, takes precedence when you ask what the chart is organised around.',
        ],
      },
      {
        h: 'Why it fell out of use and came back',
        p: [
          'Sect was fundamental to Hellenistic and medieval astrology, faded from most modern textbooks, and has returned with the translation of the older sources. It costs nothing to check, since you only need to see which side of the horizon the Sun is on, and it settles questions that sign and house leave open, above all why the same Saturn placement is carried so differently by two people.',
        ],
      },
    ],
    see: ['astrology/dignities/triplicity', 'astrology/planets/sun', 'astrology/planets/moon', 'astrology/planets/saturn', 'astrology/planets/mars', 'astrology/reading/angles'],
  },
  {
    id: 'reception',
    title: 'Reception',
    kicker: 'A planet in another’s sign is that planet’s guest, and hosts can be generous.',
    keywords: 'Host and guest · mutual reception · exchange',
    facts: [
      ['Reception', 'A planet is received by the ruler of the sign it is in'],
      ['Mutual reception', 'Two planets each in a sign the other rules'],
      ['Example by domicile', 'Venus in Aries, Mars in Taurus'],
      ['Example by exaltation', 'Moon in Cancer, Jupiter in Taurus'],
      ['Strongest when', 'The two planets are also in aspect'],
    ],
    body: [
      {
        h: 'What it is',
        p: [
          'Reception follows directly from the image of host and guest. A planet in a sign belonging to another planet is in that planet’s hands, and the owner is said to receive it. Reception can be by any dignity, though in practice only domicile and exaltation carry much weight. When two planets each occupy a sign of the other, such as Venus in Aries and Mars in Taurus, they are in mutual reception: each holds the keys to the other’s house. It can also be by exaltation. With the Moon in Cancer and Jupiter in Taurus, Jupiter is in the Moon’s exaltation and the Moon in Jupiter’s.',
        ],
      },
      {
        h: 'How to use it',
        p: [
          'Reception softens debility and improves aspects. Venus in Aries and Mars in Taurus are both in detriment, but the exchange gives each a way home: the two planets cooperate, and the matters they rule tend to be solved through each other. A square between planets that receive one another is read as a hard conversation between parties who are still willing to help. Traditional authorities held that reception works fully only when the two planets are in aspect, since a host has to be able to see the guest. Without the aspect it is a likeness of interest and no more.',
        ],
      },
      {
        h: 'In questions and relationships',
        p: [
          'Horary astrologers, Lilly among them, used reception to judge whether one party in a question is disposed to help the other. The same idea carries into comparing two charts. When your Mars falls in a sign that the other person’s Venus rules, that Venus has a natural hold on that side of you. Reception is one of the few techniques that describes goodwill, as distinct from mere contact.',
        ],
      },
    ],
    see: ['astrology/dignities/rulership', 'astrology/dignities/exaltation', 'astrology/dignities/detriment-fall', 'astrology/aspects/square'],
  },
];

export const CYCLES_INTRO: Block[] = [
  {
    p: [
      'Astrology is, underneath everything else, the study of cycles. Each planet goes round the zodiac in its own time, the Moon in a month, the Sun in a year, Saturn in a little under thirty years, and each pair of planets meets, separates and meets again in a rhythm of its own. A chart is a way of stopping all those clocks at once to see what time it is.',
      'Your natal chart is one such frozen moment: the sky as it stood when you were born, kept as a fixed reference. The sky did not stop. Transits are everything it has done since, measured against the chart you started with. When astrologers speak of a Saturn return or a Jupiter transit, they mean that a moving planet has come back to, or into aspect with, a place that matters in the birth chart.',
    ],
  },
  {
    h: 'Triggers and chapters',
    p: [
      'Speed decides what a cycle is good for. The Moon crosses a sign in two and a half days, and the Sun, Mercury and Venus in about a month. Their contacts last hours or days and are read as triggers: the mood of an afternoon, the day a conversation finally happens. Jupiter spends a year in a sign and Saturn about two and a half. Uranus, Neptune and Pluto take from seven years to a generation. Their contacts last months and are read as chapters, the slow themes within which the daily triggers fall.',
      'The entries here work outwards from the general method to the particular cycles: transits, retrograde motion, the returns that mark the ages of a life, the Moon’s phases, eclipses, the void-of-course Moon, and progressions, which use a symbolic clock in place of the real one. None of these predict events. They describe the weather a person is working in, and what kind of work the season favours.',
    ],
  },
];

export const CYCLES: Article[] = [
  {
    id: 'transits',
    title: 'Transits',
    kicker: 'The sky as it is now, measured against the chart you were born with.',
    keywords: 'Timing · triggers · applying and separating · three passes',
    facts: [
      ['Orb', 'About 1°, a little more for the Sun, Moon and angles'],
      ['Applying', 'Moving towards exact: building'],
      ['Separating', 'Moving away: settling'],
      ['Moon transits', 'A few hours'],
      ['Sun, Mercury, Venus', 'A day or two'],
      ['Mars', 'Several days'],
      ['Jupiter, Saturn', 'One to four weeks each pass'],
      ['Uranus, Neptune, Pluto', 'Weeks each pass, a year or more overall'],
    ],
    body: [
      {
        h: 'What counts',
        p: [
          'A transit is a planet in today’s sky forming an aspect to a planet or angle in your birth chart, or passing through one of its houses. If Saturn is at 14 Pisces and your natal Moon is at 14 Virgo, Saturn is opposing your Moon by transit. The conjunction, square and opposition are felt most plainly. The trine and sextile are easier and for that reason easier to miss. Orbs are kept much tighter than in a natal chart: about one degree either side of exact is the usual rule.',
        ],
      },
      {
        h: 'Applying, exact, separating',
        p: [
          'A transit has a shape in time. While the moving planet approaches the exact degree it is applying, and the matter is building. At exactness it peaks, or at least becomes clear. As it separates the pressure eases and you deal with the results. Many astrologers find the applying phase the more active of the two.',
          'Because of retrograde motion, the slower planets often make an aspect three times: once moving forwards, once backwards, and a final time forwards again. The first pass is commonly read as the matter being raised, the second as a review of it, and the third as its settlement. Neptune and Pluto can make five passes, with the whole business spread across two years.',
        ],
      },
      {
        h: 'How to weigh them',
        p: [
          'On any given day a dozen transits are within orb, and most of them do not matter much. Weigh by three things. The slower the transiting planet, the longer and deeper the theme: a Pluto transit outranks a Venus one. The more personal the natal point, the more you will notice it: transits to the Sun, the Moon, the angles and the chart ruler come first. Third, a transit can only bring out what the natal chart already holds. Jupiter crossing a tightly aspected natal Venus has more to work with than Jupiter crossing a planet that stands alone.',
          'The fast planets act as timers within the slow ones. A long Saturn square may go quiet for weeks and then be set off on the day Mars or a New Moon reaches the same degree.',
        ],
      },
      {
        h: 'In the app',
        p: [
          'Me → Transits lists the current and coming transits to your chart, with the date each is exact and a reading for each. Use it as a diary. Looking back over transits you have already lived through is the quickest way to learn how each planet behaves for you.',
        ],
      },
    ],
    see: ['astrology/aspects/orbs', 'astrology/cycles/retrograde', 'astrology/cycles/returns', 'astrology/cycles/progressions', 'astrology/reading/aspects-in-chart'],
  },
  {
    id: 'retrograde',
    title: 'Retrograde motion',
    kicker: 'A planet that appears to move backwards, and what astrologers make of the second look.',
    keywords: 'Stations · review · the shadow · apparent motion',
    facts: [
      ['Mercury', 'About 3 weeks, three or four times a year'],
      ['Venus', 'About 6 weeks, every 19 months'],
      ['Mars', '2 to 2.5 months, every 26 months'],
      ['Jupiter', 'About 4 months each year'],
      ['Saturn', 'About 4.5 months each year'],
      ['Uranus, Neptune, Pluto', 'About 5 months each year'],
      ['Sun and Moon', 'Never retrograde'],
    ],
    body: [
      {
        h: 'The geometry',
        p: [
          'No planet ever reverses in its orbit. Retrograde motion is an effect of watching from a moving Earth. When Earth overtakes a slower outer planet on the inside track, that planet seems to slide backwards against the stars, just as a slower car seems to drift back when you pass it on the motorway. This happens around the planet’s opposition to the Sun, when it is nearest to us and brightest. Mercury and Venus appear retrograde when they overtake Earth, passing between us and the Sun.',
          'The turning points are called stations. For some days around a station the planet barely moves, and astrologers treat a stationary planet as unusually concentrated: a transit made by a planet at its station is counted among the strongest.',
        ],
      },
      {
        h: 'The shadow',
        p: [
          'A retrograde planet travels the same stretch of zodiac three times: forwards, backwards, and forwards again. The shadow is a modern term for the first and third crossings, from the day the planet first reaches the degree where it will later turn direct, to the day it finally passes the degree where it turned retrograde. Anything in your chart within that stretch receives three contacts, not one.',
        ],
      },
      {
        h: 'How it is read',
        p: [
          'Traditional astrology counted retrograde motion as a weakness: the planet is going against the usual order, and what it promises is delayed, reversed or has to be done twice. Modern astrologers read it more as a turning inward. The prefix “re” covers most of it: review, revise, return, reconsider. Venus retrograde is read as a time for reassessing what and whom you value, Mars retrograde for rethinking how effort is spent. In a birth chart a retrograde planet is taken to work in a more private, considered or unconventional way, and the outer planets are retrograde for so much of the year that it is hardly remarkable in them.',
        ],
      },
      {
        h: 'A sober note on Mercury',
        p: [
          'Mercury is retrograde for about a fifth of every year, so a great deal of ordinary life, good and bad, happens under it. There is no evidence that machines or messages fail more often in those weeks. The traditional advice is modest and sensible in any season: read things twice, confirm arrangements, finish what is half done. It is not a reason to put your life on hold or to be afraid of a date in the calendar.',
        ],
      },
    ],
    see: ['astrology/planets/mercury', 'astrology/planets/venus', 'astrology/planets/mars', 'astrology/cycles/transits', 'astrology/aspects/opposition'],
  },
  {
    id: 'returns',
    title: 'Returns',
    kicker: 'Each planet comes back to where it stood at your birth, and the ages at which it does so mark a life.',
    keywords: 'Birthdays · Saturn return · midlife · the ages of life',
    facts: [
      ['Lunar return', 'Every 27.32 days'],
      ['Solar return', 'Every 365.2422 days: your birthday, give or take a day'],
      ['Nodal reversal', 'Ages 9.3, 27.9, 46.5, 65.1'],
      ['Jupiter return', 'Every 11.86 years: about 12, 24, 36, 47, 59, 71, 83'],
      ['Nodal return', 'Every 18.6 years: 18.6, 37.2, 55.8, 74.4'],
      ['Saturn return', 'Every 29.46 years: about 29.5, 59, 88'],
      ['Neptune square', 'About 41'],
      ['Uranus opposition', 'About 41 or 42 (39 to 45 by generation)'],
      ['Pluto square', 'From the mid thirties to past sixty, by generation'],
      ['Chiron return', 'About 50 to 51 (orbit just over 50 years, nudged by Saturn)'],
      ['Uranus return', 'About 84'],
    ],
    body: [
      {
        h: 'What a return is',
        p: [
          'A return is the moment a planet comes back to the exact degree it held when you were born. One cycle of that planet has closed and another begins. The quarter and half way points of the cycle, the squares and the opposition to the natal place, are read as its turning points. Because everyone meets these at about the same ages, returns describe the common shape of a human life, and your own chart shows which houses and planets yours will involve.',
        ],
      },
      {
        h: 'The short returns',
        p: [
          'The Sun returns once every tropical year, on or within a day of your birthday. A chart cast for that exact moment, the solar return, is read as a sketch of the year to come. The Moon returns every 27.32 days, and some astrologers cast a lunar return chart for the month. Jupiter comes home about every twelve years, at 12, 24, 36 and so on: years traditionally associated with growth, opportunity and a widening of horizons.',
        ],
      },
      {
        h: 'Saturn and the nodes',
        p: [
          'Saturn takes 29.46 years, so its first return falls at about 29 and a half and its second at about 59. The first is the best known passage in astrology and is read as the arrival of adult responsibility: you find out which of your structures can bear weight, and commit to them or rebuild. Its squares and oppositions, roughly every seven years, set a steady rhythm between. The lunar nodes return every 18.6 years and stand reversed, North Node on natal South Node, at 9.3 years and every 18.6 after that. Astrologers connect these years with changes of direction and with meetings that seem to matter.',
        ],
      },
      {
        h: 'The midlife cluster',
        p: [
          'Between about 36 and 45 the slow planets reach critical points one after another. Neptune squares its natal place at about 41. Uranus opposes its own at about 41 or 42, a little earlier or later depending on your birth year, because its speed varies. Pluto’s square varies most of all, since its orbit is highly eccentric: people born in the 1960s and 1970s met it in their late thirties, those born around 1900 in their sixties, and children born now will meet it later than their parents did. Together these are the astrological account of midlife: a questioning of what was built at the Saturn return.',
          'Chiron returns at about 50 or 51, read as a reckoning with an old hurt and often the start of teaching or mentoring. The second Saturn return follows at about 59, and Uranus completes its single circuit at 84.',
        ],
      },
    ],
    see: ['astrology/planets/saturn', 'astrology/planets/jupiter', 'astrology/planets/uranus', 'astrology/planets/chiron', 'astrology/planets/node', 'astrology/cycles/transits'],
  },
  {
    id: 'moon-phases',
    title: 'The Moon’s phases',
    kicker: 'The month as a relationship between the Sun and the Moon, from one meeting to the next.',
    keywords: 'Lunation · waxing and waning · New and Full Moon',
    facts: [
      ['Synodic month', '29.53 days, New Moon to New Moon'],
      ['Sidereal month', '27.32 days, once round the zodiac'],
      ['New Moon', '0 to 45° ahead of the Sun'],
      ['Crescent', '45 to 90°'],
      ['First Quarter', '90 to 135°'],
      ['Gibbous', '135 to 180°'],
      ['Full Moon', '180 to 225°'],
      ['Disseminating', '225 to 270°'],
      ['Last Quarter', '270 to 315°'],
      ['Balsamic', '315 to 360°'],
    ],
    body: [
      {
        h: 'What a phase is',
        p: [
          'The Moon has no light of its own. Its phase is simply how much of its sunlit half we can see, and that depends on the angle between the Moon and the Sun as seen from Earth. At 0 degrees the Moon is new and invisible. At 90 it is a half disc, at 180 full, at 270 a half disc again facing the other way. The phases are therefore the Sun and Moon’s cycle of aspects made visible: conjunction, square, opposition, square.',
          'The Moon circles the zodiac in 27.32 days, but by then the Sun has moved on nearly a whole sign, and the Moon needs two more days to catch it up. That is why the month of the phases, the synodic month, is 29.53 days, and why each New Moon usually falls in the sign after the last.',
        ],
      },
      {
        h: 'The eight phases',
        p: [
          'Modern astrology, following Dane Rudhyar, divides the cycle into eight phases of 45 degrees. The waxing half builds: the New Moon is a beginning made in the dark, the Crescent a first effort against inertia, the First Quarter a crisis of action, the Gibbous phase a time of refining. The waning half distributes: the Full Moon brings things into the open, the Disseminating phase shares what was found, the Last Quarter is a crisis of belief in which old forms are let go, and the Balsamic phase is a quiet closing down before the next beginning.',
        ],
      },
      {
        h: 'New and Full Moons in the signs',
        p: [
          'At a New Moon the Sun and Moon share a sign, and the month ahead takes its tone from it. A common practice is to see which house of your chart the New Moon falls in and treat that area as the month’s fresh start. A Full Moon always sets two opposite signs against each other, the Sun in one and the Moon in the other, and is read as a point of culmination or tension between those two houses. A lunation counts for more when it falls within a few degrees of a natal planet or angle.',
        ],
      },
      {
        h: 'The phase you were born under',
        p: [
          'The angle between your natal Sun and Moon gives your natal phase, read as a basic temperament. Someone born just after a New Moon is taken to act on instinct and work things out afterwards. Someone born at the Full Moon tends to understand themselves through relationship, with the Sun and Moon pulling opposite ways. Someone born in the Balsamic phase is often described as finishing things, at home with endings and with solitude.',
        ],
      },
    ],
    see: ['astrology/planets/moon', 'astrology/planets/sun', 'astrology/cycles/eclipses', 'astrology/cycles/void', 'astrology/aspects/conjunction', 'astrology/aspects/opposition'],
  },
  {
    id: 'eclipses',
    title: 'Eclipses',
    kicker: 'New and Full Moons that fall on the Moon’s nodes, where the lights can cover one another.',
    keywords: 'Nodes · eclipse seasons · Saros · turning points',
    facts: [
      ['Solar eclipse', 'A New Moon within about 18° of a node'],
      ['Lunar eclipse', 'A Full Moon within about 12° of a node (wider for a faint penumbral one)'],
      ['Eclipse season', 'About 35 days, every 173 days or so'],
      ['Per year', 'Four to seven, counting both kinds'],
      ['Saros cycle', '223 lunar months: about 18 years 11 days'],
      ['Nodal cycle', '18.6 years backwards through the zodiac'],
    ],
    body: [
      {
        h: 'Why they happen when they do',
        p: [
          'If the Moon’s orbit lay flat in the same plane as Earth’s, there would be a solar eclipse at every New Moon and a lunar one at every Full Moon. It is tilted by about five degrees, so in most months the Moon passes above or below the line. The two points where its path crosses the Sun’s are the lunar nodes. Only when a New or Full Moon happens close to a node are the three bodies lined up well enough for a shadow to fall. At a solar eclipse the Moon covers the Sun. At a lunar eclipse the Moon passes through the shadow of Earth.',
        ],
      },
      {
        h: 'Seasons and the Saros',
        p: [
          'The Sun reaches one node or the other a little less than every six months, and for about five weeks around that date any lunation is an eclipse. Each of these eclipse seasons brings at least two eclipses, one solar and one lunar a fortnight apart, and occasionally three. Because the nodes drift slowly backwards, taking 18.6 years to go round, the seasons fall about twenty days earlier each year and the eclipses work their way backwards through the signs, spending around a year and a half in each opposite pair.',
          'The Babylonians found that after 223 lunar months, about 18 years and 11 days, the Sun, Moon and node return to almost the same arrangement and a near copy of an eclipse occurs. This is the Saros cycle. Each eclipse belongs to a Saros family that runs for more than a thousand years, and some astrologers read an eclipse in the light of the chart of its family’s first member.',
        ],
      },
      {
        h: 'How astrologers read them',
        p: [
          'Eclipses are treated as stronger and longer lasting than ordinary lunations. A solar eclipse is read as a marked new beginning, a lunar eclipse as a culmination or a release. Two things are checked. The first is the pair of houses the eclipse axis falls across in your chart, which shows the area of life under review for the year and a half that eclipses stay in those signs. The second is whether an eclipse lands within two or three degrees of a natal planet or angle, by conjunction or opposition. If it does, that planet’s business is likely to be prominent in the following months. If it does not, the eclipse may pass with little to mark it.',
        ],
      },
      {
        h: 'Without fatalism',
        p: [
          'Older astrology regarded eclipses with dread, as omens for kings and countries, and some of that tone lingers in popular writing. It is not warranted. Several eclipses occur every year, and everyone alive has lived through dozens. The sober reading is that they mark the points where a slow story turns a page. They ask for attention, not alarm.',
        ],
      },
    ],
    see: ['astrology/planets/node', 'astrology/cycles/moon-phases', 'astrology/cycles/returns', 'astrology/planets/sun', 'astrology/planets/moon'],
  },
  {
    id: 'void',
    title: 'The void-of-course Moon',
    kicker: 'The stretch between the Moon’s last aspect in a sign and its arrival in the next.',
    keywords: 'Void of course · pause · between signs',
    facts: [
      ['Begins', 'At the Moon’s last exact major aspect in its sign'],
      ['Ends', 'When the Moon enters the next sign'],
      ['Aspects counted', 'Conjunction, sextile, square, trine, opposition'],
      ['Length', 'From a few minutes to more than a day'],
      ['How often', 'Every two and a half days or so'],
      ['In the app', 'Shown in Today, with start and end times'],
    ],
    body: [
      {
        h: 'What it is',
        p: [
          'The Moon spends about two and a half days in each sign, and on the way through it makes a series of aspects to the Sun and planets. Sooner or later it completes the last major aspect it will make before leaving. From that moment until it crosses into the next sign it is void of course: running on with nothing ahead of it. The aspects counted are the five Ptolemaic ones, the conjunction, sextile, square, trine and opposition. If a planet sits in the last degrees of a sign the void may last only minutes. If the planets are all bunched in early degrees it can last a day or more.',
        ],
      },
      {
        h: 'Definitions differ',
        p: [
          'The idea is ancient, but its edges have moved. The definition above is the standard modern one. Traditional astrologers count only aspects to the seven visible planets, while most modern almanacs include Uranus, Neptune and Pluto, which shortens many voids. The app follows the modern practice and counts the Sun and the planets from Mercury to Pluto. Lilly described the void Moon a little differently, as one that is not applying to any planet within orb, and noted that it does better in Taurus, Cancer, Sagittarius and Pisces, the signs of its own dignity and of Jupiter’s.',
        ],
      },
      {
        h: 'How it is used',
        p: [
          'In horary astrology, where a chart is cast for the moment of a question, the Moon’s coming aspects describe how the matter will develop. A void Moon has none to make, and the traditional judgement is that nothing will come of the matter, or that there is nothing to worry about. Electional astrology, the choosing of times, borrowed the idea: things begun under a void Moon are said not to turn out as planned, or to lead nowhere in particular.',
          'In daily practice the void is treated as a natural pause. It is thought well suited to routine, rest, finishing, tidying and reflection, and less suited to launches and first meetings. Hold this lightly. The void comes round every couple of days, most of life cannot wait for it, and it is one small factor among many. Its best use is as a prompt to notice the rhythm of your own attention.',
        ],
      },
      {
        h: 'In the app',
        p: [
          'Today shows whether the Moon is void now, or when it next will be, along with the aspect that closes its business in the present sign and the time it enters the next. You can also ask to be alerted when a void begins.',
        ],
      },
    ],
    see: ['astrology/planets/moon', 'astrology/cycles/moon-phases', 'astrology/aspects/orbs', 'astrology/cycles/transits'],
  },
  {
    id: 'progressions',
    title: 'Progressions',
    kicker: 'A symbolic clock in which each day after birth stands for a year of life.',
    keywords: 'Secondary progressions · a day for a year · solar arc',
    facts: [
      ['Rule', 'One day after birth for one year of life'],
      ['Progressed Sun', 'About 1° a year, a new sign every 30 years or so'],
      ['Progressed Moon', '12 to 15° a year, about 2.5 years in each sign'],
      ['Moon’s circuit', '27 to 28 years'],
      ['Progressed lunation cycle', 'About 29.5 years, New Moon to New Moon'],
      ['Orb', '1°'],
    ],
    body: [
      {
        h: 'A day for a year',
        p: [
          'Secondary progressions rest on a simple equation: the sky on the first day after your birth describes your first year, the tenth day your tenth year, the fortieth day your fortieth. To find your progressed chart for the age of 35, an astrologer looks at where the planets stood 35 days after you were born. It is a symbolic measure, not a physical one. The idea is that the opening weeks of life hold, in miniature, the pattern of what unfolds later. Transits describe the weather arriving from outside. Progressions are read as the slower ripening of the person.',
        ],
      },
      {
        h: 'What moves, and how far',
        p: [
          'In ninety days of real time the outer planets barely shift, so progressions belong to the Sun, the Moon and the inner planets. The progressed Sun advances about a degree a year and changes sign roughly once in thirty years, which is read as a gradual change of emphasis in how you live out your Sun. Its change of house is noted in the same way. Mercury, Venus and Mars move at varying speeds and may turn retrograde or direct by progression, a change that astrologers mark as a long, slow shift in how that planet works. Aspects are counted with an orb of one degree, so a progressed aspect is in force for about two years if the Sun makes it.',
        ],
      },
      {
        h: 'The progressed Moon',
        p: [
          'The progressed Moon is the hand that moves fast enough to watch. It covers twelve to fifteen degrees a year, spends about two and a half years in each sign and each house, and completes the circle in 27 to 28 years, returning to its natal place just before the first Saturn return. Its sign and house are read as the emotional focus of the present chapter: where your attention keeps going, and what you currently need in order to feel settled.',
          'Set the progressed Moon against the progressed Sun and you have the progressed lunation cycle, a single month of phases stretched over about 29 and a half years. A progressed New Moon is taken to open a chapter of that length, with the progressed Full Moon as its fruiting some fifteen years on. Many astrologers consider these two the most important progressed events of a life.',
        ],
      },
      {
        h: 'Solar arc',
        p: [
          'Solar arc directions are a related method in which every planet and angle is moved forward by the same distance the progressed Sun has travelled, about a degree for each year of life, so that even the slowest planets come into play.',
          'Read progressions together with transits. The usual teaching is that a progression shows what has become ready, and a transit to the same point shows when it is set in motion.',
        ],
      },
    ],
    see: ['astrology/cycles/transits', 'astrology/cycles/moon-phases', 'astrology/cycles/returns', 'astrology/planets/moon', 'astrology/planets/sun'],
  },
  {
    id: 'precession',
    title: 'Signs and constellations',
    kicker: 'Why the zodiac ring sits about one sign off the stars behind it, and why both are right.',
    keywords: 'Precession · tropical and sidereal zodiacs · ayanamsa · the constellations',
    facts: [
      ['Cause', 'The slow wobble of the Earth’s axis'],
      ['Rate', 'About 50 arcseconds a year: 1° every 72 years'],
      ['Full circle', 'About 25,800 years'],
      ['Gap today', 'About 24° (Lahiri); about 25° (Fagan-Bradley)'],
      ['Frames last matched', 'Roughly 1,700 to 1,800 years ago'],
      ['First described', 'Hipparchus, about 130 BCE'],
    ],
    body: [
      {
        h: 'What you see in the Sky',
        p: [
          'In the Sky view the coloured ring is the zodiac the app is using, and the star figures behind it are the constellations where they really stand tonight. With the tropical zodiac, the default, the two do not line up: the sign of Aries on the ring sits mostly over the stars of Pisces, Taurus over Aries, and so on round the circle. Nothing is misdrawn. The ring and the stars measure different things, and the gap between them is real.',
          'The names among the stars belong to the constellations, not the signs, and include Ophiuchus, the Serpent Bearer, whose stars the Sun also crosses each year. Tap any of them to come back to this page.',
        ],
      },
      {
        h: 'Two ways of measuring',
        p: [
          'The tropical zodiac starts at the March equinox, the moment the Sun crosses the celestial equator going north, and counts twelve equal signs of 30° from there. It is tied to the seasons: the Sun enters Aries at the start of northern spring and Cancer at midsummer every year. This is the zodiac of Western astrology since Ptolemy, and the one the app uses for your chart unless you change it.',
          'The sidereal zodiac also has twelve equal signs of 30°, but anchors them to the fixed stars instead of the equinox. It is the standard in Indian (Jyotish) astrology and is used by some Western astrologers. Switch to it with the Tropical and Sidereal buttons on the Sky view (or under Settings, Astrology, Zodiac, which also offers Fagan-Bradley), and the ring turns to sit over the constellations, while every position in the app, your chart included, moves back by the same amount.',
        ],
      },
      {
        h: 'Precession: why they drift',
        p: [
          'The Earth spins like a slightly tilted top, and the pull of the Sun and Moon on its equatorial bulge makes its axis trace a slow circle, taking about 25,800 years to go round. As the axis turns, the equinox point slides backwards along the ecliptic against the stars by about 50 arcseconds a year, or one degree every 72 years. This is the precession of the equinoxes, first measured by the Greek astronomer Hipparchus around 130 BCE.',
          'Some 1,700 to 1,800 years ago, when the tropical zodiac was being fixed in Western astrology, the two frames roughly coincided. The equinox has since moved about 24° back, nearly a whole sign, which is why the Sun at the March equinox now stands among the stars of Pisces. The distance between the two zodiacs is called the ayanamsa. Different sidereal traditions set its starting point slightly differently: the Lahiri value, the official one in India, is about 24° today; Fagan-Bradley, used by Western siderealists, is about 25°.',
        ],
      },
      {
        h: 'Signs are not constellations',
        p: [
          'Even the sidereal signs are not the constellations themselves. Signs are equal 30° divisions; constellations are star patterns of very different sizes, with official boundaries drawn by the International Astronomical Union in 1930. Along the ecliptic, Virgo spans more than 40°, while Scorpius covers only about 7°, and the ecliptic also crosses Ophiuchus, the Serpent Bearer, for about 18° between Scorpius and Sagittarius. No zodiac of twelve equal signs can match the stars exactly; the constellations gave the signs their names, not their sizes.',
        ],
      },
      {
        h: 'Which one is right?',
        p: [
          'Both are accurate measurements; they answer different questions. The tropical zodiac describes the Sun’s place in the cycle of the seasons, the sidereal zodiac its place against the stars. Astrologers choose between them on grounds of tradition and practice, not of astronomy, since astronomy itself uses neither: astronomers give positions in degrees of ecliptic longitude from the equinox, and name constellations by the IAU boundaries. The app computes the planets the same way whichever you choose, and only the starting point changes.',
        ],
        deep: false,
      },
      {
        h: 'The ages',
        deep: true,
        p: [
          'The drift of the equinox through the constellations gives the idea of astrological ages, each named for the constellation that the March equinox point stands in. We are in the Age of Pisces. When the Age of Aquarius begins depends on where the boundary is drawn: using the IAU constellation boundaries, the equinox point crosses into Aquarius around the year 2600; using equal 30° signs, estimates range across several centuries because the starting point itself is disputed.',
        ],
      },
    ],
    see: ['astrology/signs/aries', 'astrology/signs/pisces', 'astrology/cycles/transits'],
  },
];

export const READING_INTRO: Block[] = [
  {
    p: [
      'A birth chart holds ten planets in twelve signs and twelve houses, joined by a few dozen aspects. Every one of those facts has a meaning you can look up, and the commonest beginner’s mistake is to do exactly that: to list forty statements, half of which contradict the other half, and call the list a reading.',
      'A chart is read by weighing, not by listing. Some factors are structural and describe the person in any company: the Sun, the Moon, the Ascendant and its ruler. Some are loud because they are exact, or sit on an angle, or are repeated three times over in different forms. Most of the rest is detail, true but minor, and makes sense only once the main lines are drawn. The skill lies in knowing which is which.',
    ],
  },
  {
    h: 'An order of work',
    p: [
      'A fixed order of work is what stops you drowning in detail. The seven entries that follow set one out, and each takes one step. Begin with the three great personal points. Check the angles, and know what you lose if the birth time is uncertain. Find the planet that rules the chart and judge its condition. Learn to read any single placement as a sentence made of planet, sign, house and rulership. Take the aspects in order of closeness. Step back and look at the overall shape. Only then gather what repeats into a handful of themes.',
      'Work through it with your own chart open in the app (Me → Open my chart) and a notebook beside you. Write short notes at each step and resist conclusions until the last. The order is not sacred, and experienced astrologers bend it freely, but it is a dependable way to arrive at a reading that sounds like one person and not a committee.',
    ],
  },
];

export const READING: Article[] = [
  {
    id: 'big-three',
    title: 'The big three',
    kicker: 'Sun, Moon and Ascendant: what you are growing into, what you need, and how you meet the world.',
    keywords: 'Sun · Moon · Ascendant · the first sketch',
    facts: [
      ['Sun', 'Identity, purpose, vitality'],
      ['Moon', 'Needs, habits, feeling, the body’s moods'],
      ['Ascendant', 'Approach, manner, the first impression'],
      ['Needs a birth time', 'The Ascendant always, the Moon sometimes'],
      ['For each, note', 'Sign, house, closest aspects'],
    ],
    body: [
      {
        h: 'Three different questions',
        p: [
          'The Sun, the Moon and the Ascendant are the natural first step because they answer three questions that are easily confused. The Sun shows what you are here to become: the central purpose, and what makes you feel alive when you are doing it. The Moon shows what you need in order to feel safe: your habits, your instinctive reactions, what you reach for when tired. The Ascendant, the sign rising on the eastern horizon at the moment of birth, shows how you come through the door: your manner, your style of approach, and the way others first read you.',
        ],
      },
      {
        h: 'The method',
        p: [
          'Open your chart and take each of the three in turn. Write down its sign, its house and the one or two closest aspects it makes. The sign gives the style, the house gives the area of life where it is most at work, and the aspects show which other planets have a say. Then put the three side by side and ask how they get along. Compare their elements first. A Leo Sun with an Aquarius Moon wants to be seen and also needs distance. A Taurus Moon behind a Gemini Ascendant looks quicker and lighter than it feels.',
          'Where the three agree, the person is all of a piece and the trait is unmistakable. Where they disagree you have found the first real piece of character, because most people live exactly in the gap between what they want, what they need and how they appear.',
        ],
      },
      {
        h: 'What to be careful of',
        p: [
          'The Sun sign is reliable for anyone whose birth date is known, apart from the day on which the Sun changes sign. The Ascendant changes sign about every two hours and cannot be known without a birth time. The Moon moves about thirteen degrees a day, so on a day when it changes sign an untimed chart cannot tell you which Moon you have.',
          'Remember too that these three are a sketch, not the portrait. Two people with the same Sun, Moon and Ascendant signs can differ widely once the houses, rulers and aspects are taken into account. Use the big three to set the frame, and let the rest of the method fill it.',
        ],
      },
    ],
    see: ['astrology/planets/sun', 'astrology/planets/moon', 'astrology/houses/house-1', 'astrology/reading/angles', 'astrology/reading/chart-ruler'],
  },
  {
    id: 'angles',
    title: 'The four angles',
    kicker: 'Ascendant, Descendant, Midheaven and Imum Coeli: the cross that pins the chart to a time and place.',
    keywords: 'Ascendant · Descendant · Midheaven · IC · birth time',
    facts: [
      ['Ascendant (ASC)', 'Eastern horizon: self, body, approach'],
      ['Descendant (DSC)', 'Western horizon: the other, partnership'],
      ['Midheaven (MC)', 'Highest point of the zodiac: vocation, public standing'],
      ['Imum Coeli (IC)', 'Lowest point: home, roots, private life'],
      ['Speed', 'About 1° every four minutes on average; the Ascendant faster or slower by sign and latitude'],
      ['Without a birth time', 'No angles, no houses, an uncertain Moon'],
    ],
    body: [
      {
        h: 'What they are',
        p: [
          'The planets’ places in the signs are the same for everyone born on the same day. What makes a chart yours is the turning of the Earth, which carries the whole zodiac past the horizon once in twenty-four hours. The angles record where it had got to. The Ascendant is the degree rising in the east and the Descendant the degree setting opposite. The Midheaven is the degree of the zodiac crossing the meridian, due south or due north of you and at its highest, and the Imum Coeli is the point opposite, beneath your feet. They begin the first, seventh, tenth and fourth houses in most house systems.',
        ],
      },
      {
        h: 'How to read them',
        p: [
          'Think of two axes. The horizon runs from self to other: how you present yourself at the Ascendant, and what you seek out or meet in other people at the Descendant. The meridian runs from private to public: where you come from at the IC, and what you are known for at the Midheaven. Note the sign on each and find its ruler.',
          'Then look for planets close to any angle, within about eight degrees and especially within three. An angular planet is among the strongest things in a chart, whatever its sign. Saturn on the Midheaven or Venus rising colours the whole life, and should be moved near the top of your notes.',
        ],
      },
      {
        h: 'What an untimed chart loses',
        p: [
          'The angles move about a degree every four minutes on average (the Ascendant faster through some signs and slower through others, depending on your latitude), so a birth time that is half an hour out can change the rising sign and shift every house. Check the source of yours. A time from a birth certificate or hospital record is best, a parent’s memory is often rounded, and a guess is a guess.',
          'With no time at all, astrologers usually cast the chart for noon and read only what survives: the planets in their signs, the aspects between them, and the Moon with caution, since it could be six or seven degrees either side of its noon place. The Ascendant, the Midheaven, the houses, the chart ruler and sect are all unavailable. That still leaves a good deal, but say plainly what is missing and do not guess.',
        ],
      },
    ],
    see: ['astrology/houses/house-1', 'astrology/houses/house-4', 'astrology/houses/house-7', 'astrology/houses/house-10', 'astrology/reading/chart-ruler', 'astrology/dignities/sect'],
  },
  {
    id: 'chart-ruler',
    title: 'The chart ruler',
    kicker: 'The planet that rules your rising sign speaks for the whole chart. Find it, then see how it is faring.',
    keywords: 'Lord of the Ascendant · steersman · condition',
    facts: [
      ['Find it', 'The ruler of the sign on the Ascendant'],
      ['Its house', 'Where life keeps steering'],
      ['Its sign', 'In what style'],
      ['Its condition', 'Dignity, sect, aspects, speed and direction'],
      ['Modern rulers', 'For Scorpio, Aquarius and Pisces rising, read both'],
    ],
    body: [
      {
        h: 'What it is',
        p: [
          'The Ascendant stands for you, and the planet that rules the Ascendant’s sign acts on your behalf throughout the chart. Older astrologers called it the lord of the Ascendant and compared it to the steersman of a ship. With Aries rising it is Mars, with Taurus or Libra rising Venus, with Gemini or Virgo Mercury, with Cancer the Moon, with Leo the Sun, with Sagittarius or Pisces Jupiter, with Capricorn or Aquarius Saturn, and with Scorpio Mars. If you use the modern rulers, read Pluto, Uranus or Neptune alongside the traditional planet for Scorpio, Aquarius or Pisces rising, but begin with the traditional one.',
        ],
      },
      {
        h: 'Where it is',
        p: [
          'First find its house. The chart ruler’s house shows where your life keeps steering, the area you come back to and are identified with. Then take its sign, which shows the manner in which you go about it. Someone with Sagittarius rising has Jupiter as ruler. If that Jupiter is in the tenth house, the life is pulled towards work and public role. If it is in the fourth, the same expansive temper turns towards home, family and roots, and the person may be far more private than the rising sign suggests.',
        ],
      },
      {
        h: 'How it is faring',
        p: [
          'Now judge its condition, as you would ask after anyone doing an important job. Is it dignified where it stands, or in detriment or fall? Is it of the chart’s sect? Is it direct or retrograde, and is it too close to the Sun? Which planets aspect it most closely? Take the example further. Jupiter in the tenth with Sagittarius rising is in Virgo, the sign of its detriment. This does not make for a weak career. It says that growth has to come through detail, craft and service, which is not Jupiter’s natural style, and that the grand gesture will work less well than the careful one. If Mercury, ruler of Virgo, is strong and in aspect to Jupiter, the host is helping the guest, and the placement is much improved.',
          'A ruler in good condition suggests a person who gets where they are going by fairly direct means. A ruler under pressure suggests a more winding road, and the planets pressing on it say what the difficulty is made of.',
        ],
      },
    ],
    see: ['astrology/dignities/rulership', 'astrology/dignities/reception', 'astrology/dignities/sect', 'astrology/reading/angles', 'astrology/reading/placements'],
  },
  {
    id: 'placements',
    title: 'Reading a placement',
    kicker: 'Planet, sign, house and rulership: four parts that make one sentence.',
    keywords: 'What · how · where · on whose behalf',
    facts: [
      ['Planet', 'What is acting'],
      ['Sign', 'How it acts'],
      ['House', 'Where in life it acts'],
      ['Rulership', 'Which houses it acts for'],
      ['Condition', 'How easily: dignity and aspects'],
    ],
    body: [
      {
        h: 'The grammar',
        p: [
          'Every placement can be read as a sentence. The planet is the subject: a particular drive, such as Venus relating or Saturn limiting. The sign is the adverb, the style in which the planet behaves. The house is the place, the department of life where it mostly does so. The fourth part is the one beginners leave out, and it is what turns a pile of placements into a chart. Each planet rules one or two signs, those signs fall on particular houses, and the planet carries the business of those houses with it wherever it goes.',
        ],
      },
      {
        h: 'A worked example',
        p: [
          'Take a chart with Libra rising and Mars at 12 Cancer in the tenth house. Begin with the planet: Mars is drive, assertion, the will to act and to defend. Add the sign. In Cancer, Mars acts protectively and indirectly, moved by feeling and by loyalty to its own people more than by open competition. Cancer is the sign of Mars’s fall, so the drive is real but does not come out in a straight line: it may show as tenacity, as sideways manoeuvring, or as a temper that is slow to rise and slow to pass.',
          'Add the house. The tenth is career and public standing, so this effort goes into work and reputation, and others are likely to see this person as a fighter for their team or their cause. Now the rulership. With Libra rising, Aries is on the seventh house and Scorpio on the second, and Mars rules both. So partnership and earnings are tied to the career. A reasonable reading is that this person’s working life involves a close partner, or that their income depends directly on their standing.',
          'Last, check the dispositor. Mars in Cancer answers to the Moon, so the Moon’s condition tells you how well this Mars is supported.',
        ],
      },
      {
        h: 'Keeping it honest',
        p: [
          'Write the sentence out in full for each planet, at least while you are learning. Keep the words plain and the claims modest: “tends to”, “is likely to look for”. One placement never settles anything. It is a testimony to be weighed against the others, and the same Mars would read quite differently with Saturn conjunct it or Jupiter in trine. Do the Sun, the Moon and the chart ruler first, then the other planets. Notes on the outer planets can be brief, since their signs are shared by everyone of the same age and it is their houses and aspects that are personal.',
        ],
      },
    ],
    see: ['astrology/dignities/rulership', 'astrology/dignities/detriment-fall', 'astrology/planets/mars', 'astrology/signs/cancer', 'astrology/houses/house-10', 'astrology/reading/chart-ruler'],
  },
  {
    id: 'aspects-in-chart',
    title: 'Aspects in the chart',
    kicker: 'Start with the tightest aspects and the largest patterns, and let the rest wait.',
    keywords: 'Orb · tightest first · patterns · the unaspected planet',
    facts: [
      ['First', 'Aspects within 2 or 3° of exact'],
      ['Then', 'Aspects to the Sun, Moon, angles and chart ruler'],
      ['Then', 'Patterns: T-square, grand trine, grand cross, yod'],
      ['Applying', 'Usually stronger than separating'],
      ['Also note', 'Any planet with no major aspects'],
    ],
    body: [
      {
        h: 'Why order matters',
        p: [
          'A chart may contain twenty or thirty aspects within the usual orbs, and they are not equally important. An aspect is a conversation between two planets, and its closeness decides how loud it is. A square one degree from exact will be lived every day. A square seven degrees wide is background. So sort before you interpret.',
        ],
      },
      {
        h: 'The method',
        p: [
          'List the aspects in your chart by orb, tightest first. Mark everything within about three degrees, and treat those three or four aspects as the spine of the chart. Then mark any aspect, even a wider one, that involves the Sun, the Moon, the chart ruler, or a planet sitting on an angle. Conjunctions come first among equals, because two planets in the same place cannot act separately. Squares and oppositions come next, since tension demands a response. Trines and sextiles describe ease and talent, which people use without noticing and seldom ask about.',
          'Read each one as you read a placement, in a full sentence: these two drives are bound together in this way, across these two houses. Then consider which of the pair is slower, since the slower planet generally sets the terms for the faster. If the birth time is good, note whether the aspect is applying or separating. An applying aspect is usually felt as the stronger.',
        ],
      },
      {
        h: 'Patterns',
        p: [
          'Next look for aspects that join into figures, because a figure involving three or four planets outweighs any single line. A T-square, two planets in opposition both squared by a third, puts great pressure on the third planet, and that planet is often the most driven point in the chart. A grand trine links three planets in one element in an easy, self-contained circuit. A grand cross and a yod are rarer. A stellium works as one compound conjunction.',
        ],
      },
      {
        h: 'What is left out',
        p: [
          'Notice also what makes no aspect. A planet with no major aspects is not weak. It tends to work on its own, strongly but without connection to the rest, and people often describe that side of themselves as all or nothing. Leave the minor aspects until everything above is understood. They add shading, and they can be switched on in the app when you want them.',
        ],
      },
    ],
    see: ['astrology/aspects/orbs', 'astrology/aspects/patterns', 'astrology/aspects/conjunction', 'astrology/aspects/square', 'astrology/aspects/minor', 'astrology/cycles/transits'],
  },
  {
    id: 'shape',
    title: 'The shape of the chart',
    kicker: 'Where the planets crowd and where they are absent: hemispheres, elements, stelliums and empty houses.',
    keywords: 'Hemispheres · balance · stellium · empty houses',
    facts: [
      ['Above the horizon', 'Houses 7 to 12: outward, public'],
      ['Below the horizon', 'Houses 1 to 6: inward, private'],
      ['Eastern half', 'Houses 10 to 3: self-directed'],
      ['Western half', 'Houses 4 to 9: turned towards others'],
      ['Stellium', 'Three or more planets in one sign or house (some say four)'],
      ['Empty house', 'Read its ruler'],
    ],
    body: [
      {
        h: 'Hemispheres',
        p: [
          'Before the details, look at the chart as a picture and see where the weight lies. The horizon divides it into an upper half, houses seven to twelve, and a lower half, houses one to six. Many planets above are read as a life lived outwardly, in view of others. Many below suggest a private person whose important events happen at home and within. The meridian divides east from west. Planets massed on the Ascendant’s side, houses ten to three, are taken to show someone who sets their own course. Planets on the Descendant’s side show someone whose life is shaped through other people and through response. None of this is good or bad. It is emphasis.',
        ],
      },
      {
        h: 'Elements and modes',
        p: [
          'Count the planets in each element and each mode, giving most weight to the Sun, the Moon, the Ascendant and its ruler. A strong element is a fluency: plenty of Earth is practical competence, plenty of Air a life in ideas and talk. A missing or thin element is more interesting. People tend either to overlook that side of life or to pursue it hard, often through partners and friends who have what they lack. Do the same for cardinal, fixed and mutable. The count is a blunt tool, so use it to pose questions, not to answer them.',
        ],
      },
      {
        h: 'Stelliums',
        p: [
          'Three or more planets in one sign or house, some astrologers say four, form a stellium. That sign and house become a centre of gravity, and so does the planet that rules the sign, since it disposes of the whole group. A stellium brings great concentration, and sometimes a certain lopsidedness. Because the Sun, Mercury and Venus are never far apart, those three together are common, and a stellium counts for more when it includes the Moon or a slower planet.',
        ],
      },
      {
        h: 'Empty houses',
        p: [
          'Ten planets cannot fill twelve houses, so every chart has empty ones, and beginners often worry that an empty seventh means no partner or an empty tenth no career. It means nothing of the kind. An empty house simply has no planet making a permanent point of it. Its affairs are still described by the sign on its cusp and above all by the planet that rules that sign. Find the ruler, read its house, sign and condition, and you have the story of the empty house. Transiting planets also pass through every house in their turn.',
        ],
      },
    ],
    see: ['astrology/elements/polarity', 'astrology/elements/cardinal', 'astrology/elements/fixed', 'astrology/elements/mutable', 'astrology/aspects/patterns', 'astrology/dignities/rulership'],
  },
  {
    id: 'synthesis',
    title: 'Synthesis',
    kicker: 'Find the three or four themes the chart says more than once, and learn to speak about them with care.',
    keywords: 'Repetition · themes · contradiction · responsibility',
    facts: [
      ['Look for', 'What is said three times in different ways'],
      ['Aim for', 'Three or four themes'],
      ['Keep', 'Contradictions: they are real'],
      ['Language', 'Tendencies and questions, not verdicts'],
      ['Never', 'Predict death or illness, or decide for someone'],
    ],
    body: [
      {
        h: 'Finding what repeats',
        p: [
          'By now you have pages of notes. Synthesis is the work of reducing them. Read them through and mark anything that turns up more than once in a different form. A long-standing rule of thumb says that a chart has to say something three times before you can rely on it. Suppose the Moon is in Capricorn, Saturn sits on the Ascendant, and the chart ruler is in the tenth house. Three separate factors all say responsibility, self-reliance and early seriousness. That is a theme. A single trine suggesting the opposite is a detail.',
          'Aim for three or four themes, each backed by several testimonies, and put them in order of strength. A useful test is to state each in one plain sentence that contains no astrological word. If you cannot, you have not finished understanding it.',
        ],
      },
      {
        h: 'Keeping the contradictions',
        p: [
          'Do not tidy away what conflicts. If one theme says a need for security and another a need to break free, the chart is not wrong and you have not misread it. People contain contradictions, and the most useful thing a reading can do is name both sides and show where each lives: which house, which relationships, which stage of life. Often the two sides take turns, or one is lived out openly while the other is met in other people.',
        ],
      },
      {
        h: 'Speaking responsibly',
        p: [
          'A chart describes tendencies, capacities and tensions. It does not describe fixed outcomes, and the same configuration is lived at very different levels by different people. So speak in possibilities. “This often shows as” is honest. “You are” and “you will” are not. Offer your reading as a question and let the person tell you how it fits. They are the authority on their own life, and you are reading a symbol of it.',
          'Some limits are firm. Do not predict death, illness or disaster from a chart. Do not use it to tell anyone whether to leave a partner, take a job or make an investment. Those are their decisions, and matters of health, law and money belong with qualified people. Do not read the chart of someone who is not present and has not asked, as a way of judging them. Say plainly when the birth time is doubtful.',
          'A good reading leaves a person with more room, not less: a clearer view of their own pattern, and a sense that they have a choice in how to live it.',
        ],
      },
    ],
    see: ['astrology/reading/big-three', 'astrology/reading/chart-ruler', 'astrology/reading/aspects-in-chart', 'astrology/reading/shape', 'tarot/reading/ethics'],
  },
];
