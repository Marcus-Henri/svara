// "Why it matters": a line or two about a work's place in its time, shown on its card. Only where there is
// something sure to say. Each was written for Svara and checked against a source; see the change log.
const WHY = [
  // painter, title, note, year (where one title is used for more than one picture)
  ['Claude Monet', /^The Japanese Footbridge($| and the Water Lily)/, 'Monet made the water garden and its Japanese-style bridge, then began painting them in 1899. These views opened the water lily years, which occupied him for the rest of his life.', '1899'],
  ['Claude Monet', /^Woman with a Parasol - Madame Monet/, 'Painted outdoors and fast, probably in a few hours, and shown at the second Impressionist exhibition. John Singer Sargent saw it there and later painted his own version of the idea.'],
  ['Vincent van Gogh', /^Green Wheat Fields, Auvers/, 'From his last ten weeks, at Auvers, when he finished about 70 paintings: roughly one a day.'],
  ['Georges Seurat', /^Le Chahut$/, 'Seurat built it on the idea that lines carry feeling, with rising, spreading lines meaning gaiety. The Fauves, Cubists and Futurists later took from it.'],
  ['Claude Monet', /^Impression, Sunrise$/, 'This picture gave Impressionism its name. A critic, Louis Leroy, seized on the title to mock the 1874 exhibition, and the name stayed.'],
  ['Berthe Morisot', /^The Cradle$/, 'Shown at the first Impressionist exhibition in 1874. It drew some praise but did not sell. It was her first painting of motherhood, a subject she often returned to.'],
  ['Pierre-Auguste Renoir', /^Bal du moulin de la Galette$/, 'A friend recalled Renoir painting it on the spot, with the wind trying to carry off the canvas. The painter Caillebotte owned it, and it passed to the French state when he died.'],
  ['Pierre-Auguste Renoir', /^Luncheon of the Boating Party$/, 'These are Renoir\u2019s friends: Caillebotte sits at the lower right, and the woman with the little dog, Aline Charigot, later married Renoir. Three critics called it the best picture in the 1882 Impressionist show.'],
  ['Gustave Caillebotte', /^Paris Street; Rainy Day$/, 'The newly rebuilt Paris, painted with a near-photographic finish unlike most Impressionist work. It was widely praised at the 1877 Impressionist exhibition.'],
  ['Georges Seurat', /^Bathers at Asni\u00e8res$/, 'The official Salon rejected it. Seurat then helped found a group of Independent Artists, which held its own exhibition that same year.'],
  ['Vincent van Gogh', /^The Starry Night$/, 'The view is from his asylum window, but he painted it by day in his studio and added the village from imagination.'],
  ['Paul C\u00e9zanne', /Sainte-Victoire/, 'C\u00e9zanne painted this mountain about eighty times in oil and watercolour, bending its forms into clear shapes. Younger painters took close notice of his work.'],
  ['Katsushika Hokusai', /^The Great Wave off Kanagawa$/, 'Its Prussian blue helped change Japanese printmaking. In Europe it reached Van Gogh, Monet and the composer Debussy.'],
  ['Utagawa Hiroshige', /^Sudden Shower over Shin/, 'Van Gogh copied it in oils in 1887, to try out its flat colour, strong outlines and slanting lines for himself.'],
  ['Utagawa Hiroshige', /^Plum Park in Kameido$/, 'A single branch fills the foreground and runs off the edges. That bold cropping was one of the things Van Gogh studied when he copied it.'],
  ['J. M. W. Turner', /^Rain, Steam and Speed/, 'Turner found grandeur in a railway train. The loose handling drew criticism, and it pointed the way for the Impressionists.'],
  ['J. M. W. Turner', /^The Fighting Temeraire$/, 'An old warship is towed to be broken up by a steam tug: one age giving way to the next. In a 2005 BBC poll it was voted Britain\u2019s favourite painting, and it is on the \u00a320 note.'],
  ['John Constable', /^The Hay Wain$/, 'It found no buyer in London. In Paris in 1824 it won a gold medal and inspired young French painters, Delacroix among them.'],
  ['Caspar David Friedrich', /^Wanderer above the Sea of Fog$/, 'A key image of Romanticism, and perhaps the best-known figure seen from behind in all of art. You look where he looks.'],
  ['James McNeill Whistler', /^Nocturne in Black and Gold . The Falling Rocket$/, 'The critic John Ruskin accused Whistler of \u201cflinging a pot of paint in the public\u2019s face\u201d. Whistler sued, won a farthing, and was left bankrupt.'],
];

export function whyFor(k) {
  const hit = WHY.find(([who, title, , year]) => k.artist === who && title.test(k.name) && (!year || String(k.year) === year));
  return hit ? hit[2] : '';
}
