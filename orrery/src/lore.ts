// The longer descriptions: what each planet, sign and card stands for, written to be read rather than scanned.
import type { BodyId } from './ephemeris';

export const BODY_TEXT: Record<BodyId, string> = {
  sun: 'The Sun is the centre the rest of the chart turns around: vitality, purpose and the plain fact of being oneself. Where it stands shows what a person is here to grow into, and what they need in order to feel alive. The alchemists called it gold, the one metal that does not tarnish.',
  moon: 'The Moon reflects. It governs memory, mood, habit and the body’s tides, everything that answers before thought does. It is the fastest mover in the sky, changing sign every two and a half days, so it sets the feeling of the hour rather than the season.',
  mercury: 'Mercury is the messenger: thought, speech, trade, and every crossing from one place or idea to another. Never far from the Sun, it shows how a mind takes things in and hands them on. Three or four times a year it turns retrograde, and plans, messages and machines ask to be checked twice.',
  venus: 'Venus draws things together. It rules attraction, affection, taste and the pleasure of a thing well made, and shows what a person finds beautiful and how they make peace. As morning or evening star it is the brightest light in the sky after the Sun and Moon.',
  earth: 'Earth is where the observer stands. Astrology is drawn from here, which is why Earth has no place in the zodiac: every sign in this orrery is the direction in which a planet is seen from this ground.',
  mars: 'Mars is the will in action: desire, anger, courage and the blade that separates one thing from another. It shows how a person goes after what they want and how they defend it. Well used it is drive and nerve; badly used, heat without direction.',
  jupiter: 'Jupiter enlarges whatever it touches. It stands for growth, faith, law, teaching and good fortune, and takes about a year to cross each sign, giving that year its theme. The old astrologers called it the Greater Benefic; its fault is excess.',
  saturn: 'Saturn sets the limit. It is time, structure, duty and consequence: the slow work that makes anything last. Its transits feel like tests, and what survives them is real. Roughly every twenty-nine years it returns to where it stood at birth and asks what has been built.',
  uranus: 'Uranus breaks the pattern. Discovered in 1781, in an age of revolutions, it has come to stand for sudden change, invention, independence and the shock that wakes people up. It spends about seven years in each sign, so it marks a generation more than a person.',
  neptune: 'Neptune dissolves edges. It is dream, longing, compassion, glamour and confusion: the sea that everything returns to. Because it takes around fourteen years to cross a sign, it describes the ideals and illusions a whole generation shares.',
  pluto: 'Pluto works underground. It stands for death and renewal, buried power, and the things that have to be given up completely before anything new can begin. It is slow enough that its sign belongs to an era; its transits to a personal chart are rare and thorough.',
  chiron: 'Chiron is the centaur who taught heroes to heal and could not heal himself. Its orbit runs between Saturn and Uranus, the old order and the new, and it marks the hurt that does not quite close and becomes, for that reason, a source of skill and of care for others.',
  ceres: 'Ceres, the largest body of the asteroid belt, carries the story of Demeter and Persephone: feeding and being fed, losing what is loved, and getting it back for part of the year. It shows how a person nurtures and what they grieve.',
  pallas: 'Pallas is Athena, born fully armed from the head of Zeus. It stands for strategy, craft, the eye for pattern, and the kind of intelligence that solves a problem by seeing its whole shape at once.',
  juno: 'Juno is the queen of heaven and the keeper of vows. It describes what a person needs from a committed partnership, what they will be loyal to, and what they cannot forgive.',
  vesta: 'Vesta is the hearth fire that the Vestals kept burning in Rome. It marks what a person holds sacred: the work or practice they tend with single-minded devotion, often at some cost to everything else.',
  node: 'The North Node is not a body but a crossing: the point where the Moon climbs north across the Sun’s path. Eclipses happen near it. Tradition calls it the Dragon’s Head and reads it as the direction of growth, unfamiliar and worth the effort.',
  snode: 'The South Node lies exactly opposite the North, where the Moon crosses the Sun’s path heading south. The Dragon’s Tail marks what comes easily because it is already known: gifts to draw on, and habits to stop leaning on.',
  lilith: 'Black Moon Lilith is the far, empty focus of the Moon’s orbit: the point where the Moon is most distant from Earth. It is read as what has been refused or exiled, the wild part that will not be made agreeable.',
};

export const SIGN_TEXT: string[] = [
  'Aries opens the year at the spring equinox. It is the first spark: direct, brave, impatient, quick to start and quick to anger, and just as quick to forget. Mars rules it, and the Sun is exalted here, at its most confident.',
  'Taurus settles what Aries began. It is steady, sensual and stubborn, loyal to what it can touch, taste and keep. Venus rules it, and the Moon is exalted here, well fed and at rest.',
  'Gemini is the twins: two of everything, and curious about both. It is quick, talkative, restless and clever, happiest collecting and passing on. Mercury rules it.',
  'Cancer begins at the summer solstice. It is the crab with a soft body in a hard shell: protective, moody, retentive, devoted to home and to its own people. The Moon rules it, and Jupiter is exalted here, generous and sheltering.',
  'Leo is the Sun’s own sign, at the height of summer. It is warm, proud, loyal and theatrical, and it wants to be seen giving its best. It rules the heart, and it leads with it.',
  'Virgo brings in the harvest and sorts it. It is exact, modest, practical and critical, devoted to getting things right and to being of use. Mercury both rules it and is exalted here.',
  'Libra begins at the autumn equinox, when day and night balance. It weighs, compares and seeks agreement: gracious, fair, and reluctant to choose. Venus rules it, and Saturn is exalted here, as just judgement.',
  'Scorpio goes below the surface. It is intense, private, loyal and unsparing, drawn to whatever is hidden, to desire and to endings. Mars rules it by tradition; modern astrologers give it to Pluto.',
  'Sagittarius is the archer aiming past the horizon. It is frank, restless, hopeful and philosophical, always after the larger meaning or the longer road. Jupiter rules it.',
  'Capricorn begins at the winter solstice, the longest night. It climbs: patient, ambitious, dry-humoured and dutiful, building for the long term. Saturn rules it, and Mars is exalted here, as disciplined effort.',
  'Aquarius pours water for everyone. It is detached, principled, inventive and contrary, more at ease with ideas and causes than with closeness. Saturn rules it by tradition; modern astrologers give it to Uranus.',
  'Pisces closes the circle: two fish swimming opposite ways, joined by a cord. It is porous, kind, imaginative and elusive, feeling everything and holding to nothing. Jupiter rules it by tradition and Neptune in modern use; Venus is exalted here.',
];

const MAJORS = [
  'A young traveller steps toward a cliff edge with his eyes on the sky, a small dog at his heels. The Fool is the beginning before any plan: trust, openness, and the risk every first step takes.',
  'One hand points to heaven, the other to earth, and the tools of all four suits lie on the table. The Magician has what he needs and knows it: the card of skill, focus, and will turned into action.',
  'She sits between a black pillar and a white one with a veil behind her and a scroll half hidden in her lap. The High Priestess keeps what is known without being said: intuition, patience, and the answer that comes in silence.',
  'Crowned with stars, she rests among ripe wheat with a river behind her. The Empress is abundance: growth, pleasure, the body, and care that makes things flourish.',
  'He sits armoured on a stone throne carved with rams’ heads. The Emperor is order and authority: the structure that protects, and the will that makes a decision and stands by it.',
  'A priest raises his hand in blessing over two kneeling figures, the crossed keys at his feet. The Hierophant is tradition, teaching and shared belief: what is handed down, and the question of whether to follow it.',
  'A man and a woman stand beneath an angel, the sun behind it. The Lovers is union and the choice that makes it: what you commit to, and what you are when you do.',
  'A crowned driver stands in a chariot drawn by a black sphinx and a white one, with no reins in his hands. The Chariot is victory through self-command: opposing forces held to one direction.',
  'A woman gently closes the mouth of a lion, the sign of infinity over her head. Strength is courage without force: patience, composure, and mastery of what is wild in oneself.',
  'An old man stands alone on a peak, holding up a lantern with a star in it. The Hermit withdraws to find what is true, then lights the way for whoever comes after.',
  'A great wheel turns in the clouds, one figure rising on it and one falling, a sphinx at the top. The Wheel of Fortune is the turn of events: luck, cycles, and the moment things change.',
  'She sits between two pillars with a raised sword in one hand and scales in the other. Justice is truth and consequence: a fair hearing, a clear decision, and getting what has been earned.',
  'A man hangs by one foot from a living tree, calm, with light around his head. The Hanged Man is the pause that changes the view: surrender, waiting, and letting go of the need to act.',
  'A skeleton in black armour rides a white horse, and a king lies fallen before it while the sun rises between two towers. Death is an ending that cannot be argued with, and the clearing it leaves for what comes next.',
  'An angel with one foot in the water pours from one cup into another. Temperance is the patient mixing of opposites: balance, healing, and the right proportion found by trying.',
  'A horned figure crouches above a man and a woman, whose chains hang loose enough to lift off. The Devil is bondage one has agreed to: appetite, obsession, and the fear that keeps it in place.',
  'Lightning splits a tower, the crown is thrown from its top, and two figures fall. The Tower is the sudden collapse of something built on a false footing, and the truth that comes with it.',
  'A woman kneels by a pool beneath one great star and seven small ones, pouring water on land and into water. The Star is hope after disaster: calm, renewal, and trust in what guides you.',
  'A dog and a wolf howl at the moon between two towers while a crayfish climbs out of a pool. The Moon is the path through uncertainty: dreams, fears, and things that are not what they seem.',
  'A child rides a white horse under a great sun, with sunflowers along the wall behind. The Sun is plain happiness: warmth, health, success, and seeing clearly.',
  'An angel sounds a trumpet and the dead rise from their coffins with open arms. Judgement is the call that cannot be ignored: reckoning, forgiveness, and a second life.',
  'A dancer floats inside a wreath, with the four living creatures in the corners. The World is completion: a long journey ended well, and everything in its place.',
];

// suit -> Ace, 2..10, Page, Knight, Queen, King
const MINORS: Record<string, string[]> = {
  wands: [
    'A hand reaches from a cloud holding a staff in leaf. The Ace of Wands is the first spark: a new drive, an idea that wants doing.',
    'A man holds a globe and looks out from a battlement. The Two of Wands is the plan made and the world considered: the decision to stay or to go further.',
    'A figure watches ships crossing the sea from a height. The Three of Wands is the venture under way: foresight, and the first returns coming in.',
    'Four staffs hung with a garland, and people celebrating beyond them. The Four of Wands is a homecoming: work completed and a reason to gather.',
    'Five youths swing their staffs at one another. The Five of Wands is rivalry and friction: a contest of wills with no one yet in charge.',
    'A rider wearing a laurel wreath passes through a crowd. The Six of Wands is public victory: recognition, and progress others can see.',
    'A man on high ground fends off six staffs from below. The Seven of Wands is holding a position under pressure: courage, and the advantage of standing firm.',
    'Eight staffs fly through open air. The Eight of Wands is speed: news arriving, things moving at once, a clear run.',
    'A bandaged man leans on his staff, eight more behind him like a fence. The Nine of Wands is the last stand: tired, wary, and still upright.',
    'A man bends under a bundle of ten staffs he can barely see past. The Ten of Wands is the burden of too much taken on: duty that has become weight.',
    'A youth studies the staff in his hands in a desert landscape. The Page of Wands is enthusiasm and good news: the eager start of an adventure.',
    'A knight on a rearing horse charges across the desert. The Knight of Wands is passion in motion: bold, restless, and gone before the plan is finished.',
    'A queen sits with a sunflower in her hand and a black cat at her feet. The Queen of Wands is warmth and confidence: someone who draws others in and gets things done.',
    'A king leans forward on his throne, a salamander at his side. The King of Wands is vision and leadership: the one who sees where to go and takes people there.',
  ],
  cups: [
    'A hand holds a cup overflowing in five streams, a dove descending into it. The Ace of Cups is the heart opening: new love, new feeling, grace.',
    'A man and a woman pledge their cups to one another. The Two of Cups is mutual attraction: a partnership freely entered and well matched.',
    'Three women raise their cups in a dance. The Three of Cups is friendship and celebration: joy that is shared.',
    'A man sits under a tree with his arms folded, ignoring a cup offered from a cloud. The Four of Cups is apathy: discontent, and the offer not noticed.',
    'A cloaked figure mourns three spilled cups while two stand behind him. The Five of Cups is grief and regret, and what still remains if he would turn round.',
    'A child hands another a cup filled with flowers in an old courtyard. The Six of Cups is memory and kindness: childhood, the past, a gift given simply.',
    'A figure stares at seven cups in the clouds, each holding a different vision. The Seven of Cups is too many choices, most of them fantasy.',
    'A man walks away from eight stacked cups under an eclipsed moon. The Eight of Cups is leaving what no longer satisfies to look for something deeper.',
    'A contented man sits before a row of nine cups. The Nine of Cups is the wish granted: comfort, pleasure, satisfaction.',
    'A couple raise their arms to a rainbow of ten cups while children dance beside them. The Ten of Cups is lasting happiness: family, harmony, home.',
    'A youth looks at a fish rising from his cup. The Page of Cups is the gentle surprise: a tender message, imagination, a first feeling.',
    'A knight rides slowly forward holding out a cup. The Knight of Cups is the romantic: an invitation, charm, and following the heart.',
    'A queen gazes into an ornate, covered cup at the edge of the sea. The Queen of Cups is compassion and intuition: feeling deeply and understanding others.',
    'A king sits calm on a throne that floats on rough water. The King of Cups is emotional maturity: steady and kind in the middle of a storm.',
  ],
  swords: [
    'A hand holds a sword upright, its point through a crown. The Ace of Swords is clarity: a truth seen sharply, and a decision that cuts through.',
    'A blindfolded woman holds two crossed swords before a quiet sea. The Two of Swords is stalemate: a choice put off, and peace kept by not looking.',
    'Three swords pierce a heart under rain. The Three of Swords is heartbreak: painful truth, separation, sorrow that has to be felt.',
    'A knight lies in effigy on a tomb, hands in prayer. The Four of Swords is rest: withdrawal and recovery before returning to the fight.',
    'A man gathers up swords with a smirk as two others walk away defeated. The Five of Swords is a win that costs more than it is worth.',
    'A ferryman poles a woman and child across the water toward a calmer shore. The Six of Swords is passage: leaving trouble behind, slowly.',
    'A man tiptoes away from a camp carrying five swords and leaving two. The Seven of Swords is stealth and strategy: getting away with something, or trying to.',
    'A bound and blindfolded woman stands among eight swords, with the way out open behind her. The Eight of Swords is feeling trapped by one’s own thoughts.',
    'A figure sits up in bed with face in hands, nine swords on the wall. The Nine of Swords is the sleepless night: worry, guilt and dread.',
    'A man lies face down with ten swords in his back as dawn breaks on the horizon. The Ten of Swords is the bitter end, and the fact that it is over.',
    'A youth holds a sword aloft on windy ground, looking over his shoulder. The Page of Swords is curiosity and vigilance: a sharp mind testing itself.',
    'A knight charges at full gallop into the wind. The Knight of Swords is speed and conviction: ideas acted on at once, whatever the cost.',
    'A queen sits in profile, sword upright, one hand raised. The Queen of Swords is clear sight earned through loss: honest, independent, unsentimental.',
    'A king faces forward on his throne, sword in hand. The King of Swords is intellect and authority: fair judgement and plain speech.',
  ],
  pentacles: [
    'A hand holds a golden coin above a garden with an open gate. The Ace of Pentacles is a real opportunity: money, work, health, a seed worth planting.',
    'A young man juggles two coins in a looping band while ships ride the waves behind him. The Two of Pentacles is balance in motion: adapting, and keeping several things going.',
    'A mason works in a church while two others consult the plans. The Three of Pentacles is skilled work with others: craft recognised and built upon.',
    'A man clutches one coin, with another on his head and two under his feet. The Four of Pentacles is holding on: security, control, and the fear of losing.',
    'Two ragged figures pass through snow beneath a lit church window. The Five of Pentacles is hardship: want, illness, and help that is closer than it seems.',
    'A merchant weighs coins in a scale and gives to two beggars. The Six of Pentacles is giving and receiving: generosity, and who holds the power in it.',
    'A gardener leans on his hoe and looks at the coins growing on his vine. The Seven of Pentacles is the pause to assess: long work, and whether it is paying.',
    'A craftsman carves one coin after another at his bench. The Eight of Pentacles is diligence: practice, apprenticeship, and getting good at something.',
    'A woman stands at ease in a vineyard with a hooded falcon on her hand. The Nine of Pentacles is independence earned: comfort, refinement, self-reliance.',
    'An old man sits with his dogs at a gate while a family goes about its day. The Ten of Pentacles is lasting wealth: inheritance, family and things built to endure.',
    'A youth holds up a coin and studies it in a green field. The Page of Pentacles is the willing student: a practical beginning, and care in small things.',
    'A knight sits still on a heavy horse, looking at the coin in his hand. The Knight of Pentacles is steady effort: reliable, patient, and slow.',
    'A queen holds a coin in her lap in a bower of flowers, a rabbit nearby. The Queen of Pentacles is practical care: comfort, resourcefulness, a well-kept home.',
    'A king sits among vines in a robe covered with grapes, his castle behind him. The King of Pentacles is success made solid: wealth, steadiness and generosity.',
  ],
};

/** The longer description of a card, by its slug (for example `major-16` or `cups-03`). */
export function cardText(slug: string): string {
  const [suit, n] = slug.split('-');
  return suit === 'major' ? MAJORS[Number(n)] : MINORS[suit]?.[Number(n) - 1] ?? '';
}

// What each card says when it lands upside down: its energy blocked, turned inward, overdone or released.
const MAJORS_REV = [
  'Reversed, The Fool steps without looking. The trust has become carelessness, or the leap is being put off out of fear. Either way the beginning is not yet clean.',
  'Reversed, The Magician’s skill is unused or misused: scattered effort, a gift left on the table, or cleverness turned to manipulation. The tools are there; the will to use them honestly is not.',
  'Reversed, The High Priestess goes unheard. Intuition is ignored or drowned out by noise, and something hidden stays hidden. Get quiet before deciding.',
  'Reversed, The Empress’s abundance stalls. Care becomes smothering or is withheld altogether, and creative work dries up. Look after yourself before anyone else.',
  'Reversed, The Emperor’s order turns rigid or collapses. Control becomes domination, or there is no structure at all. Ask who is really in charge.',
  'Reversed, The Hierophant questions the rule book. Tradition feels hollow, or belief has hardened into dogma. A personal path is calling, and it may mean breaking ranks.',
  'Reversed, The Lovers fall out of step. A choice is being avoided, values pull in different directions, or a bond has lost its balance. Honesty with yourself comes first.',
  'Reversed, The Chariot runs off course. The two forces are pulling apart, drive turns to aggression, or the will has stalled. Take the reins back before pushing on.',
  'Reversed, Strength wavers. Self-doubt, raw temper, or a fear that has not been faced takes the lead. Gentleness toward yourself is the way back to courage.',
  'Reversed, The Hermit has been alone too long, or refuses to look inward at all. Withdrawal has become isolation; the lantern needs to be carried back among people.',
  'Reversed, the Wheel of Fortune turns against you, or you are fighting a change that has already come. Bad luck, a broken cycle, the same mistake repeated. Let go of the old turn.',
  'Reversed, Justice is off balance: an unfair result, a truth avoided, a responsibility dodged. Own your part and the scales begin to right themselves.',
  'Reversed, The Hanged Man struggles on the rope. The pause has become stalling, or the sacrifice is pointless. Either accept the wait or end it.',
  'Reversed, Death is resisted. Something that has ended is being held on to, and nothing new can come until it is released. The change is slower and harder for the delay.',
  'Reversed, Temperance loses its measure. Excess, impatience, or two things that will not mix. Step back and find the proportion again.',
  'Reversed, The Devil’s chains come loose. A habit or tie is seen for what it is, and freedom becomes possible. The work is in actually walking away.',
  'Reversed, The Tower’s collapse is delayed or only partial. A disaster narrowly avoided, or a necessary upheaval being held off. What is false will still have to fall.',
  'Reversed, The Star dims. Hope is hard to find, faith is shaken, and inspiration feels far off. It is still there; look up again.',
  'Reversed, The Moon’s fog begins to lift. Confusion clears, a fear turns out smaller than it seemed, or a buried feeling surfaces. Trust what becomes clear.',
  'Reversed, The Sun is behind cloud. Joy is muted, success is delayed, or optimism has run ahead of the facts. The light has not gone, only dimmed.',
  'Reversed, Judgement’s call goes unanswered. Self-doubt, harsh self-criticism, or a refusal to learn from the past. Forgiveness, of yourself included, opens the way.',
  'Reversed, The World is not yet finished. A last step is missing, a shortcut has left a gap, or a chapter will not close. Complete it properly before moving on.',
];

const MINORS_REV: Record<string, string[]> = {
  wands: [
    'Reversed, the Ace of Wands is a spark that will not catch: a delay, low energy, or an idea not ready to act on.',
    'Reversed, the Two of Wands hesitates at the threshold: fear of the unknown, or a plan that was never properly made.',
    'Reversed, the Three of Wands sees ships that do not come in: setbacks abroad, delays, or plans that looked too far ahead.',
    'Reversed, the Four of Wands is a celebration cut short: tension at home, a transition not settled, or support that has gone.',
    'Reversed, the Five of Wands ends the fight or buries it: conflict avoided, or tension kept inside where it festers.',
    'Reversed, the Six of Wands loses the crowd: success not recognised, pride before a fall, or a win that goes to the head.',
    'Reversed, the Seven of Wands gives ground: overwhelmed, tired of defending, ready to give up a position.',
    'Reversed, the Eight of Wands stalls in mid-air: delays, news that does not arrive, or energy scattered in too many directions.',
    'Reversed, the Nine of Wands is past its limit: exhaustion, suspicion of everyone, a stand held out of stubbornness.',
    'Reversed, the Ten of Wands sets the load down, or collapses under it. It is time to delegate, or to drop what is not yours.',
    'Reversed, the Page of Wands is all talk: hasty words, bad news, or enthusiasm without a direction.',
    'Reversed, the Knight of Wands burns out: recklessness, impatience, plans abandoned halfway.',
    'Reversed, the Queen of Wands loses her warmth: jealousy, insecurity, or confidence turned demanding.',
    'Reversed, the King of Wands leads badly: arrogance, impulsive decisions, vision forced on others.',
  ],
  cups: [
    'Reversed, the Ace of Cups is a cup held upside down: feelings blocked, love not received, an emptiness that wants attention.',
    'Reversed, the Two of Cups is a bond out of balance: mistrust, a quarrel, or a partnership that has drifted.',
    'Reversed, the Three of Cups is a party that goes wrong: gossip, overindulgence, or feeling left out of the circle.',
    'Reversed, the Four of Cups looks up at last: new awareness, accepting what is offered, and moving on from boredom.',
    'Reversed, the Five of Cups turns round: grief easing, forgiveness, and noticing the two cups that still stand.',
    'Reversed, the Six of Cups is stuck in the past, or finally leaving it: nostalgia that holds back, or growing up.',
    'Reversed, the Seven of Cups clears the clouds: a decision made, wishful thinking dropped, focus regained.',
    'Reversed, the Eight of Cups cannot leave: fear of change, drifting, or going back to what was already outgrown.',
    'Reversed, the Nine of Cups grants the wish and it does not satisfy: smugness, excess, or wanting the wrong thing.',
    'Reversed, the Ten of Cups shows a home out of tune: family tension, broken expectations, or values that no longer match.',
    'Reversed, the Page of Cups is easily hurt: emotional immaturity, escapism, or a message that does not come.',
    'Reversed, the Knight of Cups is the charmer with nothing behind it: moodiness, unrealistic ideals, promises not kept.',
    'Reversed, the Queen of Cups feels too much and holds too little: dependence, martyrdom, care that drains her.',
    'Reversed, the King of Cups is calm on top and stormy below: manipulation, volatility, or feelings shut away.',
  ],
  swords: [
    'Reversed, the Ace of Swords cuts the wrong way: confusion, harsh words, or a truth used as a weapon.',
    'Reversed, the Two of Swords takes off the blindfold: too much information, or a decision forced at last.',
    'Reversed, the Three of Swords begins to heal: releasing pain, forgiving, letting the rain stop.',
    'Reversed, the Four of Swords cannot rest: restlessness, burnout, or a too-early return to the fight.',
    'Reversed, the Five of Swords looks for peace: reconciliation, regret, or a grudge that lingers.',
    'Reversed, the Six of Swords cannot leave the shore: resistance to change, unfinished business, a journey delayed.',
    'Reversed, the Seven of Swords is caught or comes clean: conscience, confession, a scheme that fails.',
    'Reversed, the Eight of Swords steps out of the cage: release, a new perspective, seeing that the bonds were loose.',
    'Reversed, the Nine of Swords wakes from the nightmare: hope returning, or despair reaching its worst before it breaks.',
    'Reversed, the Ten of Swords is recovery: the worst is over, or a painful ending resisted and dragged out.',
    'Reversed, the Page of Swords is sharp-tongued and unfocused: gossip, all talk, ideas scattered.',
    'Reversed, the Knight of Swords charges without aim: aggression, recklessness, words that wound.',
    'Reversed, the Queen of Swords turns cold: bitterness, cruelty, judgement without kindness.',
    'Reversed, the King of Swords abuses his authority: manipulation, cold logic used to control.',
  ],
  pentacles: [
    'Reversed, the Ace of Pentacles is a chance missed: poor planning, a loss, or an opportunity that does not take root.',
    'Reversed, the Two of Pentacles drops a coin: overwhelm, disorganisation, too many things at once.',
    'Reversed, the Three of Pentacles shows sloppy work: poor teamwork, no plan, or skill not recognised.',
    'Reversed, the Four of Pentacles lets go, or grips tighter: greed, or the relief of loosening control.',
    'Reversed, the Five of Pentacles walks in out of the snow: recovery, help arriving, faith renewed.',
    'Reversed, the Six of Pentacles gives with strings attached: debt, one-sided generosity, or power over the receiver.',
    'Reversed, the Seven of Pentacles sees little return: impatience, wasted effort, or work abandoned too soon.',
    'Reversed, the Eight of Pentacles becomes a grind: perfectionism, dull routine, or careless work.',
    'Reversed, the Nine of Pentacles is comfort bought at a price: overwork, dependence, or show without substance.',
    'Reversed, the Ten of Pentacles is a family fortune under strain: disputes over money, loss, an inheritance contested.',
    'Reversed, the Page of Pentacles procrastinates: lack of progress, or plans that never leave the page.',
    'Reversed, the Knight of Pentacles stops moving: stagnation, boredom, or steadiness become stubbornness.',
    'Reversed, the Queen of Pentacles neglects herself or smothers others: work and home out of balance.',
    'Reversed, the King of Pentacles clutches his wealth: greed, stubbornness, success measured only in money.',
  ],
};

/** What a card says reversed, by its slug. */
export function cardTextReversed(slug: string): string {
  const [suit, n] = slug.split('-');
  return suit === 'major' ? MAJORS_REV[Number(n)] : MINORS_REV[suit]?.[Number(n) - 1] ?? '';
}

/** What each aspect means, keyed by its angle in degrees. */
export const ASPECT_TEXT: Record<number, { key: string; text: string }> = {
  0: { key: 'Fusion · emphasis · a new cycle', text: 'In a conjunction the two planets stand together and act as one. Their energies blend and amplify each other, for good or ill, and a new cycle between them begins here.' },
  60: { key: 'Opportunity · ease · cooperation', text: 'A sextile is a friendly opening between the two planets. It offers help and opportunity, but gently: it works best when you take it up.' },
  90: { key: 'Tension · friction · the push to act', text: 'A square sets the two planets at cross purposes. The friction is uncomfortable, but it is also the pressure that forces growth, decisions and change.' },
  120: { key: 'Harmony · flow · natural gifts', text: 'A trine joins the two planets in the same element, so they support each other easily. It brings talent and good fortune, though ease can also mean complacency.' },
  180: { key: 'Polarity · awareness · balance', text: 'In an opposition the two planets face each other across the sky. Each sees itself in the other; the task is balance, and the meeting point often comes through other people.' },
  30: { key: 'Adjustment · subtle growth', text: 'A semi-sextile links neighbouring signs that have little in common. It asks for small adjustments and slow, quiet growth.' },
  45: { key: 'Irritation · minor friction', text: 'A semi-square is a lesser square: a nagging tension that prompts small but necessary action.' },
  72: { key: 'Creativity · talent · style', text: 'A quintile links the two planets through the number five, traditionally the number of creative skill and personal flair.' },
  135: { key: 'Agitation · overreach', text: 'A sesquiquadrate is a square and a half: restless pressure that tends to show up as overreaction or a sudden push.' },
  150: { key: 'Adjustment · an awkward fit', text: 'A quincunx joins signs with nothing in common. The two planets cannot see each other well, and living with them asks for constant small adjustments.' },
};

// ---- transit readings ----
// A transit reading is built from three parts written once each: what the moving planet brings, what part of
// the birth chart it touches, and how the aspect between them works.

/** What a transiting body brings: a verb for the headline, a noun phrase for the reading, and how long it lasts. */
export const TRANSIT_BRINGS: Record<string, { verb: string; brings: string; lasts: string }> = {
  sun: { verb: 'Lighting up', brings: 'attention, energy and a few days of visibility', lasts: 'The Sun’s transits last a day or two either side of exact.' },
  moon: { verb: 'Stirring', brings: 'a passing mood, a need or a reaction', lasts: 'The Moon’s transits pass within a few hours.' },
  mercury: { verb: 'Turning the mind to', brings: 'conversations, news, errands and decisions', lasts: 'Mercury’s transits last a few days, longer when it is retrograde.' },
  venus: { verb: 'Sweetening', brings: 'affection, pleasure, money and the wish to get along', lasts: 'Venus’s transits last a few days, longer when it is retrograde.' },
  mars: { verb: 'Energising', brings: 'drive, heat, impatience and the push to act', lasts: 'Mars’s transits last about a week, longer when it is retrograde.' },
  jupiter: { verb: 'Expanding', brings: 'growth, opportunity, confidence and generosity, sometimes to excess', lasts: 'Jupiter’s transits are felt for a few weeks, and can come back in up to three passes over several months.' },
  saturn: { verb: 'Testing', brings: 'limits, responsibility, delay and the demand to make things real', lasts: 'Saturn’s transits work over months, often in three passes; what is built under them lasts.' },
  uranus: { verb: 'Awakening', brings: 'sudden change, release, restlessness and the urge for freedom', lasts: 'Uranus’s transits unfold over a year or two, usually in several passes.' },
  neptune: { verb: 'Dissolving', brings: 'inspiration, sensitivity, longing and some confusion', lasts: 'Neptune’s transits are slow and subtle, working over a year or two in several passes.' },
  pluto: { verb: 'Transforming', brings: 'intensity, upheaval, buried power and deep, lasting change', lasts: 'Pluto’s transits are among the longest, working over two years or more in several passes.' },
  chiron: { verb: 'Touching the wound in', brings: 'old hurts, healing and the wisdom that comes from them', lasts: 'Chiron’s transits work over months, often in several passes.' },
};

/** What a natal point stands for: a short object for the headline and a fuller one for the reading. */
export const NATAL_MEANS: Record<string, { short: string; long: string }> = {
  sun: { short: 'your sense of self', long: 'your sense of self, your vitality and what you are here to do' },
  moon: { short: 'your feelings', long: 'your feelings, your needs and your sense of home and safety' },
  mercury: { short: 'your thinking', long: 'how you think, speak, learn and make your plans' },
  venus: { short: 'your relationships', long: 'your relationships, your values, your pleasures and your money' },
  mars: { short: 'your drive', long: 'your drive, your desire and the way you assert yourself' },
  jupiter: { short: 'your faith and growth', long: 'your faith, your hopes and the ways you grow' },
  saturn: { short: 'your structures', long: 'your commitments, your fears and the structures you rely on' },
  uranus: { short: 'your independence', long: 'your independence and your need to be different' },
  neptune: { short: 'your ideals', long: 'your ideals, your imagination and your spiritual life' },
  pluto: { short: 'your deepest drives', long: 'your deepest drives, your power and what you hold on to' },
  chiron: { short: 'your old wound', long: 'your old wound and your gift for helping others heal' },
  asc: { short: 'how you meet the world', long: 'how you meet the world: your body, your manner and your first impressions' },
  mc: { short: 'your path and reputation', long: 'your career, your reputation and the direction of your life' },
};

/** How each aspect works between the moving planet and the natal point: a verb before it, the effect after it. */
export const ASPECT_MANNER: Record<number, { verb: string; then: string; advice: string }> = {
  0: { verb: 'merges with', then: 'so the two act as one and this part of you is intensified', advice: 'It marks a beginning: what starts now carries the transit\u2019s stamp.' },
  60: { verb: 'opens a door to', then: 'gently: the help is there, but only if you take it up', advice: 'Small, deliberate steps work best.' },
  90: { verb: 'presses against', then: 'creating friction that asks for a decision or an effort', advice: 'The pressure is uncomfortable but productive: act rather than wait.' },
  120: { verb: 'flows easily into', then: 'so things fall into place with little resistance', advice: 'Use the ease well; it is easy to let a good time slip by.' },
  180: { verb: 'faces', then: 'from across the chart, often through other people, asking you to find a balance', advice: 'What others reflect back to you now is worth listening to.' },
};

/** A transit reading: a short headline and a few sentences. */
export function transitReading(body: string, natal: string, angle: number): { headline: string; text: string } | null {
  const t = TRANSIT_BRINGS[body], n = NATAL_MEANS[natal], a = ASPECT_MANNER[angle];
  if (!t || !n || !a) return null;
  const name = body === 'sun' || body === 'moon' ? `The ${body[0].toUpperCase() + body.slice(1)}` : body[0].toUpperCase() + body.slice(1);
  return {
    headline: `${t.verb} ${n.short}`,
    text: `${name} brings ${t.brings}. Here it ${a.verb} ${n.long}, ${a.then}. ${a.advice} ${t.lasts}`,
  };
}
