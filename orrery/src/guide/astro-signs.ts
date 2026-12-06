// The guide's entries on the twelve signs of the zodiac, and the overview that introduces them.
import type { Article, Block } from './types';

export const SIGNS_INTRO: Block[] = [
  {
    p: [
      'The zodiac is a measuring band laid along the ecliptic, the path the Sun appears to trace round the sky in a year. It is cut into twelve equal signs of 30 degrees each, counted from the point where the Sun stands at the March equinox. That point is 0 degrees of Aries by definition, so this tropical zodiac is tied to the seasons, not to the stars. The entries that follow describe each sign through its season as it falls in the northern hemisphere, where the tradition grew up. Southern readers live the calendar in reverse, and most astrologers there keep the meanings unchanged.',
    ],
  },
  {
    h: 'Signs, constellations and the sidereal zodiac',
    p: [
      'The signs borrowed their names from constellations, but they are not the same thing. The constellations are star patterns of unequal width, and the Earth’s axis wobbles slowly, so the equinox point slides backwards against them by about one degree every 72 years. This is precession. Some 1,700 years ago the two frames roughly matched. Today they stand about 24 degrees apart, which is why the Sun at the March equinox is seen among the stars of Pisces. The sidereal zodiac, standard in Indian astrology, keeps twelve equal signs but anchors them to the stars. Neither is the wrong one: they measure from different starting points. This app can show either: see Signs and constellations, under Transits and cycles.',
    ],
  },
  {
    h: 'A style, not a person',
    p: [
      'A sign is a manner of acting, and every chart contains all twelve. “I am a Leo” means only that the Sun stood in Leo at birth. The Moon, the Ascendant and each planet have signs of their own, and each takes on the style of the sign it occupies: Mars in Libra argues its case, Mars in Aries simply moves. Read the sign entries as descriptions of how a planet behaves there, and expect a real person to be a mixture.',
    ],
  },
  {
    h: 'How a sign is built',
    p: [
      'No sign’s character is arbitrary. Each has an element (fire, earth, air or water), which gives its temperament, and a modality, which gives its way of acting: cardinal signs open a season and initiate, fixed signs hold its middle and sustain, mutable signs close it and adapt. Each has a ruling planet whose nature it shares, and a polarity, outgoing or receptive. Three times four gives twelve, and no combination repeats. Every sign also faces an opposite, 180 degrees away, which shares its modality and polarity and works on the same question from the other end. The two are best read as a pair, each holding what the other lacks. Finally, each sign divides into three decans of 10 degrees, each with its own planetary ruler and its own card among the tarot’s numbered minors.',
    ],
  },
];

export const SIGN_ARTICLES: Article[] = [
  {
    id: 'aries',
    title: 'Aries',
    kicker: 'The first sign: the impulse to begin, to act and to go first.',
    keywords: 'initiative · courage · directness · impatience',
    facts: [
      ['Dates', 'About 21 March to 19 April'],
      ['Symbol', 'The Ram'],
      ['Polarity', 'Positive, diurnal'],
      ['Season', 'Start of spring (north)'],
      ['Opposite', 'Libra'],
      ['Detriment', 'Venus'],
      ['Fall', 'Saturn'],
      ['Body', 'Head and face'],
      ['Motto', 'I am'],
    ],
    body: [
      {
        h: 'The nature of the sign',
        p: [
          'Aries begins at the spring equinox, when day overtakes night and the year’s growth starts from bare ground. That is the whole sign: beginning. Fire gives it heat and an appetite for action. The cardinal mode makes it an initiator, not a keeper. Mars as ruler adds the edge: the willingness to cut, compete and go first. A planet in Aries acts before it reflects and learns by collision. It is the least complicated of the signs, which is not the same as the least intelligent. Its gift is knowing what it wants now.',
        ],
      },
      {
        h: 'Strengths and shadows',
        p: [
          'The courage here is practical. Aries starts the thing others are still discussing, says the awkward truth and recovers quickly from a failure. It holds few grudges, because anger is spent as it arises. The shadows come from the same speed. Interest fades once the opening is won, so projects and people can be dropped half finished. It hears disagreement as opposition, turns small matters into contests, and is often honestly unaware of the effect it has, having already turned to the next thing.',
        ],
      },
      {
        h: 'In love and at work',
        p: [
          'In relationship, planets in Aries pursue openly and want a partner who pushes back. Waiting games bore them, and so does a life without friction. Affection is shown by doing, defending and urging you on. In vocation the sign suits whatever needs a first mover: founding a venture, emergency work, sport, sales, any role with a clear target and room to act alone. It does badly in maintenance and in committee. The useful question for an Aries placement is who will finish what it starts.',
        ],
      },
      {
        h: 'Planets here',
        p: [
          'Mars is in domicile, at its plainest and most direct. The Sun is exalted, traditionally at 19 degrees, because the light is growing and confidence comes without effort. Venus is in detriment: the planet of accord sits in the sign of contest and tends to love bluntly and impatiently. Saturn is in fall, its patience and structure forced on a sign that resents both, which often shows as effort that stops and starts. The Sun in Aries emphasises identity found through initiative. The Moon here needs independence and quick emotional release. An Aries Ascendant meets the world head first, brisk and physically restless.',
        ],
      },
      {
        h: 'Myth, body and opposite',
        p: [
          'The constellation is the golden ram that carried Phrixus away from sacrifice to Colchis, and whose fleece Jason later sailed to win: a rescue by sudden flight. Aries is given the head and face, the part that leads. Its opposite, Libra, teaches what Aries lacks by design: that another person is not an obstacle, that timing and tact travel further than force, and that a self is only fully known in relation. Aries, in return, gives Libra the nerve to choose.',
        ],
      },
    ],
    see: [
      'astrology/planets/mars',
      'astrology/planets/sun',
      'astrology/elements/fire',
      'astrology/elements/cardinal',
      'astrology/signs/libra',
      'astrology/dignities/exaltation',
      'tarot/majors/major-04',
    ],
  },
  {
    id: 'taurus',
    title: 'Taurus',
    kicker: 'The sign that holds, tends and enjoys what is real.',
    keywords: 'steadiness · the senses · loyalty · stubbornness',
    facts: [
      ['Dates', 'About 20 April to 20 May'],
      ['Symbol', 'The Bull'],
      ['Polarity', 'Negative, nocturnal'],
      ['Season', 'Middle of spring (north)'],
      ['Opposite', 'Scorpio'],
      ['Detriment', 'Mars'],
      ['Fall', 'None by tradition'],
      ['Body', 'Neck and throat'],
      ['Motto', 'I have'],
    ],
    body: [
      {
        h: 'The nature of the sign',
        p: [
          'Taurus is the middle of spring, when what sprouted under Aries has rooted and the land is visibly rich. Earth makes it concrete, concerned with what can be touched and counted on. The fixed mode makes it a sustainer: it holds, thickens and resists being moved. Venus as ruler supplies the pleasure in all this, the love of good food, texture, music, a garden, a body at ease. A planet in Taurus works slowly and for keeps. It asks of anything whether it is real, whether it will last and whether it is worth having.',
        ],
      },
      {
        h: 'Strengths and shadows',
        p: [
          'Taurus has patience that most signs only admire. It finishes, it turns up, it stays calm when others panic, and it has a sensory intelligence that knows quality by touch. Things grow in its care. The shadow is inertia dressed as principle: refusing a change because it is a change. Comfort can win over growth for years. Possessiveness extends from objects to people, and the anger, slow to arrive, is formidable and slow to leave.',
        ],
      },
      {
        h: 'In love and at work',
        p: [
          'Planets in Taurus love physically and loyally. They show it through presence, touch, feeding you and providing, far more than through words. They are slow to commit and slower to leave, and jealousy is the usual difficulty. In vocation the sign suits building, growing, cooking, craft, property, banking and music, the voice above all. It produces steadily and well at its own pace and does poor work when hurried. Give a Taurus placement time and materials, and do not expect it to improvise.',
        ],
      },
      {
        h: 'Planets here',
        p: [
          'Venus is in domicile, in its earthy home: affection that is constant and expressed through the senses. The Moon is exalted, traditionally at 3 degrees, since the most changeable body is given firm ground and feels fed and at rest. Mars is in detriment, as modern astrologers also say of Pluto: drive is slowed, hard to rouse and hard to stop once roused, with anger stored up, not spent. No planet has its fall here by tradition, though some modern astrologers assign Uranus. The Sun in Taurus emphasises worth built through steadiness. The Moon here needs security, routine and physical comfort. A Taurus Ascendant gives a calm, deliberate presence that will not be rushed.',
        ],
      },
      {
        h: 'Myth, body and opposite',
        p: [
          'The Greeks saw here the white bull whose form Zeus took to carry Europa over the sea to Crete. Only the front half is drawn in the stars, with red Aldebaran as its eye and the Pleiades on its shoulder. Taurus is given the neck and throat, hence its link with the voice. Scorpio, opposite, teaches that nothing can be kept for ever, and that what is shared or surrendered may deepen instead of diminishing. Taurus offers Scorpio peace and the plain goodness of what is already here.',
        ],
      },
    ],
    see: [
      'astrology/planets/venus',
      'astrology/planets/moon',
      'astrology/elements/earth',
      'astrology/elements/fixed',
      'astrology/signs/scorpio',
      'astrology/dignities/exaltation',
      'tarot/majors/major-05',
    ],
  },
  {
    id: 'gemini',
    title: 'Gemini',
    kicker: 'The sign of the question, the connection and the second opinion.',
    keywords: 'curiosity · speech · versatility · restlessness',
    facts: [
      ['Dates', 'About 21 May to 20 June'],
      ['Symbol', 'The Twins'],
      ['Polarity', 'Positive, diurnal'],
      ['Season', 'End of spring (north)'],
      ['Opposite', 'Sagittarius'],
      ['Detriment', 'Jupiter'],
      ['Fall', 'None by tradition'],
      ['Body', 'Shoulders, arms, hands and lungs'],
      ['Motto', 'I think'],
    ],
    body: [
      {
        h: 'The nature of the sign',
        p: [
          'Gemini closes the spring, in the weeks when growth is quick, the light is long and everything is in exchange: pollen, birds, traffic on the roads. Air is the element of ideas and of relations between things. The mutable mode adapts and distributes, having no wish to found or to hold. Mercury, the messenger, rules it and gives the love of words, trade and movement. A planet in Gemini wants to know a little about everything and to link one thing to another. It thinks in pairs: two views, two options, two lives if it can manage them.',
        ],
      },
      {
        h: 'Strengths and shadows',
        p: [
          'Gemini learns fast, explains well and can translate between people who do not understand each other. Its wit is real intelligence, and it keeps a young mind into old age. The cost is depth. Attention scatters, boredom arrives early, and knowing about a thing is mistaken for knowing it. Because it can argue either side, others may find it inconsistent or two-faced. It also talks about feelings as a way of not having them, and its nerves pay for the pace.',
        ],
      },
      {
        h: 'In love and at work',
        p: [
          'Conversation is the bond. Planets in Gemini court by talking, tease more than they declare, and need a partner who is first of all good company. Silence and routine are what they fear, more than conflict. In vocation the sign belongs wherever information moves: writing, teaching, journalism, languages, trade, broking, transport, technology. It often holds two occupations at once and is better for it. What it needs from a job is variety, and what a job needs from it is a deadline.',
        ],
      },
      {
        h: 'Planets here',
        p: [
          'Mercury is in domicile, in its airy home: quick, verbal, endlessly interested. Jupiter is in detriment, the planet of large meaning scattered among facts, so that opinions are many and belief is hard to settle. The classical scheme exalts no planet here and gives none its fall, though some traditions exalt the Moon’s North Node at 3 degrees. The Sun in Gemini emphasises a self that lives as a mind in motion. The Moon here needs to talk feelings through and grows restless when it cannot. A Gemini Ascendant shows as a quick, youthful manner and hands that speak along with the voice.',
        ],
      },
      {
        h: 'Myth, body and opposite',
        p: [
          'The twins are Castor and Pollux, one mortal and one immortal. When Castor was killed, Pollux asked to share his immortality, and the two were said to pass their days by turns in the underworld and among the gods. The sign has carried that doubleness ever since. It is given the shoulders, arms, hands and lungs: reach and breath. Sagittarius, opposite, teaches that facts need a meaning and that sooner or later one must commit to a view. Gemini supplies Sagittarius with the questions that keep a belief honest.',
        ],
      },
    ],
    see: [
      'astrology/planets/mercury',
      'astrology/planets/jupiter',
      'astrology/elements/air',
      'astrology/elements/mutable',
      'astrology/signs/sagittarius',
      'astrology/dignities/detriment-fall',
      'tarot/majors/major-06',
    ],
  },
  {
    id: 'cancer',
    title: 'Cancer',
    kicker: 'The sign of shelter: feeling that protects, remembers and holds on.',
    keywords: 'care · memory · home · moods',
    facts: [
      ['Dates', 'About 21 June to 22 July'],
      ['Symbol', 'The Crab'],
      ['Polarity', 'Negative, nocturnal'],
      ['Season', 'Start of summer (north)'],
      ['Opposite', 'Capricorn'],
      ['Detriment', 'Saturn'],
      ['Fall', 'Mars'],
      ['Body', 'Breast and stomach'],
      ['Motto', 'I feel'],
    ],
    body: [
      {
        h: 'The nature of the sign',
        p: [
          'Cancer begins at the summer solstice, the longest day, when the Sun reaches its height, stands still and turns back, much as a crab goes sideways. Water is the element of feeling and of bonds. The cardinal mode is easy to overlook here, yet it matters: Cancer initiates, and what it founds is a home, a family, a protected space. The Moon rules it and makes it changeable, retentive and nourishing. A planet in Cancer acts from feeling and on behalf of its own people, and it remembers everything.',
        ],
      },
      {
        h: 'Strengths and shadows',
        p: [
          'The care is practical. Cancer feeds you, notices what you did not say and keeps hold when others let go. Its intuition about people is shrewd, and its tenacity is greater than its soft manner suggests. The shadows are those of the shell. It approaches a grievance sideways and sulks where it should ask. It can cling, use guilt as a lever, divide the world into family and strangers, and go on living in a past that has ended. Offence is taken easily and filed away.',
        ],
      },
      {
        h: 'In love and at work',
        p: [
          'Planets in Cancer bond through care and shared history. They test whether it is safe before they open, need more reassurance than they admit, and can slide from partner into parent. Once committed they are deeply loyal. In vocation the sign suits nursing and care work, hospitality, food, housing, history and the family firm. It also leads more often than its reputation allows: Cancer builds institutions by turning a team into a household, and defends them fiercely.',
        ],
      },
      {
        h: 'Planets here',
        p: [
          'The Moon is in domicile, feeling at its most natural and responsive. Jupiter is exalted, traditionally at 15 degrees: generosity given something to protect, faith expressed as kindness. Saturn is in detriment, the cold, dry planet in the most tender sign, so that duty and feeling pull apart and care arrives as responsibility more readily than as warmth. Mars is in fall: anger turns defensive and indirect, brave for the family but inclined to strike sideways. The Sun in Cancer emphasises belonging and protecting. The Moon here feels strongly and needs a home to return to. A Cancer Ascendant approaches gently and guardedly, reading the room before entering it.',
        ],
      },
      {
        h: 'Myth, body and opposite',
        p: [
          'While Heracles fought the Hydra, Hera sent a crab to seize his foot. He crushed it, and she set it among the stars for its loyalty: a faint constellation honouring a small creature that held on. Cancer is given the breast and stomach, the places of feeding. Capricorn, opposite, teaches that care needs structure and limits, and that growing up means leaving the house as well as keeping it. Cancer reminds Capricorn what the climb is for.',
        ],
      },
    ],
    see: [
      'astrology/planets/moon',
      'astrology/planets/jupiter',
      'astrology/elements/water',
      'astrology/elements/cardinal',
      'astrology/signs/capricorn',
      'astrology/dignities/exaltation',
      'tarot/majors/major-07',
    ],
  },
  {
    id: 'leo',
    title: 'Leo',
    kicker: 'The Sun’s own sign: the wish to shine, to give and to be seen.',
    keywords: 'warmth · pride · creativity · loyalty',
    facts: [
      ['Dates', 'About 23 July to 22 August'],
      ['Symbol', 'The Lion'],
      ['Polarity', 'Positive, diurnal'],
      ['Season', 'Middle of summer (north)'],
      ['Opposite', 'Aquarius'],
      ['Detriment', 'Saturn'],
      ['Fall', 'None by tradition'],
      ['Body', 'Heart and spine'],
      ['Motto', 'I will'],
    ],
    body: [
      {
        h: 'The nature of the sign',
        p: [
          'Leo is high summer, when the heat is steady and the fruit ripens under it. Where Aries is the spark, fixed fire is the hearth or the Sun itself: warmth that stays in one place and radiates. The Sun rules Leo and no other sign, which makes it the sign of the centre. A planet in Leo expresses itself wholeheartedly and wants that expression received. It is less interested in winning than in being recognised for what it is, and it gives most freely when someone is watching.',
        ],
      },
      {
        h: 'Strengths and shadows',
        p: [
          'Leo’s warmth is real and it spreads: people do better work near someone who believes in them aloud. It is loyal, playful, brave about being visible and dignified under pressure. The shadow is the need for an audience. Being ignored wounds it more than being criticised. It can take over a room or a project without noticing, give generously and then count the thanks, and find an apology almost physically difficult. Being fixed, it is also more stubborn than its charm suggests.',
        ],
      },
      {
        h: 'In love and at work',
        p: [
          'Planets in Leo love with ceremony: the gesture, the gift, the declaration. They are devoted and faithful, and they need to be admired and visibly chosen in return. Take them for granted and they withdraw into wounded pride. In vocation the sign suits performance, leadership, teaching, work with children, design, and anything that carries its own name. It leads by inspiring more than by organising. It is wasted as an anonymous part of a machine and will usually find a way out.',
        ],
      },
      {
        h: 'Planets here',
        p: [
          'The Sun is in domicile, at full strength and at ease with being itself. By tradition no planet is exalted here and none has its fall. Saturn is in detriment, as modern astrologers also say of Uranus: the planet of limits in the sign of self-expression tends to bring self-consciousness about being seen, an authority anxious to be liked, or a creative discipline that matures late. The Sun in Leo emphasises identity through creative expression and generosity. The Moon here needs appreciation and feels in a warm, dramatic key. A Leo Ascendant has presence: it is noticed on entering, whether or not it intends to be.',
        ],
      },
      {
        h: 'Myth, body and opposite',
        p: [
          'This is the Nemean lion, whose hide no weapon could pierce. Heracles strangled it with his hands and afterwards wore the skin, taking on the strength he had mastered. Its brightest star, Regulus, the “little king”, lies almost exactly on the ecliptic. Leo is given the heart and the spine, courage and upright bearing. Aquarius, opposite, teaches that the group counts as much as its star, and that worth does not depend on applause. Leo brings Aquarius personal warmth and the courage to care about one person.',
        ],
      },
    ],
    see: [
      'astrology/planets/sun',
      'astrology/planets/saturn',
      'astrology/elements/fire',
      'astrology/elements/fixed',
      'astrology/signs/aquarius',
      'astrology/dignities/rulership',
      'tarot/majors/major-08',
    ],
  },
  {
    id: 'virgo',
    title: 'Virgo',
    kicker: 'The sign that sorts, refines and makes itself useful.',
    keywords: 'discernment · craft · service · worry',
    facts: [
      ['Dates', 'About 23 August to 22 September'],
      ['Symbol', 'The Maiden'],
      ['Polarity', 'Negative, nocturnal'],
      ['Season', 'End of summer (north)'],
      ['Opposite', 'Pisces'],
      ['Detriment', 'Jupiter'],
      ['Fall', 'Venus'],
      ['Body', 'Intestines and digestion'],
      ['Motto', 'I analyse'],
    ],
    body: [
      {
        h: 'The nature of the sign',
        p: [
          'Virgo is the end of summer and the harvest: cutting, threshing, separating grain from chaff and storing what will be needed. Earth keeps it practical. The mutable mode makes it adjust and improve, with no urge to found or to defend. Mercury rules it, as it rules Gemini, but here the mind is applied to matter: technique, analysis, method. A planet in Virgo discriminates. It sees what is wrong, what is wasted and what could work better, and it is not at peace until something has been done about it.',
        ],
      },
      {
        h: 'Strengths and shadows',
        p: [
          'Virgo is competent in the way that keeps a household, a laboratory or a publication running. It has a diagnostic eye, a craftsman’s patience, real modesty and a dry sense of humour. The shadow is criticism, aimed first at itself. Perfectionism can stop a piece of work from ever being finished, and the flaw can hide the whole. It worries, fusses, and may serve where it ought to ask, carrying the conviction that it is never quite good enough.',
        ],
      },
      {
        h: 'In love and at work',
        p: [
          'Planets in Virgo love by being useful. They remember what you need, mend what is broken and notice when you are unwell. They are slow to trust and shy of display, and their corrections are usually meant as care, though they rarely land that way. In vocation the sign suits craft, editing, analysis, research, accounts, the healing professions and ecology. It makes an excellent second in command. It needs a task that matters and a standard to meet, more than it needs praise.',
        ],
      },
      {
        h: 'Planets here',
        p: [
          'Mercury is both in domicile and exalted, traditionally at 15 degrees, the only planet exalted in a sign it rules: the mind precise and practical. Jupiter is in detriment, as modern astrologers also say of Neptune. The large vision is cramped by detail, faith has to be earned by evidence, and generosity takes practical form. Venus is in fall: love is weighed and analysed, and affection shows as help more than charm. The Sun in Virgo emphasises usefulness and the steady improvement of a skill. The Moon here needs order and to be needed, and is soothed by routine. A Virgo Ascendant is neat, observant and reserved.',
        ],
      },
      {
        h: 'Myth, body and opposite',
        p: [
          'The maiden holds an ear of wheat, marked by the star Spica. She was read as Demeter or Persephone, and as Astraea, goddess of justice, the last immortal to leave the earth as the ages of man grew worse. Virgo is given the intestines, which sort what nourishes from what must be let go. Pisces, opposite, teaches that not everything can be fixed, and that compassion takes in the flaw as well. Virgo gives Pisces a form and a daily practice.',
        ],
      },
    ],
    see: [
      'astrology/planets/mercury',
      'astrology/planets/venus',
      'astrology/elements/earth',
      'astrology/elements/mutable',
      'astrology/signs/pisces',
      'astrology/dignities/exaltation',
      'tarot/majors/major-09',
    ],
  },
  {
    id: 'libra',
    title: 'Libra',
    kicker: 'The sign of the scales: relationship, fairness and the search for agreement.',
    keywords: 'balance · partnership · tact · indecision',
    facts: [
      ['Dates', 'About 23 September to 22 October'],
      ['Symbol', 'The Scales'],
      ['Polarity', 'Positive, diurnal'],
      ['Season', 'Start of autumn (north)'],
      ['Opposite', 'Aries'],
      ['Detriment', 'Mars'],
      ['Fall', 'Sun'],
      ['Body', 'Kidneys and lower back'],
      ['Motto', 'I balance'],
    ],
    body: [
      {
        h: 'The nature of the sign',
        p: [
          'Libra begins at the autumn equinox, when day and night stand level and the dark then starts to gain. With the Sun’s strength declining, the single self gives way to the pair. Air makes Libra a sign of ideas and social exchange. The cardinal mode makes it an initiator, and what it initiates is relationship: the introduction, the agreement, the contract. Venus rules it in her social dress, as manners, proportion and art. A planet in Libra acts by weighing and responding. It is more strategic, and more wilful, than its pleasant surface lets on.',
        ],
      },
      {
        h: 'Strengths and shadows',
        p: [
          'Libra can state the other side’s case fairly, which is rarer than it sounds and is the basis of all its gifts: tact, diplomacy, an eye for proportion, the ability to make cooperation possible. The shadow is peace at any price. It defers decisions until someone else makes them, says what will please, and stores resentment under courtesy until it comes out indirectly. It can lean on a partner for its sense of who it is, and it keeps a quiet tally of what is owed.',
        ],
      },
      {
        h: 'In love and at work',
        p: [
          'Planets in Libra are at their best in a pair and often uneasy alone. They court gracefully, consider the other person as a matter of course, and avoid quarrels for so long that the eventual one is large. Learning to disagree early is the work. In vocation the sign suits law, mediation, diplomacy, negotiation, counselling, design and fashion, and any role that represents someone else or is done with a partner. It decides best when it has someone to think aloud with.',
        ],
      },
      {
        h: 'Planets here',
        p: [
          'Venus is in domicile, in her airy home: charm, taste and the wish to get along. Saturn is exalted, traditionally at 21 degrees, as fair judgement and commitments kept, the discipline that gives harmony a backbone. Mars is in detriment: assertion is checked by the wish for approval, so it fights by argument or on someone else’s behalf. The Sun is in fall, its light waning with the season, and identity is found through other people more than asserted alone. The Sun in Libra emphasises relationship and fairness. The Moon here needs company and accord, and is unsettled by discord. A Libra Ascendant meets the world gracefully and by accommodating it.',
        ],
      },
      {
        h: 'Myth, body and opposite',
        p: [
          'Libra is the only sign that is neither animal nor human. To the Greeks its stars were the claws of the Scorpion. The Romans, reviving an older Babylonian figure, made them a balance and placed it in the hand of Astraea, the figure of justice in neighbouring Virgo. The sign is given the kidneys and lower back, organs that keep the body in balance. Aries, opposite, teaches that harmony bought by self-erasure is not harmony, and that wanting something is allowed. Libra teaches Aries to consider the person in front of it.',
        ],
      },
    ],
    see: [
      'astrology/planets/venus',
      'astrology/planets/saturn',
      'astrology/elements/air',
      'astrology/elements/cardinal',
      'astrology/signs/aries',
      'astrology/dignities/exaltation',
      'tarot/majors/major-11',
    ],
  },
  {
    id: 'scorpio',
    title: 'Scorpio',
    kicker: 'The sign that goes beneath: desire, loyalty, endings and what they uncover.',
    keywords: 'depth · intensity · privacy · control',
    facts: [
      ['Dates', 'About 23 October to 21 November'],
      ['Symbol', 'The Scorpion'],
      ['Polarity', 'Negative, nocturnal'],
      ['Season', 'Middle of autumn (north)'],
      ['Opposite', 'Taurus'],
      ['Detriment', 'Venus'],
      ['Fall', 'Moon'],
      ['Body', 'Reproductive and excretory organs'],
      ['Motto', 'I desire'],
    ],
    body: [
      {
        h: 'The nature of the sign',
        p: [
          'Scorpio is the middle of autumn, when leaves fall and rot and life withdraws to the root. Fixed water is water that does not flow: the deep well, ice, pressure held below a still surface. Feeling here is concentrated and kept out of sight. Mars is the traditional ruler, and in a water sign his force turns strategic and defensive, patient where Aries is quick. Modern astrologers add Pluto as co-ruler for the themes of burial and renewal. A planet in Scorpio wants what lies under the surface, and it wants all of it or nothing.',
        ],
      },
      {
        h: 'Strengths and shadows',
        p: [
          'Scorpio does not look away. It can sit with grief, crisis and the subjects polite company avoids, and it stays loyal through them. It reads motive accurately, endures, and can begin again after a real loss. The shadow is control. Suspicion tests a loyalty until it breaks, a slight is remembered for years, and information is held as power. At its worst the sign would sooner destroy a thing than lose it, and forgiveness comes hard because forgetting never comes at all.',
        ],
      },
      {
        h: 'In love and at work',
        p: [
          'Planets in Scorpio commit totally or not at all. They want to know a partner entirely, guard their own privacy closely, and treat betrayal as final. Sexuality matters here as a form of bonding, and jealousy is the standing risk. In vocation the sign suits research, investigation, psychology, crisis and end of life work, and the handling of other people’s money and secrets. It prefers influence to visibility and is often the person a public figure relies on.',
        ],
      },
      {
        h: 'Planets here',
        p: [
          'Mars is in domicile, in his nocturnal, watery home: cool, sustained and hard to deflect. No planet is exalted here by tradition. Venus is in detriment, so love carries high stakes and is felt as possession and absolute loyalty, with little lightness. The Moon is in fall, traditionally at 3 degrees: the body that seeks comfort and safety is placed where feeling is extreme and guarded, so emotions run deep, release slowly and trust late. The Sun in Scorpio emphasises will, depth and renewal through crisis. The Moon here needs emotional truth and privacy. A Scorpio Ascendant is watchful and contained, with a gaze people remember.',
        ],
      },
      {
        h: 'Myth, body and opposite',
        p: [
          'This is the scorpion sent to kill the hunter Orion after he boasted that he would slay every beast on earth. The two were set on opposite sides of the sky, so Orion sinks as the Scorpion rises. Its red heart is Antares, the “rival of Mars”. Scorpio is given the organs of generation and elimination. Taurus, opposite, teaches that not everything needs probing, and that peace and simple enjoyment are not shallow. Scorpio shows Taurus how to let go.',
        ],
      },
    ],
    see: [
      'astrology/planets/mars',
      'astrology/planets/pluto',
      'astrology/elements/water',
      'astrology/elements/fixed',
      'astrology/signs/taurus',
      'astrology/dignities/detriment-fall',
      'tarot/majors/major-13',
    ],
  },
  {
    id: 'sagittarius',
    title: 'Sagittarius',
    kicker: 'The archer’s sign: the long view, the open road and the search for meaning.',
    keywords: 'faith · freedom · candour · excess',
    facts: [
      ['Dates', 'About 22 November to 21 December'],
      ['Symbol', 'The Archer'],
      ['Polarity', 'Positive, diurnal'],
      ['Season', 'End of autumn (north)'],
      ['Opposite', 'Gemini'],
      ['Detriment', 'Mercury'],
      ['Fall', 'None by tradition'],
      ['Body', 'Hips and thighs'],
      ['Motto', 'I see'],
    ],
    body: [
      {
        h: 'The nature of the sign',
        p: [
          'Sagittarius closes the autumn. The harvest is in, the nights are long, and with nothing left to do in the fields the mind turns to distance: the hunt, the journey, the story told by the fire. Mutable fire is fire that travels, a torch passed on more than a hearth. Jupiter rules it and brings faith, law, teaching and the appetite for more. A planet in Sagittarius looks for the meaning of a thing before its details and needs a horizon to move towards. Confine it and it becomes restless or loud.',
        ],
      },
      {
        h: 'Strengths and shadows',
        p: [
          'Sagittarius is honest, hopeful and hard to keep down: it falls, laughs and rides on. It thinks broadly, teaches naturally and is generous with what it knows and has. The shadows are those of too much confidence. Candour becomes tactlessness, conviction becomes preaching, and a promise made in enthusiasm is forgotten by the next town. It can be certain without having done the reading, treat any commitment as a cage, and mistake moving on for moving forward.',
        ],
      },
      {
        h: 'In love and at work',
        p: [
          'Planets in Sagittarius want a fellow traveller. They love through shared adventure, argument and laughter, tell the truth even when a kinder silence was available, and react badly to possessiveness. They stay where there is room to grow. In vocation the sign suits teaching, publishing, law, religion and philosophy, travel, sport, outdoor work, and selling an idea it believes in. It is poor at routine and paperwork, and does best with a partner or a system that looks after the detail.',
        ],
      },
      {
        h: 'Planets here',
        p: [
          'Jupiter is in domicile, in his fiery, diurnal home: confident, expansive and sure that things will work out. The classical scheme exalts no planet here and gives none its fall, though some traditions exalt the Moon’s South Node at 3 degrees. Mercury is in detriment: the mind grasps the whole and skips the parts, speaks before checking, and tells a better story than it keeps a ledger. The Sun in Sagittarius emphasises the search for meaning and the need for freedom. The Moon here needs space and optimism, and is comforted by movement. A Sagittarius Ascendant is open, frank and long in the stride.',
        ],
      },
      {
        h: 'Myth, body and opposite',
        p: [
          'The archer is a centaur, half horse and half human: instinct aimed by mind. He is often called Chiron, though Greek writers more usually placed Chiron in the constellation Centaurus and named this figure Crotus, a satyr who invented archery and kept company with the Muses. His arrow points at the Scorpion’s heart, and the centre of our galaxy lies behind these stars. Sagittarius is given the hips and thighs, which carry us forward. Gemini, opposite, teaches it to listen and to let a fact overturn a belief. Sagittarius gives Gemini a direction.',
        ],
      },
    ],
    see: [
      'astrology/planets/jupiter',
      'astrology/planets/mercury',
      'astrology/elements/fire',
      'astrology/elements/mutable',
      'astrology/signs/gemini',
      'astrology/dignities/rulership',
      'tarot/majors/major-14',
    ],
  },
  {
    id: 'capricorn',
    title: 'Capricorn',
    kicker: 'The sign that climbs: ambition, duty and work built to last.',
    keywords: 'discipline · responsibility · realism · reserve',
    facts: [
      ['Dates', 'About 22 December to 19 January'],
      ['Symbol', 'The Sea-Goat'],
      ['Polarity', 'Negative, nocturnal'],
      ['Season', 'Start of winter (north)'],
      ['Opposite', 'Cancer'],
      ['Detriment', 'Moon'],
      ['Fall', 'Jupiter'],
      ['Body', 'Knees, bones and skin'],
      ['Motto', 'I use'],
    ],
    body: [
      {
        h: 'The nature of the sign',
        p: [
          'Capricorn begins at the winter solstice, the longest night, when the Sun stands at its lowest and starts the slow climb back. It is the season of scarcity, when what was stored has to last and waste is dangerous. Earth makes the sign practical. The cardinal mode makes it an initiator, and what it founds is structure: the firm, the rule, the wall. Saturn, planet of time and limit, rules it. A planet in Capricorn takes the long view, accepts the cost, and expects to earn whatever it gets.',
        ],
      },
      {
        h: 'Strengths and shadows',
        p: [
          'Capricorn can be relied on when things are hard. It is disciplined, realistic and patient, with a dry wit that surfaces under pressure, and tradition says it grows younger with age as early burdens lift. The shadow is the belief that worth equals achievement. Feeling is postponed, rest is suspect, and people may be valued for their usefulness. It can be cold, anxious about status and pessimistic by habit, and the fear of failing in public keeps it from risks it could well afford.',
        ],
      },
      {
        h: 'In love and at work',
        p: [
          'Planets in Capricorn are cautious in love and serious once decided. They show affection through commitment, provision and turning up, with few words, and may give the job what the partner was hoping for. Reserve is not indifference here. In vocation the sign is at home: management, administration, building, engineering, government, law, any long career with a ladder in it. It handles authority well, including the unglamorous part, and it measures success in decades.',
        ],
      },
      {
        h: 'Planets here',
        p: [
          'Saturn is in domicile, in his earthy, nocturnal home: sober, structured and enduring. Mars is exalted, traditionally at 28 degrees, because force is at its best when disciplined and aimed at a distant goal. The Moon is in detriment: needs are treated as weaknesses, self-sufficiency is learned early, and comfort comes from accomplishment. Jupiter is in fall, traditionally at 15 degrees, his generosity and faith held in by caution, so that hope is modest and growth must be earned. The Sun in Capricorn emphasises achievement and responsibility. The Moon here needs to be useful and in control. A Capricorn Ascendant is composed and serious, often seeming older than its years.',
        ],
      },
      {
        h: 'Myth, body and opposite',
        p: [
          'The sea-goat is among the oldest figures in the sky, the goat-fish of the Mesopotamian god Ea, lord of wisdom and the deep waters. The Greeks said Pan leapt into the Nile to escape the monster Typhon and became half fish. The goat climbs the peak, and the tail remembers the depths. Capricorn is given the knees, bones and skin: what holds us up and contains us. Cancer, opposite, teaches that needing people is not failure. Capricorn gives Cancer a backbone.',
        ],
      },
    ],
    see: [
      'astrology/planets/saturn',
      'astrology/planets/mars',
      'astrology/elements/earth',
      'astrology/elements/cardinal',
      'astrology/signs/cancer',
      'astrology/dignities/exaltation',
      'tarot/majors/major-15',
    ],
  },
  {
    id: 'aquarius',
    title: 'Aquarius',
    kicker: 'The sign of the principle, the outsider and the common good.',
    keywords: 'independence · ideas · friendship · detachment',
    facts: [
      ['Dates', 'About 20 January to 18 February'],
      ['Symbol', 'The Water Bearer'],
      ['Polarity', 'Positive, diurnal'],
      ['Season', 'Middle of winter (north)'],
      ['Opposite', 'Leo'],
      ['Detriment', 'Sun'],
      ['Fall', 'None by tradition'],
      ['Body', 'Shins, ankles and circulation'],
      ['Motto', 'I know'],
    ],
    body: [
      {
        h: 'The nature of the sign',
        p: [
          'Aquarius is midwinter, when the cold is deepest, though the light is already returning. It is a season survived in common, by rules about who gets what. Despite the water in its name, the sign is air: ideas and social relations. Fixed air is thought that holds its shape, the principle or the system. Saturn rules it by tradition and gives distance and a concern with how society is ordered. Modern astrologers add Uranus for the streak of rebellion and invention. A planet in Aquarius stands back, sees the pattern, and will not be told what to think.',
        ],
      },
      {
        h: 'Strengths and shadows',
        p: [
          'Aquarius treats people as equals whatever their rank, which is its great decency. It thinks for itself, keeps its friends for life, and will hold an unpopular position because it is true. The shadow is distance. It can love humanity and avoid the particular human, analyse a feeling where it ought to feel it, and oppose a thing only because everyone else agrees. Being fixed, it changes its mind far less often than its progressive reputation suggests.',
        ],
      },
      {
        h: 'In love and at work',
        p: [
          'Friendship comes first. Planets in Aquarius need a meeting of minds and a good deal of room, are uneasy with jealousy and emotional demands, and stay loyal in their own way, often in arrangements that suit no one’s expectations but their own. In vocation the sign suits science, technology, social reform, networks and organisations of every kind, and in modern practice astrology itself. It works best among equals and dislikes rank, whether it is giving the orders or taking them.',
        ],
      },
      {
        h: 'Planets here',
        p: [
          'Saturn is in domicile, in his airy, diurnal home: objective, principled and consistent. By tradition no planet is exalted here and none has its fall. The Sun is in detriment, opposite its own sign of Leo and in the depth of winter. The self is felt through a group or an idea more than at the centre of the stage, which can show as reluctance to take the lead or as a sense of being the outsider. The Sun in Aquarius emphasises independent thought and principle. The Moon here needs freedom and friendship, and keeps feeling at arm’s length. An Aquarius Ascendant is friendly, cool and a little unusual.',
        ],
      },
      {
        h: 'Myth, body and opposite',
        p: [
          'The Greeks saw Ganymede, the Trojan youth carried off by the eagle of Zeus to pour for the gods. Older Mesopotamian skies put Ea here with an overflowing vase. What is poured is given to everyone alike, which is the point of the sign. Aquarius is given the shins, ankles and the circulation of the blood. Leo, opposite, teaches that personal warmth is not vanity, and that loving one person matters as much as serving many. Aquarius gives Leo perspective.',
        ],
      },
    ],
    see: [
      'astrology/planets/saturn',
      'astrology/planets/uranus',
      'astrology/elements/air',
      'astrology/elements/fixed',
      'astrology/signs/leo',
      'astrology/dignities/detriment-fall',
      'tarot/majors/major-17',
    ],
  },
  {
    id: 'pisces',
    title: 'Pisces',
    kicker: 'The last sign: feeling without edges, imagination and letting go.',
    keywords: 'compassion · imagination · surrender · evasion',
    facts: [
      ['Dates', 'About 19 February to 20 March'],
      ['Symbol', 'The Fishes'],
      ['Polarity', 'Negative, nocturnal'],
      ['Season', 'End of winter (north)'],
      ['Opposite', 'Virgo'],
      ['Detriment', 'Mercury'],
      ['Fall', 'Mercury'],
      ['Body', 'Feet'],
      ['Motto', 'I believe'],
    ],
    body: [
      {
        h: 'The nature of the sign',
        p: [
          'Pisces is the end of winter: thaw, rain and soft ground, the old year dissolving before the equinox starts another. Mutable water takes any shape it meets, as mist, tide or flood. Jupiter is the traditional ruler and gives faith, mercy and a dislike of limits. Modern astrologers add Neptune for the dreaming and the blurred edges. A planet in Pisces feels more than it defines. It absorbs the mood of a place, responds to suffering as if it were its own, and often knows something without being able to say how.',
        ],
      },
      {
        h: 'Strengths and shadows',
        p: [
          'Pisces can be with someone in pain without needing to fix them, which is a rare kind of help. It forgives, imagines and adapts, and it has a sense of humour about human weakness, its own included. The shadows are those of water without a vessel. It evades, agrees and then does otherwise, and drifts where a decision was needed. It can play victim or rescuer, deceive itself more than anyone, and escape by whatever door is nearest.',
        ],
      },
      {
        h: 'In love and at work',
        p: [
          'Planets in Pisces love by merging. They are tender and devoted and inclined to idealise, to give more than was asked and to see the partner they hope for more clearly than the one who is there. Disillusion is the recurring lesson. They do best with someone grounded but not harsh. In vocation the sign suits music, film, poetry, the caring and healing professions, charity, chaplaincy and work at sea. It needs solitude and a purpose, and it struggles with timetables.',
        ],
      },
      {
        h: 'Planets here',
        p: [
          'Jupiter is in domicile, in his watery, nocturnal home: generous, devout and kind. Venus is exalted, traditionally at 27 degrees, love at its most tender and least conditional. Mercury is in both detriment and fall, the fall traditionally at 15 degrees. The mind works in images and impressions more than in lists and proofs, which makes for weak filing and good poetry. The Sun in Pisces emphasises compassion, imagination and a porous sense of self. The Moon here soaks up other people’s moods and needs regular retreat. A Pisces Ascendant is soft and changeable in manner, and hard to pin down.',
        ],
      },
      {
        h: 'Myth, body and opposite',
        p: [
          'In one version of the myth, when the monster Typhon came upon the gods, Aphrodite and her son Eros leapt into the Euphrates and became fish, tying themselves together with a cord so as not to lose each other. The two fish still swim apart, joined at the tail. Pisces is given the feet, the last part of the body as it is the last sign. Virgo, opposite, teaches that compassion needs a form: a boundary, a skill, a daily task done properly. Pisces teaches Virgo to forgive what cannot be mended.',
        ],
      },
    ],
    see: [
      'astrology/planets/jupiter',
      'astrology/planets/neptune',
      'astrology/planets/venus',
      'astrology/elements/water',
      'astrology/elements/mutable',
      'astrology/signs/virgo',
      'astrology/dignities/exaltation',
      'tarot/majors/major-18',
    ],
  },
];
