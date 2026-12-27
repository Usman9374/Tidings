// The demo's people. `hand`, `paper` and `wax` are how each of them writes, and
// give their replies the same look as their letters.
const A = 'assets/avatars/';
const p = (key, name, username, location, bio, picture, joined, look) => ({
  id: 'u_' + key, name, username, location, bio, avatar: A + picture + '.jpg', joinedDaysAgo: joined, look,
});

export const PEOPLE = [
  p('noor', 'Noor Haddad', 'noor', 'Beirut', 'Letters to people I haven’t met yet. Jasmine, bread, opinions about soup.', 'lilies', 410, { hand: 'caveat', paper: 'cream', env: 'cream-open', seal: 'seal_lily_sage' }),
  p('teo', 'Teo Marchetti', 'teo.m', 'Trieste', 'Harbour town, slow ferries, one postcard a day. Day 212.', 'moonboat', 388, { hand: 'special-elite', paper: 'kraft', env: 'plain', seal: 'seal_moon_navy' }),
  p('ines', 'Inês Duarte', 'ines', 'Porto', 'I illustrate, I ride the 22 tram end to end, I write it all down.', 'hilltop', 365, { hand: 'la-belle-aurore', paper: 'starsruled', env: 'cream-open', seal: 'seal_tree_green' }),
  p('kit', 'Kit Okafor', 'kit', 'Leeds', 'Strongly worded letters to weather, printers and geese.', 'goldfish', 301, { hand: 'patrick-hand', paper: 'notebook', env: 'red-card', seal: 'seal_boot_blue' }),
  p('hana', 'Hana Sato', 'hanasato', 'Kyoto', 'Small postcards about small things. Keeper of 63 fountain pens.', 'blossom', 344, { hand: 'shadows-into-light', paper: 'starsgold', env: 'pink-floral', seal: 'seal_bow_blush' }),
  p('august', 'August Lindqvist', 'august', 'Uppsala', 'Everything typed on a 1961 Olympia. The typos are the machine’s.', 'frost', 290, { hand: 'courier-prime', paper: 'ivory', env: 'cream-mono', seal: 'seal_rose_bronze' }),
  p('mira', 'Mira Kapoor', 'mira.k', 'Jaipur', 'I design stationery. Take my templates, please, that’s what they’re for.', 'sunseal', 402, { hand: 'dancing-script', paper: 'cardgold', env: 'burgundy', seal: 'seal_sun_gold' }),
  p('sam', 'Samuel Adeyemi', 'sam.writes', 'Ibadan', 'Writing back to my grandmother, eleven years late.', 'oak', 233, { hand: 'eb-garamond', paper: 'cream', env: 'cream-open', seal: 'seal_crown_wine' }),
  p('lucia', 'Lucía Ferrer', 'lucia', 'Valencia', 'Love letters, mostly to oranges. Occasionally to Marc.', 'flowerseal', 276, { hand: 'parisienne', paper: 'ivory', env: 'cream-heart', seal: 'seal_rose_crimson' }),
  p('wren', 'Wren Ashby', 'wren', 'Orkney', 'Lighthouse-adjacent. I keep a diary and let you read some of it.', 'seedheads', 198, { hand: 'nothing-you-could-do', paper: 'cream', env: 'plain', seal: 'seal_moth_gold' }),
  p('bilal', 'Bilal Qureshi', 'bilal', 'Lahore', 'Cricket, chai, and thank-you notes to people who never expect one.', 'pomegranate', 187, { hand: 'indie-flower', paper: 'noteyellow', env: 'cream-open', seal: 'seal_anemone_wine' }),
  p('odette', 'Odette Marin', 'odette', 'Marseille', 'Delivered the post for 31 years. Now I send it.', 'abbey', 356, { hand: 'cedarville-cursive', paper: 'cream', env: 'cream-mono', seal: 'sealSun' }),
  p('jun', 'Jun Park', 'junpark', 'Busan', 'Aquarium night shift. The jellyfish say hello.', 'jellyfish', 142, { hand: 'reenie-beanie', paper: 'starscrayon', env: 'pink-note', seal: 'seal_saturn_lilac' }),
  p('priya', 'Priya Nair', 'priya', 'Kochi', 'Nurse. I write the letters patients ask me to. These ones are mine.', 'swans', 120, { hand: 'kalam', paper: 'ivory', env: 'white-card', seal: 'seal_bloom_pink' }),
  p('felix', 'Felix Braun', 'felix', 'Leipzig', 'Bookbinder. Ask me about glue. Please, nobody asks me about glue.', 'spires', 255, { hand: 'im-fell-english', paper: 'kraft', env: 'plain', seal: 'seal_sprig_olive' }),
  p('rosa', 'Rosa Whitlock', 'rosa', 'Hay-on-Wye', 'Taught handwriting to seven-year-olds for forty years. Sit up straight.', 'snowdrops', 97, { hand: 'satisfy', paper: 'cardbow', env: 'pink-floral', seal: 'sealFlower' }),
];

// Tidings itself: writes one letter to everybody who joins.
export const HOUSE = {
  id: 'u_tidings', name: 'Tidings', username: 'tidings', location: 'The sorting office', official: true,
  bio: 'The house account. We write to everybody once.', avatar: A + 'moonseal.jpg', joinedDaysAgo: 420,
  look: { hand: 'courier-prime', paper: 'cream', env: 'burgundy', seal: 'seal_moon_navy' },
};

// The pictures somebody can start with when they sign up.
export const PICTURES = [
  'lilies', 'blossom', 'cloudhouse', 'goldfish', 'moonboat', 'foghorse', 'jellyfish', 'sunseal', 'swans', 'hilltop', 'glitter', 'bluefish',
  'frost', 'reef', 'oak', 'pomegranate', 'marsh', 'seedheads', 'flowerseal', 'abbey', 'ferry', 'spires', 'snowdrops', 'pinkhotel',
].map((n) => A + n + '.jpg');

// Who follows whom: [follower, the people they follow]
export const FOLLOWS = [
  ['noor', 'teo ines sam odette priya hana mira'], ['teo', 'noor ines hana odette wren lucia'], ['ines', 'noor hana jun mira kit felix teo'],
  ['kit', 'rosa bilal august ines noor jun'], ['hana', 'jun ines teo noor mira felix'], ['august', 'felix kit odette sam wren'],
  ['mira', 'noor hana lucia priya ines rosa'], ['sam', 'noor odette lucia bilal rosa august'], ['lucia', 'sam mira noor teo ines'],
  ['wren', 'teo odette august jun noor'], ['bilal', 'kit sam priya noor rosa'], ['odette', 'noor teo wren sam felix rosa'],
  ['jun', 'hana ines wren kit teo'], ['priya', 'mira noor bilal sam hana'], ['felix', 'august hana ines odette mira'], ['rosa', 'kit bilal odette sam noor mira'],
];
