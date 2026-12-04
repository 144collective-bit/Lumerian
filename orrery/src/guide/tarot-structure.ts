// The structure of the deck: the four suits, the ten numbers, the four court ranks,
// the Major Arcana read as a sequence, and the thirty-six decans.
import type { Article, Block } from './types';

export const STRUCTURE_INTRO: Block[] = [
  { p: [
    'The fifty-six cards of the Minor Arcana are not fifty-six separate things to memorise. They are a grid. Four suits run one way, and each suit answers to one of the four classical elements: Wands to Fire, Cups to Water, Swords to Air, Pentacles to Earth. The element gives the suit its territory. Fire is will and enterprise, Water is feeling and relationship, Air is thought and speech, Earth is the body, work and money. Fourteen ranks run the other way: ten numbered cards from Ace to Ten, then four court cards, Page, Knight, Queen and King.',
    'The numbers tell a story that is the same in every suit. The Ace is the element whole and unspent. Two divides it, Three makes something, Four settles, Five breaks the settlement, Six restores it, Seven tests it, Eight sets it moving or working, Nine brings it to full strength, and Ten carries it as far as it can go, which is often too far. The Hermetic Order of the Golden Dawn, whose system this app follows, pinned each number to one of the ten sephiroth of the Tree of Life, from Kether, the Crown, for the Aces down to Malkuth, the Kingdom, for the Tens. It also gave each card from Two to Ten a ten-degree slice of the zodiac, a decan, with a planet ruling it.',
    'Put the two together and a card’s meaning can be worked out before you look at the picture. The Five of Cups is disruption (Five) in the realm of feeling (Cups): a loss. The Nine of Pentacles is fullness (Nine) in material life (Pentacles): well-earned comfort. The court cards work the same way, each one an element within an element, so that sixteen characters come out of four ingredients. The entries here take each suit, each number and each rank in turn, then the Major Arcana as a sequence, and last the decans, which fasten the numbered cards to the calendar. Read the suit and the number first, then let the picture add its detail.',
  ] },
];

export const STRUCTURE: Article[] = [
  // ---- the four suits ----
  {
    id: 'wands', title: 'The suit of Wands',
    kicker: 'Fire: the will to begin, to make, to compete and to be seen, and the cost of carrying it.',
    keywords: 'Fire · will · enterprise · ambition · energy',
    facts: [['Element', 'Fire'], ['Realm', 'Will, work as vocation, ambition, creative drive'], ['Signs', 'Aries, Leo, Sagittarius'], ['World', 'Atziluth, the world of emanation'], ['Playing cards', 'Clubs']],
    body: [
      { h: 'Fire and its realm', p: [
        'Wands are the suit of Fire. In the Rider-Waite-Smith pictures every staff is a living branch with leaves still sprouting from it, and that is the suit in an image: energy that wants to grow. Wands cover what you want and what you do about it: ambition, enterprise, the work you would do unpaid, courage, competition, reputation, desire. They say little about how you feel and less about what you own. A Wand is the urge and the act.',
      ] },
      { h: 'From Ace to Ten', p: [
        'The Ace is the spark, a branch held out from a cloud. In the Two a man holds a globe and looks out from his battlements, power already won and a wider plan forming. The Three sends ships out and watches them go. The Four comes home to a garlanded welcome. The Five is a scuffle of five youths, each with his own idea. The Six rides in wearing the laurel, and the Seven finds that the winner must now defend the hill against everyone below. The Eight is pure speed, eight staves in flight. The Nine is the bandaged veteran still at his post, and the Ten is a man bent double under all ten staves, carrying what the suit’s appetite for more has piled on him. Fire that began as inspiration ends as overwork.',
      ] },
      { h: 'Court and sky', p: [
        'The Page of Wands is the eager beginner, the Knight the adventurer already riding, the Queen warm, confident and magnetic, the King the leader with a vision others follow. Salamanders, the creatures of fire, decorate the clothes of the Page, the Knight and the King and the back of the King’s throne. The Queen’s throne carries lions and sunflowers.',
        'The numbered cards follow the three fire signs. The Two, Three and Four hold the decans of Aries, ruled by Mars, the Sun and Venus. The Five, Six and Seven hold Leo, under Saturn, Jupiter and Mars. The Eight, Nine and Ten hold Sagittarius, under Mercury, the Moon and Saturn.',
      ] },
      { h: 'A spread heavy in Wands', p: [
        'Many Wands on the table describe a situation running on energy: things are moving, people are competing or pushing, and the question is one of initiative more than feeling or money. It usually reads as fast and hot. Look for what might cool or ground it. With no Cups, nobody is asking how anyone feels, and with no Pentacles, the plan may have no budget. A spread with no Wands at all tends to show a matter that has lost its drive, however sound it looks on paper.',
      ] },
    ],
    see: ['tarot/wands/wands-01', 'tarot/wands/wands-10', 'tarot/wands/wands-13', 'astrology/elements/fire', 'astrology/signs/aries', 'tarot/structure/decans'],
  },
  {
    id: 'cups', title: 'The suit of Cups',
    kicker: 'Water: feeling, love, friendship, imagination, and everything that passes between people.',
    keywords: 'Water · feeling · love · relationship · imagination',
    facts: [['Element', 'Water'], ['Realm', 'Emotion, love, family, friendship, the inner life'], ['Signs', 'Cancer, Scorpio, Pisces'], ['World', 'Briah, the world of creation'], ['Playing cards', 'Hearts']],
    body: [
      { h: 'Water and its realm', p: [
        'Cups are the suit of Water. A cup holds, receives and pours, and the suit deals with what moves between people and inside them: love, affection, grief, memory, sympathy, dreams. Water takes the shape of what contains it, so Cups also describe mood and receptivity, the capacity to be moved. Where Wands act, Cups respond. The suit is where most questions about relationships are answered, though it speaks equally of friendship, family and your relationship with your own heart.',
      ] },
      { h: 'From Ace to Ten', p: [
        'The Ace is a chalice overflowing in streams, feeling at its source. The Two is a pledge between two people, the Three a toast among friends. In the Four a seated figure ignores a fourth cup held out from a cloud: plenty has turned to boredom. The Five mourns three spilt cups with its back to the two still standing. The Six gives a cup of flowers in an old courtyard, the sweetness of memory. The Seven shows seven cups full of visions, and no way to tell which is real. In the Eight a figure walks away by moonlight from cups carefully stacked, leaving what no longer satisfies. The Nine sits pleased before a row of cups, the wish granted, and the Ten ends under a rainbow with a family at home. Of the four suits this one closes most happily, since feeling completed is feeling shared.',
      ] },
      { h: 'Court and sky', p: [
        'The Page of Cups is the tender surprise, a fish looking out of his cup. The Knight is the romantic bearing an invitation, the Queen deep, intuitive and compassionate, the King calm upon a restless sea, feeling governed without being denied.',
        'The Two, Three and Four hold the decans of Cancer, ruled by Venus, Mercury and the Moon. The Five, Six and Seven hold Scorpio, under Mars, the Sun and Venus. The Eight, Nine and Ten hold Pisces, under Saturn, Jupiter and Mars.',
      ] },
      { h: 'A spread heavy in Cups', p: [
        'A table full of Cups says the matter is one of the heart, whatever the question claimed. A career reading that comes up mostly Cups is about whether you love the work or the people, not about the salary. Such readings are tender and can be passive: much is felt, and little may be done. Look for a Wand or a Sword to supply movement or a decision. A reading with no Cups describes something being managed without affection, which is worth noticing when the question was about love.',
      ] },
    ],
    see: ['tarot/cups/cups-01', 'tarot/cups/cups-10', 'tarot/cups/cups-13', 'astrology/elements/water', 'astrology/signs/cancer', 'tarot/structure/decans'],
  },
  {
    id: 'swords', title: 'The suit of Swords',
    kicker: 'Air: thought, speech, truth and conflict. The mind is the sharpest tool in the deck and the one that cuts its owner most.',
    keywords: 'Air · mind · truth · conflict · decision',
    facts: [['Element', 'Air'], ['Realm', 'Thought, words, judgement, conflict, anxiety'], ['Signs', 'Libra, Aquarius, Gemini'], ['World', 'Yetzirah, the world of formation'], ['Playing cards', 'Spades']],
    body: [
      { h: 'Air and its realm', p: [
        'Swords are the suit of Air. A sword divides one thing from another, and that is what the mind does: it distinguishes, judges, names and decides. The suit covers thinking, speaking, argument, law, analysis and plain truth. It has the hardest pictures in the deck, and newcomers sometimes dread it. The reason for the difficulty is worth understanding. Most suffering shown in the Swords is mental: worry, grief understood too clearly, quarrels, the stories people tell themselves at three in the morning. The suit also holds clarity, honesty and the relief of a decision made.',
      ] },
      { h: 'From Ace to Ten', p: [
        'The Ace is a single blade crowned, the clean cut of a true idea. The Two sits blindfolded with crossed swords, a choice held off. The Three pierces a heart in the rain: the truth that hurts. The Four lies still as a knight’s effigy, the mind at rest. The Five is a victory nobody respects, the winner gathering swords while the others walk away. The Six is a quiet crossing to calmer water. The Seven tiptoes off with five swords, cleverness shading into deceit. In the Eight a bound woman stands among blades that do not in fact fence her in. The Nine sits up in bed with head in hands, and the Ten lies pierced by all ten, the worst the mind can imagine, with dawn breaking behind. Thought pushed to its limit defeats itself, and then the night ends.',
      ] },
      { h: 'Court and sky', p: [
        'The Page of Swords is alert and curious, the Knight charges with an argument at full gallop, the Queen sees clearly and says so, the King judges with authority. Clouds, birds and butterflies mark their cards.',
        'The Two, Three and Four hold the decans of Libra, ruled by the Moon, Saturn and Jupiter. The Five, Six and Seven hold Aquarius, under Venus, Mercury and the Moon. The Eight, Nine and Ten hold Gemini, under Jupiter, Mars and the Sun.',
      ] },
      { h: 'A spread heavy in Swords', p: [
        'Many Swords show a matter being fought out in the head or in words: a dispute, a hard decision, a period of strain and overthinking. Read them as a description of the mental weather, not as a forecast of disaster. The useful questions are what is true here, what needs to be said, and which of these fears has any basis. A reading with no Swords can mean a situation nobody has thought through, or one where candour is being avoided.',
      ] },
    ],
    see: ['tarot/swords/swords-01', 'tarot/swords/swords-10', 'tarot/swords/swords-13', 'astrology/elements/air', 'astrology/signs/libra', 'tarot/structure/decans'],
  },
  {
    id: 'pentacles', title: 'The suit of Pentacles',
    kicker: 'Earth: the body, work, money and home. What you build slowly and can actually hold.',
    keywords: 'Earth · work · money · body · craft · home',
    facts: [['Element', 'Earth'], ['Realm', 'Work, money, health of the body, home, craft'], ['Signs', 'Capricorn, Taurus, Virgo'], ['World', 'Assiah, the world of action'], ['Playing cards', 'Diamonds'], ['Also called', 'Coins, Disks']],
    body: [
      { h: 'Earth and its realm', p: [
        'Pentacles are the suit of Earth. Older decks call the suit Coins. The Golden Dawn called it Pentacles, and the Rider-Waite-Smith deck draws a five-pointed star on each coin to show that matter is more than money: the pentacle is the physical world as a whole. The suit covers what can be touched and counted: work and wages, property, food, the body and its habits, skill in a craft, the land. It is the slowest suit. Things in Pentacles take seasons to ripen, and what they produce tends to last.',
      ] },
      { h: 'From Ace to Ten', p: [
        'The Ace offers a single coin above a garden with an open gate: a real opportunity. The Two juggles two coins while ships ride the swell behind, adapting to keep things in balance. The Three is a mason at work in a church, skill recognised by those who commissioned it. The Four clutches his coins, secure and closed. The Five passes a lit church window in the snow, poor and unhelped. The Six weighs out alms with a pair of scales. The Seven leans on his hoe and considers a crop not yet ready. The Eight is the craftsman at the bench, coin after coin. The Nine stands in her vineyard with a falcon on her glove, comfortable by her own effort, and the Ten gathers three generations and two dogs under an arch: wealth that outlasts one life. The suit begins with a seed and ends with an inheritance.',
      ] },
      { h: 'Court and sky', p: [
        'The Page of Pentacles is the diligent student, the Knight the steady worker on a horse that stands still, the Queen practical, generous and at home in her garden, the King prosperous and sound in judgement.',
        'The Two, Three and Four hold the decans of Capricorn, ruled by Jupiter, Mars and the Sun. The Five, Six and Seven hold Taurus, under Mercury, the Moon and Saturn. The Eight, Nine and Ten hold Virgo, under the Sun, Venus and Mercury.',
      ] },
      { h: 'A spread heavy in Pentacles', p: [
        'A table full of Pentacles brings the matter down to practical terms: time, money, housing, health routines, who does the work. It usually reads as slow and solid, and it favours patience over bold strokes. In a question about love it points to the material side of the relationship, the shared home or the shared bills. With no Pentacles, a plan may be all idea and feeling with nothing yet on the ground. The cards describe circumstances and attitudes to them. They are no substitute for professional advice about money or health.',
      ] },
    ],
    see: ['tarot/pentacles/pentacles-01', 'tarot/pentacles/pentacles-10', 'tarot/pentacles/pentacles-13', 'astrology/elements/earth', 'astrology/signs/capricorn', 'tarot/structure/decans'],
  },

  // ---- the ten numbers ----
  {
    id: 'aces', title: 'The Aces',
    kicker: 'One: the element whole and unspent. A gift, a seed, a beginning that has not yet taken a shape.',
    keywords: 'Beginning · potential · gift · root · unity',
    facts: [['Number', 'One'], ['Sephira', 'Kether, the Crown'], ['Sphere', 'The First Motion'], ['Golden Dawn', 'The Roots of the Powers of Fire, Water, Air and Earth']],
    body: [
      { h: 'The number one', p: [
        'One is the point: no direction yet, no opposite, nothing to compare itself with. An Ace is its suit in the purest form the deck can show, the whole element before anything has been done with it. That is why the Aces read as beginnings and as gifts. In the Rider-Waite-Smith deck all four have the same design, a hand reaching out of a cloud and holding up the suit’s emblem. Nobody in the picture earned it. It is offered, and the reading turns on whether it is taken up.',
      ] },
      { h: 'Kether', p: [
        'On the Tree of Life the Aces belong to Kether, the Crown, the first sephira and the source from which the other nine unfold. Kether has no planet. Its sphere is the First Motion, the first stirring before any star. The Golden Dawn called each Ace the Root of the Powers of its element, and the phrase is exact: a root is not yet a plant. The Aces also stand outside the decans. In the Golden Dawn scheme each governs, together with the Princess (the Page) of its suit, a quarter of the heavens around the pole, where the Twos to Tens each take ten degrees of the zodiac.',
      ] },
      { h: 'In the four suits', p: [
        'The Ace of Wands is a sprouting branch: a spark of will, an idea that wants acting on, a surge of energy. The Ace of Cups is an overflowing chalice with a dove descending: new feeling, love offered, the heart opened. The Ace of Swords is an upright blade passing through a crown: clarity, a truth seen, a decision that cuts through confusion. It is double-edged, and the same clarity can wound. The Ace of Pentacles is a coin held over a garden: a tangible opportunity, a job, a sum of money, a sound start in the material world.',
      ] },
      { h: 'In a reading', p: [
        'An Ace says that something is available, not that it is achieved. It is the strongest card of its suit in potential and the weakest in accomplishment, so look to the surrounding cards to see what becomes of it. Reversed or badly placed, an Ace is traditionally read as a start delayed, an offer missed, or energy that cannot yet find its form. Several Aces together mark a moment of fresh starts on more than one front, and they are generally taken as a sign that the time favours beginning.',
      ] },
    ],
    see: ['tarot/wands/wands-01', 'tarot/cups/cups-01', 'tarot/swords/swords-01', 'tarot/pentacles/pentacles-01', 'tarot/structure/pages', 'tarot/structure/twos'],
  },
  {
    id: 'twos', title: 'The Twos',
    kicker: 'Two: the one becomes a pair. Meeting, balance, choice, and the first sense of an other.',
    keywords: 'Duality · balance · choice · partnership · reflection',
    facts: [['Number', 'Two'], ['Sephira', 'Chokmah, Wisdom'], ['Sphere', 'The Zodiac'], ['Decans', 'First of Aries, Cancer, Libra, Capricorn'], ['Rulers', 'Mars, Venus, Moon, Jupiter']],
    body: [
      { h: 'The number two', p: [
        'With two there is a line, and so a direction and a relation. The single impulse of the Ace meets something outside itself: a partner, an opposite, an alternative. Twos therefore speak of pairing and of choosing, and of the poise needed to hold two things at once. They are early cards, and their balance is fresh and easily tipped. Nothing has been built yet. Two people have met, two options are on the table, two forces are being weighed.',
      ] },
      { h: 'Chokmah', p: [
        'The Twos belong to Chokmah, Wisdom, the second sephira, whose sphere is the Zodiac, the wheel of fixed stars. Chokmah is the first outgoing force after the stillness of Kether, and the Twos show each element in its first, clearest expression. They hold the opening decan of the four cardinal signs, the signs that begin the seasons. This is why the Golden Dawn’s titles for them are so positive: Dominion, Love, Peace Restored and Harmonious Change.',
      ] },
      { h: 'In the four suits', p: [
        'The Two of Wands, Mars in Aries, shows a man holding a globe and looking out from his battlements. Fire’s version of two is the gap between what you hold and what you could reach: planning, a decision to go further. The Two of Cups, Venus in Cancer, is the pledge between two people, attraction returned in kind. The Two of Swords, the Moon in Libra, sits blindfolded with crossed blades before a sea under a crescent moon: a truce, a decision suspended, the mind refusing for now to choose. The Two of Pentacles, Jupiter in Capricorn, juggles two coins bound by a figure of eight: keeping practical demands in motion and adapting as conditions change.',
      ] },
      { h: 'In a reading', p: [
        'A Two asks what the other thing is: who or what stands across from you. In Cups the answer is usually a person. In Swords and Wands it is usually an alternative, and in Pentacles a competing claim on your time or money. Twos reversed are traditionally read as the balance lost: the bond strained, the truce broken, the juggler dropping a coin, or in the case of the Swords the stalemate finally ending. Two or more Twos in a spread point to partnerships and decisions as the heart of the matter.',
      ] },
    ],
    see: ['tarot/wands/wands-02', 'tarot/cups/cups-02', 'tarot/swords/swords-02', 'tarot/pentacles/pentacles-02', 'astrology/elements/cardinal', 'tarot/structure/threes'],
  },
  {
    id: 'threes', title: 'The Threes',
    kicker: 'Three: two things make a third. First results, growth, and the form that gives a thing its limits.',
    keywords: 'Creation · growth · collaboration · first fruits · form',
    facts: [['Number', 'Three'], ['Sephira', 'Binah, Understanding'], ['Sphere', 'Saturn'], ['Decans', 'Second of Aries, Cancer, Libra, Capricorn'], ['Rulers', 'Sun, Mercury, Saturn, Mars']],
    body: [
      { h: 'The number three', p: [
        'Three points make the first figure that encloses a space, and three is the number of the thing made. Where Two sets a pair face to face, Three is what comes of their meeting: a child, a work, a group, a result. Threes show the first real fruit of a suit. They are sociable cards, since a third person turns a couple into a company, and productive ones, since something now exists that did not before.',
      ] },
      { h: 'Binah', p: [
        'The Threes belong to Binah, Understanding, the third sephira and the sphere of Saturn. Binah is the great mother of the Tree, the principle of form: she receives the raw force of Chokmah and gives it shape. Shape means limit, and Saturn’s presence explains the one hard card of the four. To understand a thing fully is also to know its sorrow. The Threes hold the middle decans of the cardinal signs, where the season’s opening push settles into steady work.',
      ] },
      { h: 'In the four suits', p: [
        'The Three of Wands, the Sun in Aries, stands on a height watching ships cross the bay: ventures launched and the first returns coming in. The Golden Dawn called it Established Strength. The Three of Cups, Mercury in Cancer, raises three cups in a harvest dance: friendship, celebration, Abundance. The Three of Pentacles, Mars in Capricorn, is the mason at work in a church while two others consult the plans: Material Works, skill joined with collaboration. The Three of Swords, Saturn in Libra, is a heart pierced by three blades under rain. The Golden Dawn’s title is simply Sorrow. Air’s creation is understanding, and what is understood here is a painful truth: a separation, a betrayal, a grief named. Saturn is exalted in Libra, which is why the card is so clean and so unsparing.',
      ] },
      { h: 'In a reading', p: [
        'A Three tells you that the matter has got past intention and produced something, and it often brings other people in. Ask what has been made and who helped. Reversed, the tradition reads delay or disappointment in the result, a group gone sour, shoddy work, or, for the Three of Swords, pain beginning to ease. Several Threes together suggest a busy, fruitful period with many hands involved.',
      ] },
    ],
    see: ['tarot/wands/wands-03', 'tarot/cups/cups-03', 'tarot/swords/swords-03', 'tarot/pentacles/pentacles-03', 'astrology/planets/saturn', 'tarot/structure/fours'],
  },
  {
    id: 'fours', title: 'The Fours',
    kicker: 'Four: the square. Stability, structure and rest, with the risk that what is settled stops growing.',
    keywords: 'Stability · structure · rest · security · stagnation',
    facts: [['Number', 'Four'], ['Sephira', 'Chesed, Mercy'], ['Sphere', 'Jupiter'], ['Decans', 'Third of Aries, Cancer, Libra, Capricorn'], ['Rulers', 'Venus, Moon, Jupiter, Sun']],
    body: [
      { h: 'The number four', p: [
        'Four is the number of what stands firm: four walls, four legs of a table, four seasons, four directions. After the growth of the Three, the Four consolidates. Something has been built and now it holds. This is welcome, and it has a price. A square does not roll. Each Four shows a kind of security, and each asks in its own way whether the security has become a cage.',
      ] },
      { h: 'Chesed', p: [
        'The Fours belong to Chesed, Mercy, the fourth sephira and the sphere of Jupiter. Chesed is the benevolent ruler of the Tree, the principle of order, abundance and lawful increase. It is the first sephira below the Abyss, so the Fours are where each element first becomes solid and manifest. They hold the last decans of the cardinal signs, where the energy that opened the season comes to rest. The Golden Dawn’s titles are Perfected Work, Blended Pleasure, Rest from Strife and Earthly Power.',
      ] },
      { h: 'In the four suits', p: [
        'The Four of Wands, Venus in Aries, shows four staves hung with a garland and people coming out to celebrate. Fire is not weighed down by structure, so this is the happiest Four: a homecoming, a milestone, a job finished. The Four of Cups, the Moon in Cancer, sits with folded arms beneath a tree while a fourth cup is held out from a cloud. Feeling that has everything grows stale, and the new offer goes unseen. The Four of Swords, Jupiter in Libra, is a knight’s effigy at rest in a church: a truce, recovery, the mind laid down for a while. The Four of Pentacles, the Sun in Capricorn, grips one coin, balances one on his crown and pins two beneath his feet. He is secure, and he cannot move.',
      ] },
      { h: 'In a reading', p: [
        'A Four says the matter has reached a plateau. Whether that is good depends on the question: after turmoil, the Four of Swords is exactly what is needed, while in a question about growth the Four of Pentacles describes the obstacle. Reversed Fours are traditionally read as the structure loosening, for better or worse: restlessness, a grip relaxed, a rest that ends. Several Fours together describe a stable, perhaps static situation, with foundations firmly in place.',
      ] },
    ],
    see: ['tarot/wands/wands-04', 'tarot/cups/cups-04', 'tarot/swords/swords-04', 'tarot/pentacles/pentacles-04', 'astrology/planets/jupiter', 'tarot/structure/fives'],
  },
  {
    id: 'fives', title: 'The Fives',
    kicker: 'Five: the settlement breaks. Strife, loss and hardship, and the change that stability could not allow.',
    keywords: 'Conflict · loss · disruption · hardship · change',
    facts: [['Number', 'Five'], ['Sephira', 'Geburah, Severity'], ['Sphere', 'Mars'], ['Decans', 'First of Leo, Scorpio, Aquarius, Taurus'], ['Rulers', 'Saturn, Mars, Venus, Mercury']],
    body: [
      { h: 'The number five', p: [
        'Add one to the square of Four and it will no longer sit flat. Five is the number that upsets a settled order, and all four Fives are uncomfortable cards. They are also necessary ones. A suit that stopped at Four would never develop, and what the Five breaks is often something that had already gone stiff. Read them as the crisis in the middle of a story: the point at which things get harder before they can get better.',
      ] },
      { h: 'Geburah', p: [
        'The Fives belong to Geburah, Severity, the fifth sephira and the sphere of Mars. Geburah is the counterpart of Chesed across the Tree: where Jupiter’s mercy builds and preserves, Mars cuts away. Its work is corrective, and it does not feel kind. The Fives hold the first decans of the four fixed signs. Fixed signs resist change, and that is exactly why disruption lands so heavily here. The Golden Dawn’s titles are blunt: Strife, Loss in Pleasure, Defeat and Material Trouble.',
      ] },
      { h: 'In the four suits', p: [
        'The Five of Wands, Saturn in Leo, shows five youths swinging staves at cross purposes: competition, argument, effort wasted in friction. It is the lightest of the Fives, since Fire rather enjoys a contest. The Five of Cups, Mars in Scorpio, is a cloaked figure bowed over three spilt cups, with two full ones standing unnoticed behind: grief, regret, attention fixed on what is gone. The Five of Swords, Venus in Aquarius, shows a man gathering up swords while two others walk away under a ragged sky: a win that costs more than it gains, or a loss with humiliation in it. The Five of Pentacles, Mercury in Taurus, shows two ragged figures in the snow beneath a lit church window: hardship, exclusion, and help that is nearer than it seems.',
      ] },
      { h: 'In a reading', p: [
        'A Five names the difficulty, and that is useful in itself. Look at what remains in each picture: the two cups, the lit window, the fight that is half a game. The cards after the Five show where the trouble leads. Reversed, the tradition reads the pressure easing: a truce, acceptance, help arriving, or the quarrel turned inward. Several Fives in one spread describe a period of general strain and contest, and suggest patience, since Six follows Five in every suit.',
      ] },
    ],
    see: ['tarot/wands/wands-05', 'tarot/cups/cups-05', 'tarot/swords/swords-05', 'tarot/pentacles/pentacles-05', 'astrology/planets/mars', 'astrology/elements/fixed'],
  },
  {
    id: 'sixes', title: 'The Sixes',
    kicker: 'Six: balance restored at the centre. Harmony, help and success that has been earned.',
    keywords: 'Harmony · recovery · generosity · success · passage',
    facts: [['Number', 'Six'], ['Sephira', 'Tiphareth, Beauty'], ['Sphere', 'The Sun'], ['Decans', 'Second of Leo, Scorpio, Aquarius, Taurus'], ['Rulers', 'Jupiter, Sun, Mercury, Moon']],
    body: [
      { h: 'The number six', p: [
        'Six is twice three, two triangles interlaced, and it has long stood for harmony and proportion. In the suits it is the recovery after the Five. The conflict has been won, the grief softened, the crossing begun, the lack met by someone’s generosity. Sixes are the most even-tempered cards in the Minor Arcana. Each shows an exchange between people in which something passes from the one who has to the one who needs, and things come right as a result.',
      ] },
      { h: 'Tiphareth', p: [
        'The Sixes belong to Tiphareth, Beauty, the sixth sephira and the sphere of the Sun. Tiphareth sits at the very centre of the Tree, joined by paths to every sephira except Malkuth, and it balances everything above and around it. A Six is its suit at its most balanced, each element at its best. The Sixes hold the middle decans of the fixed signs, the steadiest ten degrees of the steadiest signs. The Golden Dawn named them Victory, Pleasure, Earned Success and Material Success.',
      ] },
      { h: 'In the four suits', p: [
        'The Six of Wands, Jupiter in Leo, rides through a crowd wearing a laurel wreath, with a second wreath on his staff: public success and recognition. The Six of Cups, the Sun in Scorpio, shows one child handing another a cup filled with flowers: kindness, memory, the innocent pleasures of the past. The Six of Swords, Mercury in Aquarius, is a ferry carrying a huddled woman and child from rough water to smooth: a problem thought through, a gradual passage out of difficulty. The Six of Pentacles, the Moon in Taurus, is a merchant with scales in one hand, giving coins to those kneeling before him: generosity, fair dealing, and the question of who gives and who receives.',
      ] },
      { h: 'In a reading', p: [
        'A Six is generally a welcome card and often marks the point at which a difficult story turns. Notice the direction of the exchange. Are you the rider or the crowd, the giver or the one with open hands, the ferryman or the passenger? Reversed, the tradition reads the balance tipping: pride after the victory, clinging to the past, a crossing delayed, gifts with strings attached. Several Sixes together suggest a period of help, repair and deserved reward.',
      ] },
    ],
    see: ['tarot/wands/wands-06', 'tarot/cups/cups-06', 'tarot/swords/swords-06', 'tarot/pentacles/pentacles-06', 'astrology/planets/sun', 'tarot/structure/sevens'],
  },
  {
    id: 'sevens', title: 'The Sevens',
    kicker: 'Seven: the balance is left behind. Testing, doubt and the solitary effort to hold or judge what you have.',
    keywords: 'Testing · assessment · strategy · doubt · perseverance',
    facts: [['Number', 'Seven'], ['Sephira', 'Netzach, Victory'], ['Sphere', 'Venus'], ['Decans', 'Third of Leo, Scorpio, Aquarius, Taurus'], ['Rulers', 'Mars, Venus, Moon, Saturn']],
    body: [
      { h: 'The number seven', p: [
        'Seven divides by nothing but itself and one, and it stands a little apart. After the equilibrium of Six, the Seven steps off the centre and has to cope on its own. Every Seven shows a single figure facing a question without help: can I hold this position, which of these do I want, can I get away with it, is the work worth it? They are cards of testing and reflection, and none of them is settled.',
      ] },
      { h: 'Netzach', p: [
        'The Sevens belong to Netzach, the seventh sephira and the sphere of Venus. The name means Victory, but Netzach lies low on the Tree and off the middle pillar, and the Golden Dawn treated its cards as unbalanced: desire and feeling without the Sun’s steadying centre. The titles show it. Only the Wands keep a brave name, Valour. The others are Illusionary Success, Unstable Effort and Success Unfulfilled. The Sevens hold the last decans of the fixed signs, where a fixed thing has been held so long that it begins to weaken.',
      ] },
      { h: 'In the four suits', p: [
        'The Seven of Wands, Mars in Leo, stands on high ground fending off six staves from below: defending a position, holding your own under challenge. Mars in a fire sign gives courage, and this is the strongest Seven. The Seven of Cups, Venus in Scorpio, stares at seven cups floating in cloud, each holding a different vision, a castle, jewels, a wreath, a dragon: fantasy, too many options, wishes not yet sorted from illusions. The Seven of Swords, the Moon in Aquarius, creeps from a camp carrying five swords and leaving two: stealth, strategy, a plan that is clever and not quite honest. The Seven of Pentacles, Saturn in Taurus, leans on his hoe and looks at a vine heavy with coins not yet picked: patience, assessment, the long wait between effort and return.',
      ] },
      { h: 'In a reading', p: [
        'A Seven asks for an honest review. Something is uncertain, and the card shows the manner in which you are meeting the uncertainty: fighting, dreaming, scheming or waiting. Reversed, the tradition reads either a collapse of the effort, such as giving up the hill or the garden, or the doubt resolving: illusions cleared, a deception admitted. Several Sevens together describe a time of trial in which nothing is yet decided and much depends on staying power.',
      ] },
    ],
    see: ['tarot/wands/wands-07', 'tarot/cups/cups-07', 'tarot/swords/swords-07', 'tarot/pentacles/pentacles-07', 'astrology/planets/venus', 'tarot/structure/eights'],
  },
  {
    id: 'eights', title: 'The Eights',
    kicker: 'Eight: movement and method. Things speed up, are worked at, are left behind, or are thought into a knot.',
    keywords: 'Movement · diligence · change of course · restriction · skill',
    facts: [['Number', 'Eight'], ['Sephira', 'Hod, Splendour'], ['Sphere', 'Mercury'], ['Decans', 'First of Sagittarius, Pisces, Gemini, Virgo'], ['Rulers', 'Mercury, Saturn, Jupiter, Sun']],
    body: [
      { h: 'The number eight', p: [
        'Eight is twice four: structure doubled, and so structure in motion, like the regular beat of a wheel. Where the Seven hesitates, the Eight does something. It responds to the test by moving, working, or changing course. The Eights are the first cards of the mutable signs, the signs in which each season loosens and prepares to turn, and they share that quality of adjustment. Something is being reorganised.',
      ] },
      { h: 'Hod', p: [
        'The Eights belong to Hod, Splendour, the eighth sephira and the sphere of Mercury. Hod is the seat of intellect, language, method and craft, everything Mercury governs. It answers Netzach across the Tree, as form answers feeling. An Eight therefore shows its element being handled by the mind: directed, systematised, or in the hard case overthought. The Golden Dawn’s titles are Swiftness, Abandoned Success, Shortened Force and Prudence.',
      ] },
      { h: 'In the four suits', p: [
        'The Eight of Wands, Mercury in Sagittarius, is eight staves flying through open air, with no human figure at all: speed, news, events moving quickly toward their mark. Mercury in his own sephira makes this the most mercurial card in the deck. The Eight of Cups, Saturn in Pisces, shows a figure walking away at night from eight neatly stacked cups: leaving something that was good enough and no longer is. The Eight of Swords, Jupiter in Gemini, is a bound and blindfolded woman standing among eight blades. The swords do not surround her, and her feet are free: restriction made largely of her own thinking. The Eight of Pentacles, the Sun in Virgo, is a craftsman at his bench cutting one pentacle after another: diligence, apprenticeship, skill built by repetition.',
      ] },
      { h: 'In a reading', p: [
        'An Eight tells you about pace and method. Ask what is in motion, and whether the movement is toward something, away from something, or round in circles. Reversed, the tradition reads the movement impeded or redirected: delays and crossed messages, drifting without leaving, release from the bonds, or work that has become drudgery. Several Eights together mark a busy stretch with a good deal of travel, change and practical effort.',
      ] },
    ],
    see: ['tarot/wands/wands-08', 'tarot/cups/cups-08', 'tarot/swords/swords-08', 'tarot/pentacles/pentacles-08', 'astrology/planets/mercury', 'astrology/elements/mutable'],
  },
  {
    id: 'nines', title: 'The Nines',
    kicker: 'Nine: the suit at full strength. Each element distilled to its essence, for good or ill, just before the end.',
    keywords: 'Fullness · attainment · resilience · solitude · culmination',
    facts: [['Number', 'Nine'], ['Sephira', 'Yesod, Foundation'], ['Sphere', 'The Moon'], ['Decans', 'Second of Sagittarius, Pisces, Gemini, Virgo'], ['Rulers', 'Moon, Jupiter, Mars, Venus']],
    body: [
      { h: 'The number nine', p: [
        'Nine is the last single digit, three times three, and it is where a suit reaches its peak. The Ten will add weight and bring the story to earth. The Nine is the element concentrated, with nothing left to develop. Each Nine shows one person alone with what the suit has brought them: the fighter with his wounds, the host with his cups, the sleeper with her fears, the lady with her garden. The Nines are private cards.',
      ] },
      { h: 'Yesod', p: [
        'The Nines belong to Yesod, Foundation, the ninth sephira and the sphere of the Moon. Yesod returns to the middle pillar of the Tree, directly below Tiphareth, and gathers everything above it before passing it on to Malkuth. In the Golden Dawn line, this return to balance restores each element’s strength after the unsteadiness of the Seven and Eight. The Moon also makes Yesod the sephira of dreams, imagination and the unconscious, which accounts for both the wish fulfilled in the Cups and the nightmare in the Swords. The titles are Great Strength, Material Happiness, Despair and Cruelty, and Material Gain.',
      ] },
      { h: 'In the four suits', p: [
        'The Nine of Wands, the Moon in Sagittarius, is a bandaged man gripping one staff with eight ranged behind him: resilience, a last reserve of strength, wariness learned the hard way. The Nine of Cups, Jupiter in Pisces, sits with folded arms before nine cups on a curved shelf: satisfaction, the wish granted, pleasure in what you have. Jupiter is the traditional ruler of Pisces, and readers have long called this the wish card. The Nine of Swords, Mars in Gemini, sits up in bed with face in hands and nine blades on the dark wall behind: anxiety, sleeplessness, the mind tormenting itself. The Nine of Pentacles, Venus in Virgo, stands among ripe vines with a hooded falcon on her glove: independence, refinement, comfort earned by discipline.',
      ] },
      { h: 'In a reading', p: [
        'A Nine shows where the suit’s matter has arrived for you personally. Three of the four are strong and fortunate, and even the Nine of Swords is honest about its scale: the swords hang on the wall, and the suffering is in the worry more than in the event. Reversed, the tradition reads the peak overshot or undermined: exhaustion and suspicion, smugness or excess, fear beginning to lift, comfort that rests on overwork. Several Nines together say that matters are close to completion.',
      ] },
    ],
    see: ['tarot/wands/wands-09', 'tarot/cups/cups-09', 'tarot/swords/swords-09', 'tarot/pentacles/pentacles-09', 'astrology/planets/moon', 'tarot/structure/tens'],
  },
  {
    id: 'tens', title: 'The Tens',
    kicker: 'Ten: the end of the line. The suit completed, carried into the world, and ready to turn into something else.',
    keywords: 'Completion · excess · ending · inheritance · the full load',
    facts: [['Number', 'Ten'], ['Sephira', 'Malkuth, the Kingdom'], ['Sphere', 'The Earth and the four elements'], ['Decans', 'Third of Sagittarius, Pisces, Gemini, Virgo'], ['Rulers', 'Saturn, Mars, Sun, Mercury']],
    body: [
      { h: 'The number ten', p: [
        'Ten completes the count and begins it again: one and nought, the Ace returned at a new level. In the suits the Ten is the final outcome, the element worked right through. It is one step past the fullness of the Nine, and that step makes it heavy. A Ten has everything its suit can give, including the consequences. Whether that is a blessing depends on the element. The two receptive suits, Cups and Pentacles, end in plenty. The two active suits, Wands and Swords, end in exhaustion.',
      ] },
      { h: 'Malkuth', p: [
        'The Tens belong to Malkuth, the Kingdom, the tenth sephira and the sphere of the Earth and its four elements. Malkuth is the foot of the Tree, the physical world into which the other nine pour. A Ten is its element fully materialised: nothing remains potential. Water and Earth are at home with weight and settle here comfortably. Fire and Air are not, and so the Golden Dawn’s titles divide: Perfected Success and Wealth on one side, Oppression and Ruin on the other. The Tens hold the last decans of the mutable signs, the closing ten degrees of each season. The Pages, as the Golden Dawn’s Princesses, share Malkuth with them.',
      ] },
      { h: 'In the four suits', p: [
        'The Ten of Wands, Saturn in Sagittarius, is a man bent under a bundle of ten staves, trudging toward a town: burden, overcommitment, ambition turned into sheer load. The Ten of Cups, Mars in Pisces, shows a couple with arms raised to a rainbow of cups while two children dance: lasting happiness, family, emotional fulfilment. The Ten of Swords, the Sun in Gemini, lies face down with ten blades in his back beneath a black sky, and a band of gold light on the horizon: a painful ending, the bottom reached, a thing that is conclusively over. The Ten of Pentacles, Mercury in Virgo, gathers an old man, a couple, a child and two dogs beneath an archway: established wealth, inheritance, the family as an institution.',
      ] },
      { h: 'In a reading', p: [
        'A Ten says a cycle is finishing. The practical question is what gets carried into the next one: the Ten of Wands asks what you could put down, and the Ten of Swords asks you to notice that it is over and the light is returning. The Ten of Swords shows the end of a situation or a way of thinking, and is not read as a prediction of physical harm. Reversed Tens are traditionally read as an ending resisted or a completion flawed. Several Tens together mark the close of a chapter on many fronts at once.',
      ] },
    ],
    see: ['tarot/wands/wands-10', 'tarot/cups/cups-10', 'tarot/swords/swords-10', 'tarot/pentacles/pentacles-10', 'tarot/structure/aces', 'tarot/structure/pages'],
  },

  // ---- the four court ranks ----
  {
    id: 'pages', title: 'The Pages',
    kicker: 'The youngest of the court: students and messengers, each holding the suit’s emblem and studying it for the first time.',
    keywords: 'Student · messenger · curiosity · news · first steps',
    facts: [['Elemental part', 'Earth of each suit'], ['Golden Dawn rank', 'Princess'], ['Sephira', 'Malkuth, the Kingdom'], ['Sky', 'A quarter of the heavens around the pole, with the Ace'], ['Reads as', 'A young person, a learner, a message']],
    body: [
      { h: 'The rank', p: [
        'A page in a medieval household was a youth in training, who ran errands and carried messages while he learned. The four Pages keep both senses. Each stands on open ground holding the emblem of the suit and looking at it with complete attention, as someone does who has just been handed a new thing. A Page is the suit at the stage of learning: curious, sincere, unpractised. The Page of Wands is enthusiasm for a new venture, the Page of Cups a first tender feeling or a flight of imagination, the Page of Swords a quick mind testing itself, the Page of Pentacles the willing student of a practical skill.',
      ] },
      { h: 'Earth of the suit', p: [
        'The Golden Dawn gave each court rank one of the four elements, so that every court card is an element within an element. Its lowest rank was the Princess, the earthy part of the suit, and the Rider-Waite-Smith Page is that card under an older name. The app follows this: the Page of Wands is Earth of Fire, the Page of Cups Earth of Water, the Page of Swords Earth of Air and the Page of Pentacles Earth of Earth. Earth is where a force takes solid form, which fits a rank concerned with first practical steps. The Pages belong to Malkuth with the Tens. Unlike the other courts they rule no stretch of the zodiac. Each governs, with the Ace of its suit, a quarter of the heavens around the pole.',
      ] },
      { h: 'Person, attitude or event', p: [
        'Any court card can be read three ways, and context tells you which. As a person, a Page is a child, a young person or anyone new to the matter in hand: a trainee, a beginner, a junior colleague. Age and sex in the picture are not binding. A woman of sixty starting a degree is a Page of Pentacles. As an attitude, a Page is a stance you are taking or are advised to take: approach this as a learner, ask questions, do not pretend to mastery. As an event, a Page is traditionally news or a message in the suit’s sphere: an offer, a letter about money, word from someone you care for, a piece of information that changes the argument.',
        'Reversed, the tradition reads the learner’s faults: carelessness, idle talk, sulking, a start put off. Two or three Pages in a spread suggest a time of study and of messages going to and fro.',
      ] },
    ],
    see: ['tarot/wands/wands-11', 'tarot/cups/cups-11', 'tarot/swords/swords-11', 'tarot/pentacles/pentacles-11', 'tarot/structure/aces', 'tarot/structure/knights'],
  },
  {
    id: 'knights', title: 'The Knights',
    kicker: 'The suit on horseback: energy in pursuit of an aim. Each Knight’s horse tells you how fast.',
    keywords: 'Movement · pursuit · action · quest · extremes',
    facts: [['Elemental part', 'Fire of each suit'], ['Golden Dawn rank', 'Knight'], ['Sephira', 'Chokmah, Wisdom'], ['Signs', 'The mutable signs, from 20° of the sign before'], ['Reads as', 'A person in motion, a drive, an arrival or departure']],
    body: [
      { h: 'The rank', p: [
        'The Knights are the only court cards on horseback, and movement is their meaning. A Knight takes the suit’s quality and rides out with it. He is committed and single-minded, and he has the fault that goes with those virtues: he overdoes it. The horses tell the story. The Knight of Wands sits a rearing horse, eager for adventure. The Knight of Cups walks his horse forward, holding out a cup like an invitation. The Knight of Swords charges at full gallop into the wind. The Knight of Pentacles sits a heavy horse that is standing still, and looks at the coin in his hand. From fastest to slowest they run Swords, Wands, Cups, Pentacles.',
      ] },
      { h: 'Fire of the suit', p: [
        'The Golden Dawn’s courts are usually given as Knight, Queen, Prince and Princess, though the order’s own papers are not uniform and some call the mounted figure a King. Its Knight was the mounted figure, the fiery part of the suit and its first, swiftest force, placed in Chokmah on the Tree. The Rider-Waite-Smith deck has both a Knight and a King, and readers have disagreed ever since about which of them inherits which Golden Dawn role. This app by default follows the horse. The Knight is Fire of his suit, so the Knight of Wands is Fire of Fire and the Knight of Cups Fire of Water, and he belongs to Chokmah. The King takes the part of the Golden Dawn’s Prince.',
        'Each of these courts governs thirty degrees of the zodiac, from 20° of one sign to 20° of the next. The Knights hold the stretches that end in the mutable signs: the Knight of Wands 20° Scorpio to 20° Sagittarius, the Knight of Cups 20° Aquarius to 20° Pisces, the Knight of Swords 20° Taurus to 20° Gemini, the Knight of Pentacles 20° Leo to 20° Virgo. A setting in the app exchanges the Knights and Kings if you prefer the other convention.',
      ] },
      { h: 'Person, attitude or event', p: [
        'As a person, a Knight is typically a young adult, or anyone acting with a young adult’s energy: on a mission, hard to slow down, not yet settled. As an attitude, he is the way you are going at something, and the card may praise your commitment or warn that you have stopped looking where you are riding. As an event, a Knight is traditionally a matter arriving or leaving at speed: a journey, an offer, a change of scene, in his suit’s field.',
        'Reversed, the tradition reads the drive misfiring: recklessness and burnout in Wands, moodiness and empty promises in Cups, aggression in Swords, stagnation in Pentacles. Several Knights in a spread mean a great deal of movement, and often several people pulling in different directions.',
      ] },
    ],
    see: ['tarot/wands/wands-12', 'tarot/cups/cups-12', 'tarot/swords/swords-12', 'tarot/pentacles/pentacles-12', 'tarot/structure/kings', 'astrology/elements/mutable'],
  },
  {
    id: 'queens', title: 'The Queens',
    kicker: 'The suit understood from within: mature, receptive, and powerful through depth more than command.',
    keywords: 'Inner mastery · care · depth · receptivity · influence',
    facts: [['Elemental part', 'Water of each suit'], ['Golden Dawn rank', 'Queen'], ['Sephira', 'Binah, Understanding'], ['Signs', 'The cardinal signs, from 20° of the sign before'], ['Reads as', 'A mature person, an inner command of the suit']],
    body: [
      { h: 'The rank', p: [
        'The Queens are enthroned, and each holds her suit’s emblem close and regards it. Where the Knight chases the element and the King directs it outward, the Queen contains it. She knows her suit from the inside and shapes the people and places around her by what she is as much as by what she orders. This is mastery of a mature and settled kind. The Queen of Wands sits with a sunflower in her hand and a black cat at her feet, warm, confident and attractive. The Queen of Cups gazes into an ornate covered chalice at the water’s edge, intuitive and compassionate. The Queen of Swords raises her blade upright against a sky of cloud, clear-sighted and candid. The Queen of Pentacles cradles a coin in a flowering garden, practical, generous and at ease in the material world.',
      ] },
      { h: 'Water of the suit', p: [
        'The Queens are the one rank on which the Golden Dawn and the Rider-Waite-Smith deck agree in both name and role. They are the watery part of each suit: the Queen of Wands is Water of Fire, the Queen of Cups Water of Water, the Queen of Swords Water of Air and the Queen of Pentacles Water of Earth. Water receives and holds, and the Queens give their element a vessel. They belong to Binah, Understanding, the third sephira and the great mother of the Tree, alongside the Threes.',
        'In the zodiac the Queens govern the stretches that end in the cardinal signs, each from 20° of the preceding sign: the Queen of Wands 20° Pisces to 20° Aries, the Queen of Cups 20° Gemini to 20° Cancer, the Queen of Swords 20° Virgo to 20° Libra, the Queen of Pentacles 20° Sagittarius to 20° Capricorn.',
      ] },
      { h: 'Person, attitude or event', p: [
        'As a person, a Queen is a mature individual who embodies the suit, traditionally a woman, though readers today apply the card to anyone who holds that kind of inward authority: the mentor, the host, the friend whose judgement you trust. As an attitude, she is the suit’s quality fully owned. The Queen of Swords as advice says to see the matter plainly and say what you see. The Queen of Pentacles says to look after the practical ground and your own body first. Queens are less often events than Pages or Knights, but they can mark a matter coming under someone’s care or influence.',
        'Reversed, the tradition reads the quality turned in on itself: jealousy in Wands, dependence in Cups, bitterness in Swords, neglect of self or smothering in Pentacles.',
      ] },
    ],
    see: ['tarot/wands/wands-13', 'tarot/cups/cups-13', 'tarot/swords/swords-13', 'tarot/pentacles/pentacles-13', 'tarot/structure/threes', 'astrology/elements/cardinal'],
  },
  {
    id: 'kings', title: 'The Kings',
    kicker: 'The suit directed outward: authority, responsibility and command of an element in the world.',
    keywords: 'Outer mastery · authority · responsibility · command · judgement',
    facts: [['Elemental part', 'Air of each suit, as the Golden Dawn’s Prince'], ['Golden Dawn rank', 'Prince'], ['Sephira', 'Tiphareth, Beauty'], ['Signs', 'The fixed signs, from 20° of the sign before'], ['Reads as', 'A person in authority, mastery put to use']],
    body: [
      { h: 'The rank', p: [
        'The Kings sit crowned and hold their emblems as instruments of rule. A King has mastered his suit and now uses it in public: he organises, decides and answers for the result. The Queen’s authority is inward, and his shows in what he governs. The King of Wands leans forward on his throne, a leader with a vision and the nerve to pursue it. The King of Cups sits calm on a throne that floats on a heaving sea, feeling kept in balance, a diplomat and counsellor. The King of Swords faces you squarely with his blade raised, the judge and the strategist. The King of Pentacles sits among vines with a castle behind him, the capable provider whose enterprises prosper.',
      ] },
      { h: 'Air of the suit, and a disputed seat', p: [
        'Here the two systems behind this app need reconciling. The Golden Dawn’s four ranks were Knight (Fire), Queen (Water), Prince (Air) and Princess (Earth). Its Prince rode in a chariot, as the son of the Knight and Queen, and its Knight was the mounted father. The Rider-Waite-Smith deck kept the mounted Knight and gave the throne to a King, leaving it unclear which card is the fiery father and which the airy son. One school holds that a King must be the senior, fiery card. The other keeps the horseman as Fire and reads the King as the Prince. The app takes the second view by default: the King is Air of his suit, so the King of Wands is Air of Fire and the King of Pentacles Air of Earth, and he belongs to Tiphareth, the solar centre of the Tree, with the Sixes. Air suits a ruler well enough: it is the element of judgement and of the word that commands.',
        'As Princes, the Kings hold the stretches ending in the fixed signs: the King of Wands 20° Cancer to 20° Leo, the King of Cups 20° Libra to 20° Scorpio, the King of Swords 20° Capricorn to 20° Aquarius, the King of Pentacles 20° Aries to 20° Taurus. A setting in the app exchanges the Kings and Knights for readers of the other school.',
      ] },
      { h: 'Person, attitude or event', p: [
        'As a person, a King is someone with established authority in the suit’s field, traditionally an older man, in practice anyone in charge: an employer, a parent, an expert, an official. As an attitude, he is the advice to take responsibility and act with the authority you have. As an event, a King can mark a matter being decided by someone above you, or reaching its settled, official form.',
        'Reversed, the tradition reads authority misused: arrogance in Wands, manipulation in Cups, cruelty in Swords, greed in Pentacles. Several Kings and Queens together show a matter in the hands of established and influential people.',
      ] },
    ],
    see: ['tarot/wands/wands-14', 'tarot/cups/cups-14', 'tarot/swords/swords-14', 'tarot/pentacles/pentacles-14', 'tarot/structure/knights', 'astrology/elements/fixed'],
  },

  // ---- the Major Arcana as a sequence ----
  {
    id: 'fools-journey', title: 'The Fool’s journey',
    kicker: 'The twenty-two trumps read as one story: the Fool sets out, and the other twenty-one cards are what he meets.',
    keywords: 'Sequence · three rows of seven · stages of life · the Fool',
    facts: [['Cards', 'The Fool and trumps I to XXI'], ['First row', 'I to VII: the outer world'], ['Second row', 'VIII to XIV: the inner turn'], ['Third row', 'XV to XXI: the great forces'], ['Numbering', 'Strength VIII, Justice XI']],
    body: [
      { h: 'A story in twenty-two cards', p: [
        'The Major Arcana can be read as single cards, each a large theme. They can also be read in order, as stages in one life. The Fool, numbered nought, belongs to no place in the sequence and so can walk through all of it. He is the traveller, and the cards from the Magician to the World are his road. The phrase “the Fool’s journey” and the habit of laying the trumps in three rows of seven are modern teaching devices, popularised by tarot writers in the later twentieth century, not an old doctrine. They last because they work: the sequence does read as a coherent story of growing up, turning inward and coming through.',
      ] },
      { h: 'The first row: the world', p: [
        'Cards I to VII show the making of a person in society. The Magician and the High Priestess are the two basic powers, will and intuition, acting and knowing. The Empress and the Emperor are mother and father, nature and order. The Hierophant is schooling, tradition and belief. The Lovers bring the first real choice of one’s own, and the Chariot is the young adult who has mastered enough to ride out and win. The row ends with a self that functions in the world.',
      ] },
      { h: 'The second row: the turn inward', p: [
        'Cards VIII to XIV ask what that success is for. Strength, which opens the row in the Golden Dawn numbering this app uses, is a gentler mastery than the Chariot’s, the taming of one’s own nature. The Hermit withdraws to look for his own light. The Wheel of Fortune shows that circumstances turn regardless of merit, and Justice that actions nevertheless have consequences. The Hanged Man surrenders and sees the world upside down. Death is the ending that the surrender made possible, the old self given up, and Temperance is the patient blending of what remains into something workable.',
      ] },
      { h: 'The third row: the great forces', p: [
        'Cards XV to XXI are larger than the personal. The Devil shows bondage to appetite and fear, and the Tower breaks the structures built on them. Then come three lights of growing strength: the Star, hope after the collapse, the Moon, the uncertain passage through dream and instinct, and the Sun, plain daylight and joy. Judgement is the call to rise and answer for a life, and the World is completion, the dancer in the wreath, after which the Fool sets out again.',
        'The columns repay study as well. Lay the rows one above another and each card sits over its counterparts: the Magician over Strength and the Devil, three faces of power, or the Lovers over Death and Judgement, three transformations. In a reading, a Major tells you where on this road the question stands. An early card suggests a matter of learning and establishing, a middle card one of reassessment, a late card something that must be lived through before it can be understood.',
      ] },
    ],
    see: ['tarot/majors/major-00', 'tarot/majors/major-01', 'tarot/majors/major-08', 'tarot/majors/major-15', 'tarot/majors/major-21', 'tarot/history/golden-dawn'],
  },

  // ---- the decans ----
  {
    id: 'decans', title: 'The decans and the Minor Arcana',
    kicker: 'Thirty-six ten-degree slices of the zodiac, each with a planet and a numbered card: the link between the deck and the calendar.',
    keywords: 'Decans · faces · Chaldean order · zodiac · calendar',
    facts: [['Count', '36 decans of 10° each'], ['Cards', 'Twos to Tens of all four suits'], ['Order of rulers', 'Mars, Sun, Venus, Mercury, Moon, Saturn, Jupiter'], ['Starts', 'Mars in the first decan of Aries: Two of Wands'], ['Ends', 'Mars in the third decan of Pisces: Ten of Cups'], ['One decan', 'About ten days of the Sun’s travel']],
    body: [
      { h: 'What a decan is', p: [
        'Divide each of the twelve signs into three equal parts and you have thirty-six decans of ten degrees each. The idea is Egyptian in origin: thirty-six groups of stars whose risings marked the hours of the night and the ten-day weeks of the year. Hellenistic astrologers fitted them to the zodiac and gave each a planetary ruler, and in that form they are also called the faces, one of the minor dignities of traditional astrology.',
        'The rulers follow the Chaldean order, the seven visible planets ranked from slowest to swiftest: Saturn, Jupiter, Mars, the Sun, Venus, Mercury, the Moon. The sequence starts with Mars at the first decan of Aries and repeats round the circle. Because thirty-six is one more than five times seven, Mars both opens the series and closes it at the end of Pisces, so that he rules two decans running across the spring equinox. The Golden Dawn’s explanation was that extra force is needed to turn the year from winter to spring.',
      ] },
      { h: 'Which card holds which decan', p: [
        'The Golden Dawn gave the thirty-six decans to the thirty-six cards numbered Two to Ten. The suit follows the element of the sign. The number follows its mode: Two, Three and Four take the three decans of the cardinal sign, Five, Six and Seven the fixed sign, Eight, Nine and Ten the mutable sign.',
        'Wands: Two, Three and Four are Mars, the Sun and Venus in Aries. Five, Six and Seven are Saturn, Jupiter and Mars in Leo. Eight, Nine and Ten are Mercury, the Moon and Saturn in Sagittarius.',
        'Cups: Two, Three and Four are Venus, Mercury and the Moon in Cancer. Five, Six and Seven are Mars, the Sun and Venus in Scorpio. Eight, Nine and Ten are Saturn, Jupiter and Mars in Pisces.',
        'Swords: Two, Three and Four are the Moon, Saturn and Jupiter in Libra. Five, Six and Seven are Venus, Mercury and the Moon in Aquarius. Eight, Nine and Ten are Jupiter, Mars and the Sun in Gemini.',
        'Pentacles: Two, Three and Four are Jupiter, Mars and the Sun in Capricorn. Five, Six and Seven are Mercury, the Moon and Saturn in Taurus. Eight, Nine and Ten are the Sun, Venus and Mercury in Virgo.',
      ] },
      { h: 'Reading the attribution', p: [
        'Each of these cards is a planet in a sign, and much of its meaning can be reasoned from that. Mars in Scorpio, a sign he rules, gives the Five of Cups its force of loss. Saturn in Leo, the sign of his detriment, makes the Five of Wands a strained contest. Jupiter in Pisces, his own sign, makes the Nine of Cups the card of wishes granted. The decan ruler, the number’s sephira and the suit’s element are three independent lines of reasoning, and where all three agree the card is emphatic.',
      ] },
      { h: 'The cards and the calendar', p: [
        'The Sun takes about ten days to cross a decan, so the thirty-six cards make a wheel of the year. In the tropical zodiac the Two of Wands begins at the March equinox, the Two of Cups at the June solstice, the Two of Swords at the September equinox and the Two of Pentacles at the December solstice. Everyone’s birthday falls in a decan, and so has a numbered card, alongside the court card that governs that stretch of the zodiac and the trump of the Sun sign. Any planet at any moment stands in some decan too. The app uses this throughout: it shows which card the Sun, the Moon and each planet currently occupies, and records the sky when you draw. Some readers also use the decans for timing, reading a numbered card as its ten days of the year, a method to hold lightly.',
      ] },
    ],
    see: ['astrology/dignities/faces', 'tarot/reading/timing', 'tarot/wands/wands-02', 'tarot/cups/cups-10', 'tarot/history/golden-dawn', 'astrology/elements/cardinal'],
  },
];
