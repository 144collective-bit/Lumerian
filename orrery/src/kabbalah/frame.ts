// The frame of the Tree: the four worlds, the three pillars, and what lies above the Crown (the three veils of
// negative existence, and Daath, the hidden sphere). Each is a page of the Kabbalah book.

export interface FrameItem {
  id: string; name: string; he?: string; meaning: string; kicker: string;
  facts: [string, string][]; body: string[]; roots?: string;
  /** spheres it holds, by number, for drawing it lit on the Tree */
  lit: number[];
}

export const WORLDS: FrameItem[] = [
  { id: 'atziluth', name: 'Atziluth', he: 'אצילות', meaning: 'The World of Emanation', kicker: 'The world of the divine names, where the light is still one with its source.', lit: [1, 2],
    facts: [['Letter of the Name', 'Yod (י)'], ['Element', 'Fire'], ['Suit', 'Wands'], ['Court card', 'Kings (Golden Dawn Knights)'], ['Part of the soul', 'Chiah, the life-force, and Yechidah, the single self'], ['Beings', 'The ten divine names'], ['Colour scale', 'The King scale']],
    body: ['The Tree is not one ladder but four, one above the other, and each world is a whole Tree in itself. Atziluth is the highest: emanation, where the light has gone out from the Ein Sof but has not yet become separate from it. Its beings are the ten divine names, Eheieh in Kether down to Adonai in Malkuth, which are not names for God so much as ways God is present.',
      'It belongs to the first letter of the Name YHVH, the Yod, a flame-shaped stroke, and to Fire, the purest element. In the tarot it is the suit of Wands and the Kings: the spark of will before it becomes anything. On the single Tree it is placed in Chokmah, with Kether as the point of the Yod.'],
    roots: 'The doctrine of four worlds comes from Isaiah 43:7, “every one that is called by my name: for I have created him for my glory, I have formed him; yea, I have made him”, read as calling, creating, forming and making. It was set out fully by the Kabbalists of Safed in the sixteenth century.' },
  { id: 'briah', name: 'Briah', he: 'בריאה', meaning: 'The World of Creation', kicker: 'The world of the archangels and the throne: the great patterns of things.', lit: [3],
    facts: [['Letter of the Name', 'Heh (ה)'], ['Element', 'Water'], ['Suit', 'Cups'], ['Court card', 'Queens'], ['Part of the soul', 'Neshamah, the higher soul'], ['Beings', 'The ten archangels'], ['Colour scale', 'The Queen scale']],
    body: ['Briah is creation: the first world in which something stands apart from its source, as a thought stands apart from the mind that thinks it. Here are the great archetypes and the archangels, Metatron to Sandalphon, each the mind of a sphere. The Throne of God described by Ezekiel belongs to this world.',
      'It is the first Heh of the Name and the element of Water: receptive, deep, taking the fire of Atziluth and holding it in shape. In the tarot it is Cups and the Queens. In the soul it is the Neshamah, the higher soul that knows and aspires, and on the single Tree it is Binah, the Mother.'],
    roots: 'In Lurianic Kabbalah Beriyah is the world of the Throne, the first world below the line where creatures can know themselves as separate. Prayer is said to rise through the worlds in order, Assiyah, Yetzirah, Beriyah and Atzilut, as the morning service moves through its parts.' },
  { id: 'yetzirah', name: 'Yetzirah', he: 'יצירה', meaning: 'The World of Formation', kicker: 'The world of the angels and of images: where things take shape.', lit: [4, 5, 6, 7, 8, 9],
    facts: [['Letter of the Name', 'Vav (ו)'], ['Element', 'Air'], ['Suit', 'Swords'], ['Court card', 'Princes (Golden Dawn; Kings or Knights in modern decks)'], ['Part of the soul', 'Ruach, the mind and will'], ['Beings', 'The ten choirs of angels'], ['Colour scale', 'The Prince scale']],
    body: ['Yetzirah is formation: the world of images, forces and feelings, where the patterns of Briah become specific shapes and currents. Its beings are the angelic choirs, from the Holy Living Creatures down to the Souls of Fire. It is also the world of dreams and of the imagination, the astral of the magician.',
      'It is the Vav of the Name, the nail that joins, and the element of Air. In the tarot it is Swords and the Princes. On the single Tree it covers the six spheres around Tiphareth, Chesed to Yesod, which together make the Ruach, the conscious mind and will. The Sepher Yetzirah, the Book of Formation, takes its name from this world.'],
  },
  { id: 'assiah', name: 'Assiah', he: 'עשיה', meaning: 'The World of Action', kicker: 'The world of matter and deeds: the planets, the elements and the body.', lit: [10],
    facts: [['Letter of the Name', 'Final Heh (ה)'], ['Element', 'Earth'], ['Suit', 'Pentacles'], ['Court card', 'Princesses (Pages in modern decks)'], ['Part of the soul', 'Nephesh, the animal soul'], ['Beings', 'The ten heavens: the planets and the elements'], ['Colour scale', 'The Princess scale']],
    body: ['Assiah is action and making: the physical world, and the visible heavens of the planets and stars that stand for the spheres here. Each sphere has its heaven in this world, from the First Swirlings in Kether to the sphere of the elements in Malkuth, which is why astrology belongs to Assiah.',
      'It is the final Heh of the Name, the Daughter, and the element of Earth. In the tarot it is Pentacles and the Princesses. On the single Tree it is Malkuth, and in the soul the Nephesh, the life of the body and its instincts. Nothing above is complete until it is done here.'],
  },
];

export const PILLARS: FrameItem[] = [
  { id: 'severity', name: 'The Pillar of Severity', he: 'בעז', meaning: 'The black pillar · Boaz', kicker: 'The left-hand pillar of form, limit and judgement.', lit: [3, 5, 8],
    facts: [['Spheres', 'Binah, Geburah, Hod'], ['Temple pillar', 'Boaz, “in strength”, the black pillar'], ['Quality', 'Form, restriction, receiving']],
    body: ['The Tree stands in three columns. The left-hand one, seen from the front, is Severity: Binah at its head, then Geburah, then Hod. It is the pillar of form: everything that limits, shapes, judges, names and holds. Without it force would pour out shapelessly and nothing would last.',
      'It is the black pillar of Solomon’s Temple, Boaz, and in Golden Dawn ritual the candidate stands between it and its white twin. It is often called the feminine or passive pillar, which means receptive rather than weak: Binah, the Great Mother, is its crown.'],
    roots: 'In Jewish Kabbalah it is the left side, the side of Din, judgement, and of the Mother. Its excess is the source of the forces of harshness, the sitra achra, “the other side”; its balance is the restraint that gives everything its proper measure.' },
  { id: 'mercy', name: 'The Pillar of Mercy', he: 'יכין', meaning: 'The white pillar · Jachin', kicker: 'The right-hand pillar of force, expansion and giving.', lit: [2, 4, 7],
    facts: [['Spheres', 'Chokmah, Chesed, Netzach'], ['Temple pillar', 'Jachin, “he will establish”, the white pillar'], ['Quality', 'Force, expansion, giving']],
    body: ['The right-hand pillar is Mercy: Chokmah at its head, then Chesed, then Netzach. It is the pillar of force, of energy pouring out, expanding, giving and creating. Without it form would be empty and still; nothing would move.',
      'It is the white pillar of the Temple, Jachin, and is called the masculine or active pillar, with Chokmah, the Supernal Father, at its crown. Read down, it runs from the flash of wisdom, to generous rule, to the love of beauty in the world.'],
    roots: 'In Jewish Kabbalah it is the right side, the side of Chesed, loving-kindness, and of the Father. The right hand draws near while the left hand pushes away: both are needed.' },
  { id: 'mildness', name: 'The Middle Pillar', meaning: 'The Pillar of Mildness, or of Equilibrium', kicker: 'The central pillar of balance, consciousness and the way straight up.', lit: [1, 6, 9, 10],
    facts: [['Spheres', 'Kether, (Daath,) Tiphareth, Yesod, Malkuth'], ['Quality', 'Balance, consciousness, union'], ['Paths on it', 'Tau, Samekh, Gimel']],
    body: ['Between the two runs the Middle Pillar: Kether, the hidden Daath, Tiphareth, Yesod and Malkuth. It is the pillar of balance, where force and form meet and are reconciled, and it is the line of consciousness itself, from the body up to the Crown. The paths along it, Tau, Samekh and Gimel, are the straight way up the Tree.',
      'Israel Regardie’s Middle Pillar exercise, widely used today, builds these spheres in the body as points of light from crown to feet and draws the light down and around through them. The candidate in the Temple, standing between Boaz and Jachin, is the Middle Pillar in person.'],
    roots: 'In Jewish Kabbalah it is the line of Rachamim, compassion, which unites right and left: Keter, Tif’eret, Yesod and Malkhut, the path along which the light flows down most directly. Jacob, of Tif’eret, is the one who unites Abraham and Isaac.' },
];

export const VEILS: FrameItem[] = [
  { id: 'ain', name: 'Ain', he: 'אין', meaning: 'Nothing', kicker: 'The first veil: what is before anything is.', lit: [],
    facts: [['Letters', 'Three: Aleph, Yod, Nun'], ['Also called', 'The Absolute, the Nothing'], ['Place', 'The first of three veils above Kether']],
    body: ['Above the Tree, the Qabalah places three veils of what it calls negative existence: not nothing in the sense of emptiness, but what is before anything can be said to exist at all. The first is Ain, simply “Nothing”, three letters long.',
      'Ain cannot be thought about, since any thought makes it into something. The Golden Dawn taught that it is approached only by negation: it is not this, not that. Its place in the Tree is as the silence behind every sound.'],
  },
  { id: 'ain-soph', name: 'Ain Soph', he: 'אין סוף', meaning: 'Without limit', kicker: 'The second veil: the boundless, the infinite.', lit: [],
    facts: [['Letters', 'Six: Aleph, Yod, Nun, Samekh, Vav, Peh'], ['Also called', 'The Limitless, the Infinite'], ['Place', 'The second veil']],
    body: ['The second veil is Ain Soph, “without end” or “without limit”: the Nothing becoming the Infinite. Where Ain is beyond all qualities, Ain Soph has one, boundlessness, and with it the first faint possibility that something might come to be.',
      'It is the name most writers use for the source of the Tree as a whole. The light that comes down the spheres comes from here, and the return up the Tree is a return here.'],
    roots: 'Ein Sof is the name the Kabbalists of Provence and Gerona, and then the Zohar, gave to God as God is in Godself, beyond all the sefirot. Isaac Luria taught that before creation the Ein Sof filled everything, and drew itself back (tzimtzum) to leave an empty space in which the worlds could be made.' },
  { id: 'ain-soph-aur', name: 'Ain Soph Aur', he: 'אין סוף אור', meaning: 'Limitless light', kicker: 'The third veil: the light without end that becomes the Crown.', lit: [1],
    facts: [['Letters', 'Nine: the six of Ain Soph, and Aleph, Vav, Resh'], ['Also called', 'The Limitless Light'], ['Place', 'The third veil, closest to Kether']],
    body: ['The third veil is Ain Soph Aur, “limitless light”. The Infinite becomes light, and that light gathers itself into a single point: Kether, the Crown. The three veils are drawn as three arcs above the Tree, with nine letters in the last, and the Golden Dawn counted the 3, 6 and 9 letters as a sign of how the Nothing unfolds.',
      'The lightning flash, which zigzags down the spheres in their order, is this light coming down into the world. Every sphere is lit from here.'],
    roots: 'In Lurianic Kabbalah a single ray of the Ein Sof’s light, the kav, entered the empty space after the tzimtzum, and from it the vessels of the sefirot were formed. The vessels could not hold it and shattered (shevirat ha-kelim), and the work of repairing them, tikkun, is given to human beings.' },
  { id: 'daath', name: 'Daath', he: 'דעת', meaning: 'Knowledge', kicker: 'The hidden sphere above the Abyss: not one of the ten, and yet there.', lit: [],
    facts: [['Place', 'On the Middle Pillar, between the Supernals and Chesed'], ['Also called', 'The Abyss, the sphere that is not a sphere']],
    body: ['Between the three Supernals above and the seven spheres below lies the Abyss, and in it Daath, Knowledge: drawn as a dotted circle, a sphere that is not counted among the ten. It is where Chokmah and Binah meet and their union becomes knowable; it is also the gulf that every seeker must cross to reach the Supernals.',
      'In Golden Dawn and later Thelemic teaching Daath is a doorway rather than a station: the point where everything learned must be given up. Its knowledge is the kind that unites, as Genesis says Adam “knew” Eve.'],
    roots: 'In Jewish Kabbalah Da’at is the unifying power of Chokhmah and Binah and in Lurianic counting replaces Keter as one of the ten, since Keter is too hidden to number. It is never a separate sphere in the Western sense of an Abyss to cross.' },
];
