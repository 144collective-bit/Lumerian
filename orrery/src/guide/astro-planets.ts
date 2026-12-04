// The guide's entries on the planets and points: what each one means, how it is read in a birth
// chart and by transit, and where the meaning comes from.

import type { Article, Block } from './types';

export const PLANETS_INTRO: Block[] = [
  {
    p: [
      'Astrology began with what anyone can see. Against the fixed stars, seven lights move: the Sun, the Moon, Mercury, Venus, Mars, Jupiter and Saturn. The Greeks called them planetes, wanderers, and for some two thousand years these seven were the whole cast. Their meanings were drawn from how they look and behave: Mars is red and changes brightness dramatically, Saturn is dim and slow, Venus is brilliant and never strays far from the Sun.',
      'The Sun and Moon are the luminaries, the two lights, and they outrank the rest. The Sun describes the core of a person and the Moon their needs and instincts. Every other planet is weighed against them.',
    ],
  },
  {
    h: 'Families of planets',
    p: [
      'Modern astrologers sort the planets by speed. The Sun, Moon, Mercury, Venus and Mars are personal: they change sign within days or weeks, so they differ between people born close together and describe individual character. Jupiter and Saturn are social, describing how you meet the wider world through growth and limits. Uranus, Neptune and Pluto are the outer planets, slow enough that a whole generation shares each sign; they become personal by house and by aspect to the faster planets.',
      'Tradition sorts them by temperament instead. Jupiter and Venus are the benefics, warm and moist, inclined to help. Saturn and Mars are the malefics, too cold or too hot, inclined to test. These are descriptions of what a planet tends to do, not moral verdicts: a well-placed Saturn is the making of many charts. Sect refines this: the Sun, Jupiter and Saturn belong to the day and the Moon, Venus and Mars to the night, and each works more smoothly in a chart of its own kind.',
    ],
  },
  {
    h: 'How a planet is read',
    p: [
      'A planet is the what: a drive or function, such as love, anger or speech. Its sign is the how: the style in which that drive acts. Its house is the where: the part of life in which it plays out. Mars in Virgo in the tenth house is the will (Mars) applied precisely and critically (Virgo) to career and reputation (tenth). Aspects then show which planets are in conversation, and dignity shows how comfortable each one is where it stands.',
    ],
  },
  {
    h: 'The modern planets and points',
    p: [
      'Uranus (1781), Neptune (1846) and Pluto (1930) were found by telescope and given meanings partly from myth and partly from the eras of their discovery. Chiron and the four major asteroids add finer themes. The lunar nodes and Black Moon Lilith are not bodies at all but points calculated from the Moon’s orbit. Traditional astrologers work without the newer bodies or treat them as secondary; most modern practitioners use them alongside the seven. The entries that follow say which tradition each statement comes from.',
    ],
  },
];

export const PLANETS: Article[] = [
  {
    id: 'sun',
    title: 'The Sun',
    kicker: 'The centre of the chart: vitality, identity and the purpose a life is organised around.',
    keywords: 'self · vitality · purpose · will · visibility',
    facts: [
      ['Rules', 'Leo'],
      ['Exalted in', 'Aries'],
      ['Detriment', 'Aquarius'],
      ['Fall', 'Libra'],
      ['Sect', 'Diurnal; the light of the day sect'],
      ['Nature', 'Hot and dry; a luminary'],
      ['Time in a sign', 'About 30 days'],
      ['Full cycle', 'One year'],
      ['Retrograde', 'Never'],
      ['Joy', 'Ninth house'],
      ['Body', 'Traditionally the heart, the back and the eyes'],
    ],
    body: [
      {
        h: 'What it means',
        p: [
          'Everything in the solar system turns around the Sun and is lit by it, and the astrological meaning follows directly. The Sun is the organising centre of a chart: the sense of “I”, the vitality that keeps a person going, and the purpose they grow towards. Its yearly path, the ecliptic, defines the zodiac itself, so the Sun sign is the one fact about a chart that needs only a birthday. That convenience has made it famous, and it is only one of ten or more factors, but it is the right place to start.',
        ],
      },
      {
        h: 'In a birth chart',
        p: [
          'The sign shows the style in which you shine and what you need in order to feel like yourself: a Capricorn Sun needs something to build, a Gemini Sun something to learn. The house shows where that effort concentrates. A Sun in the tenth lives through vocation; in the fourth, through home and roots. Many astrologers read the Sun as something developed over time rather than handed over at birth, which is why people often grow into their Sun sign in their thirties.',
          'A strong Sun, well aspected or in Leo or Aries, tends to show as steady confidence and an easy sense of direction. A strained one, in hard aspect to Saturn or Neptune for instance, can describe a person who took a long time to believe they were allowed to take up room.',
        ],
      },
      {
        h: 'By transit',
        p: [
          'The Sun moves about one degree a day and never turns retrograde. It returns to its natal place each year on or near your birthday; a chart cast for that exact moment, the solar return, is used to describe the year ahead. Its transits to natal planets last a day or two and act as a spotlight, bringing attention and energy to whatever they touch. The Sun also times the year’s structure through the equinoxes and solstices, and through the New and Full Moons it makes with the Moon.',
        ],
      },
      {
        h: 'Tradition and myth',
        p: [
          'The Sun rules Leo, is exalted in Aries, and is weakened in Aquarius and Libra. It leads the day sect and has its joy in the ninth house, which the ancients called the house of God. Its metal is gold, its day Sunday. The Greeks knew it as Helios and later joined it to Apollo, god of light, prophecy and measure; in Egypt it was Ra. Kings were its people everywhere.',
        ],
      },
      {
        h: 'At its best, at its worst',
        p: [
          'At its best the Sun is generous warmth: a person who knows what they are for and lights the room without trying to. At its worst it is pride and self-absorption, the need to be the centre, or the brittle arrogance that covers a weak sense of self. A Sun that is never expressed is as much a difficulty as one that scorches.',
        ],
      },
    ],
    see: ['astrology/signs/leo', 'astrology/planets/moon', 'astrology/reading/big-three', 'astrology/cycles/returns', 'astrology/dignities/sect', 'tarot/majors/major-19'],
  },
  {
    id: 'moon',
    title: 'The Moon',
    kicker: 'The reflecting light: feeling, need, memory, habit and the life of the body.',
    keywords: 'feeling · need · memory · habit · care',
    facts: [
      ['Rules', 'Cancer'],
      ['Exalted in', 'Taurus'],
      ['Detriment', 'Capricorn'],
      ['Fall', 'Scorpio'],
      ['Sect', 'Nocturnal; the light of the night sect'],
      ['Nature', 'Cold and moist; a luminary'],
      ['Time in a sign', 'About two and a half days'],
      ['Full cycle', '27.3 days round the zodiac; 29.5 days from New Moon to New Moon'],
      ['Retrograde', 'Never'],
      ['Joy', 'Third house'],
      ['Body', 'Traditionally the stomach, the breasts, the womb and the body’s fluids'],
    ],
    body: [
      {
        h: 'What it means',
        p: [
          'The Moon has no light of its own. It reflects the Sun, changes shape nightly, and pulls the tides, and from these three facts comes nearly all of its meaning. It stands for what is receptive and responsive in a person: mood, instinct, memory, appetite, and the habits formed before you were old enough to choose them. It also signifies the mother or whoever did the mothering, the home, and the body as something that needs feeding and rest.',
        ],
      },
      {
        h: 'In a birth chart',
        p: [
          'The Moon’s sign describes what makes you feel safe and how you react under pressure. A Moon in Aries needs to act on a feeling at once; a Moon in Capricorn would rather manage it alone. The house shows where you look for comfort and where your moods are most visible. Because the Moon changes sign roughly every two and a half days, an accurate birth time matters more for it than for any other planet.',
          'A well-placed Moon, in Cancer or Taurus or kindly aspected, tends to show as emotional steadiness and an easy relationship with one’s own needs. A strained Moon, in hard aspect to Saturn, Mars or Pluto, often describes needs that were inconvenient early on and had to be relearned as legitimate.',
        ],
      },
      {
        h: 'By transit',
        p: [
          'The Moon circles the zodiac in 27.3 days and returns to its natal place every month. Its transits last hours and set a mood rather than make an event, though it is the trigger that often times when a slower transit is felt. The cycle of phases, 29.5 days from one New Moon to the next, is the oldest calendar there is: beginnings at the New Moon, culmination at the Full. In a progressed chart the Moon takes 27 to 28 years to go round, and its progressed sign and house mark emotional chapters about two and a half years long.',
        ],
      },
      {
        h: 'Tradition and myth',
        p: [
          'The Moon rules Cancer, is exalted in Taurus, and is weakened in Capricorn and Scorpio. It leads the night sect and has its joy in the third house, once called the house of the Goddess. Its metal is silver and its day Monday. The Greeks gave it three faces: Selene in the sky, Artemis the huntress, and Hecate at the crossroads. In older astrology the Moon is also the body and fortune in general, carrying the light of one planet to the next.',
        ],
      },
      {
        h: 'At its best, at its worst',
        p: [
          'At its best the Moon is care that actually reaches people: tact, memory for what matters to others, the ability to make anywhere feel like home. At its worst it is moodiness, clinging to the past, and reactions that run the person rather than inform them. The Moon does not need to be fixed, only listened to and fed properly.',
        ],
      },
    ],
    see: ['astrology/signs/cancer', 'astrology/planets/sun', 'astrology/cycles/moon-phases', 'astrology/cycles/void', 'astrology/cycles/progressions', 'tarot/majors/major-02'],
  },
  {
    id: 'mercury',
    title: 'Mercury',
    kicker: 'The messenger: how a mind takes things in, sorts them and passes them on.',
    keywords: 'thought · speech · trade · learning · crossings',
    facts: [
      ['Rules', 'Gemini and Virgo'],
      ['Exalted in', 'Virgo'],
      ['Detriment', 'Sagittarius and Pisces'],
      ['Fall', 'Pisces'],
      ['Sect', 'Either: diurnal as a morning star, nocturnal as an evening star'],
      ['Nature', 'Changeable, tending to cold and dry; takes the nature of the planets it joins'],
      ['Time in a sign', 'Two to three weeks; up to ten weeks when retrograde'],
      ['Full cycle', 'About a year round the zodiac; orbits the Sun in 88 days'],
      ['Retrograde', 'About three weeks, three times a year'],
      ['Joy', 'First house'],
      ['Body', 'Traditionally the tongue, the hands, the nerves and the lungs'],
    ],
    body: [
      {
        h: 'What it means',
        p: [
          'Mercury is the fastest planet and the closest to the Sun, circling it in 88 days. Seen from Earth it is never more than 28 degrees from the Sun, darting ahead of it and falling back, visible only briefly at dawn or dusk. That quick, in-between behaviour made it the messenger: the planet of thought, language, trade, travel and every kind of exchange. It rules the hands as well as the tongue, so skill and craft belong to it too.',
        ],
      },
      {
        h: 'In a birth chart',
        p: [
          'Mercury’s sign describes how you think and talk: in fire, fast and assertive; in earth, practical and methodical; in air, conceptual and sociable; in water, intuitive and impressionistic. The house shows what the mind keeps returning to. Since Mercury stays so near the Sun, it can only be in your Sun sign or one of the signs beside it. A Mercury in a different sign from the Sun often describes someone whose way of speaking surprises people who know only their Sun sign.',
          'A strong Mercury shows as fluency, wit and a good memory for detail. A strained one is not a lack of intelligence: it more often describes a mind that works unconventionally, worries in loops, or had to fight to be heard.',
        ],
      },
      {
        h: 'By transit',
        p: [
          'Mercury spends two to three weeks in a sign and its transits to natal planets last a few days, bringing news, conversations and decisions. About three times a year it appears to reverse for roughly three weeks as it passes between Earth and Sun. Mercury retrograde is traditionally read as a time when messages, schedules and devices are more prone to slips, and as good for revising, rereading and finishing. The same degrees are crossed three times, forward, back and forward again, so matters raised at the first pass often settle at the third.',
        ],
      },
      {
        h: 'Tradition and myth',
        p: [
          'Mercury rules Gemini and Virgo and is unusual in being exalted in a sign it also rules, Virgo; it is weakened in Sagittarius and Pisces. It belongs to neither sect, joining the day when it rises before the Sun and the night when it sets after it, and it has its joy in the first house. Its metal is quicksilver and its day Wednesday. The Greek Hermes was herald of the gods, guide of souls and patron of merchants and thieves; the Egyptians saw the scribe Thoth and the Babylonians Nabu, god of writing.',
        ],
      },
      {
        h: 'At its best, at its worst',
        p: [
          'At its best Mercury is clear thinking and honest speech, curiosity, humour and the knack of translating between people who do not understand each other. At its worst it is glibness, nervous chatter, or cleverness in the service of a trick. Mercury is morally neutral, which is exactly why its condition in a chart is worth reading carefully.',
        ],
      },
    ],
    see: ['astrology/signs/gemini', 'astrology/signs/virgo', 'astrology/cycles/retrograde', 'astrology/houses/house-3', 'astrology/dignities/sect', 'tarot/majors/major-01'],
  },
  {
    id: 'venus',
    title: 'Venus',
    kicker: 'The planet of attraction: love, pleasure, taste, value and the making of peace.',
    keywords: 'love · beauty · pleasure · value · harmony',
    facts: [
      ['Rules', 'Taurus and Libra'],
      ['Exalted in', 'Pisces'],
      ['Detriment', 'Scorpio and Aries'],
      ['Fall', 'Virgo'],
      ['Sect', 'Nocturnal'],
      ['Nature', 'Moist and temperate (warm in Ptolemy, cool in later authors); the lesser benefic'],
      ['Time in a sign', 'About four weeks; up to four months when retrograde'],
      ['Full cycle', 'About a year round the zodiac; orbits the Sun in 225 days'],
      ['Retrograde', 'About 40 days, every 19 months'],
      ['Joy', 'Fifth house'],
      ['Body', 'Traditionally the kidneys, the throat and the reproductive organs'],
    ],
    body: [
      {
        h: 'What it means',
        p: [
          'Venus is the brightest object in the sky after the Sun and Moon, and it is never more than 48 degrees from the Sun, so it appears only as a morning or evening star, low and brilliant in a coloured sky. A light that beautiful was always going to mean beauty. Venus stands for attraction in every sense: affection, desire, friendship, art, and the things you value enough to pay for. It joins and reconciles where Mars divides.',
        ],
      },
      {
        h: 'In a birth chart',
        p: [
          'The sign shows what you find lovely and how you give and receive affection. Venus in Taurus loves through touch and constancy; in Aquarius through friendship and room to breathe. The house shows where pleasure and relationship are sought, and often where money comes easily or goes quickly. Venus can be no more than two signs from the Sun.',
          'A strong Venus tends to show as charm, an eye for proportion and an ease in being liked. A strained Venus, in Scorpio, Aries or Virgo or pressed by Saturn, does not deny love: it describes someone whose way of loving is intense, direct or carefully earned, and who may doubt their own worth before they learn it.',
        ],
      },
      {
        h: 'By transit',
        p: [
          'Venus crosses a sign in about four weeks and its transits last a few days, sweetening whatever they touch. It spends less of its time retrograde than any other planet, about 40 days every 19 months, and astrologers read those weeks as a review of relationships and values: old loves reappear, tastes change, purchases are regretted. In modern practice they are thought a poor time for starting a marriage or a major change of appearance. Five of these cycles fit almost exactly into eight years, so Venus retrogrades return to nearly the same degrees every eighth year, tracing a five-pointed star round the zodiac.',
        ],
      },
      {
        h: 'Tradition and myth',
        p: [
          'Venus rules Taurus and Libra, is exalted in Pisces, and is weakened in Scorpio, Aries and Virgo. It is the lesser benefic, belongs to the night sect and has its joy in the fifth house of pleasure and children. Its metal is copper, which came in antiquity from Cyprus, the goddess’s island; its day is Friday. She is the Greek Aphrodite and, further back, the Mesopotamian Inanna or Ishtar, whose descent to the underworld is often matched to the planet’s disappearance between its evening and morning appearances.',
        ],
      },
      {
        h: 'At its best, at its worst',
        p: [
          'At its best Venus is real affection, generosity, grace under tension and the ability to make something beautiful out of ordinary materials. At its worst it is vanity, laziness, pleasing people at the cost of honesty, or wanting comfort more than truth. A benefic can still do harm through too much of a good thing.',
        ],
      },
    ],
    see: ['astrology/signs/taurus', 'astrology/signs/libra', 'astrology/planets/mars', 'astrology/cycles/retrograde', 'astrology/houses/house-7', 'tarot/majors/major-03'],
  },
  {
    id: 'mars',
    title: 'Mars',
    kicker: 'The will in action: desire, courage, anger and the power to cut and to defend.',
    keywords: 'drive · desire · courage · anger · separation',
    facts: [
      ['Rules', 'Aries and, traditionally, Scorpio (Pluto is its modern co-ruler)'],
      ['Exalted in', 'Capricorn'],
      ['Detriment', 'Libra and Taurus'],
      ['Fall', 'Cancer'],
      ['Sect', 'Nocturnal'],
      ['Nature', 'Hot and dry; the lesser malefic'],
      ['Time in a sign', 'About six weeks; up to seven months when retrograde'],
      ['Full cycle', '687 days, a little under two years'],
      ['Retrograde', 'About ten weeks, every 26 months'],
      ['Joy', 'Sixth house'],
      ['Body', 'Traditionally the muscles, the gall bladder, the head and the sexual organs'],
    ],
    body: [
      {
        h: 'What it means',
        p: [
          'Mars is the red planet, and its colour is real: iron oxide on its surface. To the ancients a red light that flared and faded over two years looked like blood and fire, and Mars became the planet of war. In a chart it is the force that goes after what it wants and pushes back against what threatens it: desire, anger, competitiveness, physical energy and sexual drive. It separates, as a blade does, which is why surgery and argument both belong to it.',
        ],
      },
      {
        h: 'In a birth chart',
        p: [
          'The sign shows how you assert yourself and what makes you angry. Mars in Aries acts first and thinks later; in Libra it negotiates and can struggle to say no; in Capricorn it works steadily towards a distant goal. The house shows where your effort goes and where conflict tends to find you.',
          'A strong Mars shows as courage, initiative and stamina, the person who gets things started and finishes them. A strained Mars may be anger that is swallowed and comes out sideways, or heat with no outlet. Astrologers generally read a difficult Mars as energy that needs a worthy task and a physical outlet, not as a fault to suppress.',
        ],
      },
      {
        h: 'By transit',
        p: [
          'Mars takes 687 days to circle the zodiac, spending about six weeks in a sign and returning to its natal place roughly every two years, a return often felt as a fresh surge of ambition. Its transits to natal planets last about a week and bring urgency, friction and the push to act. Every 26 months it turns retrograde for about ten weeks, when it is closest to Earth and brightest, and then it can sit in one sign for six or seven months. Those periods are read as a time to rework strategy and deal with old anger rather than open new fronts.',
        ],
      },
      {
        h: 'Tradition and myth',
        p: [
          'Mars rules Aries and, by tradition, Scorpio; it is exalted in Capricorn, where heat is disciplined, and weakened in Libra, Taurus and Cancer. It is the lesser malefic and belongs to the night sect, whose coolness tempers it, with its joy in the sixth house of toil. Its metal is iron and its day Tuesday. The Greek Ares was feared more than loved; the Roman Mars was more honoured, a guardian of fields and father of Romulus as well as a soldier.',
        ],
      },
      {
        h: 'At its best, at its worst',
        p: [
          'At its best Mars is bravery, honest directness and the strength to protect what matters. At its worst it is cruelty, recklessness and rage, or a need to win that turns every exchange into a fight. Nothing gets done without Mars; the question a chart asks is what it is being used for.',
        ],
      },
    ],
    see: ['astrology/signs/aries', 'astrology/signs/scorpio', 'astrology/planets/venus', 'astrology/cycles/retrograde', 'astrology/aspects/square', 'tarot/majors/major-16'],
  },
  {
    id: 'jupiter',
    title: 'Jupiter',
    kicker: 'The Greater Benefic: growth, faith, generosity, law and the search for meaning.',
    keywords: 'growth · faith · fortune · wisdom · excess',
    facts: [
      ['Rules', 'Sagittarius and, traditionally, Pisces (Neptune is its modern co-ruler)'],
      ['Exalted in', 'Cancer'],
      ['Detriment', 'Gemini and Virgo'],
      ['Fall', 'Capricorn'],
      ['Sect', 'Diurnal'],
      ['Nature', 'Hot and moist; the greater benefic'],
      ['Time in a sign', 'About one year'],
      ['Full cycle', '11.86 years'],
      ['Retrograde', 'About four months every year'],
      ['Joy', 'Eleventh house'],
      ['Body', 'Traditionally the liver, the thighs and the blood'],
    ],
    body: [
      {
        h: 'What it means',
        p: [
          'Jupiter is the largest planet, more massive than all the others combined, and it shines with a steady, bright, cream-white light for most of the year. Its near twelve-year orbit gives it a year in each sign, a stately pace that suited the king of the gods. It stands for increase: growth, opportunity, confidence, learning, travel, law, religion and philosophy. Where Saturn says no, Jupiter says yes, and more.',
        ],
      },
      {
        h: 'In a birth chart',
        p: [
          'The sign shows what you have faith in and how you grow; because Jupiter stays a year in each sign, you share it with everyone born within about twelve months of you. The house is more personal: it shows where things tend to come easily, where you are generous, and where you may overdo it. Jupiter in the second house is often read as ease in earning and equal ease in spending.',
          'A strong Jupiter shows as optimism that turns out to be justified, good judgement and a gift for teaching or encouraging. A strained Jupiter can be faith placed carelessly, promises too large to keep, or a restlessness that mistakes more for better.',
        ],
      },
      {
        h: 'By transit',
        p: [
          'Jupiter completes the zodiac in 11.86 years, so it returns to its natal place around the ages of 12, 24, 36, 48, 60 and 72. Jupiter returns are read as the start of a new cycle of growth, often bringing study, travel or a widening of horizons. It turns retrograde for about four months every year, so a transit to a natal planet frequently comes in three passes across several months. Its transits are felt as opening and ease, though what Jupiter enlarges includes whatever problems are already there. Its year in a house is traditionally the time to say yes to that area of life.',
        ],
      },
      {
        h: 'Tradition and myth',
        p: [
          'Jupiter rules Sagittarius and, by tradition, Pisces; it is exalted in Cancer and weakened in Gemini, Virgo and Capricorn. It is the greater benefic, belongs to the day sect, and has its joy in the eleventh house of friends and hopes, once called the house of the Good Spirit. Its metal is tin and its day Thursday. He is the Greek Zeus and the Babylonian Marduk: sky father, giver of law, protector of guests and oaths. The word “jovial” records what people expected of those born under him.',
        ],
      },
      {
        h: 'At its best, at its worst',
        p: [
          'At its best Jupiter is wisdom, generosity and the kind of hope that makes others braver. At its worst it is excess, self-righteousness and the assumption that luck will cover for carelessness. The benefic gives freely, and it is quite possible to waste what it gives.',
        ],
      },
    ],
    see: ['astrology/signs/sagittarius', 'astrology/signs/pisces', 'astrology/planets/saturn', 'astrology/cycles/returns', 'astrology/houses/house-9', 'tarot/majors/major-10'],
  },
  {
    id: 'saturn',
    title: 'Saturn',
    kicker: 'The Greater Malefic and the great teacher: time, limit, duty and what lasts.',
    keywords: 'time · limit · discipline · duty · maturity',
    facts: [
      ['Rules', 'Capricorn and, traditionally, Aquarius (Uranus is its modern co-ruler)'],
      ['Exalted in', 'Libra'],
      ['Detriment', 'Cancer and Leo'],
      ['Fall', 'Aries'],
      ['Sect', 'Diurnal'],
      ['Nature', 'Cold and dry; the greater malefic'],
      ['Time in a sign', 'About two and a half years'],
      ['Full cycle', '29.46 years'],
      ['Retrograde', 'About four and a half months every year'],
      ['Joy', 'Twelfth house'],
      ['Body', 'Traditionally the bones, the teeth, the skin, the knees and the spleen'],
    ],
    body: [
      {
        h: 'What it means',
        p: [
          'Saturn is the most distant planet the unaided eye can easily see, and the slowest: a dim, yellowish light that takes nearly thirty years to go round. For the ancients it was the outer wall of the planetary world, and so it came to mean boundaries of every kind: time, age, limits, rules, responsibility and endings. Saturn is what remains true whether you like it or not. It is also everything built to last, since nothing durable is made without patience and constraint.',
        ],
      },
      {
        h: 'In a birth chart',
        p: [
          'The sign, shared with everyone born within about two and a half years, shows the style of your caution and conscientiousness. The house is where Saturn bites: the area of life where you feel inadequate early, work hardest, and often end up most competent. Saturn in the third house may describe a child who was afraid to speak up and an adult who chooses words with unusual care.',
          'A strong Saturn shows as reliability, self-discipline and authority that has been earned. A strained Saturn can be fear, harsh self-criticism, loneliness or rigidity. Astrologers tend to say Saturn improves with age: what it withholds at twenty it often rewards at fifty, on condition that the work was done.',
        ],
      },
      {
        h: 'By transit',
        p: [
          'Saturn’s cycle of 29.46 years is the backbone of adult timing. It squares or opposes its natal place about every seven years and returns to it at 29 to 30 and again at 58 to 59. The first Saturn return is read as the real threshold of adulthood, when commitments are made or dropped according to whether they are truly yours. Saturn is retrograde for about four and a half months each year, so its transits to natal planets work over many months, usually in three passes. They feel like pressure, delay and added weight, and they tend to leave something solid behind.',
        ],
      },
      {
        h: 'Tradition and myth',
        p: [
          'Saturn rules Capricorn and, by tradition, Aquarius; it is exalted in Libra, as impartial judgement, and weakened in Cancer, Leo and Aries. It is the greater malefic, belongs to the day sect, whose warmth eases its cold, and has its joy in the twelfth house. Its metal is lead and its day Saturday. The Greek Kronos overthrew his father, swallowed his children and was overthrown in turn; the Roman Saturn was a god of sowing who ruled a lost golden age, remembered each December at the Saturnalia.',
        ],
      },
      {
        h: 'At its best, at its worst',
        p: [
          'At its best Saturn is integrity, mastery and the calm of someone who has faced the hard facts and built well anyway. At its worst it is coldness, pessimism, control and a sense of duty with all the life drained out. Saturn’s lessons are rarely pleasant while they last and seldom regretted afterwards.',
        ],
      },
    ],
    see: ['astrology/signs/capricorn', 'astrology/signs/aquarius', 'astrology/planets/jupiter', 'astrology/cycles/returns', 'astrology/houses/house-10', 'tarot/majors/major-21'],
  },
  {
    id: 'uranus',
    title: 'Uranus',
    kicker: 'The awakener: sudden change, invention, independence and the break with what was.',
    keywords: 'change · freedom · invention · shock · originality',
    facts: [
      ['Rules', 'Aquarius, as modern co-ruler with Saturn'],
      ['Sect', 'None assigned; not part of the traditional scheme'],
      ['Nature', 'Sudden, electric and disruptive; a generational planet'],
      ['Time in a sign', 'About seven years'],
      ['Full cycle', '84 years'],
      ['Retrograde', 'About five months every year'],
    ],
    body: [
      {
        h: 'What it means',
        p: [
          'Uranus was the first planet found with a telescope, and its discovery doubled the size of the known solar system overnight, breaking a boundary that had held since antiquity. It is also the oddity of the family: its axis is tilted about 98 degrees, so it rolls round the Sun on its side. Astrologers took both facts as their cue. Uranus stands for whatever breaks the pattern: revolution, invention, sudden insight, eccentricity, and the need to be free of what everyone else takes for granted.',
        ],
      },
      {
        h: 'In a birth chart',
        p: [
          'Uranus spends about seven years in a sign, so the sign describes a generation’s particular rebellion more than an individual. The house is what matters personally: it shows where your life refuses to follow the usual script, where change arrives abruptly, and where you need room. Uranus in the seventh house is often read as a need for unconventional partnership or a great deal of space within one.',
          'Uranus becomes prominent when it is close to an angle or tightly aspects the Sun, Moon or a personal planet. That tends to mark the original, the inventor and the outsider. Under strain the same placement can show as restlessness, contrariness for its own sake, or a pattern of leaving just as things settle.',
        ],
      },
      {
        h: 'By transit',
        p: [
          'An orbit of 84 years makes Uranus a clock for a whole life. It squares its natal place at about 21, opposes it at 40 to 42, squares again at about 63 and returns at 84. The opposition is the astrological core of the midlife period: an urge to break out of whatever has become too small. Uranus is retrograde about five months of every year, so its transits to natal planets unfold over a year or two in several passes. They are read as times of surprise and release, when what seemed fixed comes loose, sometimes by your choice and sometimes not.',
        ],
      },
      {
        h: 'Tradition and myth',
        p: [
          'William Herschel found Uranus from his garden in Bath on 13 March 1781, between the American and French revolutions and in the early industrial age, and the planet’s meaning owes much to that timing. Modern astrologers make it co-ruler of Aquarius; traditional astrologers leave Aquarius with Saturn and give Uranus no rulership, exaltation or sect. Ouranos was the Greek sky itself, castrated by his son Kronos. Some astrologers find the myth of Prometheus, who stole fire for humankind, a better match for what the planet does.',
        ],
      },
      {
        h: 'At its best, at its worst',
        p: [
          'At its best Uranus is genuine originality, honesty that frees people, and the courage to change course when the old way has gone dead. At its worst it is disruption without purpose, cold detachment, and an inability to commit to anything that asks for patience. Freedom from is only half of it; Uranus also asks what the freedom is for.',
        ],
      },
    ],
    see: ['astrology/signs/aquarius', 'astrology/planets/saturn', 'astrology/cycles/transits', 'astrology/cycles/returns', 'astrology/houses/house-11', 'tarot/majors/major-00'],
  },
  {
    id: 'neptune',
    title: 'Neptune',
    kicker: 'The dissolver: dream, longing, compassion, imagination and the fog that comes with them.',
    keywords: 'dream · ideal · compassion · illusion · surrender',
    facts: [
      ['Rules', 'Pisces, as modern co-ruler with Jupiter'],
      ['Sect', 'None assigned; not part of the traditional scheme'],
      ['Nature', 'Diffuse, sensitive and boundless; a generational planet'],
      ['Time in a sign', 'About 14 years'],
      ['Full cycle', '165 years'],
      ['Retrograde', 'About five months every year'],
    ],
    body: [
      {
        h: 'What it means',
        p: [
          'Neptune cannot be seen without a telescope. It was located on paper before anyone saw it, inferred from unexplained wanderings in the motion of Uranus: an invisible presence known by its pull on something else. That is a fair picture of how it works in astrology. Neptune stands for what has no firm edges: dreams, ideals, faith, music, compassion, glamour, and the confusion and deception that enter when the line between real and wished-for goes soft.',
        ],
      },
      {
        h: 'In a birth chart',
        p: [
          'With about fourteen years in a sign, Neptune’s sign describes the shared dream of a generation, its fashions in spirituality and escape. Its house shows where you are idealistic, where you are hardest to pin down, and where you may see what you hope to see. Neptune in the tenth house is often read as a vocation in art, care or healing, or a long uncertainty about what the vocation is.',
          'Neptune in close aspect to the Sun, Moon, Venus or an angle tends to give imagination, empathy and a porous sensitivity to atmosphere. Under strain it can describe drifting, self-deception, or giving so much away that little is left. Clear boundaries and a creative or contemplative outlet are the usual counsel.',
        ],
      },
      {
        h: 'By transit',
        p: [
          'Neptune’s orbit of 165 years is longer than any human life, so nobody has a Neptune return. The furthest most people get is its square to its natal place at about 41, part of the cluster of midlife transits, and its opposition in the early eighties. It is retrograde about five months every year, and a transit to a natal planet lasts around two years in several passes. Such periods are read as slow dissolving: certainties blur, motivation fades for things that no longer mean anything, and imagination and longing grow. They are generally thought better for reflection than for signing things in haste.',
        ],
      },
      {
        h: 'Tradition and myth',
        p: [
          'Johann Galle observed Neptune at the Berlin Observatory on 23 September 1846, within a degree of the position calculated by Urbain Le Verrier; John Couch Adams had made a similar prediction independently. Astrologers link its meaning to the years around the discovery, which saw surgical anaesthesia, spiritualism and the spread of photography. Modern practice makes it co-ruler of Pisces alongside Jupiter; traditional practice gives it no dignities. Neptune is the Roman name of Poseidon, god of the sea, of horses and of earthquakes.',
        ],
      },
      {
        h: 'At its best, at its worst',
        p: [
          'At its best Neptune is compassion without conditions, artistic vision and a sense of belonging to something larger than oneself. At its worst it is escapism, victimhood, deceit and the refusal to look at what is plainly there. The same openness produces both, which is why Neptune asks for discernment more than suspicion.',
        ],
      },
    ],
    see: ['astrology/signs/pisces', 'astrology/planets/jupiter', 'astrology/cycles/transits', 'astrology/houses/house-12', 'astrology/elements/water', 'tarot/majors/major-12'],
  },
  {
    id: 'pluto',
    title: 'Pluto',
    kicker: 'The underworld planet: power, compulsion, endings and thorough renewal.',
    keywords: 'power · depth · ending · renewal · the buried',
    facts: [
      ['Rules', 'Scorpio, as modern co-ruler with Mars'],
      ['Sect', 'None assigned; not part of the traditional scheme'],
      ['Nature', 'Intense, compulsive and transforming; a generational planet'],
      ['Time in a sign', 'From about 12 years (Scorpio) to about 30 (Taurus)'],
      ['Full cycle', '248 years'],
      ['Retrograde', 'About five months every year'],
    ],
    body: [
      {
        h: 'What it means',
        p: [
          'Pluto is small, far and dark, invisible without a good telescope, with a tilted, stretched orbit that carries it inside Neptune’s path for twenty years of each circuit. Astronomers reclassified it as a dwarf planet in 2006; astrologers went on using it, since its meaning never depended on its size. It was named for the lord of the underworld, and it stands for what lies beneath: buried motives, power and powerlessness, obsession, taboo, and the cycle in which something must end completely before anything new can grow.',
        ],
      },
      {
        h: 'In a birth chart',
        p: [
          'Pluto’s sign belongs to a generation and an era. Because its orbit is so eccentric it spends about twelve years in Scorpio and about thirty in Taurus, so Pluto generations differ greatly in length. The house is the personal part: it shows where life is all or nothing, where you meet power struggles, and where you are capable of the deepest change. Pluto in the fourth house is often read as a family story with something buried in it, and a drive to rebuild one’s foundations.',
          'In close aspect to the Sun, Moon or a personal planet, Pluto gives intensity, staying power and an instinct for what others avoid. Under strain it can describe control, suspicion, or a habit of destroying things before they can be taken away.',
        ],
      },
      {
        h: 'By transit',
        p: [
          'No one lives through Pluto’s 248-year cycle. Its square to its own natal place is the main marker, and its timing varies with the orbit: people born from the 1940s to the 1980s met it in their late thirties or forties, while other generations meet it much later. Pluto is retrograde about five months of every year, so a transit to a natal planet lasts two years or more, in several passes. These are among the slowest and most thorough transits. They are read as a stripping away of what is outworn, uncomfortable while it lasts, and followed by a self that is harder to shake.',
        ],
      },
      {
        h: 'Tradition and myth',
        p: [
          'Clyde Tombaugh found Pluto on photographic plates at Lowell Observatory in Arizona on 18 February 1930; the name was suggested by Venetia Burney, an eleven-year-old in Oxford. The world of 1930, with economic collapse, the rise of totalitarian states and the opening of atomic physics, shaped how astrologers read it. Modern practice makes it co-ruler of Scorpio with Mars; traditional practice gives it no dignities. The Greek Hades, also called Plouton, “the wealthy”, ruled the dead and the riches underground, and carried Persephone below.',
        ],
      },
      {
        h: 'At its best, at its worst',
        p: [
          'At its best Pluto is the capacity to face the worst and come through changed: honesty about power, resilience, and help given to others in crisis. At its worst it is domination, manipulation and obsession. Pluto does not offer half measures, and what it asks for is usually the thing a person least wants to release.',
        ],
      },
    ],
    see: ['astrology/signs/scorpio', 'astrology/planets/mars', 'astrology/cycles/transits', 'astrology/houses/house-8', 'astrology/planets/asteroids', 'tarot/majors/major-20'],
  },
  {
    id: 'chiron',
    title: 'Chiron',
    kicker: 'The wounded healer: the hurt that does not fully close and the skill that grows from it.',
    keywords: 'wound · healing · teaching · the outsider · mentorship',
    facts: [
      ['Rules', 'No agreed rulership; some astrologers link it to Virgo or Sagittarius'],
      ['Nature', 'A centaur, bridging Saturn and Uranus; the wounded healer'],
      ['Time in a sign', 'From under two years (Virgo, Libra) to about eight (Pisces, Aries)'],
      ['Full cycle', 'About 50 to 51 years'],
      ['Retrograde', 'About five months every year'],
    ],
    body: [
      {
        h: 'What it means',
        p: [
          'Chiron is a small icy body on an unstable, elongated orbit between Saturn and Uranus, crossing inside Saturn’s path at its nearest to the Sun. Astronomers class it as a centaur, the first body to be recognised as one, and it also shows a comet’s coma. Astrologers read its position literally: a go-between linking the old visible planets and the new outer ones, belonging fully to neither. It stands for a wound that does not entirely heal, and for the understanding, skill and compassion a person gains by living with it.',
        ],
      },
      {
        h: 'In a birth chart',
        p: [
          'Chiron’s house and sign show where you feel you were hurt or left out early, and where, for that reason, you become unusually able to help others. Chiron in the third house may describe someone who struggled to be understood and becomes a gifted teacher or writer; in the seventh, someone whose relationships hurt and who becomes a fine counsellor. Its speed varies greatly, so the sign may be shared by a few school years or by most of a decade.',
          'Chiron is strongest in close aspect to the Sun, Moon or an angle. A well-integrated Chiron shows as mentorship and a lack of pretence about weakness. An unacknowledged one can show as touchiness around one subject, or tending everyone else’s pain to avoid one’s own.',
        ],
      },
      {
        h: 'By transit',
        p: [
          'Chiron goes round in a little over 50 years, moving quickly through Virgo and Libra and slowly through Pisces and Aries. Because of that uneven speed, its first square to its natal place can come anywhere from about five to over twenty years of age. The opposition falls in midlife, and the Chiron return arrives at about 50 for everyone. The return is read as a reckoning with the old hurt and a turn towards using what it taught. Chiron is retrograde about five months a year; its transits to natal planets last many months and tend to reopen a sore place so that it can be treated properly.',
        ],
      },
      {
        h: 'Tradition and myth',
        p: [
          'Charles Kowal discovered Chiron on 1 November 1977 on plates taken at Palomar Observatory, and astrologers adopted it within a few years. It has no place in the traditional scheme of dignities. In myth Chiron was unlike the other centaurs: a son of Kronos, wise and gentle, tutor to Achilles, Jason and Asclepius in medicine, music and hunting. Struck by accident with one of Heracles’ poisoned arrows, he could neither heal nor die, being immortal, and at last gave up his immortality to be released.',
        ],
      },
      {
        h: 'At its best, at its worst',
        p: [
          'At its best Chiron is hard-won wisdom offered without superiority: the teacher who remembers not knowing. At its worst it is an identity built around injury, or a compulsion to rescue. The symbol does not promise a cure. It suggests that the wound and the gift are found in the same place.',
        ],
      },
    ],
    see: ['astrology/planets/saturn', 'astrology/planets/uranus', 'astrology/cycles/returns', 'astrology/signs/virgo', 'astrology/houses/house-6', 'tarot/majors/major-05'],
  },
  {
    id: 'node',
    title: 'The Lunar Nodes',
    kicker: 'The Dragon’s Head and Tail: the two points where the Moon’s path crosses the Sun’s.',
    keywords: 'direction · habit · eclipses · growth · release',
    facts: [
      ['Exalted in', 'By medieval tradition, the North Node in Gemini and the South Node in Sagittarius'],
      ['Nature', 'North Node increases, like Jupiter and Venus; South Node decreases, like Saturn and Mars'],
      ['Time in a sign', 'About 18 months'],
      ['Full cycle', '18.6 years, backwards through the zodiac'],
      ['Retrograde', 'Always, by mean motion; the true node wobbles and is briefly direct'],
    ],
    body: [
      {
        h: 'What they are',
        p: [
          'The Moon’s orbit is tilted about five degrees to the ecliptic, the Sun’s apparent path. The two circles cross at two opposite points. Where the Moon climbs northward is the North Node; where it descends is the South Node. They are not bodies, and there is nothing to see there, but when a New or Full Moon falls within about 18 degrees of a node, an eclipse can occur. The old image was a dragon that swallowed the lights: Caput Draconis, the head, and Cauda Draconis, the tail. Indian astrology calls them Rahu and Ketu and treats them as planets in their own right.',
        ],
      },
      {
        h: 'Two ways of reading them',
        p: [
          'Traditional Western astrology reads the nodes simply. The North Node increases whatever it touches and was held to be of the nature of the benefics; the South Node decreases and was likened to the malefics. A planet with the head is amplified, a planet with the tail drained or emptied.',
          'Modern astrology, drawing on twentieth century writers influenced by ideas of karma, reads the pair as an axis of development. The South Node, by sign and house, shows what comes naturally: skills and habits so familiar that they become a rut. The North Node shows the unfamiliar direction where growth is found, awkward at first and satisfying with practice. The aim is balance: to draw on the South Node’s gifts in the service of the North.',
        ],
      },
      {
        h: 'In a birth chart',
        p: [
          'The nodes are always exactly opposite, so they are read together across a pair of signs and houses. A North Node in the tenth with the South in the fourth suggests a life pulled from private safety towards public responsibility. Planets conjunct either node, or square both, take on extra weight in the story. People born close to an eclipse have the Sun or Moon near the nodes, which astrologers read as a strongly marked path.',
        ],
      },
      {
        h: 'By transit',
        p: [
          'The nodes move backwards through the zodiac, about 18 months in each sign, completing the circle in 18.6 years. They therefore return to their natal places at around 18 to 19, 37, 56 and 74, ages often remembered as turning points in direction; halfway between, at about 9, 28 and 46, they swap places. The transiting nodes also show which pair of signs the current eclipses fall in, and so which houses of your chart the eclipse seasons, about six months apart, are stirring.',
        ],
      },
      {
        h: 'At their best, at their worst',
        p: [
          'Read well, the nodes give a sense of direction that does not disown the past. Read badly, they become a rule that everything familiar is forbidden, or a claim to know someone’s previous lives. They are better taken as a description of a lifelong lean: where you default, and where stretching tends to pay.',
        ],
      },
    ],
    see: ['astrology/cycles/eclipses', 'astrology/planets/moon', 'astrology/cycles/returns', 'astrology/cycles/moon-phases', 'astrology/reading/synthesis', 'astrology/planets/lilith'],
  },
  {
    id: 'lilith',
    title: 'Black Moon Lilith',
    kicker: 'The lunar apogee: the far point of the Moon’s orbit, read as what has been refused or exiled.',
    keywords: 'exile · refusal · the untamed · shadow · autonomy',
    facts: [
      ['Nature', 'A calculated point, not a body: the Moon’s apogee'],
      ['Time in a sign', 'About nine months'],
      ['Full cycle', 'About 8.85 years'],
      ['Retrograde', 'Mean Lilith is always direct; true (osculating) Lilith swings back and forth'],
    ],
    body: [
      {
        h: 'What it is',
        p: [
          'The Moon’s orbit is an ellipse with the Earth at one focus. Black Moon Lilith marks the apogee, the direction in which the Moon is furthest from us, which is also the direction of the orbit’s second, empty focus. It is a point, not an object. Most astrologers use the mean position, which moves smoothly forward; the true or osculating position jumps about and can differ from the mean by as much as 30 degrees. It should not be confused with the asteroid Lilith or with the hypothetical “Dark Moon” of some older books.',
        ],
      },
      {
        h: 'In a birth chart',
        p: [
          'Lilith is read as the place where something in you will not be made agreeable: a desire, anger or independence that was shamed or pushed out, and that keeps its force for that reason. By house it shows where you refuse to submit and where you may have been made unwelcome for it. Lilith with the Sun, Moon, Venus or an angle is taken as a strong mark. Readings vary a good deal between astrologers, and it is best treated as a fine detail, not a foundation.',
        ],
      },
      {
        h: 'By transit',
        p: [
          'The apogee moves forward through the zodiac in about 8.85 years, some nine months to a sign, returning to its natal place near the ages of 9, 18, 27 and 35. Transits of Lilith to natal planets, and of slow planets to natal Lilith, are read as times when what was suppressed asks to be owned.',
        ],
      },
      {
        h: 'Tradition and myth',
        p: [
          'The point entered astrology in the twentieth century, largely through French astrologers, and has no traditional dignities. Its name comes from Jewish folklore. In the medieval Alphabet of Ben Sira, Lilith is Adam’s first wife, made from the same earth, who refused to lie beneath him and left Eden. Older Mesopotamian texts know night spirits with a similar name.',
        ],
      },
      {
        h: 'At its best, at its worst',
        p: [
          'At its best Lilith is integrity that cannot be bought and a self that needs no permission. At its worst it is bitterness, provocation, or pride in being cast out.',
        ],
      },
    ],
    see: ['astrology/planets/moon', 'astrology/planets/node', 'astrology/planets/pluto', 'astrology/signs/scorpio', 'astrology/houses/house-8', 'astrology/houses/house-12'],
  },
  {
    id: 'asteroids',
    title: 'The Asteroids',
    kicker: 'Ceres, Pallas, Juno and Vesta: four goddesses that add detail to care, craft, commitment and devotion.',
    keywords: 'nurture · strategy · commitment · devotion',
    facts: [
      ['Rules', 'No agreed rulerships; Ceres and Vesta are often linked to Virgo, Juno and Pallas to Libra'],
      ['Nature', 'Secondary bodies, read by conjunction and tight aspect'],
      ['Time in a sign', 'Usually two to five months; much longer when retrograde'],
      ['Full cycle', 'Ceres 4.6 years, Pallas 4.6, Juno 4.4, Vesta 3.6'],
      ['Retrograde', 'About three months, roughly every 15 to 17 months'],
    ],
    body: [
      {
        h: 'What they are',
        p: [
          'Between Mars and Jupiter lies a belt of rocky bodies. The first four were found within seven years: Ceres by Giuseppe Piazzi at Palermo on 1 January 1801, Pallas in 1802, Juno in 1804 and Vesta in 1807. For a few decades they were listed as planets. Astrologers took them up seriously only in the 1970s, when ephemerides were published, and they were read as bringing more of the feminine into a cast that had only the Moon and Venus. All four were named for goddesses of the Olympian family, and their meanings come straight from the myths.',
          'They are fine detail. Most astrologers give them small orbs of two or three degrees and attend mainly to conjunctions with planets and angles. Traditional astrology does not use them at all.',
        ],
      },
      {
        h: 'Ceres',
        p: [
          'Ceres is the largest body in the belt and has been classed as a dwarf planet since 2006. She is the Greek Demeter, goddess of grain, whose daughter Persephone was taken to the underworld and returned for part of each year. Ceres shows how you feed and look after others, how you want to be looked after, and your experience of loss and return. By house it marks where you nurture; under strain it can show smothering, or difficulty letting something go. Food, the body’s rhythms and the seasons belong to her.',
        ],
      },
      {
        h: 'Pallas',
        p: [
          'Pallas, found by Heinrich Olbers, has an orbit tilted about 34 degrees to the ecliptic, so it ranges far from the zodiac’s plane. She is Pallas Athena, born from the head of Zeus, goddess of wisdom, weaving and just war. Pallas is read as practical intelligence: the perception of patterns, strategy, design, and skill in defending a cause. Its sign and house show the kind of problem you solve well. Strained, it can suggest a mind kept at a distance from feeling.',
        ],
      },
      {
        h: 'Juno',
        p: [
          'Juno, found by Karl Harding, is the Roman Hera, wife of Jupiter and protector of marriage, who kept faith with a husband who did not. Where Venus shows attraction, Juno is read as commitment: what you need from a lasting partnership, what you offer in one, and what counts as betrayal. In comparing two charts, contacts to Juno are taken as a sign of a bond meant to be formal. Its harder side is jealousy and staying for the sake of the contract.',
        ],
      },
      {
        h: 'Vesta',
        p: [
          'Vesta, also found by Olbers, is the brightest asteroid and at times just visible to the naked eye. She is the Greek Hestia, goddess of the hearth, whose Roman priestesses kept a perpetual fire and lived apart. Vesta marks what you hold sacred and tend with complete focus: a vocation, a practice, a cause. Its house shows where you concentrate best and may sacrifice other things to do so. Its difficulty is narrowness, or work that crowds out closeness.',
        ],
      },
      {
        h: 'By transit',
        p: [
          'The four circle the zodiac in about three and a half to four and a half years, and each turns retrograde for roughly three months in every cycle of about 16 months. Their transits are brief and mild, read as a passing emphasis on their theme. Their returns come every few years and are seldom used.',
        ],
      },
      {
        h: 'At their best, at their worst',
        p: [
          'Used sparingly, the asteroids name things the planets leave vague: the difference between loving someone and feeding them, or between desire and a vow. Used carelessly, they clutter a chart. Master the seven planets and the angles first, then see what the asteroids add.',
        ],
      },
    ],
    see: ['astrology/planets/moon', 'astrology/planets/venus', 'astrology/planets/pluto', 'astrology/signs/virgo', 'astrology/signs/libra', 'astrology/reading/synthesis'],
  },
];
