// The guide's astrology chapters on the houses, the aspects, and the elements and modes.
import type { Article, Block } from './types';

export const HOUSES_INTRO: Block[] = [
  {
    p: [
      'The signs divide the sky by the Sun’s yearly path. The houses divide it by your own horizon. Stand anywhere on Earth at any moment and the sky falls into four quarters: the horizon separates what can be seen from what cannot, and the meridian, the line running overhead from north to south, separates what is still climbing from what has begun to sink. Split each quarter in three and you have the twelve houses. Because the Earth turns, the whole zodiac passes through all twelve once a day, and a new degree rises roughly every four minutes. This is why a birth time matters: two people born on the same day share their planets’ signs, but the houses those planets fall in depend on the hour and the place.',
      'Signs describe how a planet behaves. Houses describe where in life it does so: money, home, partners, work. The houses are numbered anticlockwise from the eastern horizon, so the first lies just below the place of rising and the twelfth just above it.',
    ],
  },
  {
    h: 'The angles and the three kinds of house',
    p: [
      'Four points anchor the scheme. The Ascendant is the degree rising in the east and the Descendant the degree setting opposite it. The Midheaven (MC) is where the ecliptic crosses the meridian above the horizon, the highest point a planet reaches, and the Imum Coeli (IC) lies opposite, under the Earth. The houses that follow these angles, the first, fourth, seventh and tenth, are called angular, and planets in them are traditionally the strongest and most visible in the life. The succedent houses (second, fifth, eighth, eleventh) follow the angles and are read as steady and supporting. The cadent houses (third, sixth, ninth, twelfth) “fall away” from the angles, and planets there work less directly, through thought, service or retreat. The half of the chart above the horizon leans towards public and outward life, the half below towards the private; the eastern half is linked with self-direction and the western with other people.',
    ],
  },
  {
    h: 'House systems',
    p: [
      'Astrologers agree on the angles but not on how to draw the houses between them, and this app offers six methods. Whole Sign, the oldest, makes the entire rising sign the first house, the next sign the second, and so on: the Midheaven then floats, and may fall in the ninth or eleventh. Equal gives every house 30 degrees counted from the Ascendant’s own degree. Porphyry divides the stretch of zodiac between each pair of angles into three equal parts. Regiomontanus cuts the celestial equator into twelve equal arcs and projects them onto the zodiac. Placidus, the modern default, divides time rather than space: it marks the thirds of the time each degree takes to travel from horizon to meridian. Koch is also time-based, built on the Midheaven’s own journey from the horizon.',
      'Near the equator the systems differ little. Far from it they differ a great deal, with some houses swelling and others shrinking. Beyond the polar circles some degrees never rise or set, so Placidus and Koch cannot be calculated at all, and the app shows Whole Sign houses there and says so. If a planet changes house between systems, read it as belonging a little to both.',
    ],
  },
  {
    h: 'The house ruler',
    p: [
      'Every house begins in a sign, and the planet that rules that sign rules the house. With Capricorn on the cusp of the seventh, Saturn rules your seventh, wherever Saturn happens to be. An empty house is therefore never blank: its affairs are carried by its ruler, and that planet’s sign, house and aspects tell you how they go. Following rulers from house to house is how a chart’s separate statements become one story.',
    ],
  },
];

export const HOUSES: Article[] = [
  {
    id: 'house-1',
    title: 'The First House',
    kicker: 'The rising degree and the house that follows it: body, manner and the way a life begins.',
    keywords: 'Self · body · appearance · temperament · beginnings',
    facts: [
      ['Traditional name', 'The Helm / Horoskopos'],
      ['Type', 'Angular'],
      ['Natural sign', 'Aries (a modern analogy)'],
      ['Joy', 'Mercury'],
      ['Opposite house', 'The Seventh'],
    ],
    body: [
      {
        h: 'What it covers',
        p: [
          'The first house begins at the Ascendant, the degree of the zodiac rising over the eastern horizon at the moment of birth. It is the only house that describes you directly, where the others describe something you have or meet: the body and its vitality, your appearance and temperament, the manner in which you walk into a room. Greek astrologers called it the Helm, the place from which the ship of the life is steered, and the Horoskopos, the hour-marker, because the rising sign changes roughly every two hours and ties the chart to one moment and one place.',
        ],
      },
      {
        h: 'Planets here',
        p: [
          'A planet in the first house is worn on the outside. People meet it before they meet the rest of you: Mars here is read as directness and a quick temper, Venus as ease and charm, Saturn as reserve and an early seriousness. The closer a planet stands to the Ascendant itself, the louder it speaks. Mercury has its joy here, traditionally because the Ascendant is where the sky above meets the sky below, and Mercury is the go-between who belongs to both day and night.',
        ],
      },
      {
        h: 'Its ruler and its axis',
        p: [
          'The planet ruling the rising sign is the chart ruler, and its sign, house and aspects show where the life is steered. With Libra rising the ruler is Venus, so the condition of Venus colours everything else. Opposite stands the seventh house of partners, and the two are read as one axis, self and other. The modern comparison with Aries catches the theme of beginnings and self-assertion, but the house’s meaning is older than that analogy. It comes from the rising itself: whatever stands here is emerging into the light.',
        ],
      },
    ],
    see: ['astrology/reading/angles', 'astrology/reading/chart-ruler', 'astrology/reading/big-three', 'astrology/planets/mercury', 'astrology/houses/house-7'],
  },
  {
    id: 'house-2',
    title: 'The Second House',
    kicker: 'What you have to live on: money, possessions and the resources that keep a life going.',
    keywords: 'Money · possessions · livelihood · resources · worth',
    facts: [
      ['Traditional name', 'The Gate of Hades / Livelihood'],
      ['Type', 'Succedent'],
      ['Natural sign', 'Taurus (a modern analogy)'],
      ['Joy', 'None'],
      ['Opposite house', 'The Eighth'],
    ],
    body: [
      {
        h: 'What it covers',
        p: [
          'The second house rises after the first, and traditionally holds whatever sustains the life the first has begun: income, movable goods, savings, the means of making a living. William Lilly called it the house of estate or substance. Modern astrologers extend it inward to self-worth and values, on the reasoning that what you are willing to pay for shows what you prize. The Greek name, the Gate of Hades, is less grim than it sounds: this is the stretch of sky just below the eastern horizon, the threshold of the half of the chart that lies under the Earth.',
        ],
      },
      {
        h: 'Planets here',
        p: [
          'Planets in the second describe how resources come and go and what attitude you bring to them. Jupiter here is traditionally read as plenty, sometimes spent as freely as it arrives. Saturn suggests slow accumulation and a real fear of want, Mars money earned by effort and spent on impulse, the Moon an income that rises and falls. None of this is a forecast of wealth. It describes a relationship with having, and the kind of work or exchange through which money tends to arrive.',
        ],
      },
      {
        h: 'Its ruler and its axis',
        p: [
          'The ruler of the second shows where the livelihood comes from: in the tenth it points to a career, in the third to writing or trade, in the seventh to a partner or to clients. The house itself makes no major aspect to the Ascendant, which is one reason tradition treats it as quiet. It supports the life without steering it. Its opposite is the eighth, other people’s money, and together they form the axis of mine and yours. The Taurus analogy suits the theme of holding and keeping, though the older meaning rests simply on position: the house that comes next after the body, and feeds it.',
        ],
      },
    ],
    see: ['astrology/houses/house-8', 'astrology/planets/venus', 'astrology/planets/jupiter', 'astrology/signs/taurus', 'tarot/structure/pentacles'],
  },
  {
    id: 'house-3',
    title: 'The Third House',
    kicker: 'The near world: siblings, neighbours, short journeys and the daily traffic of words.',
    keywords: 'Siblings · neighbours · messages · short journeys · learning',
    facts: [
      ['Traditional name', 'The Goddess'],
      ['Type', 'Cadent'],
      ['Natural sign', 'Gemini (a modern analogy)'],
      ['Joy', 'The Moon'],
      ['Opposite house', 'The Ninth'],
    ],
    body: [
      {
        h: 'What it covers',
        p: [
          'The third house holds everything within easy reach. Traditionally that means brothers and sisters, cousins and neighbours, short journeys, letters, messages and rumours. Modern astrologers add early schooling, the local streets, and the everyday use of the mind: talking, reading, running errands. Its Greek name, the Goddess, pairs it with the ninth house opposite, called the God. The ninth was given to the Sun and to public religion and learning; the third belonged to the Moon and to the familiar, local and customary forms of the same things.',
        ],
      },
      {
        h: 'Planets here',
        p: [
          'The Moon has its joy in the third. It is the fastest traveller in the sky and never stays anywhere long, which suits a house of comings and goings. Planets here describe how you speak and learn, and often the siblings themselves: Mercury is read as a quick, busy mind that needs variety, Saturn as a careful speaker or an elder’s role among brothers and sisters, Mars as sharp words and a taste for debate. A crowded third often belongs to someone who writes, teaches, sells or drives for a living.',
        ],
      },
      {
        h: 'Its ruler and its axis',
        p: [
          'The ruler of the third shows where your attention and your conversation keep returning. In the tenth, communication becomes the profession; in the fourth, the talk is of family and home. Though cadent, the third stands in sextile to the Ascendant, so tradition treats it as a mildly helpful place. Across the chart the ninth carries long journeys and large ideas, and the two make the axis of knowledge, the nearby and the far. Gemini is the usual modern comparison, apt for the chatter and the pairing of siblings, but the Moon, not Mercury, is the house’s older patron.',
        ],
      },
    ],
    see: ['astrology/houses/house-9', 'astrology/planets/moon', 'astrology/planets/mercury', 'astrology/signs/gemini', 'astrology/cycles/void'],
  },
  {
    id: 'house-4',
    title: 'The Fourth House',
    kicker: 'The lowest point of the chart: home, parents, ancestry and the ground you stand on.',
    keywords: 'Home · family · roots · land · endings',
    facts: [
      ['Traditional name', 'The Subterranean Place / Imum Coeli'],
      ['Type', 'Angular'],
      ['Natural sign', 'Cancer (a modern analogy)'],
      ['Joy', 'None'],
      ['Opposite house', 'The Tenth'],
    ],
    body: [
      {
        h: 'What it covers',
        p: [
          'The fourth house lies at the bottom of the chart, where the Sun stands at midnight. In quadrant systems it begins at the Imum Coeli, the “bottom of the sky”. It is the house of foundations: the home and the household, parents and ancestors, land and buildings, the place you come from and the place you retire to. Tradition gave it the father, as the source of lineage and inheritance of land; many modern astrologers give it the mother or simply the parents together. It also signifies the end of any matter, as the place where things come to rest.',
        ],
      },
      {
        h: 'Planets here',
        p: [
          'Being angular, the fourth gives planets strength, but hidden strength: they work in private, beneath what the world sees. A planet here describes the atmosphere of the childhood home and what you need in order to feel settled. The Moon is read as a deep attachment to family and place, Saturn as a strict or burdened household and a wish to build something solid of your own, Uranus as many moves or an unconventional upbringing. Such planets often become more evident in the second half of life.',
        ],
      },
      {
        h: 'Its ruler and its axis',
        p: [
          'The ruler of the fourth shows where you look for belonging. In the ninth it may point to a home found abroad, in the seventh to a home made through partnership. Opposite stands the tenth, the most public point of the chart, and the pair make the axis of private and public life, roots and reputation. Each depends on the other: what is built in view stands on what is kept out of view. The comparison with Cancer fits the themes of shelter and memory, but the house’s older sense comes from its place under the Earth, out of sight and holding everything up.',
        ],
      },
    ],
    see: ['astrology/reading/angles', 'astrology/houses/house-10', 'astrology/planets/moon', 'astrology/signs/cancer', 'astrology/planets/saturn'],
  },
  {
    id: 'house-5',
    title: 'The Fifth House',
    kicker: 'The house of Good Fortune: children, pleasure, play and whatever you make for the love of it.',
    keywords: 'Children · pleasure · play · creativity · romance',
    facts: [
      ['Traditional name', 'Good Fortune'],
      ['Type', 'Succedent'],
      ['Natural sign', 'Leo (a modern analogy)'],
      ['Joy', 'Venus'],
      ['Opposite house', 'The Eleventh'],
    ],
    body: [
      {
        h: 'What it covers',
        p: [
          'The fifth is the house of what you do because you enjoy it. Its oldest subject is children, and around them gather the other pleasures of life: feasts, games, music, courtship, entertainment. Lilly lists banquets, plays and taverns alongside offspring. Modern astrologers stress creative work and romance, and the reasoning is the same: a poem, a love affair and a child are all things that come out of you and then lead a life of their own. Speculation and gambling belong here too, as play for stakes.',
        ],
      },
      {
        h: 'Planets here',
        p: [
          'Venus has its joy in the fifth, the house the Greeks named Good Fortune, and any planet here takes on some of that ease. The Sun is read as a need to perform and to be seen enjoying oneself, Jupiter as generosity, a large appetite for fun, and often a warm bond with the young. Saturn does not forbid pleasure but makes it serious: play becomes craft, and children or creative work arrive with weight and responsibility attached. Mars brings competition and sport.',
        ],
      },
      {
        h: 'Its ruler and its axis',
        p: [
          'The ruler of the fifth shows where your delight is found and what your creative effort serves. In the sixth, pleasure is taken in work done well; in the twelfth, it is private, enjoyed alone or kept secret. The fifth stands in trine to the Ascendant, the most supportive of angles, which is why tradition counts it among the fortunate houses. Opposite lies the eleventh, the Good Spirit, and the two form an axis of what you give and what comes back: your own creations on one side, friends and audiences on the other. The Leo analogy, with its love of the stage, is modern. Venus is the house’s older patron.',
        ],
      },
    ],
    see: ['astrology/houses/house-11', 'astrology/planets/venus', 'astrology/planets/sun', 'astrology/signs/leo', 'astrology/dignities/sect'],
  },
  {
    id: 'house-6',
    title: 'The Sixth House',
    kicker: 'Labour and its cost: daily work, service, the body’s upkeep and the troubles that must be managed.',
    keywords: 'Work · service · routine · health · small animals',
    facts: [
      ['Traditional name', 'Bad Fortune'],
      ['Type', 'Cadent'],
      ['Natural sign', 'Virgo (a modern analogy)'],
      ['Joy', 'Mars'],
      ['Opposite house', 'The Twelfth'],
    ],
    body: [
      {
        h: 'What it covers',
        p: [
          'Traditionally the sixth was a hard house: illness, toil, servants and small animals, the place of everything that has to be endured or carried. Modern astrology has softened it into daily work, routine, service and the habits that keep a body going, and has kept the animals, now read as pets. Both readings share a centre. The sixth is the house of necessity, where things are done because they need doing, and where the body’s limits make themselves felt. Employees, tenants and anyone who works for you are placed here; your own job, as opposed to your calling, is often read here as well.',
        ],
      },
      {
        h: 'Planets here',
        p: [
          'Mars has its joy in the sixth. A house of strain and effort is one where a fighter is at least useful, and Mars is the planet of fevers, tools and hard labour. Planets here show how you work and what wears you down. Saturn is read as diligence that shades into overwork, Venus as pleasure in craft and good relations with colleagues, the Moon as a body that answers quickly to mood and routine. A chart describes tendencies and symbols, not diagnoses, and questions of health belong with a doctor.',
        ],
      },
      {
        h: 'Its ruler and its axis',
        p: [
          'The ruler of the sixth shows what your daily effort is spent on. In the tenth, work and vocation are one; in the third, it means paperwork, travel and messages. The house makes no major aspect to the Ascendant, a condition the old astrologers called aversion: it cannot “see” the rising sign, and that blind spot is why they judged it difficult. The twelfth opposite shares the condition, and the two make an axis of service and withdrawal. Virgo’s care and exactness make a fair modern comparison, but the older character of the house comes from Mars and from its place falling away below the western horizon.',
        ],
      },
    ],
    see: ['astrology/houses/house-12', 'astrology/planets/mars', 'astrology/signs/virgo', 'astrology/planets/saturn', 'astrology/dignities/sect'],
  },
  {
    id: 'house-7',
    title: 'The Seventh House',
    kicker: 'The setting place, opposite the self: partners, contracts and everyone you meet face to face.',
    keywords: 'Partnership · marriage · contracts · rivals · the other',
    facts: [
      ['Traditional name', 'The Setting Place / Descendant'],
      ['Type', 'Angular'],
      ['Natural sign', 'Libra (a modern analogy)'],
      ['Joy', 'None'],
      ['Opposite house', 'The First'],
    ],
    body: [
      {
        h: 'What it covers',
        p: [
          'The seventh begins at the Descendant, where planets set in the west, directly opposite the Ascendant. If the first house is you, the seventh is whoever stands across from you as an equal: a spouse or long-term partner, a business associate, the other party to a contract. Tradition puts “open enemies” here as well, meaning rivals and opponents at law, because an opponent is also someone you face directly. In a horary or event chart the seventh stands for the other person in any dealing: the buyer if you are selling, the client if you are consulting.',
        ],
      },
      {
        h: 'Planets here',
        p: [
          'Planets in the seventh are angular and strong, but they tend to be met in other people before they are recognised as your own. Someone with Mars here may keep finding forceful or combative partners until they claim some of that force for themselves. Saturn is read as a serious, late or older partner and a sense of duty in commitment; Venus as an easy gift for getting along; Uranus as a need for space within any bond. The planet describes the pattern of relationship, not a particular person.',
        ],
      },
      {
        h: 'Its ruler and its axis',
        p: [
          'The ruler of the seventh shows where partners come from and what partnership is asked to serve. In the eleventh, a friend becomes a partner; in the tenth, relationships are bound up with career and standing. Because the seventh opposes the first, the ruler of one is often at odds with the ruler of the other, and working out the difference between what you want and what a partner wants is part of the house’s meaning. Libra, the sign of the scales, is the modern analogy. The older idea is plainer: this is where the sky sets, and what leaves your own keeping passes into another’s.',
        ],
      },
    ],
    see: ['astrology/reading/angles', 'astrology/houses/house-1', 'astrology/aspects/opposition', 'astrology/planets/venus', 'astrology/signs/libra'],
  },
  {
    id: 'house-8',
    title: 'The Eighth House',
    kicker: 'What is shared, owed and lost: other people’s money, inheritance, fear and endings.',
    keywords: 'Shared resources · debt · inheritance · endings · intimacy',
    facts: [
      ['Traditional name', 'The Idle Place'],
      ['Type', 'Succedent'],
      ['Natural sign', 'Scorpio (a modern analogy)'],
      ['Joy', 'None'],
      ['Opposite house', 'The Second'],
    ],
    body: [
      {
        h: 'What it covers',
        p: [
          'Tradition calls the eighth the house of death, and of what death leaves behind: legacies, wills, and the goods of the dead. It is also the second house counted from the seventh, and so the partner’s money, and by extension everything held in common or owed: debts, taxes, loans, dowries, joint accounts. Modern astrologers add intimacy, crisis and psychological change, reading the house as any place where you are bound up with another person so closely that you cannot act alone. A chart does not time a death, and the eighth should never be read that way. It describes how you meet loss, dependence and the things you cannot control.',
        ],
      },
      {
        h: 'Planets here',
        p: [
          'The Greeks named the eighth the Idle Place, because planets here are sinking towards the Descendant, and it makes no major aspect to the Ascendant. Planets in it were thought to work with difficulty or out of view. In practice they describe your dealings with shared money and with fear. Jupiter is read as benefit through others’ resources, Saturn as caution about debt and a long reckoning with loss, Venus as closeness that involves money or secrets, the Moon as feelings kept well below the surface.',
        ],
      },
      {
        h: 'Its ruler and its axis',
        p: [
          'The ruler of the eighth shows where questions of trust and obligation arise. In the fourth, they concern family property; in the tenth, a career that handles other people’s funds or other people’s crises. Opposite lies the second, what is yours alone, and the axis between them is the whole matter of give and take in material life. The modern link with Scorpio, and through it with Pluto, has made the eighth the house of transformation in many books. The older meaning is narrower and more practical, and comes from the house’s position: it turns away from the Ascendant, and it follows the seventh as the second follows the first.',
        ],
      },
    ],
    see: ['astrology/houses/house-2', 'astrology/planets/pluto', 'astrology/planets/saturn', 'astrology/signs/scorpio', 'tarot/majors/major-13'],
  },
  {
    id: 'house-9',
    title: 'The Ninth House',
    kicker: 'The far horizon: long journeys, religion, philosophy and the search for what is true.',
    keywords: 'Travel · belief · philosophy · higher learning · law',
    facts: [
      ['Traditional name', 'The God'],
      ['Type', 'Cadent'],
      ['Natural sign', 'Sagittarius (a modern analogy)'],
      ['Joy', 'The Sun'],
      ['Opposite house', 'The Third'],
    ],
    body: [
      {
        h: 'What it covers',
        p: [
          'The ninth house holds whatever takes you a long way from where you started, in miles or in mind. Traditionally it signifies long voyages, foreign countries, religion and its clergy, philosophy, learning, dreams and divination, astrology itself among them. Modern practice adds universities, publishing, the law as a body of principle, and teachers and mentors. The Greeks called it the God, and the common thread is the attempt to see things whole: a pilgrim, a scholar and a judge are each looking for the larger order behind particular cases.',
        ],
      },
      {
        h: 'Planets here',
        p: [
          'The Sun has its joy in the ninth. This is the stretch of sky the Sun crosses in the early afternoon, high and just past its peak, and the old astrologers gave the planet of sight and clarity to the house of truth. Planets here show what you believe and how you go looking. Jupiter is read as faith and a love of study or travel, Saturn as doubt worked through slowly into firm conviction, Mercury as a mind for languages and ideas, Mars as a crusading streak.',
        ],
      },
      {
        h: 'Its ruler and its axis',
        p: [
          'The ruler of the ninth shows what your beliefs are grounded in and where learning leads. In the second, knowledge becomes the livelihood; in the fourth, belief is inherited from family, or pursued at home. The ninth is cadent, which usually weakens a house, but it stands in trine to the Ascendant and so is counted among the fortunate ones. Opposite is the third, the Moon’s house of the local and familiar, and together they form the axis of knowing: daily facts against large meanings. Sagittarius and its ruler Jupiter make a natural modern comparison. The house’s first patron, though, is the Sun.',
        ],
      },
    ],
    see: ['astrology/houses/house-3', 'astrology/planets/sun', 'astrology/planets/jupiter', 'astrology/signs/sagittarius', 'tarot/majors/major-05'],
  },
  {
    id: 'house-10',
    title: 'The Tenth House',
    kicker: 'The top of the chart: vocation, reputation and what you are seen to do.',
    keywords: 'Career · reputation · authority · achievement · public life',
    facts: [
      ['Traditional name', 'The Midheaven / Action'],
      ['Type', 'Angular'],
      ['Natural sign', 'Capricorn (a modern analogy)'],
      ['Joy', 'None'],
      ['Opposite house', 'The Fourth'],
    ],
    body: [
      {
        h: 'What it covers',
        p: [
          'The tenth house is the highest part of the sky, where the Sun stands at noon and where anything is most plainly visible. In quadrant systems it begins at the Midheaven. The Greeks called it the place of action, meaning what a person does: trade, profession, office and honours. It also signifies those set over you, such as rulers, employers and judges, and your own standing in the eyes of people who do not know you personally. Lilly gave it the mother, as the fourth has the father. Today it is read chiefly as career and reputation, the shape your life takes when seen from outside.',
        ],
      },
      {
        h: 'Planets here',
        p: [
          'A planet in the tenth is on display. It is traditionally among the strongest in the chart, and it colours what you become known for: Mars for drive, competition or work with tools and risk, Venus for the arts or a pleasing public manner, Saturn for slow, steady ascent and heavy responsibility, the Moon for work with the public and a reputation that changes over time. A planet close to the Midheaven is worth special attention, since it describes the calling more directly than the sign on the cusp.',
        ],
      },
      {
        h: 'Its ruler and its axis',
        p: [
          'The ruler of the tenth shows the field where ambition goes to work. In the third it points to writing, teaching or trade; in the sixth, to service and skilled labour; in the first, to a career built on your own person and name. Opposite lies the fourth, and this axis sets the public life against the private one. Neither thrives if the other is neglected. Capricorn and Saturn are the modern analogy and fit the theme of climbing, but the house’s authority is older and simpler. It comes from height: this is the point every planet reaches at its culmination.',
        ],
      },
    ],
    see: ['astrology/reading/angles', 'astrology/houses/house-4', 'astrology/planets/saturn', 'astrology/signs/capricorn', 'astrology/planets/sun'],
  },
  {
    id: 'house-11',
    title: 'The Eleventh House',
    kicker: 'The house of the Good Spirit: friends, allies, patrons and the things you hope for.',
    keywords: 'Friends · allies · groups · hopes · benefactors',
    facts: [
      ['Traditional name', 'The Good Spirit'],
      ['Type', 'Succedent'],
      ['Natural sign', 'Aquarius (a modern analogy)'],
      ['Joy', 'Jupiter'],
      ['Opposite house', 'The Fifth'],
    ],
    body: [
      {
        h: 'What it covers',
        p: [
          'The eleventh is traditionally the house of friends and of hopes. The two belong together because, in the old view, what you wish for mostly reaches you through other people: patrons, allies, supporters, those who think well of you and put opportunity in your way. It is also the second house from the tenth, and so the rewards of the career, the income and favour that follow from standing. Modern astrologers widen it to groups, societies, networks and shared causes, the company you choose as distinct from the family you are given.',
        ],
      },
      {
        h: 'Planets here',
        p: [
          'Jupiter has its joy here, in the house the Greeks named the Good Spirit. The eleventh is the part of the sky still climbing towards the Midheaven, and the planet of increase rejoices where things are on the rise. Any planet here describes your friends and what you look for in them. Venus is read as affectionate, sociable ties, Mercury as a wide circle held together by talk and shared interests, Saturn as few friends, older or long-standing, and loyal. Mars may bring comrades and rivals in the same group.',
        ],
      },
      {
        h: 'Its ruler and its axis',
        p: [
          'The ruler of the eleventh shows where your allies are found and what your hopes are fixed on. In the tenth, friends advance the career; in the ninth, they are met through study, travel or belief. The house stands in sextile to the Ascendant, a helpful angle, and tradition ranks it next to the angles themselves for good fortune. Opposite is the fifth, the house of personal pleasure and creation, and across that axis private joy meets the wider circle that receives it. The Aquarius analogy accounts for the modern stress on groups and ideals. The older meaning comes from Jupiter and from the rising sky.',
        ],
      },
    ],
    see: ['astrology/houses/house-5', 'astrology/planets/jupiter', 'astrology/signs/aquarius', 'astrology/dignities/sect', 'astrology/houses/house-10'],
  },
  {
    id: 'house-12',
    title: 'The Twelfth House',
    kicker: 'The part of the sky that has just risen and turns away: solitude, hidden things and what undoes us.',
    keywords: 'Solitude · retreat · the hidden · confinement · self-undoing',
    facts: [
      ['Traditional name', 'The Bad Spirit'],
      ['Type', 'Cadent'],
      ['Natural sign', 'Pisces (a modern analogy)'],
      ['Joy', 'Saturn'],
      ['Opposite house', 'The Sixth'],
    ],
    body: [
      {
        h: 'What it covers',
        p: [
          'Tradition gave the twelfth the hardest list of any house: hidden enemies, sorrow, confinement, exile, and what Lilly called self-undoing, the harm people do to themselves. Large animals are placed here too, as the sixth has small ones. Modern astrology reads the same ground more gently, as solitude, retreat, the unconscious, and the institutions that stand apart from ordinary life, such as hospitals, monasteries and prisons. What joins the old reading to the new is concealment. The twelfth holds what goes on out of view, including the parts of yourself you do not readily see.',
        ],
      },
      {
        h: 'Planets here',
        p: [
          'Saturn has its joy in the twelfth. The planet of solitude, endurance and limits is at home in a house of withdrawal, and can do there what other planets find hard. Planets in the twelfth tend to act privately or indirectly. The Sun is read as a need for time alone and work done behind the scenes, Venus as hidden attachments or a gift for compassion, Mars as anger held in until it finds an outlet. Many people with strong twelfth houses do well in research, care work or contemplative practice, where being unseen is no handicap.',
        ],
      },
      {
        h: 'Its ruler and its axis',
        p: [
          'The ruler of the twelfth shows where the blind spot lies and where retreat is taken. In the third, it may be a matter of words unsaid; in the seventh, of partners who are absent or kept apart from the rest of life. The house has only just risen above the horizon, yet it makes no major aspect to the Ascendant, and that turning away is the source of its reputation. Opposite is the sixth, and the pair form an axis of what must be borne: daily labour on one side, inner burdens on the other. Pisces and Neptune are the modern analogy and have lent the house its mystical colour.',
        ],
      },
    ],
    see: ['astrology/houses/house-6', 'astrology/planets/saturn', 'astrology/planets/neptune', 'astrology/signs/pisces', 'tarot/majors/major-09'],
  },
];

export const ASPECTS_INTRO: Block[] = [
  {
    p: [
      'An aspect is an angle between two planets, measured along the ecliptic, the Sun’s path through the zodiac. If Venus stands at 10 degrees of Leo and Mars at 10 degrees of Scorpio, they are 90 degrees apart and in square. The word comes from the Latin for looking: planets in aspect were said to see one another, and what they see, they respond to. The planets say what is acting, the signs how and the houses where; the aspects say how the planets get along. A chart read without them is a list of separate statements.',
    ],
  },
  {
    h: 'Why these angles',
    p: [
      'The classical aspects come from dividing the circle by small whole numbers. Divide by one and you have the conjunction, 0 degrees; by two, the opposition, 180; by three, the trine, 120; by four, the square, 90; by six, the sextile, 60. The same angles fall out of the zodiac’s own structure. Signs in trine share an element, so the planets in them work in the same manner. Signs in square share a mode but clash in element and polarity, which is why squares chafe. Signs in opposition share both mode and polarity and face each other as a pair. Signs in sextile share polarity: fire with air, earth with water. Signs 30 or 150 degrees apart have nothing in common, and the ancients said such signs could not see each other at all.',
    ],
  },
  {
    h: 'Major and minor, hard and soft',
    p: [
      'These five are the major aspects, often called Ptolemaic after Claudius Ptolemy, who described them in the second century. Strictly he counted four, since planets in conjunction are together and have no need to look across. Later astrologers, Johannes Kepler above all, added the minor aspects from further divisions of the circle, by five, eight and twelve. They are read with tighter orbs and given less weight.',
      'Aspects are also sorted by feel. The square and opposition are hard: they produce tension, and tension produces action. The trine and sextile are soft: they produce ease, and ease can go unused. The conjunction is neither, and takes its character from the planets involved. Hard does not mean bad. Charts of people who achieve a great deal are rarely short of squares.',
    ],
  },
];

export const ASPECTS: Article[] = [
  {
    id: 'conjunction',
    title: 'The conjunction',
    kicker: 'Two planets in the same place, acting as a single force.',
    keywords: 'Fusion · emphasis · a new cycle',
    facts: [
      ['Angle', '0 degrees'],
      ['Divides the circle by', '1'],
      ['Nature', 'Neutral: it takes the nature of the planets involved'],
      ['Typical orb', '6 to 10 degrees'],
      ['Signs apart', '0 (the same sign)'],
      ['Glyph name', 'A circle with a line rising from it'],
    ],
    body: [
      {
        h: 'What it is',
        p: [
          'Two planets are conjunct when they occupy the same part of the zodiac, within a few degrees. It is the strongest of the aspects and the simplest to see: on the chart wheel the two glyphs sit side by side, and in the sky the two lights stand close together. Astronomically it is also the start of a cycle. Each New Moon is a conjunction of the Sun and Moon, and every pair of planets has a rhythm of its own that begins when they meet, from the monthly lunar cycle to the twenty-year cycle of Jupiter and Saturn.',
        ],
      },
      {
        h: 'In a birth chart',
        p: [
          'Planets in conjunction cannot act separately. Whatever one does, the other is involved. Whether that is welcome depends entirely on which planets they are. Venus with Jupiter is traditionally a happy pairing, generous and sociable. Mars with Saturn is drive and restraint in the same harness, which can mean disciplined force or a constant feeling of driving with the brake on. Because the two stand so close, the person usually cannot tell them apart from the inside: the blend simply feels like “how I am”. Conjunctions with the Sun have a tradition of their own. A planet within about 8 and a half degrees of the Sun was called combust, hidden in its glare, and one at the very heart of the Sun, within a fraction of a degree, was called cazimi and thought greatly strengthened.',
        ],
      },
      {
        h: 'By transit',
        p: [
          'When a moving planet crosses a natal planet or angle, it meets that part of you directly. This is the most noticeable kind of transit, and it marks a beginning: the moving planet starts a new circuit in relation to that point. Jupiter returning to its own place every twelve years, and Saturn every twenty-nine or so, are conjunctions of this kind.',
        ],
      },
      {
        h: 'Working with it',
        p: [
          'Name the two planets separately first, then ask what they make together. Note which is the stronger by sign and which moves faster, since the slower planet tends to set the tone. A conjunction is a concentration of resources. The work is to learn to use one planet at a time when the occasion calls for it.',
        ],
      },
    ],
    see: ['astrology/aspects/patterns', 'astrology/aspects/orbs', 'astrology/cycles/moon-phases', 'astrology/cycles/returns', 'astrology/reading/aspects-in-chart'],
  },
  {
    id: 'sextile',
    title: 'The sextile',
    kicker: 'Sixty degrees apart: a friendly opening that works when you take it up.',
    keywords: 'Opportunity · ease · cooperation',
    facts: [
      ['Angle', '60 degrees'],
      ['Divides the circle by', '6'],
      ['Nature', 'Soft: mildly helpful'],
      ['Typical orb', '3 to 6 degrees'],
      ['Signs apart', '2'],
      ['Glyph name', 'A six-rayed star'],
    ],
    body: [
      {
        h: 'What it is',
        p: [
          'A sextile joins planets two signs apart, a sixth of the circle. The signs involved share a polarity and belong to elements that feed one another: fire is sextile air, and earth is sextile water. Air fans fire and water nourishes earth, so planets in sextile differ in manner but agree in outlook. The old astrologers likened the sextile to Venus, as they likened the trine to Jupiter: it is the lesser of the two fortunate aspects, pleasant and useful without being powerful.',
        ],
      },
      {
        h: 'In a birth chart',
        p: [
          'A sextile shows two parts of you that cooperate readily once you bring them together. Mercury sextile Mars is read as a mind that can argue a point and act on a decision. The Moon sextile Saturn suggests feelings that accept structure, a steadiness under pressure. The difference from a trine is that a sextile does little unprompted. A trine flows whether you attend to it or not, while a sextile is closer to a skill: present, dependable, and improved by practice. For that reason many astrologers think sextiles are more productive in the long run. They reward effort, and they rarely make anyone lazy. A chart rich in sextiles often belongs to someone who is good at finding the workable arrangement and the helpful contact.',
        ],
      },
      {
        h: 'By transit',
        p: [
          'A transiting planet in sextile to a natal one opens a door without pushing you through it. These periods tend to pass unnoticed unless you are looking, because nothing goes wrong and nothing is forced. They suit practical steps: a conversation you have been meaning to have, an application, a first draft. Sextiles from the slow planets, Saturn outward, last weeks or months and give a long, quiet stretch in which steady work goes well.',
        ],
      },
      {
        h: 'Working with it',
        p: [
          'Treat a sextile as an invitation. Ask what the two planets could do together and then set them a task, since the aspect answers to initiative. In a reading, look to sextiles for the way out of a hard aspect: a planet caught in a square often has a sextile to something else, and that third planet is where help comes from.',
        ],
      },
    ],
    see: ['astrology/aspects/trine', 'astrology/elements/polarity', 'astrology/planets/venus', 'astrology/cycles/transits', 'astrology/aspects/patterns'],
  },
  {
    id: 'square',
    title: 'The square',
    kicker: 'Ninety degrees apart: two planets at cross purposes, and the pressure that gets things done.',
    keywords: 'Tension · friction · the push to act',
    facts: [
      ['Angle', '90 degrees'],
      ['Divides the circle by', '4'],
      ['Nature', 'Hard: tense and dynamic'],
      ['Typical orb', '5 to 8 degrees'],
      ['Signs apart', '3'],
      ['Glyph name', 'A square'],
    ],
    body: [
      {
        h: 'What it is',
        p: [
          'A square joins planets three signs apart, a quarter of the circle. The signs share a mode, so both are cardinal, both fixed or both mutable, but they differ in element and in polarity. Aries and Cancer both want to start something, one by charging ahead and the other by protecting what it loves, and neither will give way. Tradition likened the square to Mars. The quarters of any cycle are squares: the First and Last Quarter Moons are the Sun and Moon at 90 degrees, the points where a cycle turns a corner.',
        ],
      },
      {
        h: 'In a birth chart',
        p: [
          'A square shows two needs that get in each other’s way. Venus square Saturn is read as a wish for closeness meeting a fear of rejection, or love meeting duty. The Moon square Mars puts feeling and anger on a short fuse. The friction is felt early in life and tends to produce events, because the discomfort demands that something be done. That is the square’s value. People build character and skill around their squares in a way they seldom do around their trines, and the aspect is common in the charts of those who accomplish a lot. It is still uncomfortable, and at its worst it repeats: the same collision, in different settings, until both planets are given their due.',
        ],
      },
      {
        h: 'By transit',
        p: [
          'A transiting square brings a matter to a head. Something that has been building meets an obstacle or a demand, and a decision or an effort is required. Saturn squares its own natal place at around ages seven, twenty-two and thirty-seven, and these are familiar points of testing and adjustment. Under a square, action usually serves better than waiting, though the aspect also breeds impatience.',
        ],
      },
      {
        h: 'Working with it',
        p: [
          'A square cannot be resolved by choosing one planet and ignoring the other. The suppressed one returns as an obstacle or is met in someone else. Give each a legitimate outlet and let them take turns. Look at the mode involved: cardinal squares push for action, fixed squares dig in and resist, mutable squares scatter and worry. Over time a square becomes a competence, earned by repetition.',
        ],
      },
    ],
    see: ['astrology/aspects/opposition', 'astrology/elements/cardinal', 'astrology/planets/mars', 'astrology/aspects/patterns', 'astrology/cycles/transits'],
  },
  {
    id: 'trine',
    title: 'The trine',
    kicker: 'A hundred and twenty degrees apart: planets in the same element, in easy agreement.',
    keywords: 'Harmony · flow · natural gifts',
    facts: [
      ['Angle', '120 degrees'],
      ['Divides the circle by', '3'],
      ['Nature', 'Soft: harmonious and flowing'],
      ['Typical orb', '5 to 8 degrees'],
      ['Signs apart', '4'],
      ['Glyph name', 'A triangle'],
    ],
    body: [
      {
        h: 'What it is',
        p: [
          'A trine joins planets four signs apart, a third of the circle. Signs in trine belong to the same element: Aries, Leo and Sagittarius are all fire, and a planet in one understands a planet in another without translation. This shared nature is the whole basis of the aspect. Tradition likened the trine to Jupiter, the Greater Benefic, and held it the most fortunate of the aspects, an open road between two planets.',
        ],
      },
      {
        h: 'In a birth chart',
        p: [
          'A trine shows something that comes naturally. The Sun trine the Moon is read as a basic accord between what you want and what you need, an ease in your own skin. Mercury trine Jupiter gives fluent speech and a knack for the large picture; Venus trine Mars, an uncomplicated warmth. The gift is real, and it is usually visible in childhood. Its drawback is that it asks nothing. People often undervalue their trines because they have never had to work for them, and assume everyone can do the same. A chart with many trines and few hard aspects can describe a pleasant life lived somewhat below its capacities. Trines also carry the nature of their planets: a trine between two difficult planets makes a difficult thing flow easily, which is not always a blessing.',
        ],
      },
      {
        h: 'By transit',
        p: [
          'Transiting trines are times when things go smoothly: help arrives, efforts meet little resistance, and matters that were stuck begin to move. Because nothing presses, the period can slide past unused. Jupiter trines its own natal place about four and eight years into each twelve-year circuit, and Saturn at roughly ages nine or ten, nineteen and thirty-nine, stretches where what has been built tends to hold and to bear fruit.',
        ],
      },
      {
        h: 'Working with it',
        p: [
          'Find your trines and use them on purpose. They are the resources that carry you through the squares and oppositions elsewhere in the chart, so look for a planet that both trines one end of a hard aspect and can lend a hand. Note the element: fire trines give confidence, earth trines practical competence, air trines social and mental ease, water trines emotional understanding.',
        ],
      },
    ],
    see: ['astrology/aspects/sextile', 'astrology/aspects/patterns', 'astrology/planets/jupiter', 'astrology/dignities/triplicity', 'astrology/elements/fire'],
  },
  {
    id: 'opposition',
    title: 'The opposition',
    kicker: 'A hundred and eighty degrees apart: two planets face to face across the chart.',
    keywords: 'Polarity · awareness · balance',
    facts: [
      ['Angle', '180 degrees'],
      ['Divides the circle by', '2'],
      ['Nature', 'Hard: polarising'],
      ['Typical orb', '6 to 10 degrees'],
      ['Signs apart', '6'],
      ['Glyph name', 'Two circles joined by a line'],
    ],
    body: [
      {
        h: 'What it is',
        p: [
          'Planets in opposition stand in opposite signs, as far apart as they can be. Opposite signs have much in common. They share a mode and a polarity, and their elements are the complementary pairs, fire with air and earth with water. Aries and Libra are both cardinal and outgoing, and each handles the same question, self and other, from its own end. So an opposition is a confrontation between two things that belong together. The Full Moon is the model: the Moon opposite the Sun, fully lit because it faces its source. Tradition likened the aspect to Saturn, the planet of separation.',
        ],
      },
      {
        h: 'In a birth chart',
        p: [
          'An opposition is felt as a tug between two needs that both seem reasonable. The Sun opposite the Moon, the chart of someone born near a Full Moon, sets purpose against comfort. Venus opposite Uranus sets closeness against freedom. Where a square grinds away inside you, an opposition is usually played out between you and somebody else. The typical move is to identify with one planet and meet the other in a partner, a rival or a parent, and then to argue with that person about a division that is really your own. The aspect gives perspective, and people with strong oppositions are often good at seeing both sides. They can also swing from one pole to the other and take a long time to decide.',
        ],
      },
      {
        h: 'By transit',
        p: [
          'A transiting opposition is the halfway point of a cycle that began at the conjunction, and like a Full Moon it brings things into the open. What was started then is now fully visible and can be judged. These transits often arrive through other people: a confrontation, an offer, a relationship that shows you where you stand. Saturn opposes its natal place at about ages fifteen and forty-four.',
        ],
      },
      {
        h: 'Working with it',
        p: [
          'The aim is balance, which means giving both planets room, by turns if necessary, and noticing when you have handed one of them to someone else. Read the pair of houses involved as a single axis. What other people reflect back under an opposition is usually worth hearing, including the parts that sting.',
        ],
      },
    ],
    see: ['astrology/aspects/square', 'astrology/elements/polarity', 'astrology/cycles/moon-phases', 'astrology/houses/house-7', 'astrology/aspects/patterns'],
  },
  {
    id: 'minor',
    title: 'The minor aspects',
    kicker: 'Five lesser angles, read with tight orbs and a light hand.',
    keywords: 'Semi-sextile · semi-square · quintile · sesquiquadrate · quincunx',
    facts: [
      ['Angles', '30, 45, 72, 135 and 150 degrees'],
      ['Typical orb', '1 to 3 degrees'],
      ['Origin', 'Mostly added in the seventeenth century, several by Kepler'],
      ['Weight', 'Supporting detail, strongest when nearly exact'],
    ],
    body: [
      {
        p: [
          'The minor aspects fill in the spaces between the five majors. Most were proposed in the seventeenth century, when Johannes Kepler argued that any harmonious division of the circle should count. Traditional astrologers leave them out; most modern ones use them sparingly. Keep the orbs narrow, two degrees or so, and let them confirm what the major aspects already say. The app draws them only if you switch them on.',
        ],
      },
      {
        h: 'Semi-sextile, 30 degrees',
        p: [
          'One sign apart, a twelfth of the circle. Neighbouring signs differ in element, mode and polarity, so the two planets have little to say to each other, and the ancients did not count this as an aspect at all. It is read as a slight, persistent rub that asks for small adjustments and brings slow growth.',
        ],
      },
      {
        h: 'Semi-square, 45 degrees',
        p: [
          'Half a square, an eighth of the circle. It behaves like a weaker, more irritable square: a nagging friction that shows as impatience or minor obstacles, and that prompts small but necessary action. It belongs to the same family as the square and the opposition, and is taken more seriously by astrologers who work with midpoints.',
        ],
      },
      {
        h: 'Quintile, 72 degrees',
        p: [
          'A fifth of the circle, and an angle that fits neither the grid of signs nor its halves. Five has long been associated with making and with the human form, and the quintile is read as a particular talent or style: something a person does in their own distinctive way. Its double, the biquintile of 144 degrees, is read alike. Both need very tight orbs.',
        ],
      },
      {
        h: 'Sesquiquadrate, 135 degrees',
        p: [
          'A square and a half, three eighths of the circle, also called the sesquisquare. Like the semi-square it is tense, but it is read as more restless and outward: pressure that builds and then breaks out as overreaction or a sudden push. The remedy is the same as for a square, a constructive outlet for both planets.',
        ],
      },
      {
        h: 'Quincunx, 150 degrees',
        p: [
          'Five signs apart, also called the inconjunct, and the weightiest of the minors. Like the semi-sextile it links signs with nothing in common, which the ancients called aversion: the planets cannot see each other. Modern astrologers read it as an awkward fit. Two parts of life refuse to line up, and you are kept adjusting first one and then the other. Two quincunxes to the same planet, from planets in sextile to each other, form a yod.',
        ],
      },
    ],
    see: ['astrology/aspects/orbs', 'astrology/aspects/patterns', 'astrology/aspects/square', 'astrology/aspects/sextile', 'astrology/reading/aspects-in-chart'],
  },
  {
    id: 'orbs',
    title: 'Orbs, applying and separating',
    kicker: 'How close counts as an aspect, and whether it is forming or fading.',
    keywords: 'Orb · applying · separating · partile · out of sign',
    facts: [
      ['Orb', 'The distance from exact, in degrees'],
      ['Partile', 'Exact, or within one degree'],
      ['Applying', 'Closing towards exact'],
      ['Separating', 'Moving away from exact'],
    ],
    body: [
      {
        h: 'What an orb is',
        p: [
          'Planets are almost never exactly 90 or 120 degrees apart, so astrologers allow a margin. The orb is that margin: the number of degrees by which an aspect may miss exactness and still count. Mars at 10 degrees of Aries and Saturn at 14 degrees of Cancer are in square with an orb of 4 degrees. There is no agreed table. Common modern practice allows about 8 degrees for a conjunction or opposition, 6 for a square or trine, 4 for a sextile and 1 to 3 for the minor aspects. The closer the aspect, the stronger its effect, and an aspect near the edge of its orb is a background note.',
        ],
      },
      {
        h: 'Why the luminaries get more',
        p: [
          'In the older tradition orbs belonged to the planets. Each had a sphere of light around it, widest for the Sun at about 15 degrees and for the Moon at about 12, and two planets were in aspect when they stood within half the sum of their two orbs. The modern habit of adding a degree or two to any aspect that involves the Sun or Moon is a survival of that idea: the brightest bodies reach furthest.',
        ],
      },
      {
        h: 'Applying and separating',
        p: [
          'An aspect is applying when the planets are moving towards exactness and separating once they have passed it. Usually the faster planet does the work, catching up with the slower one, though a retrograde planet can apply by moving backwards. Tradition gives the applying aspect more weight, because it describes something still to come to a head, where a separating aspect describes something already done. In horary and electional astrology the distinction is decisive. In a birth chart it is a matter of emphasis: applying aspects are felt as live and urgent, separating ones as familiar ground.',
        ],
      },
      {
        h: 'Partile and out-of-sign aspects',
        p: [
          'An exact aspect is called partile. Strictly this means the two planets hold the same numbered degree of their signs; loosely, that they are within a degree. Partile aspects are the most powerful in a chart and deserve reading first. At the other extreme are out-of-sign aspects. A planet at 28 degrees of Aries and one at 1 degree of Virgo are 123 degrees apart, a trine by orb, but Aries and Virgo do not share an element. Most astrologers count such aspects and read them as weaker or mixed.',
        ],
      },
      {
        h: 'In the app',
        p: [
          'You can set the orbs you prefer in Settings, and switch the minor aspects on or off. The app marks each aspect as applying or separating from the planets’ real motion at that moment, retrogrades included, so nothing is assumed from average speeds.',
        ],
      },
    ],
    see: ['astrology/aspects/conjunction', 'astrology/aspects/minor', 'astrology/cycles/retrograde', 'astrology/cycles/transits', 'astrology/reading/aspects-in-chart'],
  },
  {
    id: 'patterns',
    title: 'Aspect patterns',
    kicker: 'When three or more planets lock together into a figure that works as one unit.',
    keywords: 'Stellium · grand trine · T-square · grand cross · yod · kite · mystic rectangle',
    facts: [
      ['Made of', 'Three or more planets linked by aspect'],
      ['Read by', 'The element or mode involved, and the focal planet'],
      ['Orbs', 'Keep them moderate: every link should hold'],
    ],
    body: [
      {
        p: [
          'Sometimes several aspects join up into a closed figure. Such a pattern dominates a chart, because each planet in it sets off all the others. Read the figure as a whole before reading its parts, and check that every side is within orb.',
        ],
      },
      {
        h: 'Stellium',
        p: [
          'Three or more planets in one sign or house, though many astrologers ask for four, and do not count the Sun, Mercury and Venus together, since those three are never far apart. A stellium concentrates the chart in one place. That sign or house becomes a speciality and something of a fixation, and the sign opposite is often a blind spot.',
        ],
      },
      {
        h: 'Grand trine',
        p: [
          'Three planets, each 120 degrees from the next, usually all in one element. It is read as a closed circuit of ease: an inborn talent and a kind of protection in that element’s territory. Its weakness is self-sufficiency. With nothing pushing on it, a grand trine can stay a comfort and never become an achievement.',
        ],
      },
      {
        h: 'T-square',
        p: [
          'Two planets in opposition, both square to a third. The third, at the apex, takes the strain of the opposition and is where it gets worked out, so it is the busiest and most driven planet in the chart. The empty point opposite the apex is read as what is missing, and what brings balance when developed. The mode matters: cardinal T-squares act, fixed ones hold on, mutable ones adapt and fret.',
        ],
      },
      {
        h: 'Grand cross',
        p: [
          'Four planets in two oppositions, all square to one another, usually in the four signs of one mode. It is rarer and more demanding than the T-square, because there is no empty corner to move into: pressure comes from every side at once. People with a grand cross are read as carrying heavy loads with great stamina, and the task is to find a centre and stop being pulled four ways.',
        ],
      },
      {
        h: 'Yod',
        p: [
          'Two planets in sextile, both quincunx to a third at the apex: a long, narrow triangle sometimes called the Finger of God. The apex planet is fed by two others it cannot easily see, and is read as a point of chronic adjustment that turns, in time, into a specialised purpose. Use tight orbs on the quincunxes.',
        ],
      },
      {
        h: 'Kite',
        p: [
          'A grand trine with a fourth planet opposite one of its corners and sextile to the other two. The opposition gives the grand trine the tension it lacks, and so a direction. The planet at the head of the kite, taken here as the corner of the trine that receives the opposition (some writers give the name to the fourth planet instead), is where the pattern’s talent is put to use.',
        ],
      },
      {
        h: 'Mystic rectangle',
        p: [
          'Two oppositions whose ends are linked by two trines and two sextiles, making a rectangle. The oppositions supply awareness and tension, and the soft aspects supply ways of handling it. It is read as a practical, well-knit pattern, good at holding opposites together. The name is a twentieth-century one, and there is nothing especially mystical about it.',
        ],
      },
    ],
    see: ['astrology/reading/shape', 'astrology/aspects/trine', 'astrology/aspects/square', 'astrology/aspects/opposition', 'astrology/aspects/minor'],
  },
];

export const ELEMENTS_INTRO: Block[] = [
  {
    p: [
      'The twelve signs are sorted in two ways at once, by element and by mode. The four elements, fire, earth, air and water, go back to Greek philosophy, and Aristotle derived them from two pairs of qualities. Hot and cold are the active pair: heat separates, lifts and sets in motion, while cold draws together and slows. Wet and dry are the passive pair: the wet is fluid and takes the shape of its container, the dry is rigid and keeps its own. Fire is hot and dry, air hot and wet, water cold and wet, earth cold and dry. Medicine built the four temperaments on the same scheme, and astrology still uses its names.',
    ],
  },
  {
    h: 'The three modes',
    p: [
      'The modes come from the seasons. Each season has a beginning, a middle and an end, and each season holds three signs. The cardinal signs open the seasons at the equinoxes and solstices, and they initiate. The fixed signs fall in the middle, when the season is fully itself, and they sustain. The mutable signs close it, when the weather is turning, and they adapt. The tropical zodiac, the app’s default, is tied to the seasons of the northern hemisphere, where it was devised.',
    ],
  },
  {
    h: 'Four times three',
    p: [
      'Each sign has one element and one mode, and no two signs share the same combination, so four elements and three modes give exactly twelve signs. Aries is cardinal fire, Leo fixed fire, Sagittarius mutable fire, and so on round the circle. To find the balance in a chart, count the planets in each element and each mode. Traditional practice counts the seven visible planets; many modern astrologers count all ten and add the Ascendant, giving more weight to the Sun, the Moon and the rising sign than to the slow outer planets, which sit in one sign for years. An element or mode with plenty of planets is a strength you lean on. One with few or none is worth as much attention.',
    ],
  },
];

export const ELEMENTS: Article[] = [
  {
    id: 'fire',
    title: 'Fire',
    kicker: 'Hot and dry: the element of spirit, will and enthusiasm.',
    keywords: 'Energy · confidence · vision · impulse',
    facts: [
      ['Signs', 'Aries, Leo, Sagittarius'],
      ['Qualities', 'Hot and dry'],
      ['Temperament', 'Choleric'],
      ['Tarot suit', 'Wands'],
    ],
    body: [
      {
        h: 'What it is',
        p: [
          'Fire is hot and dry. Heat rises and moves outward, and dryness holds a definite shape, so fire is energy with a direction: it wants to go somewhere and to be something. Traditional astrology links it with the choleric temperament, quick, bold and easily angered. In the signs it shows as Aries starting, Leo shining and Sagittarius seeking. Fire signs are positive in polarity and are read as living by enthusiasm and conviction, trusting the future more than the evidence. In the tarot fire is the suit of Wands, the living staffs that stand for drive and enterprise.',
        ],
      },
      {
        h: 'Plenty of it',
        p: [
          'A chart with many planets in fire describes someone warm, direct and hard to discourage. Such people tend to act first and to lead by example, and they recover from setbacks quickly because their confidence comes from inside. They are often good in a crisis and good at beginnings. The costs are the obvious ones. Too much fire burns through its fuel: impatience, a short temper, promises made in a rush of feeling, and little interest in detail or in other people’s slower pace. Strong fire needs earth to give it something to work on.',
        ],
      },
      {
        h: 'Little of it',
        p: [
          'With few or no planets in fire, enthusiasm does not arrive unprompted. The person may be capable and thoughtful and still find it hard to get started, to trust that things will turn out, or to put themselves forward. Spirits can run low without an outside spark. A lack is not a sentence, though, and people often work hardest at the element they were short of. Look for other sources of heat in the chart: a strong Mars or Sun, planets on the angles, or fire on the Ascendant can supply much of what the count leaves out.',
        ],
      },
    ],
    see: ['astrology/signs/aries', 'astrology/signs/leo', 'astrology/signs/sagittarius', 'tarot/structure/wands', 'astrology/dignities/triplicity'],
  },
  {
    id: 'earth',
    title: 'Earth',
    kicker: 'Cold and dry: the element of matter, patience and what can be relied on.',
    keywords: 'Practicality · endurance · the senses · caution',
    facts: [
      ['Signs', 'Taurus, Virgo, Capricorn'],
      ['Qualities', 'Cold and dry'],
      ['Temperament', 'Melancholic'],
      ['Tarot suit', 'Pentacles'],
    ],
    body: [
      {
        h: 'What it is',
        p: [
          'Earth is cold and dry. Cold contracts and slows, dryness gives a firm outline, and together they make the densest of the elements, the one that stays where it is put. The old temperament is the melancholic: serious, retentive and long-suffering. In the signs earth shows as Taurus keeping, Virgo refining and Capricorn building. Earth signs are negative in polarity, receptive and inward. They are read as trusting what can be seen, touched and measured, and as taking the world as it is. In the tarot earth is the suit of Pentacles: work, money, the body and everything that takes time to grow.',
        ],
      },
      {
        h: 'Plenty of it',
        p: [
          'A chart weighted towards earth describes someone practical, steady and productive, with a feel for materials and for how long things take. Such people finish what they start, and others come to depend on them. They are usually at home in the body and its pleasures. The difficulty is heaviness. Too much earth can mean caution that hardens into fear of change, a habit of valuing only what pays, and a routine so settled that it no longer has a purpose. Strong earth is helped by fire, for a reason to do the work, and by water, to keep the ground from drying out.',
        ],
      },
      {
        h: 'Little of it',
        p: [
          'With few or no planets in earth, the practical side of life takes deliberate effort. Money, timekeeping, meals and paperwork may feel like interruptions, and ideas or feelings can stay as they are without being turned into anything. Some people respond by neglecting material matters, others by worrying about them constantly. Either way the remedy is modest and physical: regular habits, work with the hands, time outdoors. Check for compensation before judging the lack. A well-placed Saturn, or planets in the second, sixth and tenth houses, the ones most concerned with work and money, will ground a chart that has little earth by sign.',
        ],
      },
    ],
    see: ['astrology/signs/taurus', 'astrology/signs/virgo', 'astrology/signs/capricorn', 'tarot/structure/pentacles', 'astrology/dignities/triplicity'],
  },
  {
    id: 'air',
    title: 'Air',
    kicker: 'Hot and wet: the element of mind, speech and connection.',
    keywords: 'Thought · language · exchange · detachment',
    facts: [
      ['Signs', 'Gemini, Libra, Aquarius'],
      ['Qualities', 'Hot and wet'],
      ['Temperament', 'Sanguine'],
      ['Tarot suit', 'Swords'],
    ],
    body: [
      {
        h: 'What it is',
        p: [
          'Air is hot and wet. Heat keeps it moving and moisture lets it flow around things and join them, so air is the element that circulates and connects. Its temperament is the sanguine: sociable, cheerful and changeable. In the signs it shows as Gemini asking, Libra weighing and Aquarius theorising. The air signs all have human or inanimate emblems, with no beast among them, the Twins, the Scales and the Water Bearer, and astrologers have long linked them with reason, language and society. They are positive in polarity. In the tarot air is the suit of Swords: thought, truth and the cuts that words can make.',
        ],
      },
      {
        h: 'Plenty of it',
        p: [
          'A chart with many planets in air describes someone who lives through ideas and other people. They are curious and articulate, and fair-minded, because air stands back far enough to compare one view with another. They need conversation as others need food. The hazards are distance and overthinking. Too much air can talk a feeling away before it has been felt, change its mind with each new argument, or mistake a plan for the deed. Strong air benefits from earth, which makes ideas answerable to facts, and from water, which reminds it that people are not arguments.',
        ],
      },
      {
        h: 'Little of it',
        p: [
          'With little or no air, perspective is the thing that is hard to come by. The person may feel and act strongly and find it difficult to step back, put the matter into words, or see how it looks from another chair. Small talk can be a strain, and misunderstandings may go uncorrected because nobody thought to ask. Writing things down and talking them through with someone neutral are the usual remedies. Look also at Mercury. A strong Mercury, or planets in the third, seventh and eleventh houses, where exchange with others is the business in hand, supply much of what the element lacks.',
        ],
      },
    ],
    see: ['astrology/signs/gemini', 'astrology/signs/libra', 'astrology/signs/aquarius', 'tarot/structure/swords', 'astrology/planets/mercury'],
  },
  {
    id: 'water',
    title: 'Water',
    kicker: 'Cold and wet: the element of feeling, memory and belonging.',
    keywords: 'Emotion · empathy · imagination · attachment',
    facts: [
      ['Signs', 'Cancer, Scorpio, Pisces'],
      ['Qualities', 'Cold and wet'],
      ['Temperament', 'Phlegmatic'],
      ['Tarot suit', 'Cups'],
    ],
    body: [
      {
        h: 'What it is',
        p: [
          'Water is cold and wet. Cold draws inward and moisture dissolves boundaries, so water gathers, soaks in and takes the shape of whatever holds it. The old temperament is the phlegmatic, calm on the surface and slow to change. In the signs it shows as Cancer protecting, Scorpio probing and Pisces merging. The water signs are negative in polarity, and their emblems, the Crab, the Scorpion and the Fishes, are creatures without speech, which is one reason tradition called them the mute signs. They are read as knowing things by feeling them. In the tarot water is the suit of Cups: love, mood, dream and relationship.',
        ],
      },
      {
        h: 'Plenty of it',
        p: [
          'A chart heavy in water describes someone sensitive to atmosphere and to other people’s states, often before a word is said. Such people remember how things felt, form deep attachments and are capable of real compassion. Their imagination is vivid. The risk is flooding. Too much water takes everything personally, holds on to old hurts, and can be carried off by a mood or by someone else’s need. Privacy matters to these people, and so does time alone to drain off what has been absorbed. Strong water is steadied by earth, which gives it banks, and aired by a little detachment.',
        ],
      },
      {
        h: 'Little of it',
        p: [
          'With few or no planets in water, feeling is present but not easy to reach. The person may be kind in practical ways and still puzzled by tears, their own included, or uncomfortable when a conversation turns emotional. Others can read this as coldness when it is nearer to a lack of vocabulary. Sometimes feelings arrive late and all at once. Music, time near actual water and the company of more openly emotional people are the traditional ways in. Before concluding, look at the Moon, the ruler of the tides: a strong Moon, or planets in the fourth, eighth and twelfth houses, bring a good deal of water into the chart.',
        ],
      },
    ],
    see: ['astrology/signs/cancer', 'astrology/signs/scorpio', 'astrology/signs/pisces', 'tarot/structure/cups', 'astrology/planets/moon'],
  },
  {
    id: 'cardinal',
    title: 'The cardinal mode',
    kicker: 'The signs that open the seasons: initiative, and the urge to get things started.',
    keywords: 'Initiative · action · leadership · beginnings',
    facts: [
      ['Signs', 'Aries, Cancer, Libra, Capricorn'],
      ['Season points', 'The equinoxes and solstices: the first month of each season'],
      ['Also called', 'Moveable signs'],
      ['Tarot pips', 'Twos, Threes and Fours'],
    ],
    body: [
      {
        h: 'What it is',
        p: [
          'The cardinal signs begin at the four turning points of the year. The Sun enters Aries at the spring equinox, Cancer at the summer solstice, Libra at the autumn equinox and Capricorn at the winter solstice. The word comes from the Latin for a hinge, and the old astrologers called these the moveable signs, because the weather changes as the Sun enters them. Their business is to set things going. Each does so in its own element: Aries by acting, Cancer by forming bonds, Libra by making agreements, Capricorn by setting goals. In the tarot the Twos, Threes and Fours of each suit belong to its cardinal sign.',
        ],
      },
      {
        h: 'Plenty of it',
        p: [
          'A chart with a cardinal emphasis describes someone who needs a project and feels most alive at the start of one. They see what should be done and move on it while others are still discussing it. They tend to end up in charge, by election or by default. The weakness lies in what follows. Interest can fade once the thing is running, leaving a trail of half-built schemes, and the habit of pushing can turn every situation into a contest. Four cardinal signs stand in square and opposition to one another, so a busy cardinal chart often contains hard aspects, and a life of constant decisions.',
        ],
      },
      {
        h: 'Little of it',
        p: [
          'With few cardinal planets, getting started is the difficulty. The person may sustain or adapt very well once something is under way, but wait for an invitation, a deadline or somebody else’s lead before beginning. Opportunities can pass while they are being considered. It helps to work alongside people who initiate easily, and to make beginnings small enough that they need no great resolve. As always, check the angles first. Planets near the Ascendant or Midheaven, or a strong Mars, give a chart the power to act even when the cardinal count is low.',
        ],
      },
    ],
    see: ['astrology/elements/fixed', 'astrology/elements/mutable', 'astrology/aspects/square', 'astrology/signs/aries', 'tarot/structure/decans'],
  },
  {
    id: 'fixed',
    title: 'The fixed mode',
    kicker: 'The signs at the heart of the seasons: persistence, depth and resistance to change.',
    keywords: 'Stability · persistence · loyalty · stubbornness',
    facts: [
      ['Signs', 'Taurus, Leo, Scorpio, Aquarius'],
      ['Season points', 'The middle month of each season'],
      ['Also called', 'Solid signs'],
      ['Tarot pips', 'Fives, Sixes and Sevens'],
    ],
    body: [
      {
        h: 'What it is',
        p: [
          'The fixed signs occupy the middle of each season, when spring is fully spring and winter fully winter, and the weather has settled. Their business is to hold and to concentrate what the cardinal signs began. Taurus holds on to substance, Leo to identity, Scorpio to feeling and Aquarius to principle. The four emblems of these signs, the bull, the lion, the eagle that stands in for Scorpio, and the man, are the four living creatures in the corners of the Wheel of Fortune and the World in the tarot. The Fives, Sixes and Sevens of each suit belong to its fixed sign.',
        ],
      },
      {
        h: 'Plenty of it',
        p: [
          'A fixed emphasis describes someone with staying power. Once committed they keep going, through boredom and opposition alike, and their loyalty to people and purposes is lasting. They are slow to begin and slower to stop. This makes them reliable, and it gives their work depth, since they stay with one thing long enough to master it. The other face is stubbornness. Much fixity resists change even when change is plainly due, clings to a position because it has been taken, and bears a grudge for years. When such a person does change, it tends to be late, complete and final.',
        ],
      },
      {
        h: 'Little of it',
        p: [
          'With little fixed emphasis, the hard part is the long middle. Projects are begun with energy or adjusted with skill, and then dropped when they stop being new. The person may find it difficult to hold a position under pressure, or to stay put in a job, a place or a line of thought. Staying power can be borrowed from structure: routines, commitments made in front of others, and work divided into stages with a visible end. Look to Saturn as well. A strong Saturn, or planets in the succedent houses, lends a chart some of the persistence its signs do not provide.',
        ],
      },
    ],
    see: ['astrology/elements/cardinal', 'astrology/elements/mutable', 'astrology/signs/taurus', 'tarot/majors/major-10', 'tarot/structure/decans'],
  },
  {
    id: 'mutable',
    title: 'The mutable mode',
    kicker: 'The signs that close the seasons: flexibility, and the passage from one thing to the next.',
    keywords: 'Adaptability · versatility · transition · restlessness',
    facts: [
      ['Signs', 'Gemini, Virgo, Sagittarius, Pisces'],
      ['Season points', 'The last month of each season'],
      ['Also called', 'Common or double-bodied signs'],
      ['Tarot pips', 'Eights, Nines and Tens'],
    ],
    body: [
      {
        h: 'What it is',
        p: [
          'The mutable signs fall at the end of each season, when one kind of weather is giving way to the next. They were traditionally called common, sharing the nature of the season that is ending and the one that is coming, and double-bodied: the Twins, the two Fishes, the Archer who is half man and half horse, and the Maiden holding her sheaf of wheat. Their business is to adapt, distribute and finish. Gemini does so by passing information on, Virgo by sorting and improving, Sagittarius by drawing out the meaning, Pisces by letting go. The Eights, Nines and Tens of each tarot suit belong to its mutable sign.',
        ],
      },
      {
        h: 'Plenty of it',
        p: [
          'A mutable emphasis describes someone versatile and quick to adjust. They learn fast, see several sides of a question, and can work with almost anyone, because they bend where others break. They are often good teachers, editors, mediators and travellers. The cost of all this flexibility is a lack of fixed direction. Much mutability scatters its effort, changes course with every new influence, and worries, since a mind that can imagine every outcome can also dread each one. Such people do best with a definite goal supplied from somewhere, and enough variety on the way to it.',
        ],
      },
      {
        h: 'Little of it',
        p: [
          'With few mutable planets, change is the difficulty. The person may be decisive or determined and still be thrown when plans are upset, or find it hard to compromise and to see merit in another approach. They can keep to a method long after circumstances have shifted. Practice helps here as with any lack: deliberately trying a second way of doing something, travelling, and listening to people who think differently. Mercury and Jupiter rule the four mutable signs between them, so a chart in which those two are strong, or one with planets in the cadent houses, has more give than the count suggests.',
        ],
      },
    ],
    see: ['astrology/elements/cardinal', 'astrology/elements/fixed', 'astrology/signs/gemini', 'astrology/planets/mercury', 'tarot/structure/decans'],
  },
  {
    id: 'polarity',
    title: 'Polarity',
    kicker: 'The simplest division of the zodiac: signs that go out, and signs that take in.',
    keywords: 'Positive · negative · outgoing · receptive',
    facts: [
      ['Positive signs', 'Aries, Gemini, Leo, Libra, Sagittarius, Aquarius'],
      ['Negative signs', 'Taurus, Cancer, Virgo, Scorpio, Capricorn, Pisces'],
      ['Elements', 'Fire and air are positive; earth and water are negative'],
      ['Also called', 'Masculine and feminine, diurnal and nocturnal, yang and yin'],
    ],
    body: [
      {
        p: [
          'The signs alternate round the zodiac between two polarities, starting with Aries. The division follows the elements: the hot ones, fire and air, are positive, and the cold ones, earth and water, are negative. The words are used as they are of electric charge and carry no judgement of better or worse. The traditional names are masculine and feminine, or diurnal and nocturnal, and they describe a manner of acting, not a kind of person: every chart, whoever it belongs to, contains both.',
        ],
      },
      {
        h: 'Positive signs',
        p: [
          'The six positive signs are read as outgoing and expressive. Heat moves outward, and planets in these signs tend to act on the world, to say what they think and show what they feel, and to draw energy from activity and company. Fire does so through action and air through communication. A planet in a positive sign is inclined to start the exchange and to assume that things improve when they are stirred.',
        ],
      },
      {
        h: 'Negative signs',
        p: [
          'The six negative signs are read as receptive and containing. Cold draws inward, and planets in these signs tend to take the world in, to respond more than to initiate, and to gather their strength in privacy. Earth does so by conserving and building, water by feeling and remembering. Receptive is not the same as passive or weak. Taurus, Scorpio and Capricorn are among the most tenacious signs in the zodiac. Their force is held in reserve, where the positive signs spend theirs.',
        ],
      },
      {
        h: 'In a chart',
        p: [
          'Count the planets in each polarity as you would for the elements. A chart that leans heavily positive describes an outward, spontaneous temperament that may need to learn reflection. One that leans negative describes a self-contained, deliberate temperament that may need to learn to speak up. Most charts are mixed. Polarity also explains the aspects: signs in sextile, trine and opposition share a polarity, and signs in square and semi-sextile do not. It connects with sect too, the tradition that the Sun, Jupiter and Saturn belong to the day and prefer positive signs, while the Moon and Venus belong to the night and prefer negative ones. Mars is the exception, a night planet that is masculine all the same.',
        ],
      },
    ],
    see: ['astrology/dignities/sect', 'astrology/elements/fire', 'astrology/elements/water', 'astrology/aspects/sextile', 'astrology/aspects/opposition'],
  },
];
