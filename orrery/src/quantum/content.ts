// What the Quantum explorer says: eight stages, each with four ways in (the geometry, Haramein's physics, the
// traditions in Lumerian's library, and the symbols as each tradition reads them), and a card for every part of the
// shape that can be chosen. Symbolic readings are given as their traditions give them, not as proof of one another.
// Film times are for Nassim Haramein's Black Whole (2011); its slides are in quantum/black-whole.html.

export interface Link { href: string; label: string; under?: string }
export interface Block { title?: string; text: string; links?: Link[] }
export type Tab = 'geometry' | 'physics' | 'traditions' | 'symbols';
export const TABS: [Tab, string][] = [['geometry', 'Geometry'], ['physics', 'Physics'], ['traditions', 'Traditions'], ['symbols', 'Symbols']];
export type PartKind = 'singularity' | 'vector' | 'triangle' | 'square' | 'gold' | 'violet' | 'star' | 'octahedron' | 'core' | 'small'
  | 'sphere' | 'circle' | 'fruit' | 'hexagram' | 'sephirah' | 'path' | 'daath' | 'boundary' | 'pole' | 'equator' | 'octave';
export interface Stage { n: string; id: string; name: string; kicker: string; intro: string; facts: string[]; parts: PartKind[]; deeper: Record<Tab, Block[]> }
export interface Part { title: string; kicker: string; text: string[]; symbols?: { from: string; text: string }[]; links?: Link[] }

const lib = (b: string, c: string, label: string, under: string, v?: string): Link => ({ href: `library.html#b=${b}&c=${c}${v ? `&v=${v}` : ''}`, label, under });
const hall = (c: string, label: string) => lib('hall', c, label, 'Manly P. Hall · The Secret Teachings of All Ages');
const kjv = (book: 'kjv1' | 'kjv2', c: string, v: string, label: string) => lib(book, c, label, 'King James Bible', v);
const film = (s: number, label: string, at: string): Link => ({ href: `quantum/black-whole.html#s=${s}`, label, under: `Black Whole · ${at}` });
const kab = (id: string, label: string, under = 'Lumerian Kabbalah'): Link => ({ href: `kabbalah.html#${id}`, label, under });

export const STAGES: Stage[] = [
  {
    n: 'I', id: 'equilibrium', name: 'The Vector Equilibrium', kicker: 'Twelve around one',
    intro: 'From a single point, twelve equal vectors. Join their tips and every edge is as long as every radius: the one shape in which all forces cancel.',
    facts: ['12 vectors', '24 edges', '8 triangles · 6 squares', 'edge = radius'],
    parts: ['singularity', 'vector', 'triangle', 'square'],
    deeper: {
      geometry: [
        { title: 'Twelve equal vectors', text: 'The twelve vectors run from the centre to the midpoints of a cube’s twelve edges. Joined tip to tip, they make 24 edges of exactly the same length as the vectors: the cuboctahedron, with 12 corners, 8 triangular faces and 6 square ones. No other solid has its edges equal to its radius.' },
        { title: 'Twelve spheres around one', text: 'Twelve is the most spheres that can touch one sphere of the same size, and when they do, their centres sit on exactly these twelve points. The vector equilibrium is the shape of the closest packing of spheres: the start of the whole lattice that grows in the stages that follow.' },
        { title: 'Inside it', text: 'Cut it from the centre to each face and it falls into 8 tetrahedra (one under each triangle) and 6 half-octahedra (one under each square). Stage IV finds those 8 tetrahedra again, at the heart of the 64.' },
      ],
      physics: [
        { title: 'Fuller’s equilibrium', text: 'Buckminster Fuller named it the vector equilibrium. Push two equal vectors against each other and the balance is unstable; add two at right angles and the edges grow longer than the radii, unstable again. Only when edges equal radii does every force cancel.', links: [film(23, 'The vector equilibrium', '55:24')] },
        { title: 'The vacuum at rest', text: 'For Haramein, a structure in perfect balance is why the vacuum looks empty to us. All its forces cancel, so it shows nothing, though it is, in his model, infinitely full.', links: [film(9, 'Mostly space', '21:18'), film(10, 'Packing a cubic centimetre', '25:57')] },
      ],
      traditions: [
        { title: 'Number at the root', text: 'The Pythagoreans held that number and figure come before matter, and the point, the One, before number. Hall’s chapters set out their reading of the monad and of the solids built from it.', links: [hall('pythagorean-mathematics', 'Pythagorean Mathematics'), hall('the-life-and-philosophy-of-pythagoras', 'The Life and Philosophy of Pythagoras')] },
        { title: 'The twelve in the sky', text: 'Twelve around a centre is also the zodiac around the Sun, the frame of all of Lumerian’s astrology.', links: [{ href: 'astrology.html', label: 'Astrology', under: 'The twelve signs' }, hall('the-zodiac-and-its-signs', 'The Zodiac and Its Signs')] },
      ],
      symbols: [
        { title: 'Christian symbolism', text: 'Twelve gathered around one is Christ among the twelve apostles. In Revelation the holy city has twelve gates and twelve foundations bearing the apostles’ names, with the Lamb at its centre.', links: [kjv('kjv2', 'matthew', '10:1', 'Matthew 10 · the twelve called'), kjv('kjv2', 'revelation', '21:12', 'Revelation 21 · twelve gates, twelve foundations'), hall('mystic-christianity', 'Mystic Christianity')] },
        { title: 'Israel in the wilderness', text: 'In the Book of Numbers the twelve tribes camp around the Tabernacle, three on each side, with the presence of God at the centre.', links: [kjv('kjv1', 'numbers', '2:2', 'Numbers 2 · the camp around the Tabernacle'), hall('the-tabernacle-in-the-wilderness', 'The Tabernacle in the Wilderness')] },
        { title: 'The solar reading', text: 'Manly P. Hall reads the twelve as the signs of the zodiac and the one at their centre as the Sun, the solar hero of the Mysteries, and finds the same pattern behind many twelve-and-one stories.', links: [hall('the-suna-universal-deity', 'The Sun, a Universal Deity')] },
        { title: 'The thirteenth', text: 'In many traditions the one at the centre is the thirteenth: not one more of the twelve but the point they all turn about. Here it is the singularity, where the shape began.' },
      ],
    },
  },
  {
    n: 'II', id: 'radiation', name: 'Radiation', kicker: 'Eight tetrahedra, pointing out',
    intro: 'Over each triangle hangs a gold tetrahedron twice its size. It sets down so that the triangle is the middle of its base, and eight gold tetrahedra radiate from the centre.',
    facts: ['8 tetrahedra', 'pointing out', 'each holds a triangle at its heart'],
    parts: ['gold', 'triangle', 'singularity'],
    deeper: {
      geometry: [
        { title: 'From the face', text: 'Each triangle of the vector equilibrium is the middle triangle of a larger triangle, twice its size, lying in the same plane. That larger triangle rises to a point on the line from the centre: a regular tetrahedron with edges twice the vector equilibrium’s.' },
        { title: 'Where the points reach', text: 'The eight gold points lie on the corners of a cube, at twice the distance of the star centres. The sphere through them is the boundary that closes around everything in Stage VII.' },
      ],
      physics: [
        { title: 'The radiative side', text: 'In Haramein’s model the outward-pointing tetrahedra are the radiative side of the event horizon: energy going out from the centre.', links: [film(25, 'Radiation and gravity in balance', '58:56')] },
        { title: 'The most stable solid', text: 'He begins the vacuum’s structure with the tetrahedron because it is the most stable of the Platonic solids, and finds it encoded with a sphere at Teotihuacan.', links: [film(20, 'A tetrahedron in a sphere', '48:57')] },
      ],
      traditions: [
        { title: 'Fire’s solid', text: 'In Plato’s Timaeus each element has a solid, and the tetrahedron, sharpest of them, is fire. The alchemists drew fire as the upward triangle.', links: [{ href: 'hermetics.html', label: 'Hermetics', under: 'The four elements' }] },
        { title: 'The going forth', text: 'Hermetic teaching describes the One going forth into the many and returning. Hall’s chapter on Hermes gives the Emerald Tablet and its tradition.', links: [hall('the-life-and-teachings-of-thoth-hermes-trismegistus', 'Thoth Hermes Trismegistus')] },
      ],
      symbols: [
        { title: 'Alchemy', text: 'The upward triangle △ is fire: what rises, warms and drives outward. Eight of them around the centre is the will of the centre going out in every direction.', links: [{ href: 'hermetics.html', label: 'Hermetics' }] },
        { title: 'Kabbalah', text: 'In the Kabbalah light goes out from the Crown and descends through the spheres. The radiating stage is the outgoing half of that movement.', links: [kab('kether', 'Kether, the Crown')] },
      ],
    },
  },
  {
    n: 'III', id: 'polarity', name: 'Polarity', kicker: 'Star tetrahedra',
    intro: 'Through each gold tetrahedron passes a violet one pointing the other way. All eight violet points meet at the singularity.',
    facts: ['8 star tetrahedra', 'gold out · radiation', 'violet in · gravity'],
    parts: ['violet', 'gold', 'star', 'singularity'],
    deeper: {
      geometry: [
        { title: 'The star tetrahedron', text: 'Each violet tetrahedron is its gold partner turned inside out through their shared centre. Together they make a star tetrahedron, Kepler’s stella octangula: eight points on the corners of a cube, with an octahedron where the two overlap.' },
        { title: 'One point for eight', text: 'The violet points of all eight stars meet at the same place, the centre. The eight stars are packed corner to corner around it.' },
      ],
      physics: [
        { title: 'Radiation and gravity', text: 'For Haramein, gold out and violet in are the two sides of every boundary: radiation going out, gravity drawing in, held in dynamic balance.', links: [film(25, 'Radiation and gravity in balance', '58:56')] },
        { title: 'Polarity makes the centre', text: 'He describes a matrix that is incomplete until its opposite is pushed into it, and polarity coming together to produce the singularity and the equilibrium.', links: [film(22, 'Two matrices become one', '53:05')] },
      ],
      traditions: [
        { title: 'As above, so below', text: 'The Emerald Tablet’s maxim, that what is above is like what is below, is the classic Hermetic statement of two mirrored halves making one work.', links: [hall('the-life-and-teachings-of-thoth-hermes-trismegistus', 'Thoth Hermes Trismegistus')] },
        { title: 'Ezekiel’s chariot', text: 'The Merkabah, the chariot-throne of Ezekiel’s vision, gave its name to the earliest Jewish mysticism, the ascent through the heavenly halls.', links: [kjv('kjv1', 'ezekiel', '1:4', 'Ezekiel 1 · the vision of the chariot'), hall('the-qabbalah-the-secret-doctrine-of-israel', 'The Qabbalah')] },
      ],
      symbols: [
        { title: 'The Seal of Solomon', text: 'Seen from one of its points, the star tetrahedron casts the six-pointed star: the Seal of Solomon, the Star of David. Stage V draws that shadow exactly.' },
        { title: 'Alchemy', text: 'Fire △ and water ▽ joined: the union of opposites, the marriage at the heart of the Great Work.', links: [{ href: 'hermetics.html', label: 'Hermetics' }] },
        { title: 'Merkaba', text: 'In modern esoteric teaching, notably Drunvalo Melchizedek’s, the star tetrahedron is the Mer-Ka-Ba, a body of light: one tetrahedron for spirit, one for body, counter-rotating.' },
      ],
    },
  },
  {
    n: 'IV', id: 'sixty-four', name: 'The 64 Tetrahedron Grid', kicker: 'Eight times eight',
    intro: 'Each star tetrahedron divides into an octahedron with eight small tetrahedra on its faces. The grid fills in from the centre outward: 64 in all.',
    facts: ['8 stars × 8 = 64', 'the core 8 = the vector equilibrium', 'grows in octaves'],
    parts: ['core', 'small', 'octahedron', 'singularity'],
    deeper: {
      geometry: [
        { title: 'Eight inside each star', text: 'Join the midpoints of a star tetrahedron’s edges and it falls into an octahedron at its heart with a small tetrahedron on each of its eight faces. The small tetrahedra have the same edge as the vector equilibrium.' },
        { title: 'The core is the first shape', text: 'Of the 64, the eight that point into the centre are exactly the vector equilibrium cut into its eight corner pieces. The first form is still the heart of the grid.' },
        { title: 'Down the diagonal', text: 'Look straight down any of the four diagonals and the grid becomes a hexagonal star, every point falling on one flat lattice: the view Stage V draws on.' },
      ],
      physics: [
        { title: 'The structure of the vacuum', text: 'Haramein arrives at 64 by covering the open faces of two interlocked matrices: 20 + 20 + 24. The same grid is 8 star tetrahedra of 8. He calls it the structure of the vacuum, growing in octaves from the infinitely large to the infinitely small.', links: [film(24, 'The 64 tetrahedron grid', '56:51'), film(21, 'Fuller’s isotropic vector matrix', '51:42')] },
      ],
      traditions: [
        { title: 'The I Ching', text: 'The Book of Changes has 64 hexagrams of six lines. The film reads its six sticks as the six edges of a tetrahedron.', links: [film(36, 'The I Ching’s 64', '1:20:17')] },
        { title: 'Number', text: 'Sixty-four is two to the sixth and eight squared: the Pythagorean pleasure in numbers that build themselves.', links: [hall('pythagorean-mathematics', 'Pythagorean Mathematics')] },
      ],
      symbols: [
        { title: 'Taoism', text: 'Each hexagram is a moment of change between yin and yang; the 64 together are all the situations a life can pass through.' },
        { title: 'In nature', text: 'Haramein points to 64 in natural processes. The genetic code is one: 64 three-letter codons spell every protein.' },
        { title: 'Kabbalah', text: 'The film decodes the Tree of Life as a star tetrahedron and joins eight trees into this grid. Stage VI places the Tree on it.', links: [film(39, 'The Tree decoded', '1:25:13')] },
      ],
    },
  },
  {
    n: 'V', id: 'flower', name: 'Spheres to Sacred Geometry', kicker: 'Flower of Life · Metatron’s Cube',
    intro: 'Thirteen spheres in the closest packing. Seen straight down a diagonal, they become circles on the matrix’s own points, and the Flower of Life, the Fruit of Life and Metatron’s Cube follow.',
    facts: ['13 spheres', 'every centre on a matrix point', 'Flower · 19 circles', 'Metatron · 78 lines'],
    parts: ['sphere', 'circle', 'fruit', 'hexagram', 'singularity'],
    deeper: {
      geometry: [
        { title: 'From spheres to circles', text: 'Looking straight down the diagonal, every point of the 3D matrix lands on one flat triangular lattice. The 13 spheres sit on 13 of its points; widened until each passes through its neighbours’ centres, and joined by six more on the next points out, they are the 19 circles of the Flower of Life.' },
        { title: 'Fruit and Cube', text: 'Halve the circles and keep thirteen (the centre, the first ring and the points twice as far) and they touch: the Fruit of Life. Join each centre to every other, 78 lines, and you have Metatron’s Cube.' },
        { title: 'The hexagram', text: 'The Cube’s outer star lands on the shadows of the six points (±2, 0, 0): it is the star tetrahedron of Stage III, seen from one of its points.' },
      ],
      physics: [
        { title: 'The flower in three dimensions', text: 'In the film, the Flower of Life extended into three dimensions becomes clustered spheres whose positions define the 64 tetrahedron grid: a record of the vacuum’s structure, cut into stone.', links: [film(35, 'The Flower of Life', '1:17:15')] },
      ],
      traditions: [
        { title: 'Abydos and after', text: 'The Flower of Life appears drawn on the granite of the Temple of Osiris at Abydos in Egypt, and Leonardo da Vinci studied its proportions in his notebooks.', links: [hall('the-initiation-of-the-pyramid', 'The Initiation of the Pyramid')] },
        { title: 'Metatron', text: 'In the Golden Dawn’s Tree of Life, Metatron is the archangel of Kether, the Crown: the angel nearest the throne.', links: [kab('kether', 'Kether · its archangel Metatron')] },
      ],
      symbols: [
        { title: 'Sacred geometry', text: 'In sacred-geometry teaching the Flower is the pattern of creation, the Seed of Life within it the seven days, and the Fruit of Life its thirteen-fold harvest.' },
        { title: 'The Platonic solids', text: 'Teachers of sacred geometry find the five Platonic solids in the lines of Metatron’s Cube: the tetrahedron, cube and octahedron plainly, the others by extension. Plato gave four of them to the elements.', links: [{ href: 'hermetics.html', label: 'Hermetics', under: 'The four elements' }] },
        { title: 'Twelve and one again', text: 'The Fruit of Life is thirteen circles: one at the centre and twelve around it, the pattern of Stage I written flat.' },
      ],
    },
  },
  {
    n: 'VI', id: 'tree', name: 'The Tree of Life', kicker: 'Ten spheres on the Flower',
    intro: 'The Kabbalistic Tree sits on the Flower of Life: ten spheres on ten of its centres, Tiphareth on the singularity, every sphere on a point of the matrix.',
    facts: ['10 spheres · 22 paths', 'Tiphareth at the centre', 'every sphere on the matrix'],
    parts: ['sephirah', 'path', 'daath', 'singularity'],
    deeper: {
      geometry: [
        { title: 'On the Flower', text: 'The middle pillar runs straight up the lattice: Malkuth and Kether two steps below and above the centre, Yesod and the hidden Daath one step. The side pillars stand one step to either side, each sphere a half step above or below its neighbour on the middle. All ten are circle centres of the Flower, and all are points of the 3D matrix.' },
        { title: 'Tiphareth at the singularity', text: 'Placed this way, Tiphareth, the sixth sphere, falls on the centre of everything: the singularity of Stage I.' },
      ],
      physics: [
        { title: 'The Tree decoded', text: 'Haramein reads the Tree as a tetrahedron at its foot and an octahedron at its top; slid together they make a star tetrahedron. The tradition’s four mirrored trees make eight, and eight star tetrahedra make the 64 grid.', links: [film(39, 'The Tree decoded', '1:25:13')] },
      ],
      traditions: [
        { title: 'The Tree in Lumerian', text: 'Each sphere and path opens its page in Lumerian’s Kabbalah: its divine name, archangel, planet, card and the Jewish sources behind it.', links: [kab('spheres', 'The Sephiroth'), kab('paths', 'The Paths')] },
        { title: 'Hall', text: 'Hall’s chapters give the Tree as the Qabbalists drew it, and the cosmogony behind it.', links: [hall('the-tree-of-the-sephiroth', 'The Tree of the Sephiroth'), hall('fundamentals-of-qabbalistic-cosmogony', 'Fundamentals of Qabbalistic Cosmogony')] },
      ],
      symbols: [
        { title: 'The heart', text: 'In the Golden Dawn, Tiphareth is the sphere of the Sun and of the sacrificed god: Osiris, Dionysus, Christ. On the Flower it lies at the singularity, where the twelve of Stage I gathered around the one.', links: [kab('tiphareth', 'Tiphareth, Beauty')] },
        { title: 'Above the Crown', text: 'Kether, the Crown, is the first point of being, whose archangel is Metatron: the Tree’s top sphere carries the name of the Cube it grows from.', links: [kab('kether', 'Kether, the Crown')] },
        { title: 'The hidden sphere', text: 'Daath, Knowledge, has no number. Here it falls on a point of the lattice between the Crown’s triad and the rest, present but uncounted.', links: [kab('veils', 'Ein Sof and Daath')] },
      ],
    },
  },
  {
    n: 'VII', id: 'torus', name: 'Boundary and Spin', kicker: 'The double torus',
    intro: 'A sphere closes around the grid: the finite boundary. Then the vacuum spins, drawn in at the poles, through the singularity and out at the equator.',
    facts: ['the boundary', 'spin · counter-spin', 'in at the poles · out at the equator'],
    parts: ['boundary', 'pole', 'equator', 'singularity'],
    deeper: {
      geometry: [
        { title: 'The boundary', text: 'The sphere passes through the eight gold points, at twice the root of three. Everything grown so far lies inside it.' },
        { title: 'The horn torus', text: 'A torus whose tube is as wide as its ring closes to a point at its centre. Two of them, mirrored, spin opposite ways above and below the equator.' },
      ],
      physics: [
        { title: 'Space that spins', text: 'Haramein and Rauscher added torque and Coriolis effects to Einstein’s field equations: space curves and spins at once, like water down a drain.', links: [film(28, 'Space that spins', '1:02:26')] },
        { title: 'The double torus', text: 'A spinning black hole is no longer a smooth sphere but a double torus. The flow goes in at the poles and out at the equator, as in atoms, the Sun and galaxies.', links: [film(29, 'The double torus', '1:04:17'), film(30, 'Half the time, you’re the vacuum', '1:06:23')] },
      ],
      traditions: [
        { title: 'Yin and yang', text: 'The film sees the double torus, viewed from its pole, in the yin-yang: two counter-turning halves.', links: [film(37, 'Yin and yang from above', '1:20:02')] },
        { title: 'The Mysteries', text: 'Hall traces the cosmic egg and the serpent through the ancient Mysteries.', links: [hall('the-ancient-mysteries-and-secret-societies', 'The Ancient Mysteries and Secret Societies')] },
      ],
      symbols: [
        { title: 'The ouroboros', text: 'The serpent swallowing its tail is the alchemists’ emblem of the One that returns into itself; in the Chrysopoeia of Cleopatra it encloses the words “the All is One”.', links: [{ href: 'hermetics.html', label: 'Hermetics' }] },
        { title: 'The world egg', text: 'Orphic myth and the Hindu Brahmanda both begin the world in an egg: a closed boundary with everything still inside it.' },
        { title: 'Breath', text: 'In and out, contraction and expansion: many traditions read creation as a breath, and the torus breathes this way at every moment.' },
      ],
    },
  },
  {
    n: 'VIII', id: 'octaves', name: 'Octaves and Return', kicker: 'As above, so below',
    intro: 'Pull back and the grid is one point in a larger grid; dive in and the same grid appears smaller. Every scale folds back into the same point.',
    facts: ['×2 every octave', 'the lattice holds itself', 'continuous creation'],
    parts: ['octave', 'singularity'],
    deeper: {
      geometry: [
        { title: 'The lattice holds itself', text: 'Double every point of the lattice and every point lands on the lattice again: the grid contains a copy of itself twice as large, and inside, one half the size, without end.' },
      ],
      physics: [
        { title: 'Infinite in finite', text: 'The course began with infinite division inside one finite circle. Here the same pattern repeats at every scale, and in Haramein’s model creation is continuous, not a single Big Bang.', links: [film(5, 'Infinity inside a boundary', '10:35'), film(31, 'Galaxies come from black holes', '1:10:06')] },
      ],
      traditions: [
        { title: 'The octave', text: 'Pythagoras found the octave in the ratio 2 : 1, the same note an octave higher. Hall gives his theory of music and its harmony of the spheres.', links: [hall('the-pythagorean-theory-of-music-and-color', 'The Pythagorean Theory of Music and Color')] },
        { title: 'The four worlds', text: 'The Kabbalah repeats the whole Tree in four worlds, from emanation down to action: the same pattern at every level.', links: [kab('worlds', 'The Four Worlds')] },
      ],
      symbols: [
        { title: 'Hermetic', text: 'As above, so below: the small is the image of the great, and each scale tells you the others.', links: [hall('the-life-and-teachings-of-thoth-hermes-trismegistus', 'Thoth Hermes Trismegistus')] },
        { title: 'Hindu cosmology', text: 'Brahma breathes out a universe and draws it back in, age after age: creation and dissolution as one cycle.' },
        { title: 'Return', text: 'Every scale folds back into the singularity where Stage I began, and the cycle starts again.' },
      ],
    },
  },
];

export const PARTS: Record<PartKind, Part> = {
  singularity: {
    title: 'The singularity', kicker: 'Where everything begins and returns',
    text: ['The single point at the centre, where every direction meets. Every stage grows from it and, in the last, folds back into it.', 'In Haramein’s model it is the vacuum itself, infinitely dense, at the centre of every object.'],
    symbols: [{ from: 'Christian', text: 'The one among the twelve.' }, { from: 'Kabbalah', text: 'On the Flower, the place of Tiphareth, the heart of the Tree.' }, { from: 'Hermetic', text: 'The monad, the One from which number comes.' }],
    links: [kab('tiphareth', 'Tiphareth'), hall('pythagorean-mathematics', 'Pythagorean Mathematics')],
  },
  vector: {
    title: 'A vector', kicker: 'One of twelve, all equal',
    text: ['From the centre to one of the twelve points of the vector equilibrium, length √2, the same as every edge. Twelve is the most that can reach out equally from one point and stay in balance.'],
    symbols: [{ from: 'Christian', text: 'One of the twelve apostles around Christ.' }, { from: 'Israel', text: 'One of the twelve tribes around the Tabernacle.' }, { from: 'Astrology', text: 'One of the twelve signs around the Sun.' }],
    links: [kjv('kjv2', 'matthew', '10:1', 'Matthew 10'), kjv('kjv1', 'numbers', '2:2', 'Numbers 2'), { href: 'astrology.html', label: 'Astrology' }],
  },
  triangle: {
    title: 'A triangular face', kicker: 'One of eight',
    text: ['Each of the eight triangles faces a corner of the cube. In Stage II it unfolds in its own plane into a larger triangle and rises to a gold point; it stays at that tetrahedron’s heart as its middle triangle.'],
    symbols: [{ from: 'Alchemy', text: 'The triangle, the three principles: salt, sulphur and mercury.' }],
    links: [{ href: 'hermetics.html', label: 'Hermetics' }],
  },
  square: {
    title: 'A square face', kicker: 'One of six',
    text: ['The six squares face the six directions: up, down, and the four around. They stay open while the tetrahedra rise, and are covered only by the octahedra of the 64 grid.'],
    symbols: [{ from: 'Tradition', text: 'The four-square, the cube of the earth and the six directions of space.' }],
  },
  gold: {
    title: 'A gold tetrahedron', kicker: 'Radiation · pointing out',
    text: ['Rises from one triangle of the vector equilibrium with edges twice as long, its point on the corner of a cube. The radiative side of the boundary in Haramein’s model.'],
    symbols: [{ from: 'Alchemy', text: 'Fire △: what rises and goes out.' }, { from: 'Plato', text: 'The tetrahedron is the solid of fire.' }],
    links: [film(25, 'Radiation and gravity', '58:56'), { href: 'hermetics.html', label: 'Hermetics' }],
  },
  violet: {
    title: 'A violet tetrahedron', kicker: 'Gravity · pointing in',
    text: ['The gold tetrahedron turned through its centre: it points inward, and its point is the singularity. All eight violet points meet there.'],
    symbols: [{ from: 'Alchemy', text: 'Water ▽: what descends and gathers.' }, { from: 'Hermetic', text: 'The below that answers the above.' }],
    links: [film(22, 'Two matrices become one', '53:05')],
  },
  star: {
    title: 'A star tetrahedron', kicker: 'Two in one',
    text: ['A gold and a violet tetrahedron through one centre: Kepler’s stella octangula. Its eight points are the corners of a cube; the two overlap in an octahedron.'],
    symbols: [{ from: 'Jewish', text: 'Its shadow is the Seal of Solomon, the Star of David.' }, { from: 'Hermetic', text: 'As above, so below.' }, { from: 'Modern esoteric', text: 'The Mer-Ka-Ba, the body of light.' }],
    links: [kjv('kjv1', 'ezekiel', '1:4', 'Ezekiel 1 · the chariot')],
  },
  octahedron: {
    title: 'An octahedron', kicker: 'The heart of a star',
    text: ['Where the gold and violet tetrahedra overlap: two square pyramids base to base. Its eight faces each carry one of the star’s eight small tetrahedra.'],
    symbols: [{ from: 'Plato', text: 'The octahedron is the solid of air.' }, { from: 'Haramein', text: 'Pyramids base to base, in the negative space of the matrix.' }],
    links: [film(21, 'Fuller’s isotropic vector matrix', '51:42')],
  },
  core: {
    title: 'A core tetrahedron', kicker: 'One of the eight at the centre',
    text: ['Its point is the singularity and its base a triangle of the vector equilibrium. The eight together are the vector equilibrium itself: the first shape, still at the heart of the 64.'],
  },
  small: {
    title: 'A small tetrahedron', kicker: 'One of sixty-four',
    text: ['One point of a star tetrahedron, cut off at the midpoints of its edges. Same edge as the vector equilibrium. Eight stars of eight make the 64.'],
    symbols: [{ from: 'I Ching', text: 'One of the 64 hexagrams.' }],
    links: [film(36, 'The I Ching’s 64', '1:20:17')],
  },
  sphere: {
    title: 'A sphere', kicker: 'Thirteen in the closest packing',
    text: ['Centred on the singularity or on one of the twelve points, each touching its neighbours. No packing of equal spheres is closer.'],
    symbols: [{ from: 'Sacred geometry', text: 'Thirteen: the Fruit of Life, one and twelve.' }],
  },
  circle: {
    title: 'A circle of the Flower', kicker: 'One of nineteen',
    text: ['Centred on a point of the matrix, it passes through the centres of its six neighbours. Thirteen of the nineteen are the spheres’ shadows; six lie on the next points out.'],
    symbols: [{ from: 'Egypt', text: 'Drawn on the granite of the Temple of Osiris at Abydos.' }, { from: 'Sacred geometry', text: 'The pattern of creation.' }],
    links: [film(35, 'The Flower of Life', '1:17:15')],
  },
  fruit: {
    title: 'A circle of the Fruit', kicker: 'One of thirteen',
    text: ['Half the Flower’s size, touching its neighbours. Joining the thirteen centres every way gives Metatron’s Cube.'],
    links: [kab('kether', 'Kether · Metatron')],
  },
  hexagram: {
    title: 'A point of the hexagram', kicker: 'The star tetrahedron, flat',
    text: ['The outer six points of Metatron’s Cube are the shadows of the matrix points (±2, 0, 0): two triangles, the star tetrahedron seen from one of its points.'],
    symbols: [{ from: 'Jewish', text: 'The Seal of Solomon, the Star of David.' }, { from: 'Alchemy', text: 'Fire and water joined.' }],
  },
  sephirah: { title: 'A sphere of the Tree', kicker: '', text: [] },
  path: { title: 'A path of the Tree', kicker: '', text: [] },
  daath: {
    title: 'Daath', kicker: 'Knowledge · the hidden sphere',
    text: ['Between the Crown’s triad and the rest of the Tree, without a number. On the Flower it falls one step above the singularity, on a point of the matrix.'],
    links: [kab('veils', 'Ein Sof and Daath')],
  },
  boundary: {
    title: 'The boundary', kicker: 'Finite, holding the infinite',
    text: ['The sphere through the eight gold points. Everything grown inside it can be divided without end and never cross it.'],
    symbols: [{ from: 'Orphic and Hindu', text: 'The world egg, the Brahmanda.' }],
    links: [film(5, 'Infinity inside a boundary', '10:35')],
  },
  pole: {
    title: 'A pole', kicker: 'Where the flow goes in',
    text: ['The double torus draws in at its poles, down through the singularity at the centre.'],
    symbols: [{ from: 'Alchemy', text: 'The ouroboros, swallowing its own tail.' }],
    links: [film(29, 'The double torus', '1:04:17')],
  },
  equator: {
    title: 'The equator', kicker: 'Where the flow goes out',
    text: ['Out along the middle, up and around, and in again at the poles. Above the equator the flow spins one way; below it, the other.'],
    symbols: [{ from: 'Taoism', text: 'Seen from the pole, the two halves turn like yin and yang.' }],
    links: [film(37, 'Yin and yang from above', '1:20:02')],
  },
  octave: {
    title: 'An octave', kicker: 'The same grid, twice or half the size',
    text: ['Double the lattice and it lands on itself: the grid holds its own copy at every scale.'],
    symbols: [{ from: 'Pythagorean', text: 'The octave, 2 : 1.' }, { from: 'Hermetic', text: 'As above, so below.' }],
    links: [hall('the-pythagorean-theory-of-music-and-color', 'The Pythagorean Theory of Music and Color')],
  },
};
