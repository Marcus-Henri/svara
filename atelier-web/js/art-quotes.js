// Words to hang beside the paintings: the artists' own, what others said of them, and Blake's poems.
// Painters' lines are taken from the sourced sections of their Wikiquote pages (translations vary by edition);
// Blake's poems and the other poets from the Project Gutenberg texts and Wikiquote. Nothing marked there as disputed or misattributed is used.
// Each entry: [words, who said it and where, subjects it suits]
//   subjects: w water, l land and sky, g garden and flowers, p people, s still life, e evening (none: any picture)

const VINCENT = 'Vincent van Gogh, letter to Theo';
const BY = {
  'Vincent van Gogh': [
    ['Always continue walking a lot and loving nature, for that’s the real way to learn to understand art better and better. Painters understand nature and love it, and teach us to see.', `${VINCENT}, January 1874`, 'lg'],
    ['I’ve got nature and art and poetry, and if that isn’t enough, what is?', `${VINCENT}, January 1874`, ''],
    ['Someone has a great fire in his soul and nobody ever comes to warm themselves at it, and passers-by see nothing but a little smoke at the top of the chimney and then go on their way.', `${VINCENT}, June 1880`, 'p'],
    ['I am not working for myself alone, I believe in the absolute necessity for a new art of color, of design, and of the artistic life.', `${VINCENT}, spring 1888`, 's'],
    ['All my work is in a way founded on Japanese art.', `${VINCENT}, summer 1888`, 'spg'],
    ['I know nothing with any certainty, but the sight of the stars makes me dream.', `${VINCENT}, July 1888`, 'el'],
    ['The more I think it over, the more I feel that there is nothing more truly artistic than to love people.', `${VINCENT}, September 1888`, 'p'],
    ['When I have a terrible need of — shall I say the word — religion. Then I go out and paint the stars.', `${VINCENT}, September 1888`, 'e'],
    ['Here, under a stronger sun, I have found true what Pissarro said, and what Gauguin wrote to me as well, the simplicity, the lack of color, the gravity of great sunlight effects.', `${VINCENT}, October 1888`, 'lg'],
  ],
  'Claude Monet': [
    ['Nothing in the whole world is of interest to me but my painting and my flowers.', 'Claude Monet, 1911', 'g'],
    ['I climb up, go down again, then climb up once more; between all my studies I explore every footpath, always curious to see something new.', 'Claude Monet, letter, about 1884', 'l'],
    ['It’s quite beyond my powers at my age, and yet I want to succeed in expressing what I feel.', 'Claude Monet, 1908', 'wg'],
    ['But what an eye Monet has, the most prodigious eye since painting began! I raise my hat to him.', 'Paul Cézanne, on Monet', ''],
  ],
  'Pierre-Auguste Renoir': [
    ['There is something in painting which cannot be explained, and that something is the essential. You come to Nature with your theories, and she knocks them all flat.', 'Pierre-Auguste Renoir', 'lw'],
    ['For me, a painting must be a pleasant thing, joyous and pretty — yes, pretty. There are too many unpleasant things in life for us to fabricate still more.', 'Pierre-Auguste Renoir', 'pgs'],
    ['The pain passes but the beauty remains.', 'Pierre-Auguste Renoir', 'pgs'],
  ],
  'Camille Pissarro': [
    ['Work is a wonderful regulator of mind and body. I forget all sorrow, grief, bitterness, in the joy of working.', 'Camille Pissarro, letter to his son Lucien', ''],
    ['He possesses solidity and breadth of touch, he paints handsomely, following tradition, like the masters.', 'Émile Zola, on Pissarro', ''],
  ],
  'Paul Cézanne': [
    ['Painting from nature is not copying the object, it is realizing sensations.', 'Paul Cézanne', ''],
    ['See how the light tenderly loves the apricots, it takes them over completely, enters into their pulp, lights them from all sides!', 'Paul Cézanne', 's'],
    ['I am beginning to see more clearly how to work from Nature. But I still can’t do justice to the intensity unfolding before my eyes.', 'Paul Cézanne, letter to his son, 1906', 'lw'],
    ['How does he do it? He cannot put two touches of colour on a canvas without its being very good.', 'Pierre-Auguste Renoir, on Cézanne', ''],
  ],
  'Edgar Degas': [
    ['I used to go and flatten my nose against that window and absorb all I could of his art. It changed my life. I saw art then as I wanted to see it.', 'Mary Cassatt, on Degas', ''],
    ['I believe Corot painted a tree better than any of us.', 'Edgar Degas, 1883', 'lg'],
  ],
  'Édouard Manet': [
    ['One must be of one’s time and paint what one sees.', 'Édouard Manet', ''],
    ['You can do plein-air painting indoors, by painting white in the morning, lilac during the day and orange tones in the evening.', 'Édouard Manet, as noted by Berthe Morisot', 'pel'],
    ['A pear like that would overthrow any god.', 'Edgar Degas, on a still life by Manet', 's'],
  ],
  'Berthe Morisot': [
    ['The love of art reconciles us to our lined faces and white hair.', 'Berthe Morisot, letter, about 1881', ''],
    ['A painter full of eighteenth-century delicacy and grace.', 'Pierre-Auguste Renoir, on Berthe Morisot', ''],
  ],
  'Mary Cassatt': [
    ['O how wild I am to get to work, my fingers fairly itch and my eyes water to see a fine picture again.', 'Mary Cassatt', ''],
    ['I used to go and flatten my nose against that window and absorb all I could of Degas’ art. It changed my life.', 'Mary Cassatt', 'p'],
  ],
  'Paul Gauguin': [
    ['Don’t copy nature too closely. Art is an abstraction; as you dream amid nature, extrapolate art from it.', 'Paul Gauguin, 1885', 'lgw'],
    ['A great sentiment can be rendered immediately. Dream on it and look for the simplest form in which you can express it.', 'Paul Gauguin, letter to Émile Schuffenecker, 1885', 'ps'],
    ['Nature has mysterious infinities and imaginative power. It is always varying the productions it offers to us.', 'Paul Gauguin, 1889', 'lgw'],
  ],
  'Georges Seurat': [
    ['I painted like that because I wanted to get through to something new — a kind of painting that was my own.', 'Georges Seurat', ''],
    ['The art of painting is the art of hollowing out a canvas.', 'Georges Seurat', ''],
  ],
  'Eugène Boudin': [
    ['I shall do other things, but I will always be the painter of beaches.', 'Eugène Boudin, letter to his brother, 1865', 'w'],
    ['I dare not think of the sun-drenched beaches and the stormy skies, and of the joy of painting them in the sea breezes.', 'Eugène Boudin, letter, 1869', 'wl'],
    ['I have never forgotten that you were the first who taught me to see and to comprehend.', 'Claude Monet, letter to Boudin, 1892', ''],
  ],
  'Alfred Sisley': [
    ['All they wanted was to paint in gay, bright colours, like the old masters.', 'Pierre-Auguste Renoir, on Monet, Sisley and Pissarro', ''],
  ],
};

// the landscape painters' own words (British, American and European schools)
Object.assign(BY, {
  'John Constable': [
    ['Painting is but another word for feeling.', 'John Constable, letter to John Fisher, 1821', 'lwe'],
    ['When I sit down to make a sketch from nature, the first thing I try to do is to forget that I have ever seen a picture.', 'John Constable', 'lgw'],
  ],
  'J. M. W. Turner': [['My business is to paint what I see, not what I know is there.', 'J. M. W. Turner, as quoted', 'we']],
  'Thomas Gainsborough': [['One part of a picture ought to be like the first part of a tune, that you guess what follows.', 'Thomas Gainsborough, letter to William Jackson, 1768', '']],
  'Gustave Courbet': [['I have never seen an angel. Show me an angel, and I’ll paint one.', 'Gustave Courbet', 'lp']],
});

// poets for the landscape schools: [words, poet and poem, subjects]
const BRITISH = [
  ['A sense sublime\nOf something far more deeply interfused,\nWhose dwelling is the light of setting suns,\nAnd the round ocean, and the living air.', 'William Wordsworth, Tintern Abbey', 'ew'],
  ['Nature never did betray\nThe heart that loved her.', 'William Wordsworth, Tintern Abbey', 'lgp'],
  ['I wandered lonely as a cloud\nThat floats on high o’er vales and hills.', 'William Wordsworth', 'lg'],
  ['Earth has not any thing to shew more fair.', 'William Wordsworth, Composed upon Westminster Bridge', 'lw'],
  ['My heart leaps up when I behold\nA rainbow in the sky.', 'William Wordsworth', 'lp'],
  ['A thing of beauty is a joy for ever:\nIts loveliness increases; it will never\nPass into nothingness.', 'John Keats, Endymion', 'gsp'],
  ['Season of mists and mellow fruitfulness,\nClose bosom-friend of the maturing sun.', 'John Keats, To Autumn', 'lge'],
  ['There is a pleasure in the pathless woods,\nThere is a rapture on the lonely shore.', 'Lord Byron, Childe Harold’s Pilgrimage', 'lw'],
  ['I bring fresh showers for the thirsting flowers,\nFrom the seas and the streams.', 'Percy Bysshe Shelley, The Cloud', 'wg'],
];
const AMERICAN = [
  ['In the woods, we return to reason and faith.', 'Ralph Waldo Emerson, Nature', 'lg'],
  ['If a man would be alone, let him look at the stars.', 'Ralph Waldo Emerson, Nature', 'e'],
  ['A lake is the landscape’s most beautiful and expressive feature. It is earth’s eye.', 'Henry David Thoreau, Walden', 'w'],
  ['Heaven is under our feet as well as over our heads.', 'Henry David Thoreau, Walden', 'lwp'],
  ['Give me the splendid silent sun with all his beams full-dazzling.', 'Walt Whitman, Leaves of Grass', 'lge'],
  ['A child said What is the grass? fetching it to me with full hands.', 'Walt Whitman, Song of Myself', 'gp'],
];
const POETS = { 'British landscape': BRITISH, 'American landscape': AMERICAN, 'European landscape': BRITISH };

// for painters with no line of their own here: one of the circle, on the same kind of subject
const CIRCLE = {
  w: ['There is something in painting which cannot be explained, and that something is the essential.', 'Pierre-Auguste Renoir'],
  l: ['I climb up, go down again, then climb up once more, always curious to see something new.', 'Claude Monet, letter, about 1884'],
  g: ['Nothing in the whole world is of interest to me but my painting and my flowers.', 'Claude Monet, 1911'],
  p: ['There is nothing more truly artistic than to love people.', `${VINCENT}, September 1888`],
  s: ['See how the light tenderly loves the apricots, it takes them over completely!', 'Paul Cézanne'],
  e: ['I know nothing with any certainty, but the sight of the stars makes me dream.', `${VINCENT}, July 1888`],
};

// Blake: the poem chosen for each work
const POEM = {
  grain: ['To see a World in a Grain of Sand\nAnd a Heaven in a Wild Flower,\nHold Infinity in the palm of your hand\nAnd Eternity in an hour.', 'William Blake, Auguries of Innocence'],
  joy: ['He who binds to himself a joy\nDoes the wingèd life destroy;\nBut he who kisses the joy as it flies\nLives in eternity’s sunrise.', 'William Blake, Eternity'],
  doors: ['If the doors of perception were cleansed everything would appear to man as it is, infinite.', 'William Blake, The Marriage of Heaven and Hell'],
  time: ['Eternity is in love with the productions of time.', 'William Blake, The Marriage of Heaven and Hell'],
  soar: ['No bird soars too high if he soars with his own wings.', 'William Blake, The Marriage of Heaven and Hell'],
  energy: ['Energy is Eternal Delight.', 'William Blake, The Marriage of Heaven and Hell'],
  holy: ['For everything that lives is holy.', 'William Blake, The Marriage of Heaven and Hell'],
  beams: ['And we are put on earth a little space,\nThat we may learn to bear the beams of love.', 'William Blake, The Little Black Boy'],
  dreams: ['Sweet dreams, form a shade\nO’er my lovely infant’s head!\nSweet dreams of pleasant streams\nBy happy, silent, moony beams!', 'William Blake, A Cradle Song'],
  lamb: ['Little lamb, who made thee?\nDost thou know who made thee,\nGave thee life, and bid thee feed\nBy the stream and o’er the mead?', 'William Blake, The Lamb'],
  mercy: ['To Mercy, Pity, Peace, and Love\nAll pray in their distress,\nAnd to these virtues of delight\nReturn their thankfulness.', 'William Blake, The Divine Image'],
  bard: ['Hear the voice of the Bard,\nWho present, past, and future, sees.', 'William Blake, Songs of Experience'],
  woe: ['Can I see another’s woe,\nAnd not be in sorrow too?\nCan I see another’s grief,\nAnd not seek for kind relief?', 'William Blake, On Another’s Sorrow'],
  clod: ['Love seeketh not itself to please,\nNor for itself hath any care,\nBut for another gives its ease.', 'William Blake, The Clod and the Pebble'],
  piping: ['Piping down the valleys wild,\nPiping songs of pleasant glee,\nOn a cloud I saw a child.', 'William Blake, Songs of Innocence'],
  world: ['This world of imagination is the world of eternity.', 'William Blake, A Vision of the Last Judgment'],
  angels: ['There is no century in which Blake would not have seen angels.', 'Thomas Merton, on Blake'],
};
const BLAKE_WORK = {
  '9f7230ef': 'beams', e27f8fa0: 'soar', '19e09745': 'dreams', '05d7f7f1': 'holy', '2f263cb3': 'world', '018328c5': 'mercy', d0651100: 'joy', '5a15ad76': 'clod',
  fbff71dc: 'bard', '503d8aad': 'time', '37b1092b': 'dreams', fa3a5a2e: 'woe', '9fe2e5e4': 'doors',
  ecc4ea21: 'angels', ba62ecda: 'lamb', d844e45b: 'energy', '63f006e0': 'grain', '3114c4b3': 'piping', '1175de2c': 'soar', '58dc2971': 'doors', '300fe34b': 'mercy', d158c94e: 'clod', '1cdff6a8': 'world', fd26f310: 'holy',
};
// single works with a line made for them
const WORK = {
  '0b9cefb5': BY['Claude Monet'][0],
};

const SUBJECT = { sea: 'w', river: 'w', rain: 'w', land: 'l', snow: 'l', garden: 'g', figure: 'p', still: 's', evening: 'e' };

// the words for one painting; turn moves to the next one that suits, so a second visit reads differently
export function quoteFor(k, turn = 0, school = '') {
  const key = k.id.slice(0, 8);
  if (k.artist === 'William Blake') return POEM[BLAKE_WORK[key] || 'grain'];
  if (WORK[key] && turn === 0) return WORK[key];
  const own = BY[k.artist], s = SUBJECT[k.mood] || 'l', poets = POETS[school];
  if (!own && !poets) return CIRCLE[s];
  const suits = (q) => q[2] && q[2].includes(s), mine = own || [];
  const fit = mine.filter(suits), any = mine.filter((q) => !q[2]);
  const first = fit.length ? [...fit, ...any] : (any.length ? any : mine);
  const list = poets ? [...first, ...(poets.filter(suits).length ? poets.filter(suits) : poets)] : first;
  const seed = Math.round((k.seed || 0) * 97);
  return list[(seed + turn) % list.length];
}
