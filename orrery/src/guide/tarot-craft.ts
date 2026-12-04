// The tarot guide beyond the single cards: how to read, the spreads, the structure of the deck and its history.
import type { Article, Block, SpreadGuide } from './types';

// ---- how to read ----

export const HOWTO_INTRO: Block[] = [
  { p: [
    'Reading tarot is a practice of attention. You ask a question, lay out a few pictures, and then look hard at what is in front of you: who is in each scene, what they are doing, which way they face, what repeats across the table. The discipline is in the looking. Most of what a good reader does is notice things, name them plainly, and put them in an order that makes sense of the question.',
    'It helps to be clear about what the cards can and cannot do. Tarot is a mirror and a structured way to think. Seventy-eight images cover most of what happens to people, and drawing some of them at random forces you to consider your situation from angles you would not have chosen. That is useful, and at times startling. It is not a verdict. The cards do not know the future, and nothing in a spread removes your freedom to act or your responsibility for what you do. A reading is best treated as a conversation with a well-stocked symbolic language, and its worth is measured by what you understand afterwards.',
    'This guide is for anyone who wants to read with care: the beginner with a first deck, the reader who knows the meanings but freezes at a ten-card spread, and the experienced hand who wants the Golden Dawn correspondences set out in one place. It follows the Rider-Waite-Smith pictures and the attributions this app uses throughout. Start with the method for a single card, practise on one card a day, and add the rest as you need it.',
  ] },
];

export const HOWTO: Article[] = [
  {
    id: 'preparing', title: 'Preparing to read',
    kicker: 'Clear a space, mix the cards thoroughly, and settle your mind on one question before you draw.',
    keywords: 'Space · shuffling · cutting · significator',
    body: [
      { h: 'A place and a moment', p: [
        'No ritual is required, but a little ceremony does real work: it marks the reading off from the rest of the day and slows you down. A cleared table, a cloth to protect the cards and enough light to see the pictures are all you need. Some readers light a candle or sit quietly for a minute first. What matters is that you are not also watching a screen or half in an argument. Decide on the question and the spread before you touch the deck, so that the shuffle has something to carry.',
      ] },
      { h: 'Shuffling and cutting', p: [
        'There are three common shuffles. The overhand shuffle, dropping small packets from one hand into the other, is gentle on the cards and suits large decks, though it mixes slowly, so keep going for a good minute. The riffle, as used with playing cards, mixes fast and thoroughly but bends the stock and is hard on a deck you care about. The wash spreads all the cards face down on the table and stirs them with both hands before gathering them up. It is the most thorough of the three, and the natural choice if you read reversals, since it turns cards end over end.',
        'Cutting is the traditional close: the deck is divided into two or three piles, often with the left hand, and restacked in a different order. When you read for someone else, having them shuffle or cut gives them a hand in the draw.',
      ] },
      { h: 'A significator', p: [
        'Older methods begin by choosing a card to stand for the person asking, usually a court card matched by age and temperament, or by the element of their Sun sign. It is laid down first and the reading built around it. The practice is optional and many modern readers leave it out, because it removes a card that might have had something to say.',
      ] },
      { h: 'How this app draws', p: [
        'The app shuffles with your device’s cryptographic random source, the same generator used for security keys, so each draw is as unpredictable as a well-washed deck. It also records the sky at the moment of the draw, which lets you see which planets stood on each drawn card when it came up. The preparation that counts is still yours: the question, and the attention you bring to it.',
      ] },
    ],
    see: ['tarot/reading/question', 'tarot/reading/laying-out', 'tarot/structure/pages', 'tarot/structure/decans'],
  },
  {
    id: 'question', title: 'Asking the question',
    kicker: 'An open, well-framed question gets a reading you can use. A closed one gets a coin toss.',
    keywords: 'Open questions · scope · time frame · charged topics',
    body: [
      { h: 'Open and closed', p: [
        'A closed question asks for yes or no: will I get the job, does she love me. The cards are pictures of situations and do not answer in that form, so a reader ends up forcing a verdict out of an image that was showing something richer. An open question asks what, how or where: what should I understand about this application, how can I approach this conversation, where is my effort best spent. It gives each card room to describe something.',
        'The most useful change is to move the question from another person’s behaviour, or from fate, to your own view and choices. “Will he come back” becomes “what do I need to see about this relationship”, or “what is my part in how it ended”. “Will I be rich” becomes “what is my relationship with money at present, and what would improve it”. The second form of each can actually be answered, and it leaves you with something to do.',
      ] },
      { h: 'Scope and time frame', p: [
        'Ask about one thing. A question that tries to cover work, love and a house move at once produces a spread nobody can read. If several matters press on you, read for each in turn, or use a spread built for a survey, such as the twelve houses.',
        'Give the question a horizon. “How will this project go over the next three months” is easier to read, and easier to check afterwards, than “how will my career turn out”. Most readers find the cards speak best about the next few weeks or months and about the present state of things. The further out you ask, the more the answer depends on choices not yet made.',
      ] },
      { h: 'Charged topics', p: [
        'Reading for yourself is hardest when you care most. When you badly want a particular answer, you will find it in almost any card, or dread its opposite in every card. There are a few remedies. Write the question down before you draw, and write your interpretation before you let yourself react to it. Read each card as you would for a stranger who had asked the same thing. If the matter is too raw, wait a day, or ask a reader you trust to lay the cards for you.',
      ] },
    ],
    see: ['tarot/reading/ethics', 'tarot/reading/timing', 'tarot/spreads/houses', 'tarot/spreads/choice'],
  },
  {
    id: 'laying-out', title: 'Laying out the cards',
    kicker: 'Fit the spread to the question, then read the whole table before any single card.',
    keywords: 'Choosing a spread · turning the cards · the overview',
    body: [
      { h: 'Choosing a spread', p: [
        'A spread is a set of questions arranged in space: each position asks one thing, and the card that lands there answers it. Choose the smallest spread that covers what you asked. One card suits a daily draw or a single plain question. Three cards suit most things. A decision between two options wants the two paths spread, a question about another person the relationship spread, and a tangled situation with history behind it earns the Celtic Cross. Large spreads are not more accurate. They give more detail and demand more skill in weaving it together.',
      ] },
      { h: 'Face down or face up', p: [
        'You can lay every card face down and turn them one at a time, reading as you go, or turn them all at once. Turning singly keeps your attention on each position and builds the story step by step, which helps beginners. Laying everything face up lets you see the pattern at once, and most experienced readers prefer it. Whichever you choose, turn the cards in the numbered order of the spread, and turn them sideways like the page of a book, not end over end, so that upright and reversed stay as they were dealt.',
      ] },
      { h: 'The whole table first', p: [
        'Before interpreting anything, take stock. Count the Major Arcana: two or three in ten cards is ordinary, while five or more suggests the matter is larger than everyday management and partly out of your hands. Notice which suit dominates and which is missing. A table full of Swords with no Cups describes a problem being thought about and not felt. Look for repeated numbers, since three Fives mean disruption across the board. Count the court cards, which often show other people, or too many voices. See how many cards are reversed. Then look at the figures themselves: who faces whom, who has turned their back, where the gazes lead. A Knight riding toward the outcome card says something different from one riding away from it.',
        'This survey takes a minute and gives you the tone of the reading before a single meaning has been recalled. The individual cards then fill in a shape you already hold.',
      ] },
    ],
    see: ['tarot/reading/reading-a-card', 'tarot/reading/combinations', 'tarot/spreads/three', 'tarot/spreads/celtic'],
  },
  {
    id: 'reading-a-card', title: 'Reading a single card',
    kicker: 'Five steps, in order: picture, number and suit, tradition, position, and one plain sentence.',
    keywords: 'Picture · number · suit · position · plain speech',
    body: [
      { h: 'The five steps', p: [
        'First, look at the picture. Describe it to yourself as if to someone who cannot see it: who is there, what they are doing, the weather, the direction of travel, what your eye goes to first. The Rider-Waite-Smith deck was drawn to be read this way, and what strikes you today is often the point.',
        'Second, name the number and the suit. The suit gives the area of life and its element: Wands for will, Cups for feeling, Swords for thought, Pentacles for material things. The number gives the stage: Aces begin, Fives disturb, Tens complete. Between them these two facts tell you most of what a numbered card means before you remember anything else.',
        'Third, recall the traditional meaning, the keywords you have learnt or looked up. Tradition corrects impressions that are only your mood.',
        'Fourth, place the card in its position. The same card means different things as the past, as an obstacle and as advice. Ask the position’s question and let the card answer that question and no other.',
        'Fifth, say it in one plain sentence, addressed to the question. If you cannot, go back to the picture.',
      ] },
      { h: 'A worked example', p: [
        'Suppose the question is how to handle leaving a job that has gone sour, and the Six of Swords falls in the position “What helps”.',
        'The picture: a ferryman poles a boat carrying a hunched woman and a child toward a far shore. The water to the right of the boat is rippled and to the left smooth. Nobody looks back, and nobody is rejoicing either. Number and suit: a Six, the point of restored balance after the trouble of the Five, in the suit of Air, the mind. Tradition: transition, moving on, calmer waters. The Golden Dawn called the card Earned Success and gave it to Mercury in Aquarius, which adds the sense of a problem solved by thinking it through. Position: this is what helps, so it is not telling you whether to go but how to go well.',
        'The sentence: what helps is a quiet, planned departure, letting someone else steer part of the way, and accepting that relief will come gradually, not all at once.',
      ] },
      { h: 'When a card will not speak', p: [
        'Stay with the picture. Ask what the figure would say if it could, or what happens in the scene a minute later. Then go to the next card and come back, since a neighbour often explains what a card alone would not.',
      ] },
    ],
    see: ['tarot/swords/swords-06', 'tarot/structure/sixes', 'tarot/structure/swords', 'tarot/reading/combinations'],
  },
  {
    id: 'reversals', title: 'Reversed cards',
    kicker: 'A reversed card is the same card under some difficulty. Decide how you read that, and stay with your decision.',
    keywords: 'Blocked · inward · excess or deficit · release or delay',
    body: [
      { h: 'Four ways of reading them', p: [
        'A card that lands upside down is not simply its opposite. Readers use four main approaches. The first reads the card as blocked: its quality is present but cannot get through, so the Ace of Wands reversed is a spark that will not catch. The second reads it as turned inward: the Three of Cups reversed becomes private gladness in place of a party, and the Emperor reversed a struggle for self-command more than authority over others. The third reads excess or deficit, too much or too little of the upright quality: the Four of Pentacles reversed is either miserliness or a loosened grip. The fourth, used mainly for the hard cards, reads release or delay: the Ten of Swords reversed is the worst already past, the Eight of Swords reversed the bonds coming off, the Sun reversed a happiness postponed.',
      ] },
      { h: 'Choose and keep to it', p: [
        'Each of these is defensible, and the short reversed texts in this app draw on all four, taking whichever fits the card best. What does not work is deciding after the cards are down, picking for each reversal whichever sense you would like. Settle your approach before you shuffle. Beginners often do well with a single rule, such as “reversed means the quality is blocked or delayed”, applied without exception for a few months. The position and the question will then tell you which shade is meant. Remember too that a reversal changes the picture: figures hang, cups spill, the sword points down. Looking at the inverted image often suggests the reading.',
      ] },
      { h: 'Reading without reversals', p: [
        'Many skilled readers never use them. The Golden Dawn’s own method relied on elemental dignities: a card is strengthened or weakened by its neighbours. Fire and Air support one another, as do Water and Earth. Fire and Water are contrary, and so are Air and Earth. A card flanked by contrary elements is ill-dignified and shows its weaker or more troubled side, much as a reversal would, while friendly neighbours bring out its best. Every card already has a difficult face as well as a good one, and context decides which you are seeing.',
        'The app has an “Include reversed cards” switch. Turn it off and every card is dealt upright, and you read the shadows from position and neighbours. Turn it on and roughly half the cards will arrive reversed. Neither way is more authentic. Pick one and practise it.',
      ] },
    ],
    see: ['tarot/reading/combinations', 'tarot/reading/reading-a-card', 'astrology/elements/fire', 'astrology/elements/water'],
  },
  {
    id: 'combinations', title: 'Cards in combination',
    kicker: 'Meaning lives between the cards as much as in them: pairs, repeats, majorities and elemental neighbours.',
    keywords: 'Pairs · repeated numbers · suit majorities · elemental dignities',
    body: [
      { h: 'Pairs, triplets and repeats', p: [
        'Two cards side by side qualify each other. The Three of Swords beside the Star is grief that is healing. Beside the Seven of Swords it is grief that came from a deceit. Read a pair as one statement, with one card as the subject and the other as what is said about it.',
        'Repeated numbers lift a theme above any single card. Several Aces mean new starts on every front. Several Fives mean a period of strain and contest. Several Tens say that things are finishing and the load is at its heaviest.',
      ] },
      { h: 'Majorities, absences and Majors', p: [
        'The suit that fills the table names the ground the matter is being fought on, whatever the question said. A reading about love that comes up mostly Pentacles is about money, housing or the practical terms of the relationship. The missing suit matters as much: no Wands, no drive, and no Cups, no heart in it.',
        'Major Arcana carry more weight than Minors and are read as the larger forces at work. When two Majors bracket a run of Minors, they frame it: the Minors show the day-to-day events, and the Majors show what those events are in aid of.',
      ] },
      { h: 'Elemental dignities', p: [
        'Each card has an element, by suit or by its Golden Dawn attribution. Fire and Air are friendly and strengthen one another. Water and Earth are friendly. Fire and Water are contrary and weaken each other, and so are Air and Earth. The remaining pairings, Fire with Earth and Air with Water, are neutral and mildly supportive. A card between two friends is at full strength, one between two contraries is much reduced, and a card with a friend on one side and a contrary on the other pulls toward the friend.',
        'An example, on a stalled search for work: Five of Pentacles, Knight of Swords, Six of Wands. The Knight in the middle is Air, quick thinking and a direct approach. On his left stands Earth, contrary to Air: the lean time behind you drags on him, and the hardship has dented the confidence the Knight needs. On his right stands Fire, friendly to Air: the recognition ahead feeds him. Read together, the sharp, energetic approach is the right one, it works best when it faces forward and does not keep arguing with the past. The picture shows the risk, since the Knight charges to the left, back toward the Five.',
      ] },
    ],
    see: ['tarot/reading/reversals', 'tarot/reading/laying-out', 'tarot/structure/fives', 'astrology/elements/air', 'astrology/elements/earth'],
  },
  {
    id: 'timing', title: 'Timing',
    kicker: 'The cards are better at describing conditions than naming dates. The traditional methods are worth knowing all the same.',
    keywords: 'Seasons · units of time · decans · conditions',
    body: [
      { h: 'An honest limit', p: [
        'When is the question readers are most often asked and can least reliably answer. No timing method has a record that would justify planning your life around it, and the traditional schemes disagree with each other. Treat what follows as ways of thinking about pace and season, and say as much to anyone you read for.',
      ] },
      { h: 'Traditional methods', p: [
        'The simplest scheme gives each suit a season. In one common version, which follows the cardinal signs, Wands belong to spring, which opens with Aries, Cups to summer and Cancer, Swords to autumn and Libra, and Pentacles to winter and Capricorn.',
        'A second scheme treats the number on the card as a count and the suit as the unit. A common version reads Wands as days, Swords as weeks, Cups as months and Pentacles as years, so the Three of Cups suggests three months. Versions differ here too. What they share is a sound instinct about pace: Fire moves fastest and Earth slowest.',
        'The most exact scheme is the Golden Dawn’s. Each numbered card from Two to Ten holds one decan, ten degrees of the zodiac, which the Sun crosses in about ten days. The Two of Wands is the first decan of Aries, roughly the ten days after the spring equinox. The Ten of Cups is the last decan of Pisces, the ten days before it. Each Knight, Queen and King holds thirty degrees, from 20 degrees of one sign to 20 degrees of the next, about a month. Aces and Pages are not given degrees. This app can show these spans against the live sky, so you can see when the Sun, the Moon or any planet is passing through a card’s part of the zodiac.',
      ] },
      { h: 'Conditions, not dates', p: [
        'The more useful answer to when is usually a condition. The Eight of Wands says that once things start they will move quickly. The Seven of Pentacles says not before the work has ripened. The Hanged Man says not while you are still pushing, and the Four of Swords says after you have rested. Phrase timing this way and it becomes something a person can act on and check: “when the paperwork is settled”, not “on the fourteenth”. If you do offer a period, give it as a season or a span, and say plainly that it is a traditional association and not a forecast.',
      ] },
    ],
    see: ['tarot/structure/decans', 'astrology/dignities/faces', 'astrology/cycles/transits', 'tarot/reading/question'],
  },
  {
    id: 'ethics', title: 'Reading responsibly',
    kicker: 'A reading touches what people care about most. Handle it with consent, honesty and a sense of your limits.',
    keywords: 'Consent · limits · fear · dependency · confidentiality',
    body: [
      { h: 'Consent and third parties', p: [
        'Read for people who have asked. The harder case is the absent third party: the partner, the former partner, the colleague. You can always read about the asker’s side of a relationship. Reading to find out what someone else privately thinks or does is a kind of spying on a person who has not agreed to it, and it produces guesses that are then treated as facts. Turn such questions back toward the person in front of you: what do you need to understand about this, and what can you do.',
      ] },
      { h: 'Health, law and money', p: [
        'The cards are not a diagnostic tool and a reader is not a doctor, a solicitor or a financial adviser. Do not read to find out whether someone is ill, pregnant or dying, whether to take or stop a treatment, how a court case will end, or where to put savings. You may read about how someone is coping with such a situation, and what support they need, while saying clearly that the decision belongs with a qualified professional. If someone seems in real distress or danger, put the cards down and help them reach a person who can properly help.',
      ] },
      { h: 'Not frightening people', p: [
        'Never predict death, illness, accident or betrayal. No one can know such things from a card, and a frightening sentence stays with the hearer for years. The two cards people fear most need plain explanation. Death is the card of endings and change: a chapter closing, a role outgrown. It is not read as a physical death. The Tower is the sudden collapse of something that was unsound, often a belief or an arrangement that could not have lasted, and it clears the ground. Give difficult cards honestly, without softening them into nothing, and always alongside what the person can do.',
      ] },
      { h: 'Dependency and discretion', p: [
        'Tarot is meant to strengthen someone’s own judgement. If a person, or you yourself, cannot make a small decision without drawing a card, or keeps asking the same question hoping for a different answer, the practice has turned from reflection into anxiety. One reading on a question is enough until the situation has changed.',
        'Reading for yourself calls for the same honesty you would offer anyone else, and the same kindness. What you hear in a reading for another person is confidential. Do not repeat it, and do not bring it up later unless they do.',
      ] },
    ],
    see: ['tarot/majors/major-13', 'tarot/majors/major-16', 'tarot/reading/question', 'tarot/reading/practice'],
  },
  {
    id: 'practice', title: 'Building a practice',
    kicker: 'Skill comes from small, regular work: a card a day, a written record, and checking what you said.',
    keywords: 'Daily card · journal · study · review',
    body: [
      { h: 'A card a day', p: [
        'Draw one card each morning and write two or three lines: what the picture shows, what you take it to mean, what you expect of the day. In the evening add a line on what actually happened. This is the most effective exercise there is. It teaches the cards through your own life in place of a book’s keywords, and within a few months each card has memories attached. The app’s date pages keep the card of the day and your journal entry together, so the record builds itself and you can turn back to any date.',
      ] },
      { h: 'Keeping a record', p: [
        'Write down every proper reading: the date, the question exactly as asked, the spread, the cards and their positions, and your interpretation in a few sentences. Then go back to it. Check a reading after a month, or when the matter has resolved, and note where you were right, where you were wrong, and where the card was right and you misread it. This review is what separates a reader who improves from one who repeats the same habits for twenty years. It also keeps you modest about prediction, which is healthy.',
      ] },
      { h: 'One card a week', p: [
        'Alongside the daily draw, take one card for a week of study. Look at the picture until you can describe it with your eyes shut. Read its entry here, with its number, its suit and its astrology. Compare it with the cards on either side in its suit, and with the same number in the other suits. Notice where it turns up in your week. At that rate the whole deck takes a year and a half, and you will know it far better than by reading it through in a fortnight.',
      ] },
      { h: 'Learn the system', p: [
        'Seventy-eight separate lists of keywords are hard to hold in the head, and they are unnecessary. The fifty-six Minor cards are built from a small set of parts: four suits, ten numbers and four court ranks. Learn what Cups are and what a Five is, and you can work out the Five of Cups, then check yourself against the picture. The structure section of this guide sets out each suit, number and rank in turn. With the system in place the meanings stop being things you memorise and become things you can reason out, and that is what lets you keep reading when the remembered keyword does not fit the question.',
      ] },
    ],
    see: ['tarot/spreads/one', 'tarot/reading/reading-a-card', 'tarot/structure/wands', 'tarot/structure/aces', 'tarot/structure/pages'],
  },
];

// ---- the spreads ----

export const SPREAD_GUIDES: Record<string, SpreadGuide> = {
  one: {
    kicker: 'A single card for a single moment: the daily draw, and the quickest honest answer.',
    body: [
      { h: 'When to use it', p: [
        'Use one card for the day ahead, for a plain question that needs a nudge more than an analysis, or to sum up a longer reading at its close. It is also the best training there is, because one card gives you nowhere to hide. There are no neighbours to lean on, so you have to read what is in the picture.',
      ] },
      { h: 'How to read it', p: [
        'Ask something the card can answer in a sentence: what should I keep in mind today, what am I not seeing here, what would help. Then go through the five steps: picture, number and suit, tradition, position, plain sentence. With a single card the picture matters most. Notice the first detail your eye lands on and start from there. Resist drawing a second card to explain the first. If the card puzzles you, write it down and look again in the evening, when the day has supplied its own commentary.',
      ] },
      { h: 'Variations', p: [
        'Some readers draw one card and then take the card from the bottom of the deck as the undercurrent, the thing beneath the day. Others ask the same question each morning for a week and read the seven cards together at the end.',
      ] },
    ],
    positions: [
      'What this moment asks you to notice. Read it as a theme or a piece of advice for the day or the question in hand, and not as a forecast of events.',
    ],
    tip: 'You draw the Four of Swords before a crowded day. The knight lies at rest in a quiet chapel. The plain sentence is: protect one pause today, and do not fill it. In the evening, note whether you did.',
  },
  three: {
    kicker: 'Past, present and future: the shortest spread that tells a story.',
    body: [
      { h: 'When to use it', p: [
        'Three cards answer most questions. The line gives you where a matter came from, where it stands and where it tends, which is usually what a person wants to know. Use it when a single card is too little and a large spread would be more than the question deserves.',
      ] },
      { h: 'How to read it', p: [
        'Read left to right as one sentence. The past card is cause, the present card is the situation as it is, and the future card is the direction things are taking if nothing changes. Before interpreting, look across the three. A rise in number or a brightening in mood shows improvement, and the reverse shows a decline. Notice whether the figures face toward the future card or away from it. The centre card is the hinge: it is where you stand and the only place you can act. If the future card is unwelcome, go back to the present card and ask what it suggests you do differently.',
      ] },
      { h: 'Variations', p: [
        'The same three places can be renamed to suit the question: situation, obstacle, advice, or what to keep, what to release, what to begin. Decide the names before you draw.',
      ] },
    ],
    positions: [
      'What has led here: the events, choices or habits behind the present situation that are still shaping it.',
      'Where things stand now, and where your attention is needed. This is the card you can act on.',
      'Where the matter is tending if it continues on its present course. A likely direction, open to change.',
    ],
    tip: 'Five of Cups, Two of Swords, Six of Swords. A loss, then a refusal to look at a choice, then a passage to calmer water. All three figures are still or turned away until the last, where the boat moves. The reading turns on the middle card: the crossing begins when the blindfold comes off.',
  },
  mbs: {
    kicker: 'A check on the whole person: how you are thinking, how you are living, and what gives it meaning.',
    body: [
      { h: 'When to use it', p: [
        'This spread is for taking stock when there is no particular question, or when you feel out of sorts and cannot say why. It suits a weekly or monthly review, a birthday, or the start of a new season. It describes your present state and does not predict events.',
      ] },
      { h: 'How to read it', p: [
        'Read each card in its own place first, then compare them. The most useful thing the spread shows is whether the three agree. A calm Mind card beside an exhausted Body card says you have been reasoning your way past tiredness. A bright Spirit card with a troubled Mind card says the sense of purpose is intact and the worry is on the surface. Notice the suits: a Swords card in the Mind place is at home, while a Swords card in the Body place suggests tension carried physically. The Body card speaks of energy, habit, rest and practical circumstances. It should never be read as a diagnosis of illness.',
      ] },
    ],
    positions: [
      'What occupies your thoughts, and the quality of your thinking at present: clear, anxious, scattered, fixed.',
      'Your energy, habits and physical circumstances: how you are living day to day, including rest, work and money. Not a reading of health.',
      'What you are being drawn toward, or what gives the present time its meaning. Often the card that explains the other two.',
    ],
    tip: 'Mind: Nine of Swords. Body: Ten of Wands. Spirit: The Star. The worry at night and the load by day belong together, and the Star says the remedy is rest and trust more than further effort. Put one of the ten staffs down this week.',
  },
  choice: {
    kicker: 'Two options laid side by side, each with its nature and its likely result.',
    body: [
      { h: 'When to use it', p: [
        'Use this when you face a real decision between two courses: stay or go, this offer or that one, speak or keep silent. Name each path aloud before you shuffle, and decide which is the first and which the second. The spread does not choose for you. It shows each option clearly enough that you can.',
      ] },
      { h: 'How to read it', p: [
        'Begin with the card at the foot, where you stand, since it shows what you bring to the decision and often what is really driving it. Then read each path upward as a pair: the path card shows what taking that road is like, and the card above shows where it tends. Compare like with like. A hard path leading somewhere good is a different offer from an easy one leading nowhere. Notice which side holds the Major Arcana, which is the weightier option, and which side shares a suit or number with your own card, which is the one you already lean toward. If both outcomes look poor, the cards may be saying that the choice is wrongly framed and a third course exists.',
      ] },
    ],
    positions: [
      'Your present position and state of mind as you face the decision, including the motive you may not have admitted.',
      'What choosing the first option involves: what it asks of you and what the experience of it is like.',
      'Where the first option tends if you follow it. A direction, not a guarantee.',
      'What choosing the second option involves: its demands, its character, how it would feel to live.',
      'Where the second option tends if you follow it. Compare it directly with the third card.',
    ],
    tip: 'Where you stand: Four of Pentacles. First path, taking the new post: Knight of Wands leading to the Three of Wands. Second path, staying: Eight of Pentacles leading to the Ten of Wands. The fear of losing security is steering. The move is restless but opens outward, and staying means good work that becomes a burden.',
  },
  cross: {
    kicker: 'Five cards around one question: what it is, what works for and against you, where it comes from and where it leads.',
    body: [
      { h: 'When to use it', p: [
        'The five-card cross is the workhorse for a specific problem. It is a step up from three cards because it separates help from hindrance, and it is far easier to hold in the mind than the Celtic Cross. Use it when you already know what the matter is and want to know how to handle it.',
      ] },
      { h: 'How to read it', p: [
        'The centre card is the matter itself, and everything else is read in relation to it. The cards to either side are a pair: what helps and what hinders. Read them together and ask what one has that the other lacks. A welcome card in the hindering place is not a mistake. It shows a good thing that is getting in the way, such as comfort that prevents a move. A difficult card in the helping place shows a hardship that is in fact useful. The vertical line runs from root to outcome: the card below is the cause or the foundation, and the card above is where the matter is heading. If root and outcome share a suit or a number, the matter is repeating an old pattern.',
      ] },
    ],
    positions: [
      'The heart of the question as it really is, which may differ from how you framed it.',
      'The resource, person or quality working in your favour. Ask how to use it more fully.',
      'The obstacle, inside you or outside. A pleasant card here names a comfort or attachment that holds you back.',
      'The cause beneath the matter: its history, its motive, what it stands on.',
      'Where things tend if the help is used and the hindrance is met. A direction that the other four cards explain.',
    ],
    tip: 'A question about a stalled creative project. Matter: Eight of Pentacles. Helps: Page of Wands. Hinders: Queen of Swords. Root: Seven of Cups. Outcome: Three of Pentacles. The work is craft and needs doing. Fresh enthusiasm helps, a severe inner critic hinders, and it began as one daydream among many. The outcome is work shown to others and built upon.',
  },
  elements: {
    kicker: 'One card for each element and one for what binds them: a portrait of your four functions.',
    body: [
      { h: 'When to use it', p: [
        'This spread shows how the four parts of a life stand in relation to one another: will, feeling, thought and material circumstance. Use it when you feel lopsided, when one area is swallowing the rest, or as a fuller alternative to the mind, body, spirit spread.',
      ] },
      { h: 'How to read it', p: [
        'Each place belongs to an element, so the first thing to check is whether a card is at home. A Wands card in the Fire place is in its own house and speaks strongly. A Cups card there is Water in the place of Fire: feeling is doing the job of will, or damping it. Fire and Air are friendly, as are Water and Earth. Fire and Water are contrary, and Air and Earth are contrary. A card in a contrary place shows a function under strain. Next compare the four for strength: the place with the weakest or most troubled card is where attention is owed. The centre card is read last. It names what holds the four together at present, or what would if you let it, and a Major Arcana card here sets the theme for the whole spread.',
      ] },
    ],
    positions: [
      'Your drive and sense of purpose: what you want, and how much energy you have to pursue it.',
      'Your emotional life and relationships: what you feel, and how freely it moves.',
      'Your thinking and speech: how clearly you see the situation, and what you are telling yourself about it.',
      'Your practical life: energy, routines, work, money and home. Not a reading of health.',
      'The thing that unites or could unite the other four: the centre of the present time.',
    ],
    tip: 'Fire: Four of Cups. Water: Two of Cups. Air: Ace of Swords. Earth: Knight of Pentacles. Spirit: Temperance. Thought, feeling and routine are all sound, but apathy sits where the will should be. Temperance in the centre advises mixing a little of the heart’s warmth into the daily plod, and not forcing a spark.',
  },
  horseshoe: {
    kicker: 'Seven cards in an arc, from the past through the obstacle to advice and outcome.',
    body: [
      { h: 'When to use it', p: [
        'The horseshoe is an old favourite for a general reading on a named matter. It gives more than the five-card cross, with places for what is hidden, for other people and for explicit advice, while remaining a single line you can read from one end to the other. It suits a situation that involves others and has some history.',
      ] },
      { h: 'How to read it', p: [
        'Read along the curve from left to right. The first two cards set the scene. The third, hidden influences, is something at work that the asker has not taken into account, and it often changes the meaning of the present card. The fourth sits at the bottom of the curve, the lowest point, and is the obstacle: the thing to be got through before the line climbs again. The fifth shows the people around the matter, their attitudes and their effect. The sixth is advice, and it should be read as an answer to the fourth: this is how to meet that. The seventh is the outcome if the advice is taken. Compare the two ends of the arc, past and outcome, to see how far the matter travels.',
      ] },
    ],
    positions: [
      'The background: what happened earlier that bears on the matter now.',
      'The situation as it stands, and how the asker currently sees it.',
      'What is at work unseen: a motive, a fact or a feeling not yet reckoned with.',
      'The main difficulty to be met. The turning point of the reading.',
      'The other people involved, or the surrounding circumstances: their attitudes and their influence.',
      'The best course of action. Read it as a direct reply to the obstacle.',
      'Where the matter tends if the advice is followed.',
    ],
    tip: 'A family disagreement over a shared house. The obstacle is the Five of Swords, a wish to win, and the advice is the Six of Pentacles, a fair division openly weighed. Reading the sixth card as the answer to the fourth gives the practical point at once: stop trying to win the argument and put the scales on the table.',
  },
  relationship: {
    kicker: 'Two people and the space between them: what joins, what divides, what each needs.',
    body: [
      { h: 'When to use it', p: [
        'Use this for any bond between two people: partners, friends, parent and child, colleagues. It is best laid with both people present and willing. If you read alone, remember that the cards on the other person’s side show them as they appear within the relationship and from where you stand. They are not a window into private thoughts, and should not be treated as one.',
      ] },
      { h: 'How to read it', p: [
        'The spread is symmetrical, so read it in pairs. Compare the two people first: their suits, their ranks, whether the figures face one another or look away. Fire with Air, or Water with Earth, suggests an easy fit, while Fire with Water or Air with Earth suggests two people who work differently and must translate. Then read the pair in the middle: what joins you above, what divides you below. These are often two sides of one thing. Then compare the two needs. Where each person’s need matches what the other card offers, the relationship feeds itself. Where both need the same thing and neither supplies it, you have found the work to be done. Read the last card as a direction that depends on those needs being met.',
      ] },
    ],
    positions: [
      'How you stand in this relationship at present: your attitude, your conduct, what you bring.',
      'How the other person appears in the relationship: their stance and what they bring, as seen from within it.',
      'The common ground: what draws you together and keeps the bond alive.',
      'The source of friction or distance between you. Often the shadow of the third card.',
      'What you require from the relationship in order to stay well in it, whether or not you have said so.',
      'What the other person appears to require. Treat it as something to ask about, not a fact established.',
      'The direction the relationship is taking on its present footing.',
    ],
    tip: 'You: Queen of Swords. The other: Knight of Cups. Joins: Three of Cups. Divides: Seven of Swords. One speaks plainly and the other approaches with feeling, and shared friends and good times hold them together. What divides is something being avoided or left unsaid. The Queen’s honesty is the remedy, offered with the Knight’s gentleness.',
  },
  celtic: {
    kicker: 'Ten cards in a cross and a staff: the classic full reading of one matter from every side.',
    body: [
      { h: 'When to use it', p: [
        'The Celtic Cross is the best known of all spreads. Its name is modern, and it was made widely known by Waite’s book of 1910. Use it for a question with weight and history, when you want the situation, its causes, the person asking, the people around them and the likely result in one view. It is too much for a small question and too heavy to lay often on the same matter.',
      ] },
      { h: 'How to read it', p: [
        'The spread has two parts. The cross, cards 1 to 6, is a picture of the situation. At the centre are the heart of the matter and the card laid across it, which is the challenge or the opposing force. Read these two as one statement before anything else. Around them stand four cards: the foundation below, what crowns you above, the recent past on one side and the near future on the other. The vertical line runs from what lies underneath, often unconscious, to what is aimed at or held in mind. The horizontal line is time passing through the present.',
        'The staff, cards 7 to 10, is traditionally built from the bottom up and turns from the situation to the person: yourself as you stand in the matter, your surroundings and other people, your hopes and fears, and the outcome.',
        'Certain pairs are worth comparing. Card 5 with card 10: what you are aiming at beside where things actually tend. If they agree, the matter is on course, and if not, the gap is the reading. Card 4 with card 6: the past beside the near future shows the direction of travel. Card 7 with card 8: how you see yourself beside how the world around you is behaving. Card 9 often explains card 2, since what crosses a person is frequently their own fear. Sum up by reading 1, 2 and 10 as a single sentence.',
      ] },
    ],
    positions: [
      'The situation itself: the central fact or atmosphere of the matter at present.',
      'The challenge or opposing force. It may be an obstacle or simply what must be dealt with. By tradition it is read upright.',
      'What lies beneath the matter: its root, the older cause or the unconscious motive it stands on.',
      'What has recently happened and is now passing away, though its effects remain.',
      'What is above you: your conscious aim, the best that can be reached, or what is uppermost in your mind.',
      'What is approaching in the coming weeks: the next development, not the final result.',
      'Your own stance in the matter: how you see yourself and how you are conducting yourself.',
      'The environment: home, work and the people around you, and how they see or affect the matter.',
      'What you hope for and what you fear, which are often the same thing. The card that shows what you bring to the outcome.',
      'Where the matter tends if all the rest stays as it is. Read it against card 5 and as the sum of the other nine.',
    ],
    tip: 'Card 5 is the Ten of Cups and card 10 the Four of Wands. The lasting happiness aimed at is nearly matched by the outcome, a settled home and cause to celebrate, so the matter is on course. If card 10 had been the Eight of Cups instead, the gap between crown and outcome would say that the ideal itself needs questioning.',
  },
  tree: {
    kicker: 'Ten cards on the ten spheres of the Tree of Life, tracing a matter from first aim to result in the world.',
    body: [
      { h: 'When to use it', p: [
        'This is a spread for a large question: a vocation, a major undertaking, the shape of a period of life. It follows the Kabbalistic Tree of Life as the Golden Dawn used it, in which ten spheres, the sephiroth, describe how anything comes into being, from the first impulse in Kether down to its arrival in Malkuth, the everyday world. It rewards a reader who knows the Tree a little, but the position names are enough to begin.',
      ] },
      { h: 'How to read it', p: [
        'The cards are laid in the order of the spheres, from the top down, in the zigzag known as the Lightning Flash. Read them first in that order, as a story of descent: an aim, the force behind it, the form it takes, and so on down to the outcome.',
        'Then read the three columns. The right-hand pillar, Chokmah, Chesed and Netzach, is the Pillar of Mercy: energy, growth and desire, everything that expands. The left-hand pillar, Binah, Geburah and Hod, is the Pillar of Severity: form, limit and analysis, everything that defines. The middle pillar, Kether, Tiphareth, Yesod and Malkuth, is the line of balance and the spine of the reading. A person whose right-hand cards are strong and left-hand cards weak has drive without discipline. The reverse shows control without fuel.',
        'Read across each level as well. Chesed and Geburah are a pair: what to enlarge and what to cut. Netzach and Hod are a pair: what you want and what you think. Where a pair disagrees, the card between or below them on the middle pillar shows how it resolves. Seven of the spheres are those of the planets, so a numbered card falling in the sphere of its own number is at home there, as any Six is in Tiphareth.',
      ] },
    ],
    positions: [
      'Kether, the Crown, is the first stirring before anything has taken shape. This card shows the highest purpose of the matter: what it is for.',
      'Chokmah, Wisdom, is the first outpouring of force. This card shows the raw energy and impulse driving the matter forward.',
      'Binah, Understanding, is the sphere of Saturn, where force receives form and limit. This card shows the structure or constraint the matter takes on.',
      'Chesed, Mercy, is the sphere of Jupiter. This card shows what supports and enlarges the matter: generosity, opportunity, what to say yes to.',
      'Geburah, Severity, is the sphere of Mars. This card shows what must be opposed, disciplined or removed for the matter to stay healthy.',
      'Tiphareth, Beauty, is the sphere of the Sun at the centre of the Tree. This card is the heart of the matter, where all the others meet and are balanced.',
      'Netzach, Victory, is the sphere of Venus. This card shows desire, feeling and attraction: what you want from the matter.',
      'Hod, Splendour, is the sphere of Mercury. This card shows thought, speech and plan: how you reason about the matter and what you tell yourself.',
      'Yesod, Foundation, is the sphere of the Moon. This card shows what lies under the surface: habit, memory, dream and the unconscious pattern on which the result rests.',
      'Malkuth, the Kingdom, is the sphere of the Earth and the four elements. This card shows the matter as it arrives in practical, visible life.',
    ],
    tip: 'On a question about retraining, Chesed holds the Three of Pentacles and Geburah the Seven of Cups. Enlarge the skilled work with others, and cut away the cloud of alternatives. If Tiphareth between them is the Eight of Pentacles, the heart of the matter is patient apprenticeship, and the two side cards agree on how to serve it.',
  },
  houses: {
    kicker: 'Twelve cards, one for each of the astrological houses: a survey of every department of life.',
    body: [
      { h: 'When to use it', p: [
        'Use the twelve houses when you want an overview and have no single question: at a birthday, the new year, or the start of a new chapter. It borrows the astrologer’s division of life into twelve fields, so each card is read in a ready-made context. The reading describes how each area stands at present and over the coming months.',
      ] },
      { h: 'How to read it', p: [
        'The cards are laid as a chart is drawn, beginning at the left, where the Ascendant would be, and running anticlockwise, down under the horizon and up again, so that the tenth house stands at the top. Read each card in its house first, briefly. With twelve cards the risk is drowning in detail, so look next for the two or three houses that stand out: those holding Major Arcana, Aces or court cards, and those with the most troubled cards. That is where the life is busiest.',
        'Then use the structure. Opposite houses are pairs and are read together: the first and seventh, self and partner. The second and eighth, what is mine and what is shared. The third and ninth, near and far. The fourth and tenth, private and public. The fifth and eleventh, my pleasures and my friends. The sixth and twelfth, daily duty and retreat. The four angular houses, the first, fourth, seventh and tenth, carry most weight, as the angles do in a chart.',
        'Notice also when a card lands in a house that suits it. The houses follow the signs in order, so Cups are at home in the fourth, eighth and twelfth, and Pentacles in the second, sixth and tenth. The sixth house card speaks of work, routine and how you look after yourself, and should not be read as a statement about illness.',
        'If you have a birth chart in the app, compare each card with the planets you have in that house.',
      ] },
    ],
    positions: [
      'The first house is the Ascendant’s: body, manner and identity. This card shows how you are meeting the world and where you stand in yourself.',
      'The second house is possessions and resources. This card shows your money, what you own, and what you value and think yourself worth.',
      'The third house is siblings, neighbours, short journeys and everyday speech. This card shows your thinking, your messages and your dealings close to home.',
      'The fourth house is the foot of the chart: home, family, parents and origins. This card shows your private base and what you stand on.',
      'The fifth house is children, pleasure, romance and play. This card shows what you create and what you do for joy.',
      'The sixth house is daily labour, service and routine. This card shows your work and habits, and how well your days look after you. It is not a diagnosis.',
      'The seventh house is the Descendant’s: marriage, partnership and open opponents. This card shows the significant other person, and what you meet through them.',
      'The eighth house is shared money, inheritance, debt, endings and deep change. This card shows what you hold in common with others and what is being transformed.',
      'The ninth house is long journeys, study, law, religion and philosophy. This card shows your search for meaning and what widens your horizon.',
      'The tenth house is the Midheaven’s: career, reputation and public role. This card shows your work in the world and how you are seen.',
      'The eleventh house is friends, groups, allies and wishes. This card shows your company and what you hope for.',
      'The twelfth house is solitude, retreat, secrets and what works unseen. This card shows what is hidden from you or kept by you, and what needs quiet.',
    ],
    tip: 'The fourth house holds the Ten of Pentacles and the tenth the Five of Wands. Read across the axis: a solid family base below, a scramble of competing wills at work above. The home is the resource from which to face the contest, and the reading advises against carrying the contest home.',
  },
  year: {
    kicker: 'Thirteen cards: one for each of the next twelve months and one for the year as a whole.',
    body: [
      { h: 'When to use it', p: [
        'Lay this at a birthday, at the new year, or on any date that starts a new chapter. The year runs from the day of the reading, not from January: card 1 covers the first month from today, card 2 the month after, and so on round the ring to card 12. Card 13, in the centre, is the theme of the whole year. Write down the date, because you will want to come back to it.',
      ] },
      { h: 'How to read it', p: [
        'Turn the thirteenth card first, or read it first if all are face up. It gives the subject of the year, and every month is then read as a chapter of that subject. If the theme is the Hermit, a lively Three of Cups in the fourth month is a welcome break in a year of inward work, not a contradiction of it.',
        'Next, look at the ring as a whole before reading any month closely. Where do the Major Arcana fall? Those are the months that matter most. Do the suits cluster, with Wands early and Pentacles late, an idea becoming something solid? Do the numbers rise? Is there a run of hard cards together, a difficult season, or are they scattered? The four cards at the corners, the first, fourth, seventh and tenth months, mark the turning points of the year. Cards opposite one another, six months apart, are often linked: something begun in one is seen clearly or answered in the other.',
        'Then read each month briefly, as a mood or a task and not as an event. Phrase them as conditions: a month for finishing, a month that asks for patience, a month when help is available. A hard card names what that month will ask of you and is not a warning of disaster.',
        'The best use of this spread is review. Come back at the end of each month and note how the card showed itself. Do not lay it again until the year is out.',
      ] },
    ],
    positions: [
      'The month beginning on the day of the reading: how the year opens, and the mood you carry into it.',
      'The second month from the reading: what develops from that opening.',
      'The third month: the close of the first quarter, and what has taken shape by then.',
      'The fourth month: the first turning point, where the direction of the year becomes plain.',
      'The fifth month: what needs steady effort or attention as the year gathers pace.',
      'The sixth month: the approach to mid-year, and what is ripening.',
      'The seventh month: the halfway mark. Compare it with the first card to see how far things have moved.',
      'The eighth month: what the second half of the year begins to ask of you.',
      'The ninth month: what is being gathered in, sorted or brought to completion.',
      'The tenth month: the last turning point, and what must be decided before the year closes.',
      'The eleventh month: what is winding down, and what you are ready to release.',
      'The twelfth month: how the year ends, and the state in which you arrive at the next.',
      'The theme of the whole year: the lesson or subject that all twelve months serve. Read it first and return to it last.',
    ],
    tip: 'The theme card is the Eight of Pentacles, and the seventh month holds the Tower. In a year of patient craft, the upheaval at mid-year is best read as a method or plan that proves unsound and has to be rebuilt, which is part of learning a trade. Note it, and see what that month in fact brings.',
  },
};

// ---- history ----

export const HISTORY_INTRO: Block[] = [
  { p: [
    'The history of tarot is shorter and stranger than its legends. The cards were not brought out of Egypt, and they were not carried across Europe by the Romani. They were invented in the courts of northern Italy in the fifteenth century as a card game, and they were used for play for more than three hundred years before anyone is recorded reading a hidden doctrine into them. The esoteric tarot is the work of the last two and a half centuries: of French writers in the 1780s and 1850s, and of an English magical order in the 1880s and 1890s, whose system this app follows.',
    'None of this makes the cards less worth reading. A symbolic language does not need to be ancient to work, and the people who built this one were learned and inventive. Knowing who made what, and when, lets you tell the pictures from the theories laid over them, and choose with open eyes which of those theories you want to use.',
  ] },
];

export const HISTORY: Article[] = [
  {
    id: 'origins', title: 'Origins: a game from Italy',
    kicker: 'Tarot began as a trick-taking card game in the courts of northern Italy in the fifteenth century.',
    keywords: 'Trionfi · Visconti-Sforza · tarocchi · Tarot de Marseille',
    facts: [['Place', 'Northern Italy: Milan, Ferrara, Bologna, Florence'], ['Period', 'Early to mid fifteenth century'], ['Original purpose', 'A trick-taking card game'], ['Early names', 'Carte da trionfi, later tarocchi']],
    body: [
      { h: 'Cards before tarot', p: [
        'Playing cards reached Europe in the later fourteenth century, probably from the Islamic world, and spread quickly. The Italian pack had four suits of cups, coins, swords and batons, each with ten numbered cards and a set of court cards. These are the ancestors of the Minor Arcana, and they were in use for ordinary games before tarot existed. The cards also descend, by a different road, into the modern pack of hearts, diamonds, spades and clubs.',
      ] },
      { h: 'The triumphs', p: [
        'Some time in the early fifteenth century, someone in northern Italy added a fifth suit of picture cards to the pack. These were the trionfi, or triumphs, a series of allegorical figures that outranked the ordinary suits in play, which is where the word trump comes from. Documents from the Italian courts mention such cards by the early 1440s. The game was one of taking tricks, a distant relation of bridge and whist. The name tarocchi came into use in the early sixteenth century, and the French form, tarot, followed.',
        'The oldest surviving cards are luxurious hand-painted packs made for the ruling families of Milan in the middle of the fifteenth century, known together as the Visconti-Sforza decks. Their figures are recognisably the ones we know: the Emperor and Empress, the Pope, Love, the Chariot, Fortune’s Wheel, Death, the Star, Moon and Sun, the Angel and the World. The subjects were familiar to anyone of the time from sermons, pageants and painting: the ranks of society, the virtues, the reverses of fortune, death and the last judgement. Nothing in the early record suggests the cards hid a secret teaching.',
      ] },
      { h: 'The Marseille pattern', p: [
        'The game travelled into France and Switzerland, and by the seventeenth and eighteenth centuries woodcut packs were being printed in quantity in a standard design now called the Tarot de Marseille. It fixed the order, numbering and titles of the trumps that later writers inherited, with Justice as VIII and Strength as XI, and its numbered suit cards show only arrangements of suit signs, without scenes. The game is still played, as French tarot and as tarock in central Europe. Every esoteric deck descends from this pattern.',
      ] },
    ],
    see: ['tarot/history/occult-revival', 'tarot/structure/fools-journey', 'tarot/majors/major-10', 'tarot/majors/major-21'],
  },
  {
    id: 'occult-revival', title: 'The occult revival in France',
    kicker: 'In 1781 a French scholar declared the tarot an Egyptian book of wisdom. He was wrong, and the idea changed everything.',
    keywords: 'Court de Gébelin · Etteilla · Éliphas Lévi · Hebrew letters',
    facts: [['Began', '1781, Paris'], ['Key figures', 'Antoine Court de Gébelin, Etteilla, Éliphas Lévi'], ['Main ideas', 'Egyptian origin, tarot as a tool of divination, the trumps as the Hebrew alphabet']],
    body: [
      { h: 'Court de Gébelin', p: [
        'For its first three centuries tarot was a game. The change came in 1781, when Antoine Court de Gébelin, a Parisian scholar and Freemason, published a volume of his vast work Le Monde primitif containing an essay on the cards. He had seen the game being played, he wrote, and had recognised in the trumps the remains of an Egyptian book of sacred wisdom, disguised as a pastime so that it might survive. A second essay in the same volume, by the Comte de Mellet, connected the twenty-two trumps with the twenty-two letters of the Hebrew alphabet and described using the cards for fortune-telling.',
        'No evidence supports the Egyptian claim. Court de Gébelin wrote some forty years before hieroglyphs were deciphered, at a time when Egypt was the fashionable source of all hidden knowledge, and he offered no documents. The related belief that the Romani carried the cards into Europe from Egypt or India is equally unfounded. Romani fortune-tellers did come to use cards, but the tarot was made in Italy by Italians.',
      ] },
      { h: 'Etteilla', p: [
        'The idea was taken up almost at once by a Parisian diviner, Jean-Baptiste Alliette, who worked under the name Etteilla, his surname reversed. During the 1780s he published books on reading the tarot and produced a deck designed for divination and not for play, with meanings printed on the cards, upright and reversed. He has a fair claim to be the first professional tarot reader in the modern sense, and the practice of reading reversals owes much to him.',
      ] },
      { h: 'Éliphas Lévi', p: [
        'The most influential figure was Alphonse-Louis Constant, a former seminarian who wrote as Éliphas Lévi. In his books on magic, published in the 1850s, he made the tarot the key to the whole Western occult tradition. He tied each trump to a Hebrew letter, and through the letters to the Kabbalah, and he joined the four suits to the four elements and to the four letters of the divine name. Lévi started his sequence with the Magician at Aleph, the first letter, and placed the unnumbered Fool next to last. Later French occultists, among them Papus and Oswald Wirth, kept his scheme. The English order that came next kept the principle and changed the order.',
      ] },
    ],
    see: ['tarot/history/origins', 'tarot/history/golden-dawn', 'tarot/reading/reversals', 'tarot/majors/major-01'],
  },
  {
    id: 'golden-dawn', title: 'The Golden Dawn',
    kicker: 'A Victorian magical order joined tarot, astrology and Kabbalah into the system most modern decks still follow.',
    keywords: 'Mathers · Westcott · Book T · correspondences',
    facts: [['Founded', '1888, London'], ['Founders', 'William Wynn Westcott, Samuel Liddell MacGregor Mathers, William Robert Woodman'], ['Tarot text', 'Book T'], ['Legacy', 'The attributions used by the Rider-Waite-Smith and Thoth decks, and by this app']],
    body: [
      { h: 'The order', p: [
        'The Hermetic Order of the Golden Dawn was founded in London in 1888 by three Freemasons: William Wynn Westcott, a coroner, Samuel Liddell MacGregor Mathers, a scholar of magical texts, and William Robert Woodman. It taught a graded course in Kabbalah, astrology, alchemy and ceremonial magic, admitted women on equal terms with men, and counted among its members the poet W. B. Yeats, the actress Florence Farr, Arthur Edward Waite, Pamela Colman Smith and, briefly and disruptively, Aleister Crowley. Quarrels broke it into rival groups in the first years of the twentieth century, but its teaching outlived it.',
      ] },
      { h: 'One system', p: [
        'The order’s achievement was to make a single consistent structure out of materials that Lévi had only gestured at. Its tarot teaching, written largely by Mathers and circulated to members in a manuscript called Book T, gave every one of the seventy-eight cards a place.',
        'The twenty-two trumps were matched with the Hebrew letters beginning with the Fool at Aleph, not the Magician as in Lévi. Through the letters each trump received an element, a planet or a sign, and a path on the Tree of Life. To make the signs fall in zodiacal order, the order exchanged two cards: Strength became VIII, for Leo, and Justice XI, for Libra. The Twos to Tens of the four suits were given to the thirty-six decans of the zodiac, each with a planetary ruler and a title, such as Lord of Dominion for the Two of Wands. The sixteen court cards were renamed Knight, Queen, Prince and Princess, and given elements and stretches of the zodiac. The Aces became the roots of the four elements.',
      ] },
      { h: 'What it left', p: [
        'Members drew or copied their own decks, and the order’s papers were secret. They became public when Crowley printed much of the material in his journal The Equinox, and when Israel Regardie published the order’s documents in the late 1930s. By then the system had already reached the world in pictures, through two decks designed by former members. The correspondences in this app, from the decans to the Tree of Life, are the Golden Dawn’s.',
      ] },
    ],
    see: ['tarot/structure/decans', 'tarot/history/rider-waite-smith', 'tarot/history/thoth', 'tarot/majors/major-08', 'tarot/majors/major-11'],
  },
  {
    id: 'rider-waite-smith', title: 'The Rider-Waite-Smith deck',
    kicker: 'Published in London in December 1909, with a scene on every card: the deck that taught the world to read.',
    keywords: 'Arthur Edward Waite · Pamela Colman Smith · illustrated pips',
    facts: [['Published', 'December 1909, by William Rider and Son, London'], ['Conceived by', 'Arthur Edward Waite'], ['Drawn by', 'Pamela Colman Smith'], ['Innovation', 'A full scene on every numbered card'], ['Companion book', 'The Key to the Tarot, 1910']],
    body: [
      { h: 'The makers', p: [
        'Arthur Edward Waite was a prolific writer on mysticism and a senior member of the Golden Dawn, by then leading one of its successor groups. In 1909 he commissioned a tarot deck from a fellow member, the artist Pamela Colman Smith. Smith was an illustrator, stage designer and storyteller who had worked with the Lyceum Theatre company and exhibited in New York. She drew all seventy-eight cards in a matter of months. The London firm of William Rider and Son published the deck in December 1909, and Waite’s companion book followed in 1910.',
      ] },
      { h: 'What was new', p: [
        'Waite set the scheme for the Major Arcana, following the Golden Dawn’s order with Strength as VIII and Justice as XI, while keeping the order’s secrets by not printing its attributions. The lasting innovation lay in the Minor Arcana. Earlier decks showed the numbered cards as patterns of suit signs: seven swords, five cups. Smith gave every one a scene with people in it. The Five of Cups became a cloaked mourner before spilled cups, the Eight of Pentacles a craftsman at his bench.',
        'There was one precedent, the Sola Busca tarot, an Italian deck of the late fifteenth century with illustrated number cards. Photographs of it had recently gone on show at the British Museum, and several of Smith’s designs, the Three of Swords among them, plainly echo it. Hers was the first such deck to be widely available, and it changed how tarot is learnt. A reader no longer needed a memorised table of meanings. The meaning could be seen in the picture, which is why the method in this guide begins with looking.',
      ] },
      { h: 'Smith’s authorship', p: [
        'For most of the twentieth century the deck was called the Rider-Waite, after its publisher and its author, and the artist went unnamed. Smith was paid a flat fee and received no royalties. She later moved to Cornwall and died there in 1951, in debt and little known. Her monogram, an entwined P, C and S, appears on the cards. How far the Minor scenes follow Waite’s instructions and how far they are her own invention is not fully documented, but it is generally agreed that much of their life is hers. Many readers now say Rider-Waite-Smith or Waite-Smith, as this guide does.',
      ] },
    ],
    see: ['tarot/history/golden-dawn', 'tarot/history/today', 'tarot/reading/reading-a-card', 'tarot/swords/swords-03', 'tarot/cups/cups-05'],
  },
  {
    id: 'thoth', title: 'The Thoth deck',
    kicker: 'Aleister Crowley’s and Lady Frieda Harris’s tarot: the Golden Dawn system restated, painted over five years, most of them in wartime.',
    keywords: 'Aleister Crowley · Lady Frieda Harris · The Book of Thoth',
    facts: [['Designed by', 'Aleister Crowley'], ['Painted by', 'Lady Frieda Harris'], ['Painted', '1938 to 1943'], ['Book', 'The Book of Thoth, 1944'], ['Published as a deck', '1969']],
    body: [
      { h: 'The collaboration', p: [
        'Aleister Crowley had joined the Golden Dawn as a young man and spent the rest of his life reworking what he learnt there into his own religious philosophy, Thelema. In 1938, in his sixties, he began a tarot with the painter Lady Frieda Harris. Harris, who had studied projective geometry, painted each card as a large watercolour, some of them many times over until Crowley was satisfied, and her faceted, swirling style owes as much to the modern art of her day as to any older tarot. The paintings were finished in 1943. Crowley’s commentary, The Book of Thoth, appeared in a small edition in 1944. Neither of them lived to see the cards in print: Crowley died in 1947 and Harris in 1962. The deck was first published in 1969.',
      ] },
      { h: 'What it changed', p: [
        'The Thoth deck stands on the Golden Dawn’s foundations. Its decans, elements and paths are those of Book T, and each numbered card carries its Golden Dawn title on its face in a short form: Dominion, Strife, Ruin. The court cards use the order’s names: Knight, Queen, Prince and Princess.',
        'Crowley renamed several trumps to suit his doctrine. Strength became Lust, Justice became Adjustment, Temperance became Art, Judgement became the Aeon, and the World became the Universe. He also returned Adjustment to VIII and Lust to XI, the old Marseille numbering, while keeping their Golden Dawn signs, Libra and Leo.',
        'His best-known alteration concerns two Hebrew letters. On the strength of a line in his Book of the Law, “Tzaddi is not the Star”, he exchanged the letters of the Emperor and the Star, giving Tzaddi to the Emperor and Heh to the Star. The signs stayed where they were, Aries with the Emperor and Aquarius with the Star. This app follows the original Golden Dawn arrangement, with Heh for the Emperor and Tzaddi for the Star.',
      ] },
      { h: 'Reading with it', p: [
        'The Thoth deck is the second great pattern of modern tarot. Its number cards are not scenes with figures but abstract compositions of colour and symbol, read through title, element and astrology more than through story. That makes it a natural companion to the correspondences described in this guide.',
      ] },
    ],
    see: ['tarot/history/golden-dawn', 'tarot/structure/decans', 'tarot/majors/major-04', 'tarot/majors/major-17', 'tarot/structure/knights'],
  },
  {
    id: 'today', title: 'Tarot today',
    kicker: 'From a secret order’s papers to thousands of decks, and from fortune-telling to a tool for reflection.',
    keywords: 'The revival · psychology · scholarship · new decks',
    body: [
      { h: 'The revival', p: [
        'For half a century after 1909 tarot remained a minority interest. The change came with the counterculture of the 1960s and 1970s. The Waite-Smith deck was reissued for a mass market in the United States, the Thoth deck was printed at last, and tarot moved from occult bookshops into ordinary ones. Since then the number of decks has grown past counting. There are thousands in print, from careful restorations of the Marseille woodcuts to decks that recast the seventy-eight cards in every style and culture.',
      ] },
      { h: 'How it is used', p: [
        'The larger change is in what people do with the cards. The fortune-teller’s fixed predictions have largely given way to a more psychological approach, influenced by Carl Jung’s ideas of archetype and projection, though Jung himself wrote very little about tarot. In this view the cards are images that draw out what the asker already half knows, and a reading is a structured conversation and not a forecast. Books from the 1970s onward set out this way of reading and treated the Major Arcana as a story of personal development, the Fool’s journey. Tarot is now used by counsellors and writers as well as professional readers, and by a great many people who simply draw a card in the morning.',
        'Traditions sit side by side. Some readers work only with the Marseille pattern and its unillustrated number cards, some keep to the Golden Dawn correspondences, and some read purely from the pictures with no system at all. All of these are legitimate.',
      ] },
      { h: 'Scholarship', p: [
        'The same decades produced the first rigorous histories. The philosopher Michael Dummett’s The Game of Tarot, published in 1980, and the work of later playing-card historians established from documents what is set out in these pages: an Italian game of the fifteenth century, and an esoteric tradition that begins in 1781. That history is now accepted by serious readers as well as historians. Pamela Colman Smith has been given her due in the same period, with exhibitions and biographies devoted to her.',
      ] },
      { h: 'Where this app stands', p: [
        'This app uses the Waite-Smith pictures and the Golden Dawn attributions, and sets each card against the real positions of the planets. It presents tarot as a symbolic language with a known history, to be used for reflection. What a reading is worth depends on what you do with it afterwards.',
      ] },
    ],
    see: ['tarot/history/origins', 'tarot/history/rider-waite-smith', 'tarot/structure/fools-journey', 'tarot/reading/ethics', 'tarot/reading/practice'],
  },
];
