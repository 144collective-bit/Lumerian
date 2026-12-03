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
        'The app shuffles with your device’s cryptographic random source, the same generator used for security keys, so each draw is as unpredictable as a well-washed deck. It also records the sky at the moment of the draw, which lets you see where the planets stood and which decans they occupied when the cards came up. The preparation that counts is still yours: the question, and the attention you bring to it.',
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
        'Reading for yourself is hardest when you care most. When you badly want a particular answer, you will find it in almost any card, or dread its opposite in every card. There are a few remedies. Write the question down before you draw, and write your interpretation before you let yourself react to it. Read each card as you would for a stranger who had asked the same thing. Do not draw again because you disliked the first answer. If the matter is too raw, wait a day, or ask a reader you trust to lay the cards for you.',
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
        'Before interpreting anything, take stock. Count the Major Arcana: one or two in ten cards is ordinary, while four or more suggests the matter is larger than everyday management and partly out of your hands. Notice which suit dominates and which is missing. A table full of Swords with no Cups describes a problem being thought about and not felt. Look for repeated numbers, since three Fives mean disruption across the board. Count the court cards, which often show other people, or too many voices. See how many cards are reversed. Then look at the figures themselves: who faces whom, who has turned their back, where the gazes lead. A Knight riding toward the outcome card says something different from one riding away from it.',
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
        'The picture: a ferryman poles a boat carrying a hunched woman and a child toward a far shore. The water on the near side is choppy and on the far side smooth. Nobody looks back, and nobody is rejoicing either. Number and suit: a Six, the point of restored balance after the trouble of the Five, in the suit of Air, the mind. Tradition: transition, moving on, calmer waters. The Golden Dawn called the card Earned Success and gave it to Mercury in Aquarius, which adds the sense of a problem solved by thinking it through. Position: this is what helps, so it is not telling you whether to go but how to go well.',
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
        'Two cards side by side qualify each other. The Three of Swords beside the Star is grief that is healing. Beside the Seven of Swords it is grief that came from a deceit. Read a pair as one statement, with one card as the subject and the other as what is said about it. Three in a row read as a sentence with a beginning, a turn and an end.',
        'Repeated numbers lift a theme above any single card. Several Aces mean new starts on every front. Several Fives mean a period of strain and contest. Several Tens say that things are finishing and the load is at its heaviest. Two or three court cards of one rank point the same way: Pages for news and learning, Knights for movement, Queens and Kings for people of settled influence.',
      ] },
      { h: 'Majorities, absences and Majors', p: [
        'The suit that fills the table names the ground the matter is being fought on, whatever the question said. A reading about love that comes up mostly Pentacles is about money, housing or the practical terms of the relationship. The missing suit matters as much: no Wands, no drive, and no Cups, no heart in it.',
        'Major Arcana carry more weight than Minors and are read as the larger forces at work. When two Majors bracket a run of Minors, they frame it: the Minors show the day-to-day events, and the Majors show what those events are in aid of.',
      ] },
      { h: 'Elemental dignities', p: [
        'Each card has an element, by suit or by its Golden Dawn attribution. Fire and Air are friendly and strengthen one another. Water and Earth are friendly. Fire and Water are contrary and weaken each other, and so are Air and Earth. The remaining pairings, Fire with Earth and Air with Water, are neutral and mildly supportive. A card between two friends is at full strength, one between two contraries is much reduced, and a card with a friend on one side and a contrary on the other pulls toward the friend.',
        'An example, on a stalled search for work: Five of Pentacles, Knight of Swords, Six of Wands. The Knight in the middle is Air, quick thinking and a direct approach. On his left stands Earth, contrary to Air: the lean time behind you drags on him, and the hardship has dented the confidence the Knight needs. On his right stands Fire, friendly to Air: the recognition ahead feeds him. Read together, the sharp, energetic approach is the right one, it works best when it faces forward and does not keep arguing with the past, and the Knight rides toward the Six.',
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
        'The simplest scheme gives each suit a season. Following the cardinal signs, Wands belong to spring, which opens with Aries, Cups to summer and Cancer, Swords to autumn and Libra, and Pentacles to winter and Capricorn. Other books arrange the seasons differently, so choose one scheme and keep it.',
        'A second scheme treats the number on the card as a count and the suit as the unit. A common version reads Wands as days, Swords as weeks, Cups as months and Pentacles as years, so the Three of Cups suggests three months. Versions differ here too. What they share is a sound instinct about pace: Fire moves fastest and Earth slowest.',
        'The most exact scheme is the Golden Dawn’s. Each numbered card from Two to Ten holds one decan, ten degrees of the zodiac, which the Sun crosses in about ten days. The Two of Wands is the first decan of Aries, roughly the ten days after the spring equinox. The Ten of Cups is the last decan of Pisces, the ten days before it. Each Knight, Queen and King holds thirty degrees, from 20 degrees of one sign to 20 degrees of the next, about a month. Aces and Pages are not given degrees. This app can show these spans against the live sky, so you can see when the Sun, the Moon or any planet is passing through a card’s part of the zodiac. The Moon crosses a decan in under a day and Saturn takes most of a year, which makes this a flexible clock.',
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
        'Read for people who have asked. An unrequested reading, however kindly meant, is an intrusion. The harder case is the absent third party: the partner, the former partner, the colleague. You can always read about the asker’s side of a relationship. Reading to find out what someone else privately thinks or does is a kind of spying on a person who has not agreed to it, and it produces guesses that are then treated as facts. Turn such questions back toward the person in front of you: what do you need to understand about this, and what can you do.',
      ] },
      { h: 'Health, law and money', p: [
        'The cards are not a diagnostic tool and a reader is not a doctor, a solicitor or a financial adviser. Do not read to find out whether someone is ill, pregnant or dying, whether to take or stop a treatment, how a court case will end, or where to put savings. You may read about how someone is coping with such a situation, and what support they need, while saying clearly that the decision belongs with a qualified professional. If someone seems in real distress or danger, put the cards down and help them reach a person who can properly help.',
      ] },
      { h: 'Not frightening people', p: [
        'Never predict death, illness, accident or betrayal. No one can know such things from a card, and a frightening sentence stays with the hearer for years. The two cards people fear most need plain explanation. Death is the card of endings and change: a chapter closing, a role outgrown. It is not read as a physical death. The Tower is the sudden collapse of something that was unsound, often a belief or an arrangement that could not have lasted, and it clears the ground. Give difficult cards honestly, without softening them into nothing, and always alongside what the person can do.',
      ] },
      { h: 'Dependency and discretion', p: [
        'Tarot is meant to strengthen someone’s own judgement. If a person, or you yourself, cannot make a small decision without drawing a card, or keeps asking the same question hoping for a different answer, the practice has turned from reflection into anxiety. One reading on a question is enough until the situation has changed. A daily card is a fine habit, and a full spread on the same matter every evening is not.',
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
