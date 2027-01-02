// The Alchemy book of the guide: the four elements and the fifth, the three principles and seven
// metals, the stages of the Great Work, the tarot read as alchemy, and the practice that ties the
// three arts together. The app adds the live parts (the wheel, your balance, the quiz) in ../guide.ts.
import type { Article, Block } from './types';

export const ELEMENTS_INTRO: Block[] = [
  { p: [
    'Everything in alchemy, astrology and the tarot rests on four elements: Fire, Air, Water and Earth. They are not the chemical elements of the periodic table. They are four ways that anything can behave: rising and transforming, moving and connecting, flowing and feeling, holding and lasting. Learn them well and the other two arts open up, because every sign of the zodiac belongs to one element and every suit of the tarot is one element.',
    'Aristotle built the elements from two pairs of qualities. Hot and cold are the active pair: heat expands and stirs, cold contracts and settles. Wet and dry are the passive pair: the wet takes the shape of its vessel, the dry keeps its own. Each element is one of each pair, and because neighbours share a quality, one element can turn into another. That turning is the whole idea of alchemy in miniature.',
  ] },
  { h: 'How to use this section', p: [
    'Start with the wheel on the Alchemy page and tap each element in turn: it shows the element’s qualities, its three signs, its suit, its court cards and the planets standing in it now. Then read the entries below one at a time, and come back to the wheel to see the connections again. The quiz at the end of the book will tell you when they have stuck.',
  ] },
];

export const ELEMENT_ARTICLES: Article[] = [
  {
    id: 'fire', title: 'Fire', kicker: 'Hot and dry: the element that rises, ripens and transforms.',
    keywords: 'Will · spirit · courage · vision · Wands · Aries Leo Sagittarius',
    body: [
      { h: 'In alchemy', p: [
        'Fire is the agent of the Work. Nothing changes in the alchemist’s vessel without it, and the stages of the Work are told by its degrees: the gentle warmth of a hen on her eggs for digestion, the fierce heat of calcination that burns the matter to ash. Fire is hot, so it expands and lifts; it is dry, so it keeps its own shape and does not mingle. Its triangle points up, the way flames climb.',
        'The alchemists warned that the art is mostly in governing the fire. Too little and nothing happens; too much and the vessel cracks. Read that inwardly and it is the first lesson of any practice: desire, anger and enthusiasm are fuel, and the skill is in the steady flame, not the blaze.',
      ] },
      { h: 'In astrology and the tarot', p: [
        'The fire signs are Aries, which kindles, Leo, which burns steadily, and Sagittarius, which spreads like a flame on the wind: cardinal, fixed and mutable fire. The Sun and Mars are fiery planets, and Jupiter rules the fire triplicity by night. In the tarot Fire is the suit of Wands, living branches that put out leaves, and its trump is Judgement, called the Spirit of the Primal Fire, on the path of the mother letter Shin. Among the courts, the mounted Knights are the fiery part of each suit.',
      ] },
      { h: 'Working with it', p: [
        'When a chart or a day has little Fire, things do not start. Begin something, move until you are warm, and say plainly what you want. When it has too much, give the Fire something to work on: Earth for a plan, Water to cool, Air to direct it.',
      ] },
    ],
    see: ['astrology/elements/fire', 'tarot/structure/wands', 'tarot/majors/major-20', 'alchemy/elements/qualities', 'alchemy/work/calcination'],
  },
  {
    id: 'air', title: 'Air', kicker: 'Hot and wet: the element that moves between things and connects them.',
    keywords: 'Mind · breath · words · perspective · Swords · Gemini Libra Aquarius',
    body: [
      { h: 'In alchemy', p: [
        'Air is hot like Fire and wet like Water, so it is the go-between of the elements. In the vessel it is vapour: the matter lifted off the bottom, carried up and condensed again. Distillation and sublimation are works of Air, separating the volatile from the fixed. Its triangle points up like Fire’s, crossed by a bar, because Air rises too, but carries weight with it.',
        'The alchemists called their hidden agent a spirit, from the Latin for breath. Air is that breath: it is invisible, yet everything that lives takes it in. Inwardly it is the mind, which can stand back from a feeling and name it.',
      ] },
      { h: 'In astrology and the tarot', p: [
        'The air signs are Libra, which begins in balance, Aquarius, which holds an idea steady, and Gemini, which is all movement and talk. Mercury is the airy planet par excellence, and Saturn rules the air triplicity by day. In the tarot Air is the suit of Swords, the blade of thought that cuts and clarifies, and its trump is the Fool, on the path of the mother letter Aleph, the silent breath. The Kings of the Rider-Waite-Smith deck stand for the Golden Dawn’s Princes, the airy part of each suit.',
      ] },
      { h: 'Working with it', p: [
        'Little Air shows as being stuck inside a feeling or a habit, unable to see it. Write it down, talk it through, take a breath. Too much Air is all head: plenty of ideas, nothing landed, a coolness towards people. Earth grounds it; Water warms it back into feeling.',
      ] },
    ],
    see: ['astrology/elements/air', 'tarot/structure/swords', 'tarot/majors/major-00', 'alchemy/work/calcination', 'alchemy/principles/mercury'],
  },
  {
    id: 'water', title: 'Water', kicker: 'Cold and wet: the element that dissolves, receives and remembers.',
    keywords: 'Feeling · intuition · memory · compassion · Cups · Cancer Scorpio Pisces',
    body: [
      { h: 'In alchemy', p: [
        'Water dissolves. It takes the hard, fixed matter of the Work and loosens it so that it can be remade, which is why the alchemists said that the Work begins and ends in water: solve et coagula, dissolve and bind. Water is cold, so it sinks and gathers; it is wet, so it takes the shape of whatever holds it. Its triangle points down, the way water runs.',
        'The prima materia, the first matter of the Work, was often pictured as a sea or a mercurial water in which everything is still possible because nothing is yet fixed. Inwardly Water is feeling, which melts what we thought was settled.',
      ] },
      { h: 'In astrology and the tarot', p: [
        'The water signs are Cancer, the spring, Scorpio, the still deep pool, and Pisces, the ocean that takes everything in. The Moon and Venus are watery, and Mars rules the water triplicity by night in the oldest scheme. In the tarot Water is the suit of Cups, the vessels of the heart, and its trump is the Hanged Man, on the path of the mother letter Mem, water itself. The Queens are the watery part of each suit, receiving and reflecting.',
      ] },
      { h: 'Working with it', p: [
        'Little Water can feel efficient and dry: the person manages everything and feels it later, or not at all. Let a feeling run its course, go near real water, write down a dream. Too much Water drowns: moods, drifting, no edges. Earth gives it banks; Fire warms it into action.',
      ] },
    ],
    see: ['astrology/elements/water', 'tarot/structure/cups', 'tarot/majors/major-12', 'alchemy/work/nigredo', 'alchemy/work/solve-coagula'],
  },
  {
    id: 'earth', title: 'Earth', kicker: 'Cold and dry: the element that holds, endures and makes real.',
    keywords: 'Body · patience · craft · value · Pentacles · Taurus Virgo Capricorn',
    body: [
      { h: 'In alchemy', p: [
        'Earth is the fixed. Everything the Work does is in the end for Earth’s sake: to take something volatile and make it stay, to turn the spirit into a body that can be held. The Philosopher’s Stone is an earth, a solid that carries the power of all four. Earth is cold, so it settles; dry, so it keeps its form. Its triangle points down like Water’s, crossed by a bar.',
        'The Emerald Tablet says of the One Thing: “its power is complete if it is turned into earth.” Inwardly Earth is the body and the practical life, where good intentions either become real or do not.',
      ] },
      { h: 'In astrology and the tarot', p: [
        'The earth signs are Capricorn, which begins and builds, Taurus, which holds and enjoys, and Virgo, which sorts and refines. Saturn and Venus are earthy planets, and the Moon and Venus rule the earth triplicity. In the tarot Earth is the suit of Pentacles, the coin and the disc of the world, and its trump is the World, which shares the letter Tav with Saturn. The Pages, the Golden Dawn’s Princesses, are the earthy part of each suit.',
      ] },
      { h: 'Working with it', p: [
        'Little Earth floats: plans without dates, a body that is neglected, money that slips away. Finish one practical thing with your hands. Too much Earth sets like stone: worry, stubbornness, the same routine long after it has stopped serving. Water softens it; Fire wakes it up.',
      ] },
    ],
    see: ['astrology/elements/earth', 'tarot/structure/pentacles', 'tarot/majors/major-21', 'alchemy/principles/salt', 'alchemy/work/coagulation'],
  },
  {
    id: 'spirit', title: 'Spirit, the fifth element', kicker: 'The quintessence: hidden in each of the four, the alchemists said, and drawn out of them.',
    keywords: 'Quintessence · aether · the One Thing · the Ace · Kether',
    body: [
      { h: 'The quintessence', p: [
        'Above the four, Aristotle placed a fifth, the aether, which the heavens were made of. The alchemists called it the quinta essentia, the fifth essence, and sought to draw it out of things by distilling them again and again until only their pure virtue was left. It is the unity that the four are divisions of. In the pentagram, the four lower points are the elements and the uppermost is Spirit, set above them and ruling them.',
      ] },
      { h: 'In astrology and the tarot', p: [
        'Astrology has no fifth element among the signs, but the whole zodiac turning together, and the Sun that drives it, play that part. In the tarot each suit begins with an Ace, the root of its element, which the Golden Dawn placed in Kether, the Crown, where all things are still one. The four Aces together are Spirit dividing into the four. In Crowley’s deck the Aces are the roots of the powers of the elements, and the suit-markers of the Lovers and Art cards show the four being joined again.',
      ] },
    ],
    see: ['tarot/structure/aces', 'tarot/majors/major-14', 'alchemy/elements/rotation', 'alchemy/principles/as-above'],
  },
  {
    id: 'qualities', title: 'The four qualities', kicker: 'Hot, cold, wet and dry: the two pairs every element is built from.',
    keywords: 'Hot · cold · wet · dry · Aristotle · temperaments · humours',
    body: [
      { h: 'Two pairs', p: [
        'Hot and cold are active. Heat separates unlike things and gathers like ones, lifts, quickens and opens; cold gathers everything indiscriminately, slows and closes. Wet and dry are passive. The wet has no shape of its own and yields to its container, so it mingles and connects; the dry keeps its own shape and its boundaries. Each element is one active and one passive quality: Fire hot and dry, Air hot and wet, Water cold and wet, Earth cold and dry.',
      ] },
      { h: 'The temperaments', deep: true, p: [
        'Medicine read the same four in the body as the four humours, and from them came the four temperaments that astrology still uses. Choleric, from yellow bile, is Fire: quick, bold, irritable. Sanguine, from blood, is Air: sociable, hopeful, changeable. Phlegmatic, from phlegm, is Water: calm, tender, slow to move. Melancholic, from black bile, is Earth: thoughtful, careful, prone to worry. A traditional astrologer reckoned a person’s temperament from the qualities of the Ascendant, the Moon, the season of birth and the planets that rule them.',
      ] },
      { h: 'The seasons', deep: true, p: [
        'The year turns through the qualities too. Spring is hot and wet, Air; summer hot and dry, Fire; autumn cold and dry, Earth; winter cold and wet, Water. This is why the cardinal signs, which begin the seasons, belong to all four elements in turn.',
      ] },
    ],
    see: ['alchemy/elements/rotation', 'astrology/elements/polarity', 'astrology/dignities/triplicity'],
  },
  {
    id: 'rotation', title: 'The turning of the elements', kicker: 'How one element becomes another, by changing one quality at a time.',
    keywords: 'Transmutation · the wheel · opposites · neighbours · solve et coagula',
    body: [
      { h: 'Neighbours and opposites', p: [
        'Put the elements on a circle so that each sits between the two qualities it is made of, and the circle shows how they change. Neighbours share a quality: Fire and Air are both hot, so Fire becomes Air when it takes on moisture, and Air becomes Water when it cools. Water becomes Earth when it dries; Earth becomes Fire when it is warmed. Opposites share nothing: Fire and Water, Air and Earth. They cannot turn into one another directly, only by going round.',
        'This is the alchemist’s reason for believing in transmutation at all. If every body is the four elements in some proportion, then changing the proportion changes the body. Lead and gold differ in their balance of the elements, so the Work is to rebalance.',
      ] },
      { h: 'In a chart and a reading', p: [
        'The same rule reads a chart. Planets in signs of the same element flow: that is the trine. The sextile and the opposition join Fire with Air, or Water with Earth, elements that share their active quality, so they understand each other even when they pull apart. The square joins Fire with Water or Earth, and Air with Earth or Water: elements of the other active quality, which have to change to meet, and that is why the square is the aspect of friction and growth. In a tarot reading, cards of the same suit strengthen each other, friendly suits support, and opposite suits, Wands with Cups and Swords with Pentacles, weaken each other: the Golden Dawn’s rule of elemental dignities.',
      ] },
    ],
    see: ['alchemy/elements/qualities', 'astrology/aspects/trine', 'astrology/aspects/square', 'tarot/reading/combinations', 'alchemy/work/solve-coagula', 'alchemy/elements/aspects'],
  },
  {
    id: 'aspects', title: 'The aspects in the elements', kicker: 'Why a trine flows and a square grinds: count the signs between two planets and you know which elements meet.',
    keywords: 'Trine · square · sextile · opposition · conjunction · qualities',
    body: [
      { h: 'Count the signs', p: [
        'The zodiac repeats Fire, Earth, Air, Water, so the distance between two signs decides which elements meet. Four signs apart, 120°, always lands on the same element: that is the trine, and it flows because the two planets speak the same language. Two signs apart, 60°, joins Fire with Air or Earth with Water, elements that share their active quality (hot, or cold): the sextile, easy once you act on it. Six signs apart, 180°, does the same across the circle: the opposition is a pull between partners who understand each other, not between enemies.',
        'Three signs apart, 90°, is the square. It joins Fire with Water or Earth, and Air with Water or Earth: elements of the other active quality, which must change to meet. That is the square’s friction, and its growth. A conjunction is the same sign and the same element: everything shared, for better and worse.',
      ] },
      { h: 'The awkward ones', p: [
        'One sign apart (the semi-sextile) and five apart (the quincunx) join elements with no active quality in common, and often none at all: Fire with Earth or Water. Nothing in one element prepares it for the other, which is why these aspects ask for adjustment rather than effort or ease.',
      ], deep: true },
      { h: 'Use it', p: [
        'On the chart wheel, tap any aspect line and the app names the two signs’ elements and how they meet. In a tarot spread, the same rule is the elemental dignities: cards of one element strengthen each other, friendly elements help, opposites weaken.',
      ] },
    ],
    see: ['alchemy/elements/qualities', 'alchemy/elements/rotation', 'alchemy/tarot/dignities', 'astrology/aspects/trine', 'astrology/aspects/square'],
  },
];

export const PRINCIPLES_INTRO: Block[] = [
  { p: [
    'The four elements say what things are made of. The three principles say how they hold together: Sulphur, the soul that gives a thing its character; Mercury, the spirit that moves and joins; and Salt, the body that fixes them. Paracelsus taught that everything is these three, and that a sickness or an impurity is a quarrel among them. The seven metals, each ruled by a planet, are the classical rungs from lead to gold.',
  ] },
];

/** A metal's page: the metal itself, its planet in the sky and the cards, and its place in the Work and in a person. */
const metal = (id: string, title: string, planet: string, kicker: string, keywords: string, text: string[], sky: string[], work: string[], see: string[] = []): Article => ({
  id, title, kicker, keywords,
  body: [{ h: 'The metal', p: text }, { h: 'In the sky and the cards', p: sky }, { h: 'In the Work and in you', p: work }],
  see: [`astrology/planets/${planet}`, ...see.map((s) => (s.startsWith('major-') ? `tarot/majors/${s}` : s))],
});

export const PRINCIPLE_ARTICLES: Article[] = [
  {
    id: 'sulphur', title: 'Sulphur', kicker: 'The soul: what burns in a thing, its colour, scent and character.',
    keywords: 'Soul · the Sun · Fire · desire · individuality · the King',
    body: [
      { p: [
        'Alchemical Sulphur is not the yellow mineral but the principle it was named for: what in a substance burns, gives colour and has an individual nature. It is hot and fiery, it belongs to the Sun, and in the pictures of the Work it is the Red King. In a person Sulphur is the soul in the old sense: desire, temperament, the particular flavour of a life. Left unrefined it is the source of impurity, which the alchemists called its combustible, foul-smelling part; purified, it is the soul made noble.',
        'In the tarot Sulphur is the fire of the Wands and the Emperor’s will. In a chart look at the Sun and the fire signs, and at whatever planet is most strongly placed: that is where the person’s Sulphur burns brightest.',
      ] },
    ],
    see: ['astrology/planets/sun', 'alchemy/elements/fire', 'alchemy/metals/gold', 'alchemy/work/rubedo'],
  },
  {
    id: 'mercury', title: 'Mercury', kicker: 'The spirit: the volatile, shape-shifting go-between that joins soul to body.',
    keywords: 'Spirit · quicksilver · Hermes · Air and Water · the mind · the Queen',
    body: [
      { p: [
        'Philosophical Mercury is the most important and most elusive substance of the Work. Like quicksilver, it runs, takes any shape and dissolves the other metals; it is volatile, fleeing the fire. It is the spirit, the go-between that carries the life of Sulphur into the body of Salt, and it was pictured as the White Queen, or as Hermes with his winged staff, or as a dragon biting its own tail. Many alchemists said the whole Work is done with Mercury alone.',
        'In astrology Mercury is the messenger and the mind; in the tarot the Magician, who joins above to below. Inwardly it is the attention that moves between what we want and what we are, and can be trained to be quick or still.',
      ] },
    ],
    see: ['astrology/planets/mercury', 'tarot/majors/major-01', 'alchemy/metals/quicksilver', 'alchemy/elements/air'],
  },
  {
    id: 'salt', title: 'Salt', kicker: 'The body: what stays when the rest has burned or flown away.',
    keywords: 'Body · ash · fixity · Earth · the Moon · crystallisation',
    body: [
      { p: [
        'Burn a substance and its Sulphur goes up in flame, its Mercury flies off as vapour, and what is left in the ash is its Salt. Salt is what fixes and preserves, gives a thing its form and lets it be held. Paracelsus added it to the older pair of Sulphur and Mercury to make three, as body joins soul and spirit. It is cold, dry and earthy, and many tables give it to the Moon, mother of forms.',
        'In the tarot Salt is the earth of the Pentacles and the solid world of the World card. In a chart it is Saturn and the earth signs. Inwardly it is the body and the habits that keep a person themselves, which the Work purifies rather than throws away.',
      ] },
    ],
    see: ['astrology/planets/moon', 'astrology/planets/saturn', 'alchemy/elements/earth', 'alchemy/work/coagulation'],
  },
  {
    id: 'as-above', title: 'As above, so below', kicker: 'The Emerald Tablet, and why the planets rule the metals.',
    keywords: 'Hermes Trismegistus · correspondence · the One Thing · macrocosm · microcosm',
    body: [
      { p: [
        'The Emerald Tablet, a short text credited to Hermes Trismegistus and known in Arabic by the ninth century, is the founding statement of alchemy: “That which is below is like that which is above, and that which is above is like that which is below, to accomplish the miracles of the One Thing.” It is also the reason the three arts belong together. The heavens, the metals in the earth and the soul of a person are one pattern at three scales, so a change in one answers to a change in the others.',
        'So each of the seven classical planets rules a metal, a day of the week, a colour and a stage of the soul. Astrology reads the pattern in the sky; the tarot pictures it in cards; alchemy works it in matter and in the self. The rest of this book follows the pattern across the three.',
      ] },
    ],
    see: ['alchemy/elements/spirit', 'tarot/majors/major-01', 'astrology/planets/sun'],
  },
  metal('lead', 'Lead', 'saturn', 'The metal of Saturn: heavy, dull and slow, the beginning of the Work.', 'Saturn · Saturday · weight · time · the nigredo', [
    'Lead is the darkest of the seven, soft yet very heavy, quick to dull and slow to warm. Saturn, the slowest of the planets the ancients could see, rules it. It is where the Work begins: the base metal, the matter in its dark and unredeemed state, the prima materia that everyone overlooks. The alchemists held that lead carries gold hidden inside it, as Saturn carries the wisdom that only time and limits can teach, and the lead-to-gold story is first of all a story about patience.',
  ], [
    'In a chart, Saturn’s house and sign show where a person feels heavy, slow, late or tested: the place they would rather not look. Saturn returns, about every 29 years, are leaden seasons in which that weight is felt in full. In the tarot Saturn is the World, the last trump, whose letter Tav is shared with Earth: the end of the journey and the limit that gives everything its shape. Saturn also rules the decans of the Three of Swords, the Seven of Pentacles, the Five and Ten of Wands and the Eight of Cups, cards of grief, waiting, strain and walking away.',
  ], [
    'Lead belongs to the nigredo, the blackening, and to calcination, the first fire that burns a thing down to its ash. Psychologically it is depression, delay, the stuck place that will not move. The method is not to escape it but to work it: give it time, give it structure, and keep the fire low and steady. What is ground down in lead is what comes up as gold. Ask: what in my life is slow, heavy and dark, and what would steady, patient attention make of it?',
  ], ['major-21', 'alchemy/work/nigredo', 'alchemy/work/calcination', 'alchemy/principles/salt']),
  metal('tin', 'Tin', 'jupiter', 'The metal of Jupiter: bright, soft and generous.', 'Jupiter · Thursday · growth · faith · expansion', [
    'Tin is light and shining, soft enough to bend, and it was prized for alloying: mixed with copper it makes bronze, which gave an age its name. It brightens and strengthens the metals it joins, as Jupiter, the great benefic, enlarges whatever it touches. In the Work it stands for faith, generosity and the widening of the soul, the confidence that the process will bear fruit even before there is any sign of it.',
  ], [
    'In a chart Jupiter shows where life opens, where a person is lucky, generous, hopeful and inclined to overdo it. Its transits, about a year in each sign, bring a season of growth to the houses they cross. In the tarot Jupiter is the Wheel of Fortune, the turn that lifts and lowers, and it rules the decans of the Six of Wands, the Nine of Cups, the Four of Swords, the Two of Pentacles and the Eight of Swords, cards of victory, plenty, rest and juggling. Its shadow is the excess the Wheel warns of: tin bends easily, and too much of a good thing is soft.',
  ], [
    'Tin is the metal of the growth that follows the first purifications: the soul that has survived the blackening and is learning to trust again. It adds Jupiter’s warmth to the fire, so the Work does not freeze in Saturn’s cold. Ask: where can I be more generous, with others and with myself, and where has easy abundance made me soft?',
  ], ['major-10', 'alchemy/work/albedo', 'alchemy/principles/sulphur']),
  metal('iron', 'Iron', 'mars', 'The metal of Mars: hard, sharp and strong.', 'Mars · Tuesday · will · courage · the blade', [
    'Iron makes weapons, ploughshares and tools, and it rusts red, the colour of Mars and of blood, which carries iron round the body. It is the strongest of the common metals, but it must be heated, beaten and quenched again and again to become steel. In the Work iron is the force that keeps the fire going: the will to cut away what is dead and to go on when the process is painful. Unchecked it is violence; tempered it is resolve.',
  ], [
    'In a chart Mars shows how a person acts, desires, fights and defends: their iron. Mars spends about six weeks in a sign, and its retrogrades, every two years or so, are times to sharpen rather than strike. In the tarot Mars is the Tower, the lightning that breaks what was built on false ground, and it rules the decans of the Two and Seven of Wands, the Nine of Swords, the Five and Ten of Cups and the Three of Pentacles, cards of fighting, holding ground and what conflict costs. Mars rules Aries and Scorpio, so the Emperor and Death carry its edge too.',
  ], [
    'Iron belongs to separation and mortification, the operations that cut and kill so that something truer can live, and to the heat that drives every stage. Psychologically it is anger and courage, which are close kin: the same force that wounds can defend, decide and begin. Ask: what needs cutting away, and am I using my strength to make something or only to break it?',
  ], ['major-16', 'alchemy/work/solve-coagula', 'alchemy/elements/fire']),
  metal('gold', 'Gold', 'sun', 'The metal of the Sun: perfect, incorruptible, the goal of the Work.', 'Sun · Sunday · perfection · the self · the rubedo', [
    'Gold does not tarnish or rust, acids barely touch it, and fire only purifies it, so it was taken as the perfect balance of the four elements and the end of the Work. It belongs to the Sun, the heart of the heavens, round which the other planets turn. Philosophical gold, the alchemists said, is not the common gold: it is the soul made whole, the self that shines with its own light and makes everything near it more itself.',
  ], [
    'In a chart the Sun is the person’s gold: what they shine with when they are most themselves, and what they must learn to express rather than hide. Its yearly return on the birthday marks the turning of their own year. In the tarot the Sun card is gold made visible, the child riding in daylight, and the Sun rules the decans of the Three of Wands, the Six of Cups, the Ten of Swords and the Four and Eight of Pentacles, cards of vision, skill and what is earned or ended. Leo, the Sun’s sign, is Strength, the lion tamed by love rather than force.',
  ], [
    'Gold belongs to the rubedo, the reddening, and to coagulation, when the purified elements are fixed into a lasting form: the philosopher’s stone. Psychologically it is integration, the moment the opposites inside a person stop fighting and work together. It cannot be made by skipping the lead. Ask: when do I feel most fully myself, and what would it take to live from there more of the time?',
  ], ['major-19', 'alchemy/work/rubedo', 'alchemy/work/coagulation', 'alchemy/principles/sulphur']),
  metal('copper', 'Copper', 'venus', 'The metal of Venus: warm, beautiful and conductive.', 'Venus · Friday · love · beauty · connection', [
    'Copper is the rosy metal, and its green patina is the colour of Venus. Cyprus, Venus’s island, gave it its name. It is soft, easily drawn into wire, and it carries heat and electricity better than almost anything, as love carries life between people. Joined to tin it makes bronze; joined to zinc, brass. In the Work copper is the soul’s attraction, the power that draws the opposites towards each other so that they can marry.',
  ], [
    'In a chart Venus shows what a person loves, how they attract and are attracted, and what they find beautiful and worth having. Its retrogrades, every year and a half or so, revisit old loves and old values. In the tarot Venus is the Empress, the fertile queen in her garden, and it rules the decans of the Four of Wands, the Two and Seven of Cups, the Nine of Pentacles and the Five of Swords, cards of celebration, love, delight and the wish to have. It rules Taurus and Libra, so the Hierophant and Justice carry its sense of measure and value.',
  ], [
    'Copper belongs to conjunction, the sacred marriage of Sulphur and Mercury, King and Queen, which the alchemical pictures show as lovers in a bath. Psychologically it is relationship and the pull of what we desire, which shows us who we are by what we reach for. Ask: what do I love, really, and does the way I live let it in?',
  ], ['major-03', 'alchemy/work/albedo', 'alchemy/elements/water']),
  metal('quicksilver', 'Quicksilver', 'mercury', 'The metal of Mercury: liquid, quick and shape-shifting.', 'Mercury · Wednesday · mind · movement · the go-between', [
    'Quicksilver, liquid mercury, is the only metal that runs at ordinary temperatures. It splits into beads and joins again, rises as vapour at a little heat, and dissolves gold and silver into itself. It belongs to Mercury, the messenger between gods and people, the fastest of the planets. It is the visible image of philosophical Mercury, the spirit of the Work: the go-between that carries the soul into the body and back, without which nothing can change.',
  ], [
    'In a chart Mercury shows how a person thinks, speaks, learns and trades, and its three or four retrogrades a year are famous for crossed wires and second thoughts. In the tarot Mercury is the Magician, who has all four suits on his table and turns one thing into another, and it rules the decans of the Eight of Wands, the Three of Cups, the Six of Swords and the Five and Ten of Pentacles, cards of speed, passage and exchange. It rules Gemini and Virgo, the Lovers and the Hermit.',
  ], [
    'Quicksilver belongs to solution, the dissolving that loosens fixed things so they can be remade, and to the circulation that runs through every stage. Psychologically it is the mind’s quickness and its slipperiness: the same agility that connects can also evade. Ask: what am I telling myself, and is it carrying me towards the truth or around it?',
  ], ['major-01', 'alchemy/principles/mercury', 'alchemy/work/solve-coagula', 'alchemy/elements/air']),
  metal('silver', 'Silver', 'moon', 'The metal of the Moon: pale, reflective and pure.', 'Moon · Monday · reflection · the albedo · the Queen', [
    'Silver reflects light better than any other metal, as the Moon reflects the Sun. It is the second most perfect of the seven, and it tarnishes, darkening and brightening again as the Moon waxes and wanes. The white stone, the end of the albedo, was said to turn base metals into silver. Silver belongs to the Moon and to the White Queen: the receptive, purified soul that reflects the light of spirit without claiming it.',
  ], [
    'In a chart the Moon shows a person’s needs, moods, habits and memory, what makes them feel safe. It changes sign every two or three days, which is why the Today sheet takes the day’s element from it. In the tarot the Moon is the High Priestess, keeper of the veil and the waters, and it rules the decans of the Four of Cups, the Two and Seven of Swords, the Nine of Wands and the Six of Pentacles, cards of withdrawal, waiting and give-and-take. Cancer, its sign, is the Chariot.',
  ], [
    'Silver belongs to the albedo, the whitening, when the matter washed clean after the blackening first shines. Psychologically it is reflection: seeing one’s life clearly, without the old stories, and feeling what is there. It is a stage, not the end; silver must still be warmed into gold. Ask: what have I been through that I can now look at calmly, and what does it show me?',
  ], ['major-02', 'alchemy/work/albedo', 'alchemy/principles/salt', 'alchemy/elements/water']),
];

export const WORK_INTRO: Block[] = [
  { p: [
    'The Great Work, the magnum opus, is the alchemist’s art of turning the base into the noble: lead into gold, outwardly, and a divided, unconscious person into a whole one, inwardly. It was told in colours, as the matter in the vessel turned black, then white, then yellow, then red, and in operations, steps such as burning, dissolving and distilling. The app’s Arcana sheet sets the twelve operations against the twelve signs, so the Sun works one of them each month.',
  ] },
  { h: 'Following it live', p: [
    'Open Arcana › The Great Work to see which operation each planet is working now. The Today sheet shows the Sun’s stage of the day, with a prompt from the Moon’s element.',
  ] },
];

export const WORK_ARTICLES: Article[] = [
  {
    id: 'nigredo', title: 'Nigredo, the blackening', kicker: 'The first stage: the matter breaks down, rots and goes black.',
    keywords: 'Putrefaction · death · Saturn · the crow · shadow · Death and the Tower',
    body: [{ p: [
      'The Work begins in darkness. The first matter is burned and dissolved until it turns black, and the alchemists pictured this as a crow, a skull, or a king being eaten. It is death and decay, but they insisted it was necessary: “unless the seed die, it abides alone.” Saturn and lead rule it.',
      'Inwardly, the nigredo is the time when an old way of being falls apart: loss, depression, meeting one’s shadow. Jung, who read alchemy as a map of the psyche, saw it as the start of individuation. In the tarot it is Death, the Tower and the Devil; in the sky it is a hard Saturn or Pluto transit.',
    ] }],
    see: ['alchemy/metals/lead', 'tarot/majors/major-13', 'tarot/majors/major-16', 'astrology/planets/saturn', 'alchemy/work/albedo'],
  },
  {
    id: 'albedo', title: 'Albedo, the whitening', kicker: 'The second stage: the black matter is washed until it shines white.',
    keywords: 'Ablution · purification · the Moon · silver · the dove · the Star',
    body: [{ p: [
      'After the blackness, the matter is washed again and again, until it turns white: the dove after the crow. This is the albedo, ruled by the Moon and silver. The white stone that comes at its end could, the alchemists said, turn base metals into silver.',
      'Inwardly it is the cleansing after a crisis: insight, tears, the quiet clarity that comes when the worst is over. In the tarot it is the Star pouring her waters and the Moon’s reflected light; in the sky it is the slow healing after a hard transit, often a Neptune or a Moon time.',
    ] }],
    see: ['alchemy/metals/silver', 'tarot/majors/major-17', 'tarot/majors/major-18', 'astrology/planets/moon', 'alchemy/work/citrinitas'],
  },
  {
    id: 'citrinitas', title: 'Citrinitas, the yellowing', kicker: 'The third stage: the dawn, when the white begins to turn golden.',
    keywords: 'Dawn · awakening · solar light · wisdom · the Sun card',
    body: [{ p: [
      'Some writers count only three colours, but many name a yellowing between the white and the red: the light of the dawn, when the silver of the Moon starts to take on the gold of the Sun. It is the coming of wisdom, when understanding becomes one’s own.',
      'In the tarot it is the Sun card, with its child riding into the light; in the sky, a Sun or Jupiter time when things finally make sense.',
    ] }],
    see: ['tarot/majors/major-19', 'astrology/planets/sun', 'alchemy/work/rubedo'],
  },
  {
    id: 'rubedo', title: 'Rubedo, the reddening', kicker: 'The last stage: the red stone, gold, the union of opposites.',
    keywords: 'Union · the Stone · gold · the red King · wholeness · the World',
    body: [{ p: [
      'At the end, the white matter is fired until it turns red: the Philosopher’s Stone, which turns base metals into gold and, in legend, gives long life. It is pictured as the Red King joined with the White Queen, or as the hermaphrodite, both in one body. It is the Sun and gold.',
      'Inwardly it is wholeness: spirit and body, conscious and unconscious, made one and put to work in the world. In the tarot it is the World and Judgement; in a chart, the Sun lived fully.',
    ] }],
    see: ['alchemy/metals/gold', 'tarot/majors/major-21', 'tarot/majors/major-20', 'alchemy/principles/sulphur'],
  },
  {
    id: 'solve-coagula', title: 'Solve et coagula', kicker: 'Dissolve and bind: the rhythm of the whole Work.',
    keywords: 'Dissolve · bind · Water and Earth · Temperance · repetition',
    body: [{ p: [
      'The alchemists’ shortest summary of their art is two words: solve, dissolve, and coagula, bind. The fixed is made volatile, the volatile made fixed, over and over, each time a little purer. The Devil card in some decks has the words written on his arms; Temperance pours between two cups for the same reason.',
      'In the app’s calendar the rhythm shows too: the Moon waxes and wanes, the planets go retrograde and direct, and the operations of the Work alternate between loosening (dissolution, separation) and fixing (congelation, fixation).',
    ] }],
    see: ['tarot/majors/major-14', 'tarot/majors/major-15', 'alchemy/elements/rotation', 'astrology/cycles/retrograde'],
  },
  {
    id: 'calcination', title: 'The twelve operations', kicker: 'From calcination to projection: the Work set against the zodiac.',
    keywords: 'Calcination · dissolution · separation · conjunction · fermentation · distillation · coagulation',
    body: [
      { p: [
        'Writers such as George Ripley in the fifteenth century gave the Work as a series of operations, and later tables set twelve of them against the signs, so the year itself is a Great Work. In this app they run: Aries, calcination; Taurus, congelation; Gemini, fixation; Cancer, dissolution; Leo, digestion; Virgo, distillation; Libra, sublimation; Scorpio, separation; Sagittarius, ceration; Capricorn, fermentation; Aquarius, multiplication; Pisces, projection.',
        'Notice how the elements of the signs match the work: Cancer, a water sign, dissolves; Aries, the first fire, burns; Libra, the airy balance, sublimes; Taurus, fixed earth, congeals. The Sun spends a month in each, and every planet is working one of them at any moment. Open Arcana › The Great Work to see where each stands.',
      ] },
    ],
    see: ['astrology/signs/aries', 'astrology/signs/cancer', 'astrology/signs/libra', 'astrology/signs/capricorn'],
  },
  {
    id: 'coagulation', title: 'Coagulation and fixation', kicker: 'Making it last: how the spirit becomes a body.',
    keywords: 'Fixing · Earth · Salt · Taurus · Gemini · habit',
    body: [{ p: [
      'After all the dissolving and distilling, the Work has to come back to Earth, or it is only vapour. Coagulation thickens the fluid; fixation stops the volatile from flying away. In the app’s scheme Taurus congeals and Gemini fixes. Inwardly these are the stages where an insight becomes a habit, and a feeling becomes a choice you keep making.',
    ] }],
    see: ['alchemy/principles/salt', 'alchemy/elements/earth', 'astrology/signs/taurus'],
  },
];

export const TAROT_INTRO: Block[] = [
  { p: [
    'The tarot came to occultists in the nineteenth century as a pack of playing cards, and they found alchemy already in it: four suits for four elements, a Magician at his table of elemental tools, an angel pouring between two cups. The Golden Dawn tied every card to an element, a planet or a sign, so the tarot became a picture-book of the same pattern that astrology reads in the sky and alchemy works in the vessel.',
  ] },
];

export const TAROT_ARTICLES: Article[] = [
  {
    id: 'suits', title: 'The four suits are the four elements', kicker: 'Wands Fire, Cups Water, Swords Air, Pentacles Earth.',
    keywords: 'Wands · Cups · Swords · Pentacles · the Magician’s tools · the four worlds',
    body: [
      { p: [
        'The Magician has all four on his table: the wand, the cup, the sword and the pentacle, the four elements under his hand. Each suit follows its element. Wands, which grow, are Fire: will, ambition, energy. Cups, which hold, are Water: love, feeling, dreams. Swords, which cut, are Air: thought, truth and conflict. Pentacles, the coins of the world, are Earth: work, money, the body.',
        'The numbered cards from two to ten are the decans of the signs of their element. The Two, Three and Four of Wands are the three decans of Aries; the Five, Six and Seven of Wands are Leo; the Eight, Nine and Ten are Sagittarius. So every minor card is an element in a sign, ruled by a planet: the Five of Wands is Saturn in Leo, fire struggling under weight.',
      ] },
    ],
    see: ['tarot/structure/wands', 'tarot/structure/cups', 'tarot/structure/swords', 'tarot/structure/pentacles', 'tarot/structure/decans', 'tarot/majors/major-01'],
  },
  {
    id: 'courts', title: 'The courts: element of element', kicker: 'Sixteen court cards, each an element within an element.',
    keywords: 'Knights · Queens · Kings · Pages · Fire of Water · personalities',
    body: [
      { p: [
        'Each suit has four court cards, and each court card is an element within its suit’s element. In the Golden Dawn’s scheme, followed in this app, the Knights (the Golden Dawn’s mounted Kings) are Fire, the Queens are Water, the Kings (its Princes) are Air and the Pages (its Princesses) are Earth. So the Queen of Wands is Water of Fire: warmth held and given, the heart of the fire. The Knight of Cups is Fire of Water: feeling that rides out to act. The Page of Swords is Earth of Air: an idea trying to become practical.',
        'This makes the courts easy to remember and to read: name the two elements and think how they mix. They are also people, temperaments the reader may meet or be. Settings › Tarot lets you give the fixed signs to the Knights instead, as some decks do.',
      ] },
    ],
    see: ['tarot/structure/knights', 'tarot/structure/queens', 'tarot/structure/kings', 'tarot/structure/pages', 'alchemy/elements/qualities'],
  },
  {
    id: 'aces', title: 'The Aces: roots of the elements', kicker: 'Each Ace is the whole of its element in seed.',
    keywords: 'Ace · root · Kether · beginnings · Spirit',
    body: [{ p: [
      'The Ace of each suit is a hand from a cloud holding the element’s tool: the root of the powers of Fire, Water, Air or Earth. The Golden Dawn put the four Aces in Kether, the Crown of the Tree of Life, at the pole of the heavens rather than in the zodiac, because they are the elements before they divide into signs. Drawn in a reading, an Ace is the element arriving fresh: a new start in its domain.',
    ] }],
    see: ['tarot/structure/aces', 'alchemy/elements/spirit'],
  },
  {
    id: 'elemental-trumps', title: 'The elemental trumps', kicker: 'The Fool, the Hanged Man, Judgement and the World.',
    keywords: 'Aleph · Mem · Shin · Tav · mother letters · Air Water Fire Earth',
    body: [{ p: [
      'The Hebrew alphabet has three mother letters, Aleph, Mem and Shin, which the Sefer Yetzirah gives to Air, Water and Fire. The Golden Dawn put them on three paths of the Tree of Life, and so three trumps became elemental: the Fool is Air (Aleph, the breath), the Hanged Man is Water (Mem, the waters he hangs above, upside down like a reflection), and Judgement is Fire (Shin, the tongues of flame). Earth has no mother letter, so it shares Tav, the last letter, with Saturn, and its trump is the World.',
      'These four cards are the elements at their most spiritual: the Fool’s free breath before anything begins, the Hanged Man’s surrender to the waters, the fire of Judgement that wakes the dead, and the World where all four are united.',
    ] }],
    see: ['tarot/majors/major-00', 'tarot/majors/major-12', 'tarot/majors/major-20', 'tarot/majors/major-21'],
  },
  {
    id: 'alchemical-majors', title: 'The alchemical trumps', kicker: 'The Magician, Temperance, Death, the Devil, the Star, the Sun and their kin.',
    keywords: 'Magician · Temperance · Art · Death · Devil · Lovers · Sun · Moon',
    body: [{ p: [
      'Several trumps read almost as pages from an alchemical book. The Magician, Mercury, is the alchemist at his table with the four elements. The Lovers are the royal marriage of Sulphur and Mercury, King and Queen. Death is the nigredo, the putrefaction. Temperance, which Crowley renamed Art, pours between two vessels, joins fire and water and is the mixing of opposites; it belongs to Sagittarius, the sign of ceration. The Devil holds the chains of the unrefined matter, and solve et coagula is written on his arms in some decks. The Star’s waters wash it white. The Moon is the dark journey of the albedo, the Sun the dawn of gold, and the World the completed Stone.',
      'Laid in that order, the trumps tell the Great Work as a story, which is one reason the Major Arcana are called the Fool’s Journey.',
    ] }],
    see: ['tarot/majors/major-01', 'tarot/majors/major-06', 'tarot/majors/major-14', 'tarot/majors/major-15', 'tarot/structure/fools-journey', 'alchemy/work/nigredo'],
  },
  {
    id: 'dignities', title: 'Elemental dignities in a reading', kicker: 'How the elements of the cards strengthen or weaken one another.',
    keywords: 'Elemental dignities · friendly · contrary · Golden Dawn · reading without reversals',
    body: [{ p: [
      'The Golden Dawn read a spread without reversed cards, judging each card by its neighbours’ elements instead. Cards of the same element strengthen each other a great deal. Fire and Air are friendly, as are Water and Earth: they share a quality, so they help each other. Fire and Earth, or Air and Water, share one active-or-passive quality and are neutral. Fire and Water, Air and Earth, are contrary and weaken each other.',
      'Try it with three cards: if the middle card sits between two contrary cards, it is weakened; between two friendly ones, it is strong. Majors take the element of their planet or sign: the Emperor, Aries, counts as Fire.',
    ] }],
    see: ['tarot/reading/combinations', 'alchemy/elements/rotation'],
  },
];

export const PRACTICE_INTRO: Block[] = [
  { p: [
    'The point of the correspondences is to use them. These pages turn the book into practice: your own elemental balance from your birth chart, the elements of the sky today, a method for reading any sign, planet or card across all three arts, and a quiz to fix the links in memory.',
  ] },
];

export const PRACTICE_ARTICLES: Article[] = [
  {
    id: 'my-elements', title: 'Your elements', kicker: 'The balance of Fire, Air, Water and Earth in your birth chart, and in the sky now.',
    keywords: 'Element balance · temperament · what you lack · birth chart',
    body: [
      { h: 'How it is counted', p: [
        'Each planet adds weight to the element of the sign it is in. The Sun, Moon and Ascendant count most, three each; Mercury, Venus and Mars two; Jupiter and Saturn one and a half; the outer planets half each, because they stay in a sign for years and are shared by a whole generation.',
        'The strongest element is how you tend to meet the world. The weakest is not a flaw but a direction: what you may have to bring in on purpose, and often what you come to value most. Read the alchemy of it too. An element you have plenty of is your Sulphur, your natural fire; the one you lack is what the Work asks you to make.',
      ] },
    ],
    see: ['alchemy/elements/qualities', 'astrology/reading/big-three', 'astrology/elements/polarity'],
  },
  {
    id: 'map', title: 'The connection map', kicker: 'Tap a planet, sign or element and see everything it ties to in astrology, the tarot and alchemy.',
    keywords: 'Planets · metals · signs · trumps · elements · suits · operations',
    body: [
      { h: 'How to read the map', p: [
        'The seven planets sit in the middle, the twelve signs round them, and the four elements in the corners. A line from a planet to a sign means the planet rules it: Mars rules Aries and Scorpio, so tapping Mars lights both, and through them Fire and Water. Below the map the same links are spelled out, each one a door to its page: the planet’s metal, the signs’ trumps, the elements’ suits and the operations of the Work.',
        'Try a round trip. Start at your Sun sign, follow it to its ruler, then to the ruler’s metal and trump, and back out to the other sign it rules. Every step is a correspondence the old writers used, and after a few trips the web starts to hold together in your head.',
      ] },
    ],
    see: ['alchemy/principles/as-above', 'alchemy/practice/method', 'alchemy/elements/fire'],
  },
  {
    id: 'my-work', title: 'Your chart as the Great Work', kicker: 'Saturn’s lead, the Moon’s silver, Mercury’s dawn and the Sun’s gold, where they fall in your chart.',
    keywords: 'Nigredo · albedo · citrinitas · rubedo · your Sun’s operation · birth chart',
    body: [
      { h: 'How it is read', p: [
        'Each stage of the Work has a planet: the blackening is Saturn’s, the whitening the Moon’s, the yellowing Mercury’s dawn of understanding and the reddening the Sun’s. Where each falls in your chart, by sign and house, is where that stage of the Work tends to happen for you. Your Sun’s sign also gives your own operation, one of the twelve the alchemists set against the zodiac.',
        'These are not predictions. They are places to look: a question for each stage, to carry for a week and write about.',
      ] },
    ],
    see: ['alchemy/work/nigredo', 'alchemy/work/rubedo', 'alchemy/work/calcination', 'alchemy/practice/my-elements'],
  },
  {
    id: 'method', title: 'Reading across the three arts', kicker: 'A method: from any sign, planet or card to the other two.',
    keywords: 'Method · correspondences · sign → element → suit → card → stage',
    body: [
      { h: 'From a sign', p: [
        'Take Scorpio. Its element is Water and its mode is fixed: the still, deep water. Its suit is Cups, and its decans are the Five, Six and Seven of Cups. Its trump is Death, the nigredo; its operation is separation. Its ruler is Mars, with Pluto in modern use, and Mars’s metal is iron. So Scorpio is fixed water in which iron is tempered: feeling that cuts away what is dead.',
      ] },
      { h: 'From a planet', p: [
        'Take Venus. Her metal is copper, her day Friday, her trump the Empress. She rules Taurus (earth) and Libra (air), so she works through the body and the senses and through balance and relationship. In alchemy she is the attraction that draws opposites to their marriage.',
      ] },
      { h: 'From a card', p: [
        'Take the Three of Swords. Swords are Air; three is the first decan of Libra, ruled by Saturn. So it is Saturn in Libra in the element of Air: a hard truth about a relationship, the heaviness of a decision made. In the Work it is separation: the sword divides so that each part can be purified.',
      ] },
      { h: 'Make it a habit', p: [
        'Each day, take the Moon’s sign from the Today sheet and run it through these steps. In a week you will have met all four elements; in a month, most of the signs. The quiz checks what has stuck.',
      ] },
    ],
    see: ['astrology/signs/scorpio', 'astrology/planets/venus', 'tarot/swords/swords-03', 'alchemy/practice/quiz'],
  },
  {
    id: 'flashcards', title: 'Flashcards: the chains', kicker: 'Each card shows part of a chain, sign to element to trump to planet to metal, and asks for the next link.',
    keywords: 'Flashcards · spaced repetition · memory · chains',
    body: [
      { p: [
        'A hundred cards, in chains: each sign leads to its element, its trump, its ruling planet and that planet’s metal; each element leads to its qualities, its suit, its court rank and its trump; and each numbered card from Two to Ten leads to its decan, a planet in a sign. A card shows the chain so far and asks for the next link. Say it to yourself, turn the card, and say how it went.',
        'Cards you know come back less often: after a day, three days, a week, two weeks, a month. Ones you miss come back the same day. Eight new cards a day, and a few minutes is enough. The decans come last, once the chains are under way.',
      ] },
    ],
    see: ['alchemy/practice/map', 'alchemy/practice/quiz', 'alchemy/lessons/together'],
  },
  {
    id: 'quiz', title: 'Quiz: the correspondences', kicker: 'Match signs, elements, suits, trumps, metals and stages until they stick.',
    keywords: 'Quiz · flashcards · practice · memory',
    body: [
      { p: [
        'Each question asks for one link: a sign’s element, an element’s suit, a planet’s metal, a sign’s trump or its stage of the Work, a court card’s elements. Answer and the app shows the right one with the reason. Your best streak is kept on this device.',
      ] },
    ],
    see: ['alchemy/practice/method', 'alchemy/elements/fire', 'alchemy/tarot/courts'],
  },
];

// ---------- the guided path: five short lessons, each ending with a check ----------
export const LESSONS_INTRO: Block[] = [
  { p: [
    'Ten short lessons that tie the three arts together, one step at a time. The first five lay the ground: the elements, then the signs, the cards, the planets and their metals, and the Work. The next five put it to use: reading cards together, the decans, the planetary days and hours, your own chart, and a whole reading. Each ends with three questions. Get two right and the next lesson opens; you can take the check again as often as you like.',
  ] },
];
/** The quiz questions each lesson's check draws from, by the position of their makers in alchemy-view's MAKERS. */
export const LESSON_CHECKS: Record<string, number[]> = { elements: [6, 6, 6], signs: [0, 0, 0], cards: [1, 8, 5], metals: [2, 2, 2], work: [4, 4, 4], spreads: [9, 9, 9], decans: [7, 7, 7], hours: [10, 2, 10], chart: [0, 11, 11], together: [12, 3, 5] };
/** The recap at the end of the path: every lesson, the weakest links, and the practice calendar. */
export const RECAP_ARTICLE: Article = {
  id: 'recap', title: 'Your recap and practice calendar', kicker: 'All ten lessons at a glance, the links you miss most, and the days you have practised.',
  keywords: 'Review · scores · weak spots · calendar',
  body: [
    { p: ['Each lesson’s idea in a line, with your best score. Below them, the links you get wrong most often across the checks, the quiz and the flashcards, each with a page to review it on; and a calendar of the days you have practised, coloured by the element you wrote about.'] },
  ],
  see: ['alchemy/practice/flashcards', 'alchemy/practice/quiz', 'alchemy/lessons/elements'],
};
export const LESSON_ARTICLES: Article[] = [
  {
    id: 'elements', title: '1. The four elements', kicker: 'Fire, Air, Water and Earth, and the two pairs of qualities they are made from.',
    keywords: 'Hot · cold · wet · dry · opposites · neighbours',
    body: [
      { h: 'The idea', p: [
        'Everything, the old writers said, is made of four elements in different proportions. Each element is a pair of qualities: Fire is hot and dry, Air hot and wet, Water cold and wet, Earth cold and dry. Two elements that share a quality are neighbours and can turn into one another; two that share none, Fire and Water, Air and Earth, are opposites.',
        'That is the whole alphabet. Astrology spells the signs with it, the tarot spells its suits with it, and alchemy works by changing one quality at a time.',
      ] },
      { h: 'Try it', p: ['Tap each element on the wheel on the Alchemy front page and read its qualities. Then take the check below.'] },
    ],
    see: ['alchemy/elements/qualities', 'alchemy/elements/fire', 'alchemy/elements/rotation'],
  },
  {
    id: 'signs', title: '2. The elements in the zodiac', kicker: 'Twelve signs, three for each element.',
    keywords: 'Triplicities · Aries Leo Sagittarius · Cancer Scorpio Pisces',
    body: [
      { h: 'The idea', p: [
        'The zodiac runs Fire, Earth, Air, Water, four times round: Aries is Fire, Taurus Earth, Gemini Air, Cancer Water, then Leo Fire again, and so on. So each element has three signs, which share a temperament: the fire signs act, the earth signs build, the air signs think and connect, the water signs feel.',
        'Your own chart is a mix of the four. The Your elements page counts it for you.',
      ] },
      { h: 'Try it', p: ['Find your Sun, Moon and Ascendant signs and name their elements. Then take the check.'] },
    ],
    see: ['astrology/elements/fire', 'alchemy/practice/my-elements', 'astrology/signs/aries'],
  },
  {
    id: 'cards', title: '3. The elements in the tarot', kicker: 'Four suits, four court ranks, four elemental trumps.',
    keywords: 'Wands · Cups · Swords · Pentacles · courts · Aces',
    body: [
      { h: 'The idea', p: [
        'Each suit is an element: Wands Fire, Cups Water, Swords Air, Pentacles Earth. Each court rank is an element too, so every court card is an element of an element: the Queen of Wands is the watery part of Fire. And four trumps carry the elements themselves: the Fool Air, the Hanged Man Water, Judgement Fire, the World Earth.',
        'This is the bridge between a reading and a chart: a spread full of Cups is a watery question, just as a chart full of water signs is a watery life.',
      ] },
      { h: 'Try it', p: ['Draw a three-card spread and open “Read this spread as alchemy” under it. Then take the check.'] },
    ],
    see: ['alchemy/tarot/suits', 'alchemy/tarot/courts', 'alchemy/tarot/elemental-trumps'],
  },
  {
    id: 'metals', title: '4. The planets and their metals', kicker: 'Seven planets, seven metals, seven days of the week.',
    keywords: 'Lead · tin · iron · gold · copper · quicksilver · silver',
    body: [
      { h: 'The idea', p: [
        'As above, so below: each of the seven planets the ancients could see rules a metal. Saturn lead, Jupiter tin, Mars iron, the Sun gold, Venus copper, Mercury quicksilver, the Moon silver. They also rule the days of the week, which is why Saturday is Saturn’s day and Monday the Moon’s.',
        'Each planet also rules one or two signs, and so their elements: Mars rules Aries and Scorpio, so it works through Fire and Water. The connection map shows every one of these links at a tap.',
      ] },
      { h: 'Try it', p: ['Open the connection map and tap each planet in turn. Then take the check.'] },
    ],
    see: ['alchemy/practice/map', 'alchemy/metals/lead', 'alchemy/metals/gold'],
  },
  {
    id: 'work', title: '5. The Great Work', kicker: 'Black, white, yellow, red: the stages of transformation, and the Sun’s twelve operations.',
    keywords: 'Nigredo · albedo · citrinitas · rubedo · calcination · solution',
    body: [
      { h: 'The idea', p: [
        'Alchemy tells transformation in four colours. The blackening breaks the old form down; the whitening washes it clean; the yellowing is the dawn of understanding; the reddening fixes the new form so that it lasts. Later writers set twelve operations against the signs, so the Sun works through all twelve in a year: calcination in Aries, dissolution in Cancer, and so on.',
        'Every element has its part. Fire calcines, Water dissolves, Air lifts and distils, Earth fixes. Your own chart can be read as the Work too.',
      ] },
      { h: 'Try it', p: ['Read Your chart as the Great Work, and the Sun’s stage on the Today sheet. Then take the last check.'] },
    ],
    see: ['alchemy/practice/my-work', 'alchemy/work/calcination', 'alchemy/work/nigredo'],
  },
  {
    id: 'spreads', title: '6. Cards together: elemental dignities', kicker: 'In a spread, each card is strengthened or weakened by the elements beside it.',
    keywords: 'Dignified · ill dignified · friendly · contrary',
    body: [
      { h: 'The idea', p: [
        'The Golden Dawn read a card through its neighbours. Two cards of the same element strengthen each other. Elements that share the active quality are friendly: Fire with Air (both hot), Water with Earth (both cold). Elements that share only the passive quality are neutral: Fire with Earth (both dry), Air with Water (both wet). Opposites share nothing and weaken each other: Fire against Water, Air against Earth.',
        'A well-dignified card speaks at full strength; an ill-dignified one is blocked, late, or turned to its shadow. Trumps of the planets sit easily anywhere.',
      ] },
      { h: 'Try it', p: ['Open the dignities demo and swap the cards until the middle one is ill dignified, then well dignified. Then take the check.'] },
    ],
    see: ['alchemy/tarot/dignities', 'alchemy/elements/qualities', 'alchemy/tarot/suits'],
  },
  {
    id: 'decans', title: '7. The decans: the zodiac in the small cards', kicker: 'Thirty-six slices of ten degrees, one for each numbered card from Two to Ten.',
    keywords: 'Decans · faces · Two to Ten · Chaldean order',
    body: [
      { h: 'The idea', p: [
        'Each sign is cut into three decans of ten degrees, and each decan is one numbered card of the sign’s own suit. Aries is Fire, so its decans are the Two, Three and Four of Wands; Taurus is Earth, so the Five, Six and Seven of Pentacles follow, and so on round the year. The Aces stand above the zodiac as the roots of the elements.',
        'Each decan also has a planetary ruler, taken in the old Chaldean order (Saturn, Jupiter, Mars, the Sun, Venus, Mercury, the Moon) starting with Mars at the first degree of Aries. So the Two of Wands is Mars in Aries: will, at its rawest. A card’s number, suit, sign and planet all tell the same story.',
      ] },
      { h: 'Try it', p: ['Open any numbered card from Two to Ten and read its decan line. Then take the check.'] },
    ],
    see: ['tarot/structure/decans', 'alchemy/tarot/aces', 'alchemy/tarot/suits'],
  },
  {
    id: 'hours', title: '8. The planetary days and hours', kicker: 'Each day and each hour belongs to one of the seven planets, and so to its metal.',
    keywords: 'Days of the week · planetary hours · timing',
    body: [
      { h: 'The idea', p: [
        'The week is the seven planets: Sunday the Sun, Monday the Moon, Tuesday Mars, Wednesday Mercury, Thursday Jupiter, Friday Venus, Saturday Saturn. The day’s planet also rules its first hour after sunrise, and the hours then follow the Chaldean order. Daylight is cut into twelve hours and the night into twelve more, so the hours are longer in summer days and shorter in winter ones.',
        'Alchemists timed their work by them: iron things in Mars’s hour, gold in the Sun’s. You can too: start something lasting in Saturn’s hour, a hard conversation in Mars’s, a letter in Mercury’s.',
      ] },
      { h: 'Try it', p: ['Look at the Today sheet: it shows the planet of this hour, of the day, and their metals. Then take the check.'] },
    ],
    see: ['alchemy/metals/iron', 'alchemy/metals/gold', 'alchemy/principles/as-above'],
  },
  {
    id: 'chart', title: '9. Reading your own chart', kicker: 'Your Sun, Moon and Ascendant, their elements, and the planets that rule them.',
    keywords: 'Big three · rulers · elemental balance',
    body: [
      { h: 'The idea', p: [
        'Start with three points: the Sun (what you are becoming), the Moon (what you need), the Ascendant (how you meet the world). Name each one’s sign and element. Then follow each sign to its ruling planet: a Leo Sun is ruled by the Sun itself, a Cancer Moon by the Moon, a Virgo Ascendant by Mercury. Where those rulers stand tells you where that part of you does its work.',
        'Then count the elements across the whole chart. The element you have most of is your native tongue; the one you lack is the one to practise. That missing element is the first ingredient the Work asks you to add.',
      ] },
      { h: 'Try it', p: ['Open Your elements and Your chart as the Great Work. Name your Sun’s ruler. Then take the check.'] },
    ],
    see: ['alchemy/practice/my-elements', 'alchemy/practice/my-work', 'astrology/signs/leo'],
  },
  {
    id: 'together', title: '10. A whole reading across the three arts', kicker: 'From a card to its sign, planet, element and metal, and back again.',
    keywords: 'Synthesis · chains · method',
    body: [
      { h: 'The idea', p: [
        'Every card, sign and planet is a door into the others. Take Strength: it is Leo, so Fire, ruled by the Sun, whose metal is gold, and the Sun’s work in Leo is digestion, slow cooking until a thing is ripe. A reading that turns up Strength is asking about courage, warmth and patience, all at once.',
        'Read a spread this way: name each card’s element, see how they meet, follow the trumps to their signs and planets, and ask which stage of the Work the question is in. Then look at the sky today and your own chart: if they share an element with the cards, that is where the reading lands.',
      ] },
      { h: 'Try it', p: ['Draw three cards, follow each one along its chain, and write what you find in the practice log on Today. Then take the last check.'] },
    ],
    see: ['alchemy/practice/method', 'alchemy/practice/flashcards', 'alchemy/practice/map'],
  },
];
