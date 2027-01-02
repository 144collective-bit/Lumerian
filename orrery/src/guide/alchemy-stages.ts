// The four stages of the Great Work, each written out in full for its own door on the Hermetics page
// (src/deck/elements.ts): what happens in the vessel, the operations that do it, the pictures the alchemists
// drew of it, what it is inwardly, how to know you are in it, how to work with it and what goes wrong, and
// where it shows in the tarot and the sky. The guide's shorter articles on the stages are WORK_ARTICLES in ./alchemy.ts.
import type { Block } from './types';

export interface StageGuide {
  id: 'nigredo' | 'albedo' | 'citrinitas' | 'rubedo';
  /** The Latin name, and the colour it is named for. */
  name: string; english: string; colour: string;
  /** The older Greek name, from the four colours of the first alchemists. */
  greek: string;
  /** One line under the title. */
  kicker: string;
  /** In a few words, for the door. */
  line: string;
  /** Facts for the panel at a glance, as [label, value] pairs. */
  facts: [string, string][];
  /** A saying of the alchemists that belongs to the stage, with where it comes from. */
  motto: { text: string; english: string; from: string };
  /** The long prose, section by section. */
  body: Block[];
  /** The operations of the Work done in this stage, each with what it does. */
  operations: [string, string][];
  /** The pictures the alchemists drew of it, each with what it means. */
  images: [string, string][];
  /** How to know you are in it. */
  signs: string[];
  /** How to work with it. */
  practices: string[];
  /** What goes wrong in it. */
  traps: [string, string][];
  /** The cards that belong to it, each with why. */
  cards: [string, string][];
  /** Where it shows in the sky. */
  sky: string[];
  /** Questions to sit with. */
  prompts: string[];
  /** How the stage ends, and what it hands on to the next. */
  ends: string;
}

export const STAGE_GUIDES: StageGuide[] = [
  {
    id: 'nigredo', name: 'Nigredo', english: 'The blackening', colour: 'Black', greek: 'Melanosis',
    kicker: 'The first stage: the matter is broken down, burned and left to rot until nothing of its old form is left.',
    line: 'What was, breaks down and goes black',
    facts: [['Colour', 'Black, the crow’s black'], ['Planet', 'Saturn'], ['Metal', 'Lead'], ['Element', 'Earth'], ['Creature', 'The crow, or raven'], ['Operations', 'Calcination · putrefaction · mortification'], ['In you', 'The shadow, loss, the end of an old self'], ['Its gift', 'The first matter, set free']],
    motto: { text: 'Visita interiora terrae, rectificando invenies occultum lapidem.', english: 'Visit the inside of the earth: by putting it right you will find the hidden stone.', from: 'The alchemists’ motto VITRIOL, from its initials' },
    body: [
      { h: 'Why the Work begins in the dark', p: [
        'Every alchemical recipe starts with the same strange demand: before anything can be made noble, it must first be destroyed. The alchemists called their raw material the prima materia, the first matter, and they did not believe it could be improved as it stood. It had to be taken back to nothing, to the dark undifferentiated stuff that everything was made from, before it could be made into anything new. The nigredo is that taking back. It is the first stage of the Great Work and the longest, and every later stage depends on it having been done properly.',
        'The Greek alchemists of Alexandria, who first described the Work in colours, called this stage melanosis, the blackening. Their Latin heirs called it nigredo. It was the stage of Saturn, the slowest and coldest of the planets, and of lead, his heavy, dull grey metal. It was also the stage of Earth, the heaviest of the four elements, for in the nigredo everything sinks.',
      ] },
      { h: 'In the vessel', p: [
        'In the laboratory, the matter was sealed in a glass vessel, the philosophers’ egg, and set over a slow, steady fire in the furnace called the athanor. First it was calcined: heated until everything volatile was driven off and what remained crumbled to ash. Then it was left to rot in its own moisture, in a gentle wet heat that the alchemists compared to a dunghill or to a womb. The matter swelled, softened, darkened and stank. Its colours dulled until the whole mass in the egg was a uniform, glossy black, which they called the raven’s head, caput corvi.',
        'They took that black as good news. A matter that would not go black was a matter that had not truly died, and nothing would come of it. “Unless the grain of wheat falls into the earth and dies, it remains alone; but if it dies, it bears much fruit”: the words from the Gospel of John were quoted again and again. The blackness proved that the old form was really gone, and that the first matter, the seed under all forms, was finally free.',
      ] },
      { h: 'Inwardly', p: [
        'The alchemists always said they were working on themselves as much as on their metals, and Carl Jung, who spent the last decades of his life reading their books, took them at their word. To Jung, the nigredo was the first stage of what he called individuation: the long process by which a person becomes whole. It begins, he said, with an encounter with the shadow, everything in ourselves we have refused to see.',
        'Lived from the inside, the nigredo is the time when the life you had stops working. A relationship ends, a role is lost, a belief collapses, a body fails, or nothing outward happens at all and the colour simply goes out of things. It feels like depression, grief, confusion or rage, and often like failure. It is the dark night, the time in the belly of the whale. What made it bearable for the alchemists was knowing it was a stage: the blackening was the necessary beginning of a process, not its end.',
        'What dies in the nigredo is not you but a form you have outgrown: a way of seeing yourself, a story you have been telling, an arrangement that once held your life together. The rot is the old form coming apart so its stuff can be used again.',
      ] },
      { h: 'Saturn and lead', p: [
        'Saturn rules the nigredo because Saturn is the planet of limits, time and endings. In the old astrology he is the Great Malefic, the reaper with his scythe, and also the old king of the Golden Age, dethroned and sent down into the earth. His lead is the basest metal, the one furthest from gold, and yet the alchemists insisted that lead held gold hidden inside it. All the Work had to do was draw it out. The lowest thing was the beginning of the highest, and that is the whole hope of the nigredo.',
      ] },
      { h: 'How long it lasts', p: [
        'Some texts give the blackening forty days in the vessel, the same forty as the Flood, the wilderness and Lent. Most simply warn that it takes longer than the alchemist would like, and that it cannot be hurried. Turning up the fire does not shorten it; it burns the matter, and the Work has to start again. The only way through the nigredo is through it, at its own pace.',
      ] },
    ],
    operations: [
      ['Calcination', 'Burning the matter in the open fire until only ash is left: pride, habit and every certainty you did not earn, burned off.'],
      ['Putrefaction', 'Leaving the matter to rot in its own moisture, sealed in the egg: letting what has died come apart, without forcing it.'],
      ['Mortification', 'The killing of the matter: the old king slain, the old self given up for dead.'],
      ['Dissolution (its last part)', 'The black mass softens and starts to loosen in its own waters, the first hint of the washing to come.'],
    ],
    images: [
      ['The crow or raven', 'The black bird, the stage’s own sign. The black that comes before any other colour.'],
      ['The black sun, sol niger', 'The sun eclipsed or gone dark: consciousness swallowed, the light gone underground.'],
      ['The king devoured', 'The old ruler eaten by a grey wolf (antimony, in the laboratory) or drowned in the sea: the governing self overthrown.'],
      ['The skull and the grave', 'Death plainly drawn: the joined lovers of the Rosarium lying dead in a tomb, waiting for their soul to return.'],
      ['The dragon or serpent', 'The first matter itself, raw, poisonous and alive, which must be slain before it can be transformed.'],
      ['The dunghill', 'The warm, foul place where the matter rots: the Stone was said to be found among things people throw away.'],
    ],
    signs: [
      'Something that used to hold your life together no longer does, and you cannot get it back.',
      'The old ways of feeling better have stopped working.',
      'You keep meeting the parts of yourself you would rather not see, in your own reactions and in other people.',
      'Time slows. Effort seems to go nowhere. Everything feels heavy.',
      'You feel stripped back, raw and unsure who you are now.',
      'Grief, anger or shame come up that seem bigger than the thing that set them off.',
    ],
    practices: [
      'Name it. Saying “this is a nigredo” does not make it painless, but it makes it a stage with a shape, not a pit with no floor.',
      'Do not rush the fire. Do the small, steady things that keep a life going: sleep, food, walking, one task a day. Leave the big decisions for later.',
      'Let things end that are ending. Hold a funeral, literally or in writing, for the self or the life that is gone.',
      'Write down what comes up from the dark, without judging it. Dreams are worth keeping now: the alchemists read the vessel’s colours and you can read yours.',
      'Look for what you have been carrying out of habit or fear and let it burn. Ask what is left when it is gone.',
      'Find a witness: a friend, a therapist or a teacher who has been through their own blackening and is not afraid of yours.',
    ],
    traps: [
      ['Running from it', 'Distraction, busyness, a new relationship or a new obsession to avoid the dark. The vessel gets opened too early and the Work spoils.'],
      ['Staying in it', 'Making a home of the dark: identifying with the wound, the depression or the cynicism until rot becomes a way of life.'],
      ['Burning too hot', 'Trying to force the change through, with harshness to yourself or drastic acts. The alchemists warned that too much fire ruins the matter.'],
      ['Doing it alone', 'Sealing yourself away with no one to see you. The egg is sealed, but the alchemist still keeps watch over it.'],
    ],
    cards: [
      ['major-13', 'Death: the clearing, the end that makes room. The sun rises between the towers behind him.'],
      ['major-16', 'The Tower: the sudden collapse of a structure built on a false foundation.'],
      ['major-15', 'The Devil: the shadow and its chains, and in many decks the words solve and coagula on his arms.'],
      ['major-12', 'The Hanged Man: suspended, upside down, giving up control so a deeper sight can come.'],
      ['pentacles-05', 'The Five of Pentacles: poverty and cold outside the lit window. The earthy face of the blackening.'],
    ],
    sky: [
      'In a chart, the nigredo is Saturn’s country: Saturn crossing the Sun, the Moon, the Ascendant or a ruling planet, and above all the Saturn return near 29, 58 and 87, when the life built so far is tested and whatever is false gives way.',
      'Pluto’s transits do the same work more deeply and slowly, a rot from the roots up; the planet is named for the lord of the underworld. The Moon’s dark phase, the two or three days before the new Moon, is the nigredo in miniature every month, Capricorn, Saturn’s own sign, and Scorpio, the sign of death and what is hidden, both carry its weight. On the Arcana sheet the year’s Work opens with calcination in Aries: the fire that burns the matter down to ash.',
    ],
    prompts: [
      'What in your life has already died, that you have not yet let go of?',
      'What would you find if you went down into your own “inside of the earth”?',
      'Which part of yourself have you spent the most effort not seeing?',
      'If this darkness were a vessel, not a pit, what might be cooking in it?',
    ],
    ends: 'The nigredo ends when the matter has rotted all the way and starts to turn pale. Many texts describe a flash of every colour first, the peacock’s tail, cauda pavonis: an iridescence across the black, like oil on water, which tells the alchemist the washing has begun. Inwardly it is the first glimmer of meaning in the dark, the moment you notice you are no longer only falling.',
  },
  {
    id: 'albedo', name: 'Albedo', english: 'The whitening', colour: 'White', greek: 'Leukosis',
    kicker: 'The second stage: the black matter is washed, again and again, until it shines white as silver.',
    line: 'The black is washed until it shines',
    facts: [['Colour', 'White, the moon’s silver'], ['Planet', 'The Moon'], ['Metal', 'Silver'], ['Element', 'Water'], ['Creature', 'The white dove, or swan'], ['Operations', 'Ablution · distillation · sublimation · separation'], ['In you', 'Cleansing, clarity, the soul’s return'], ['Its gift', 'The white stone, which makes silver']],
    motto: { text: 'Dealbate latonem et rumpite libros, ne corda vestra rumpantur.', english: 'Whiten the latten and tear up your books, lest your hearts be torn apart.', from: 'Quoted in the Rosarium philosophorum (1550) and many texts after it' },
    body: [
      { h: 'After the night', p: [
        'Once the matter has died and gone black, it must be washed. The albedo is the long patient cleansing of what the nigredo left behind, until the black gives way to grey and the grey to a shining white. The Greeks called it leukosis, the whitening. The Latin writers called it albedo, and said it was the stage of the Moon and of silver, of Water among the elements, and of the dove that comes after the crow, as Noah’s dove came after his raven.',
        'It is the first stage that feels like progress. But the alchemists were careful to call it the lesser work, opus minor. The white stone made at its end could turn base metals into silver, not gold. It is real, and it is half of the way.',
      ] },
      { h: 'In the vessel', p: [
        'In the laboratory the whitening is done with water and slow heat. The black matter is moistened, then gently warmed so its own moisture rises, condenses on the cool glass of the vessel’s neck and runs back down onto it, over and over. The alchemists called this rain falling on the black earth, or the bath, or ablution: a washing. Each cycle carried a little more of the dark away. The matter was also distilled and sublimed, its finer parts lifted off as vapour and brought down again purified.',
        'Slowly the black dulled to ash-grey, then lightened, until the whole mass in the egg shone white: a white earth, terra alba foliata, “white foliated earth,” or a powder like snow. In the old pictures the white is the moon, the silver queen, the dove, the swan, the lily and the virgin’s milk.',
      ] },
      { h: 'The soul comes back', p: [
        'In the Rosarium philosophorum, a sixteenth-century series of woodcuts that Jung made famous, the joined king and queen lie dead together in a tomb after their union: that is the nigredo. Then dew falls on their bodies from a cloud, washing them, and a small figure, their soul, flies back down to them. The albedo is that return. The matter, dead and black, is made able to receive life again.',
        'Jung read this inwardly as the return of feeling and meaning after a breakdown. The flatness of the nigredo lifts. Tears come, and they wash rather than drown. You begin to see what happened to you, not just suffer it. Jung linked the albedo to the anima, the soul-image, and to reflection: the stage in which a person comes to see, in a cool clear light, what the dark contained.',
      ] },
      { h: 'Why it is moonlight and not daylight', p: [
        'The albedo is ruled by the Moon, and the Moon’s light is borrowed light, reflected from the Sun. This is what the alchemists meant by calling it the lesser work. In the whitening you understand, you are cleansed, you feel at peace, but the light is still the light of reflection, of insight and of seeing. It has not yet become warmth, will and life lived. Many people stop here, and it is a good place to be. The Work, though, does not end at peace; it ends at life.',
        'That is also why the alchemists said “tear up your books.” Purification is not something you can read your way to. The washing has to be done, cycle after cycle, in the vessel itself.',
      ] },
    ],
    operations: [
      ['Ablution (washing)', 'Moistening the black matter and washing it, again and again, until the dark is carried away: tears, confession, honest talk.'],
      ['Distillation', 'Heating the matter so its finer parts rise as vapour and come down again purer: lifting a thought out of the mess and seeing it clearly.'],
      ['Sublimation', 'Driving the volatile up into the vessel’s neck where it settles as a pure crust: raising what was heavy to a finer form.'],
      ['Separation', 'Parting the pure from the impure, the subtle from the gross: knowing what is yours and what is not.'],
    ],
    images: [
      ['The white dove', 'The bird after the crow, the spirit returning: the dove that came back to the ark with a green leaf.'],
      ['The swan', 'The white bird on dark water, pure on what was black. Some writers give it a song as it dies into the next stage.'],
      ['The White Queen, Luna', 'The feminine principle, silver and moon, the bride waiting for the Red King of the last stage.'],
      ['Dew falling on the dead', 'The heavenly water of the Rosarium, washing the joined bodies in their tomb until the soul can come back.'],
      ['The lily and the snow', 'Purity, newness, a white field after the night.'],
      ['The peacock’s tail', 'All colours shining at once on the black: the threshold of the whitening, and its promise.'],
    ],
    signs: [
      'The heaviness lifts a little. You notice light again, sometimes without knowing why.',
      'You cry easily, and it helps.',
      'You can see what happened clearly and talk about it calmly, maybe for the first time.',
      'You want to simplify: clear out a room, a diary, a habit, a relationship that clutters you.',
      'Dreams turn to water, washing, pale animals, the moon, clean places.',
      'You feel peaceful but not yet energetic: clean, but not yet warm.',
    ],
    practices: [
      'Wash, literally: baths, swimming, walking by water. The body takes in the meaning of a ritual quicker than the mind does.',
      'Tell the story of the dark, to a person or on paper, more than once. Each telling is another cycle of the washing.',
      'Sort and separate: write two lists, what you are keeping and what you are leaving behind.',
      'Keep a moon journal: note each night how you feel as the moon waxes and wanes, to learn the rhythm of your own tides.',
      'Practise stillness. Meditation and contemplation belong to the albedo: a still surface reflects clearly.',
      'Forgive, where you can, yourself first. Washing is not pretending the stain was not there; it is letting it go.',
    ],
    traps: [
      ['Spiritual bypass', 'Using the white to cover the black before it is done: forced positivity, “love and light,” calm on top of unprocessed pain.'],
      ['Purity as a cage', 'Over-cleansing: strict diets, rules and rigid ideals. The whitening turned cold, judging the body and the world as dirty.'],
      ['Stopping at the moon', 'Mistaking insight for transformation. Understanding everything and changing nothing.'],
      ['Floating', 'Becoming so detached and serene that you stop taking part in your own life.'],
    ],
    cards: [
      ['major-17', 'The Star: pouring water on the earth and back into the pool, the washing after the Tower; calm and hope.'],
      ['major-18', 'The Moon: reflected light, dreams, the tides, the path through the night towards the dawn.'],
      ['major-02', 'The High Priestess: the moon at her feet, silver silence, the knowledge that comes by reflection.'],
      ['major-14', 'Temperance: water passing between the cups, the slow purification by mixing and pouring.'],
      ['cups-06', 'The Six of Cups: innocence, memory, the tender, washed feeling of being clean and young again.'],
    ],
    sky: [
      'In a chart, the albedo is the Moon’s and Neptune’s work: Neptune’s transits that dissolve and heal, and the long softening after a hard Saturn or Pluto passage has done its work. A Jupiter trine after a difficult season often feels like the whitening.',
      'Each month the waxing Moon is a small albedo, light returning night by night, and the water signs, Cancer, Scorpio and Pisces, hold its feeling. On the Arcana sheet its operations follow one another through the summer and autumn: dissolution in Cancer, distillation in Virgo, sublimation in Libra and separation in Scorpio. The full Moon is its high point: the whole face lit, the lesser work complete.',
    ],
    prompts: [
      'What has the dark left behind that is ready to be washed?',
      'What do you see now that you could not see before?',
      'Where are you using calm to avoid something that still needs feeling?',
      'What would it mean for you to be clean, not perfect?',
    ],
    ends: 'The albedo ends when the white is steady and shining and stays white whatever is done to it. Then the alchemist turns the fire up. The silver of the moon is not the end, and in the heat of the next stage the white starts, very gently, to blush yellow at its edges, like the sky before the sun comes up.',
  },
  {
    id: 'citrinitas', name: 'Citrinitas', english: 'The yellowing', colour: 'Yellow', greek: 'Xanthosis',
    kicker: 'The third stage: the dawn, when the white of the moon begins to take the gold of the sun.',
    line: 'The silver dawns into gold',
    facts: [['Colour', 'Yellow, the gold of the dawn'], ['Planet', 'The rising Sun'], ['Metal', 'Gold, being made'], ['Element', 'Air'], ['Creature', 'The cock that crows at dawn, and the eagle'], ['Operations', 'Fermentation · cibation · exaltation'], ['In you', 'Awakening, wisdom made your own'], ['Its gift', 'Understanding that has become sight']],
    motto: { text: 'Aurora consurgens.', english: 'The dawn rising.', from: 'Title of a fifteenth-century alchemical book, once credited to Thomas Aquinas' },
    body: [
      { h: 'The forgotten stage', p: [
        'The first alchemists, writing in Greek in Egypt, counted four colours in the Work: black, white, yellow and red, melanosis, leukosis, xanthosis and iosis. Over the centuries the yellow was quietly dropped. By the fifteenth and sixteenth centuries most writers spoke of three stages only, black, white and red, and the yellowing was folded into the others. Jung, who noticed the change, thought something had been lost with it.',
        'Restored, the citrinitas is the dawn between the moon’s night and the sun’s day: the moment the silver light of the albedo starts to turn gold. It is the stage of the rising Sun, of gold coming into being, and of Air, the element of light, breath and mind. In this app it stands where the first alchemists put it, as the third of four.',
      ] },
      { h: 'In the vessel', p: [
        'In the laboratory the white matter was not finished. To take it from silver towards gold, the alchemists fed it and warmed it. They added a small amount of gold or prepared solar matter as a ferment, just as a baker adds leaven to dough, and kept the fire higher and steadier than before. The white matter took in the ferment, swelled, warmed and slowly yellowed, first a faint cream, then a straw colour, then a full citrine, the yellow of lemons and of the sky at sunrise.',
        'They called this fermentation, and the slow feeding of the matter with fresh portions of its own substance cibation, from the Latin for food. The yellow showed that the matter was alive in a new way: no longer just pure, but active, growing, ripening towards gold.',
      ] },
      { h: 'Inwardly', p: [
        'Inwardly, the citrinitas is the moment insight becomes your own light. In the albedo you saw clearly, by reflection; in the yellowing the light starts to come from inside. Understanding turns into wisdom, something you live by, not only know. It is the stage of awakening: the morning after a long illness when you feel your own strength come back, or the day a lesson you have been taught for years finally becomes obvious.',
        'Jung linked the move from the albedo to the citrinitas with the move from lunar to solar consciousness: from a receptive, reflecting mind to an active, illuminated one. The light that only showed things now starts to warm them. The old Gnostic and alchemical writers spoke of the sun rising in the soul, or the inner sun; the yellowing is its first glow over the horizon.',
      ] },
      { h: 'Why it matters', p: [
        'Without the yellowing, the Work can seem to jump straight from purity to perfection, from the white stone to the red. In life the jump does not happen. Between being clean and being whole there is a long ripening, in which what you have understood is tested in daylight, fed with experience and grown into. The citrinitas is that ripening, and it is why the alchemists of Alexandria were right to count it.',
        'It is also the stage of the teacher’s first light. The yellow is the colour of the sun’s rays and of the halo; in the citrinitas the work you did for yourself starts to be useful to others, as a dawn is useful to everything it falls on.',
      ] },
    ],
    operations: [
      ['Fermentation', 'Adding a little gold, as leaven, to the white matter so it ripens towards gold itself: letting something living and wise into what you have cleansed.'],
      ['Cibation', 'Feeding the matter with fresh portions of its own substance, little by little: steady nourishment, practice and experience.'],
      ['Exaltation', 'Raising the matter in subtlety and power: insight lifted into vision, knowledge into wisdom.'],
      ['Illumination', 'The matter starting to give off its own light: the inner sun beginning to rise.'],
    ],
    images: [
      ['The dawn', 'The rising sun, aurora consurgens, the gold creeping into a white sky: the stage’s own sign.'],
      ['The cock crowing', 'The bird that calls up the sun: awakening, alertness, the herald of the light.'],
      ['The eagle flying sunwards', 'The spirit rising into the light, the volatile part of the matter climbing towards the sun.'],
      ['The golden flower', 'The bud opening in the morning: the inner sun, the first bloom of the Stone.'],
      ['The child on the white horse', 'From the tarot’s Sun card: the soul reborn, riding out into daylight.'],
      ['Leaven in bread', 'The ferment that makes the whole loaf rise: a little gold that turns everything it touches.'],
    ],
    signs: [
      'Things you struggled with start to make sense: not as theory, but as something you simply see.',
      'Energy returns, and with it curiosity and appetite.',
      'You notice you are saying what you mean more often, and acting on it.',
      'People start to ask your advice about the very things you went through.',
      'You wake earlier, or feel most yourself in the morning.',
      'You feel grateful, warm and quietly confident, though not yet complete.',
    ],
    practices: [
      'Greet the dawn: watch a few sunrises. The body learns the stage from the sky.',
      'Feed the work: choose one daily practice, reading, writing, prayer, movement or craft, and keep it.',
      'Teach what you have learned, to one person. Wisdom ripens by being shared.',
      'Write down the insights of the albedo and ask of each: how would I live differently if this were true?',
      'Let in a ferment: someone or something wiser than you, a teacher, a tradition, a great book, to leaven what you have.',
      'Act on one insight in daylight. The yellowing is the stage where understanding first becomes deed.',
    ],
    traps: [
      ['Inflation', 'Mistaking the dawn for noon: deciding you are enlightened and others are not. The first gold goes to the head.'],
      ['All light, no warmth', 'Wisdom kept in the mind. Clever, articulate and still unchanged in how you treat people.'],
      ['Hurrying the ripening', 'Picking the fruit green: announcing, launching or committing before the light has steadied.'],
      ['Losing the night', 'Forgetting the blackening and the whitening once the sun is up, and with them the humility they taught.'],
    ],
    cards: [
      ['major-19', 'The Sun: the child riding into the light under a great golden sun. Joy, clarity and the day begun.'],
      ['major-00', 'The Fool: Air’s card, stepping lightly into the open morning with everything ahead.'],
      ['major-09', 'The Hermit: the lantern of wisdom carried and offered to others, light earned in the dark.'],
      ['major-06', 'The Lovers: the angel of Air over the two, the sun overhead, the meeting that prepares the union.'],
      ['swords-01', 'The Ace of Swords: a clear thought cutting through, crowned; mind become illumination.'],
    ],
    sky: [
      'In a chart, the citrinitas is the work of the Sun and Jupiter: a Jupiter transit to the Sun or a ruling planet, the year of a progressed new Moon turning to its first crescent, or the long-awaited moment when a hard season’s lesson pays off.',
      'Every morning’s sunrise is a small citrinitas, and so is the Sun’s return to your birth degree each birthday. The air signs, Gemini, Libra and Aquarius, carry its quick, bright work. On the Arcana sheet fermentation falls in Capricorn, at the winter solstice, when the Sun is reborn and the light starts to return, and digestion, the slow ripening heat, falls in Leo.',
    ],
    prompts: [
      'What do you understand now that you only knew about before?',
      'Who could use what you have learned, and how will you give it to them?',
      'What daily practice would feed your light?',
      'Where is your light still all in your head, not yet in your hands?',
    ],
    ends: 'The citrinitas ends when the yellow deepens and starts to burn: the gold of the morning ripening into the red of full day. The alchemist now gives the fire its full strength. What has been made pure and bright is ready to be made whole, and in the next and last stage the gold will be fired until it turns red.',
  },
  {
    id: 'rubedo', name: 'Rubedo', english: 'The reddening', colour: 'Red', greek: 'Iosis',
    kicker: 'The last stage: the matter is fired red, the opposites are married, and the Stone is made.',
    line: 'The opposites made one, and the Stone born',
    facts: [['Colour', 'Red, the red of gold and blood'], ['Planet', 'The Sun at noon'], ['Metal', 'Gold'], ['Element', 'Fire'], ['Creature', 'The phoenix, and the pelican'], ['Operations', 'Coagulation · fixation · conjunction · multiplication · projection'], ['In you', 'Wholeness: the self, lived'], ['Its gift', 'The Philosopher’s Stone']],
    motto: { text: 'Pater eius est Sol, mater eius Luna.', english: 'Its father is the Sun, its mother the Moon.', from: 'The Emerald Tablet of Hermes Trismegistus' },
    body: [
      { h: 'The end of the Work', p: [
        'The rubedo is the reddening, the last stage of the Great Work and the one all the others were for. The Greeks called it iosis, a word for a deep red-violet; the Latin writers called it rubedo and said it was the stage of the Sun at its height, of gold, of Fire, and of the Philosopher’s Stone. Out of it came the red stone, the tincture, the elixir: the substance that could turn base metal into gold and, in legend, heal every disease and lengthen life.',
        'Where the albedo was the lesser work, the rubedo is the greater, opus magnum. Its colour is not the cold silver of reflection but the red of blood and fire: the light of the sun become life and heat.',
      ] },
      { h: 'In the vessel', p: [
        'In the laboratory, the white and yellowed matter was given the full fire. Over a long, strong, steady heat, the stuff in the egg passed through orange and crimson to a deep, glowing red, and as it did so it became fixed: it would no longer fly off as vapour or melt away, but stayed stable and incorruptible in the hottest fire. This fixing, or coagulation, was the reverse of the nigredo’s dissolving. What had been broken down to nothing was now bound into a form that could not be broken.',
        'The finished Stone was described as a heavy red powder, or a red glass that flowed like wax and did not burn. Then it was multiplied, fed and dissolved and fixed again to increase its strength, and finally projected: a tiny amount thrown onto molten base metal, which turned to gold.',
      ] },
      { h: 'The marriage of opposites', p: [
        'The rubedo is pictured above all as a wedding: the conjunction, coniunctio, of the Red King and the White Queen, of Sol and Luna, of the sulphur that burns and the mercury that flows. The two meet in the bath of the albedo, die together in the nigredo’s tomb, are washed, and here they rise as one: the rebis, the “double thing,” a crowned figure with two heads on one body, standing on a dragon or on the winged globe of the world.',
        'Every pair of opposites the Work dealt with is joined in the rubedo: fixed and volatile, body and spirit, above and below, Sun and Moon. That is the sense of the Emerald Tablet’s line: the Stone’s father is the Sun, its mother the Moon, and it is the child of both.',
      ] },
      { h: 'Inwardly', p: [
        'Jung read the rubedo as the end of individuation: the self, his word for the whole person, conscious and unconscious together, made one and alive. It is not perfection. It is wholeness: the shadow known and included, the soul returned and grown, the light no longer just seen but lived, in a body, in the world, among people.',
        'That last part matters most. The red is the colour of blood, and the Stone is useful only when it is projected onto base metal. Inwardly, the rubedo shows itself less in visions than in how a person loves, works and acts. It is the spiritual life come down to earth: the monk going back to the marketplace, the healer healing. The Work ends where it began, in ordinary matter, but now that matter is gold.',
      ] },
      { h: 'And then again', p: [
        'The Stone was said to multiply: dissolved and fixed again, it grew stronger each time. The alchemists drew the whole Work as a wheel, and the Ouroboros, the serpent eating its own tail, as its sign. The rubedo is an end, but not a full stop. Every completed life meets new first matter, and the Work begins again, deeper each time, from the dark.',
      ] },
    ],
    operations: [
      ['Coagulation and fixation', 'Binding the volatile into a stable form that the fire cannot break: making what you have become steady and lasting.'],
      ['Conjunction', 'The royal marriage of opposites: Sun and Moon, sulphur and mercury, spirit and body joined in one.'],
      ['Multiplication', 'Dissolving and fixing the Stone again to increase its power: the self deepening with every turn of the wheel.'],
      ['Projection', 'Casting a little of the Stone onto base metal, which turns to gold: what you have become changing what it touches.'],
    ],
    images: [
      ['The Red King', 'The sun-king, crowned and in red, risen from the tomb: the matter perfected, consciousness made whole.'],
      ['The rebis', 'The two-headed figure, king and queen in one body, holding the symbols of both: the union of opposites.'],
      ['The phoenix', 'The red bird rising from its own fire: death and rebirth complete, life that fire cannot destroy.'],
      ['The pelican', 'The bird said to feed its young with its own blood: the Stone giving itself away, multiplying by love.'],
      ['The red lion', 'Fire tamed and crowned: the passions not destroyed but made noble.'],
      ['The Ouroboros', 'The serpent biting its tail: the Work complete, and ready to turn again.'],
    ],
    signs: [
      'You feel like yourself, and more than you used to: not a new person, but a whole one.',
      'The parts that once fought in you, the dark and the bright, the soft and the hard, sit at the same table.',
      'What you went through has become useful, to you and to others.',
      'Love and work feel like one thing more often than not.',
      'You can be in the fire, conflict, loss or pressure, without being destroyed by it.',
      'You find yourself starting something, gladly, knowing it will one day mean another blackening.',
    ],
    practices: [
      'Act. Choose one thing the whole Work has prepared you for and do it fully, in the world.',
      'Join your opposites on purpose: write down a pair you once kept apart (strength and tenderness, ambition and rest) and find one way to live both today.',
      'Make a pledge, a ritual or a creative work that marks the completion. The Stone needs a form.',
      'Give something away: time, help, a skill, a story. Projection is the point.',
      'Honour the whole cycle: tell the story of your blackening, whitening, dawn and reddening to someone who is at the start of theirs.',
      'Look for the new first matter. Ask what in your life is quietly asking to begin the Work again.',
    ],
    traps: [
      ['Mistaking red for the end', 'Treating wholeness as a trophy and stopping the Work. The Stone that is not multiplied goes back to lead.'],
      ['Power for its own sake', 'Using the fire and confidence of the rubedo to dominate: gold that has forgotten it came from lead.'],
      ['Burning out', 'Living at full fire with no rest. Even the Stone was made in a sealed vessel, with care.'],
      ['Leaving the world', 'Keeping the gold to yourself. A Stone that is never projected changes nothing.'],
    ],
    cards: [
      ['major-21', 'The World: the dancer in the wreath, the four creatures at the corners, everything joined and moving.'],
      ['major-20', 'Judgement: the trumpet, the dead rising from their tombs: Fire’s card, the call that completes the Work.'],
      ['major-19', 'The Sun: the noon of the Work, gold in full light.'],
      ['major-04', 'The Emperor: the red king on his throne of stone, rule that has been earned.'],
      ['wands-04', 'The Four of Wands: the wedding garland and the celebration, the union made public.'],
    ],
    sky: [
      'In a chart, the rubedo is the Sun lived fully: the life that expresses the Sun’s sign, house and aspects with its whole heart. Its seasons are the great completions: a Jupiter return, a progressed full Moon, the second Saturn return after the work of the first is done, the time Pluto has finished a long transit and something stands where the old ruin was.',
      'The fire signs, Aries, Leo and Sagittarius, carry its heat; Leo is the Sun’s own sign and the sign of the red lion. On the Arcana sheet the binding operations are congelation in Taurus and fixation in Gemini, and the year’s Work ends with multiplication in Aquarius and projection in Pisces, just before calcination in Aries starts it again. Each month the full Moon opposite the Sun is the sky’s picture of the conjunction: Sun and Moon face to face, the whole light given and received.',
    ],
    prompts: [
      'Which opposites in you are ready to be joined?',
      'What have you become that the world could use?',
      'Where is your gold still waiting to be projected onto something ordinary?',
      'What first matter is already gathering for the next turn of the Work?',
    ],
    ends: 'The rubedo does not so much end as overflow. The Stone, once made, is multiplied and projected: given away to turn other matter to gold. And because life keeps bringing new raw matter, the wheel turns. The serpent bites its own tail, the reddened king lies down again in the black, and the Work begins once more, from a deeper place than before.',
  },
];
