// The ten spheres of the Tree of Life, as the Hermetic Qabalah of the Golden Dawn gives them (the tables of
// Mathers, Crowley's 777 and Regardie's Golden Dawn), with a note on each from the Jewish sources it grew from.
// Planets and cards come from src/cards.ts; this file holds the names, the attributions and the writing.

export interface Sphere {
  n: number; id: string; name: string; he: string; meaning: string;
  /** other titles the sphere is known by */
  titles: string;
  god: [string, string]; archangel: [string, string]; choir: [string, string, string];
  /** the "mundane chakra": the sphere in the visible heavens */
  heaven: [string, string];
  virtue: string; vice: string; experience: string; image: string;
  /** colours in the King scale (Atziluth) and the Queen scale (Briah) */
  king: [string, string]; queen: [string, string];
  /** the Sepher Yetzirah's "intelligence" of this sphere, as the 32 Paths of Wisdom number it */
  intelligence: string;
  kicker: string; body: string[];
  /** where the Jewish Kabbalah sees it differently, or more */
  roots: string;
  /** a question to sit with */
  ask: string;
}

export const SPHERES: Sphere[] = [
  {
    n: 1, id: 'kether', name: 'Kether', he: 'כתר', meaning: 'Crown', titles: 'The Ancient of Days · the Smooth Point · the Vast Countenance (Arikh Anpin)',
    god: ['Eheieh', 'אהיה'], archangel: ['Metatron', 'מטטרון'], choir: ['Chayoth ha-Qadesh', 'חיות הקדש', 'the Holy Living Creatures'],
    heaven: ['Rashith ha-Gilgalim', 'the First Swirlings, the Primum Mobile'],
    virtue: 'Attainment: the completion of the Great Work', vice: 'None', experience: 'Union with God', image: 'An ancient bearded king, seen in profile',
    king: ['Brilliance', '255,255,255'], queen: ['Pure white brilliance', '246,248,255'], intelligence: 'The Admirable or Hidden Intelligence',
    kicker: 'The first point of being: everything that will ever be, still one.',
    body: [
      'Kether is where the light of the Ein Sof first becomes something: a single point, with no size and no parts, holding everything that will unfold below it. The Golden Dawn calls it the First Swirlings, the first motion of the heavens before any star or planet, so no planet sits here. Its divine name, Eheieh, means simply “I am”: being itself, before it is being anything in particular.',
      'Every sphere beneath it is Kether seen from further away. That is why the Tree is said to have its root above and its branches below, and why the four Aces of the tarot, the roots of the four elements, are placed here. In a life, Kether is the deepest sense of self that is left when every role and quality has been set aside.',
      'Its image is an old king seen only in profile, half his face turned away: something that can be approached but never seen whole. Its spiritual experience is union, which is why it has no vice. There is no one left in it to fall short.',
    ],
    roots: 'In much Jewish Kabbalah Keter is so close to the Ein Sof that it is not counted among the ten at all; Isaac Luria and others count Da’at, Knowledge, instead. It is called Ratzon, the divine Will, and Ayin, Nothing, because nothing can be said of it.',
    ask: 'What remains of you when every role you play is set down?',
  },
  {
    n: 2, id: 'chokmah', name: 'Chokmah', he: 'חכמה', meaning: 'Wisdom', titles: 'Abba, the Supernal Father · the Power of Yetzirah · the Second Glory',
    god: ['Yah', 'יה'], archangel: ['Ratziel', 'רזיאל'], choir: ['Auphanim', 'אופנים', 'the Wheels'],
    heaven: ['Masloth', 'the sphere of the Zodiac and the fixed stars'],
    virtue: 'Devotion', vice: 'None', experience: 'The vision of God face to face', image: 'A bearded man',
    king: ['Pure soft blue', '150,190,255'], queen: ['Grey', '150,152,160'], intelligence: 'The Illuminating Intelligence',
    kicker: 'The first flash of force: pure energy, before it has any form.',
    body: [
      'If Kether is a point, Chokmah is that point moving: the first outpouring of force, the line drawn out from it. It is the Supernal Father, the active, seeding power at the head of the Pillar of Mercy. Its heaven is the whole Zodiac, the wheel of the fixed stars, so all twelve signs belong here rather than any one planet.',
      'Chokmah is wisdom in the sense of a flash that comes all at once, before it can be put into words or reasons. It is the moment of insight, the spark of a new idea, raw creative drive. On its own it would pour out endlessly with no shape; it needs Binah beside it to be received and given form.',
      'Ratziel, its archangel, is said to have given Adam a book of all the secrets of creation. Its colour in the highest scale is a soft pure blue, and in the next a cloudy grey, the colour of something too bright to look at directly.',
    ],
    roots: 'The Zohar reads the first word of Genesis, Bereshit, “in the beginning”, as “with Wisdom”: Chokhmah is the beginning from which all else unfolds. Paired with Binah it forms the two Partzufim of Abba and Imma, Father and Mother.',
    ask: 'Where has an insight arrived in you all at once, before you could explain it?',
  },
  {
    n: 3, id: 'binah', name: 'Binah', he: 'בינה', meaning: 'Understanding', titles: 'Aima, the bright fertile Mother · Ama, the dark sterile Mother · Marah, the Great Sea · Khorsia, the Throne',
    god: ['YHVH Elohim', 'יהוה אלהים'], archangel: ['Tzaphkiel', 'צפקיאל'], choir: ['Aralim', 'אראלים', 'the Thrones'],
    heaven: ['Shabbathai', 'Saturn'],
    virtue: 'Silence', vice: 'Avarice', experience: 'The vision of sorrow', image: 'A mature woman, a matron',
    king: ['Crimson', '200,30,60'], queen: ['Black', '20,20,24'], intelligence: 'The Sanctifying Intelligence',
    kicker: 'The great sea that receives the flash and gives it form.',
    body: [
      'Binah is the Supernal Mother. She takes the pure force of Chokmah and gives it shape and limit, as the sea gives shape to a current or a womb to a seed. Every form in the universe begins here, so she is also the beginning of time and of ending: whatever is given a shape will one day lose it. That is why her planet is Saturn and her spiritual experience is the vision of sorrow.',
      'She has two faces. As Aima she is the bright, fruitful mother who brings things to birth; as Ama she is the dark, barren mother, the restriction without which nothing could be born at all. Her colours are crimson in the highest scale and black in the next: the colours of blood and of the deep sea.',
      'Her virtue is silence, the stillness in which something can be received and understood. Understanding here means more than knowing: it is taking something in so fully that it takes form inside you.',
    ],
    roots: 'In Jewish Kabbalah Binah is Imma, the Mother, and the “palace” from which the lower seven sefirot are born. She is linked with teshuvah, return: as all things come out from her, so all things return to her, which is why the Jubilee, the fiftieth year, and the fifty Gates of Understanding belong to her.',
    ask: 'What in your life needs a limit, a form, before it can be born?',
  },
  {
    n: 4, id: 'chesed', name: 'Chesed', he: 'חסד', meaning: 'Mercy', titles: 'Gedulah, Greatness or Magnificence · Love',
    god: ['El', 'אל'], archangel: ['Tzadkiel', 'צדקיאל'], choir: ['Chashmalim', 'חשמלים', 'the Brilliant Ones'],
    heaven: ['Tzedeq', 'Jupiter'],
    virtue: 'Obedience', vice: 'Bigotry, hypocrisy, gluttony and tyranny', experience: 'The vision of love', image: 'A mighty king, crowned and throned',
    king: ['Deep violet', '110,60,180'], queen: ['Blue', '40,90,220'], intelligence: 'The Measuring, Cohesive or Receptacular Intelligence',
    kicker: 'The generous king: the first sphere that can be known, overflowing with grace.',
    body: [
      'Below the Abyss, Chesed is the first sphere of the world as it can be known. Here the force of Chokmah returns, now with form: the open hand of a good king who gives, builds, protects and blesses. Its planet is Jupiter, the great benefic, and its image is a mighty king on his throne, at peace and in command.',
      'Chesed is love as expansion: generosity, mercy, abundance, the instinct to include. Its danger is the same quality without limit. A mercy that never says no becomes indulgence; a king who only expands becomes a glutton or a tyrant. Its vices, bigotry and hypocrisy, are what happens when the wish to do good forgets to look at what it is doing.',
      'It stands at the centre of the Pillar of Mercy, and its counterweight is Geburah across the Tree. Together they are the two hands of every just ruler: one that gives, and one that holds back.',
    ],
    roots: 'In Jewish Kabbalah Chesed is the sefirah of Abraham, whose tent was open on all four sides to welcome travellers. It is the first of the seven sefirot of building, the seven days of creation, and the first day of the Counting of the Omer.',
    ask: 'Where is your generosity strong, and where has it forgotten to look at its effects?',
  },
  {
    n: 5, id: 'geburah', name: 'Geburah', he: 'גבורה', meaning: 'Severity', titles: 'Din, Justice · Pachad, Fear · Strength',
    god: ['Elohim Gibor', 'אלהים גבור'], archangel: ['Khamael', 'כמאל'], choir: ['Seraphim', 'שרפים', 'the Fiery Serpents'],
    heaven: ['Madim', 'Mars'],
    virtue: 'Energy and courage', vice: 'Cruelty and destruction', experience: 'The vision of power', image: 'A mighty warrior in his chariot',
    king: ['Orange', '255,140,40'], queen: ['Scarlet red', '230,30,40'], intelligence: 'The Radical Intelligence',
    kicker: 'The warrior and the surgeon: the strength to cut away what must go.',
    body: [
      'Geburah is Chesed’s opposite and its partner. Where Mercy gives, Severity judges, limits and removes. Its planet is Mars, its image a warrior in his chariot, and its choir the Seraphim, the burning ones. It is the sphere of discipline, courage, justice and the willingness to fight.',
      'Its work is not cruelty but surgery. A garden needs pruning; a body needs an immune system; a life needs the strength to end what has run its course. Without Geburah, Chesed’s abundance would choke itself. Its virtue is energy and courage, and its vice is the same force with no love in it: cruelty and destruction for their own sake.',
      'The Tree sets Geburah at the centre of the Pillar of Severity, beneath Binah. Form must be defended, and sometimes broken, so that life can go on.',
    ],
    roots: 'Jewish Kabbalah calls it Gevurah or Din, judgement, and gives it to Isaac, who was bound on the altar. The Zohar teaches that the worlds before ours fell because they were made of judgement alone, without mercy; this one stands because the two were balanced.',
    ask: 'What in your life is asking to be cut away, and are you finding the courage for it?',
  },
  {
    n: 6, id: 'tiphareth', name: 'Tiphareth', he: 'תפארת', meaning: 'Beauty', titles: 'Zoar Anpin, the Lesser Countenance · Melekh, the King · the Son · Adam',
    god: ['YHVH Eloah va-Daath', 'יהוה אלוה ודעת'], archangel: ['Raphael', 'רפאל'], choir: ['Malachim', 'מלכים', 'the Kings'],
    heaven: ['Shemesh', 'the Sun'],
    virtue: 'Devotion to the Great Work', vice: 'Pride', experience: 'The vision of the harmony of things, and the mysteries of the crucifixion', image: 'A majestic king; a child; a sacrificed god',
    king: ['Clear rose pink', '255,170,190'], queen: ['Yellow gold', '250,210,70'], intelligence: 'The Mediating Intelligence',
    kicker: 'The heart of the Tree, where everything meets and is made beautiful.',
    body: [
      'Tiphareth sits at the very centre of the Tree, joined by paths to every sphere but Malkuth. It is the place of balance between Mercy and Severity, between the heights and the depths, and that balance is what the Qabalah calls beauty. Its planet is the Sun, and its archangel Raphael, the healer.',
      'This is the sphere of the true self: not the personality, which lives below it, and not the pure spirit of Kether above, but the centre where they meet. The Golden Dawn calls the experience of it “knowledge and conversation of the Holy Guardian Angel”. Its images, a king, a child and a sacrificed god, belong to every solar hero who dies and rises again: Osiris, Dionysus, Christ.',
      'Its virtue is devotion to the Great Work, the slow work of becoming whole. Its vice is pride, the self at the centre forgetting that it is only a centre because everything else meets there.',
    ],
    roots: 'In Jewish Kabbalah Tif’eret, also called Rachamim, Compassion, is the central sefirah of the divine Name YHVH and the Holy One, blessed be He, who seeks union with the Shekhinah in Malkhut. It is the sefirah of Jacob, who joined the kindness of Abraham to the strength of Isaac.',
    ask: 'When were you last at the centre of your own life rather than at its edge?',
  },
  {
    n: 7, id: 'netzach', name: 'Netzach', he: 'נצח', meaning: 'Victory', titles: 'Firmness · Endurance · Eternity',
    god: ['YHVH Tzabaoth', 'יהוה צבאות'], archangel: ['Haniel', 'האניאל'], choir: ['Elohim', 'אלהים', 'the Gods'],
    heaven: ['Nogah', 'Venus'],
    virtue: 'Unselfishness', vice: 'Unchastity and lust', experience: 'The vision of beauty triumphant', image: 'A beautiful naked woman',
    king: ['Amber', '255,180,60'], queen: ['Emerald', '30,170,100'], intelligence: 'The Occult or Hidden Intelligence',
    kicker: 'The force of desire, feeling and art: what keeps us going.',
    body: [
      'Netzach is the sphere of Venus: feeling, desire, imagination, art and the love of beauty in the world. It sits at the foot of the Pillar of Mercy, where Chesed’s generosity becomes the urge to make, to enjoy and to connect. Its name, Victory or Endurance, is the strength of what we love: it outlasts reason.',
      'With Hod opposite, it makes the two sides of the personality. Netzach feels; Hod thinks. Netzach is the music, Hod the notation. The Golden Dawn calls this the sphere of the gods, plural, because here the one light breaks into the many images and powers that people have worshipped and painted.',
      'Its virtue is unselfishness, love given without asking for return, and its vice is the same desire turned only to its own pleasure.',
    ],
    roots: 'In Jewish Kabbalah Netzach and Hod are called the two thighs, or the two kidneys that counsel, and together they are the source of prophecy. Netzach is the sefirah of Moses.',
    ask: 'What do you love enough that it has carried you through when reason gave up?',
  },
  {
    n: 8, id: 'hod', name: 'Hod', he: 'הוד', meaning: 'Splendour', titles: 'Glory · Majesty',
    god: ['Elohim Tzabaoth', 'אלהים צבאות'], archangel: ['Michael', 'מיכאל'], choir: ['Beni Elohim', 'בני אלהים', 'the Sons of God'],
    heaven: ['Kokab', 'Mercury'],
    virtue: 'Truthfulness', vice: 'Falsehood and dishonesty', experience: 'The vision of splendour', image: 'A hermaphrodite',
    king: ['Violet purple', '150,70,200'], queen: ['Orange', '255,150,50'], intelligence: 'The Absolute or Perfect Intelligence',
    kicker: 'The sphere of mind, words and magic: the world given names.',
    body: [
      'Hod is the sphere of Mercury: the thinking mind, language, number, learning and ceremony. At the foot of the Pillar of Severity, it takes the raw feeling of Netzach and gives it words, maps, systems and rituals. Every science and every magical tradition lives here, which is why Hermes, god of messengers and magicians, is its planet.',
      'Its splendour is the brilliance of a clear idea, and its virtue is truthfulness: a mind in service of what is real. Its vice is the cleverness that uses words to deceive, others or itself. Its image is a hermaphrodite, because Mercury belongs to neither side and to both.',
      'The Golden Dawn gives Hod to the archangel Michael and Tiphareth to Raphael; some other systems reverse the two.',
    ],
    roots: 'Jewish Kabbalah pairs Hod with Netzach as the two pillars of prophecy and gives it to Aaron, the priest and speaker for Moses: the voice that puts the vision into words.',
    ask: 'Where are your words serving the truth, and where are they hiding from it?',
  },
  {
    n: 9, id: 'yesod', name: 'Yesod', he: 'יסוד', meaning: 'Foundation', titles: 'The Treasure-house of Images · the Tzaddik, the Righteous One',
    god: ['Shaddai El Chai', 'שדי אל חי'], archangel: ['Gabriel', 'גבריאל'], choir: ['Kerubim', 'כרובים', 'the Strong Ones'],
    heaven: ['Levanah', 'the Moon'],
    virtue: 'Independence', vice: 'Idleness', experience: 'The vision of the machinery of the universe', image: 'A beautiful naked man, very strong',
    king: ['Indigo', '60,50,160'], queen: ['Violet', '140,90,210'], intelligence: 'The Pure Intelligence',
    kicker: 'The Moon’s sphere of dream and image, where the world is first made.',
    body: [
      'Yesod gathers everything above it and passes it down into Malkuth. It is the foundation on which the visible world stands: the subtle pattern beneath matter, the realm of dreams, instinct, memory and the imagination. Its planet is the Moon, which reflects the Sun’s light just as Yesod reflects Tiphareth.',
      'The Golden Dawn calls it the Treasure-house of Images. Everything that will happen in the world is first shaped here, in images and currents; this is the astral plane of the magician and the dream world of everyone. Its spiritual experience is the vision of the machinery of the universe: seeing how the hidden currents move what is visible.',
      'Like the Moon it is changeable and full of reflections. Its virtue is independence, standing on one’s own foundation, and its vice idleness, drifting with every tide.',
    ],
    roots: 'In Jewish Kabbalah Yesod is the sefirah of Joseph and the tzaddik, the righteous one, “the foundation of the world” (Proverbs 10:25). It is the channel through which all the upper sefirot flow into Malkhut, the point of union between the Holy One and the Shekhinah.',
    ask: 'Which image or dream is quietly shaping what you are building?',
  },
  {
    n: 10, id: 'malkuth', name: 'Malkuth', he: 'מלכות', meaning: 'Kingdom', titles: 'The Bride · the Queen · the Gate · the Shekhinah',
    god: ['Adonai ha-Aretz', 'אדני הארץ'], archangel: ['Sandalphon', 'סנדלפון'], choir: ['Ashim', 'אשים', 'the Souls of Fire'],
    heaven: ['Cholem Yesodoth', 'the sphere of the elements'],
    virtue: 'Discrimination', vice: 'Avarice and inertia', experience: 'The vision of the Holy Guardian Angel', image: 'A young woman, crowned and throned',
    king: ['Yellow', '255,230,80'], queen: ['Citrine, olive, russet and black', '160,150,90'], intelligence: 'The Resplendent Intelligence',
    kicker: 'The world we live in: where the light comes to rest, and where the way back begins.',
    body: [
      'Malkuth is the physical world: the earth beneath us, the body, the four elements, the everyday. It is the last sphere, where the light that began in Kether finally becomes solid. The Qabalah does not see it as low or fallen but as the kingdom, the place where everything above is fulfilled and made real.',
      'Its colours in the Queen scale are citrine, olive, russet and black: the four elements mixed in the soil. Its image is a young woman crowned and throned, the Bride of the Tree, and the saying goes that “Kether is in Malkuth, and Malkuth is in Kether, but after another manner”. The end of the descent is the start of the return.',
      'That is why its spiritual experience is the vision of the Holy Guardian Angel: every path upward begins here, in the body and in the world as it is. Its virtue is discrimination, telling the real from the false, and its vice is inertia, mistaking the solid world for the whole of it.',
    ],
    roots: 'In Jewish Kabbalah Malkhut is the Shekhinah, the indwelling presence of God in the world, imagined as the Bride and Queen, the Sabbath and the community of Israel. It receives everything from above and has no light of its own, like the Moon. It is the sefirah of King David.',
    ask: 'What would it mean to treat today’s ordinary tasks as the kingdom rather than the waiting room?',
  },
];
