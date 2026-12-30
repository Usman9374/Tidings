import { BACKS, MORE } from './more.js';

// The demo's public letters. L() is a letter: medium, paper, front, and the rest.
const bg = (n) => 'uploads/backgrounds/bg' + n + '.jpg';
const photo = (n, caption, x, y, rot = 3, shape = 'landscape', scale = 1) => ({ shape, src: bg(n), caption, x, y, rot, scale });
const st = (kind, x, y, rot = 0, scale = 1) => ({ kind, x, y, rot, scale });

// author, hours ago, caption, letter
const FIRST = [
  { id: 'jasmine', by: 'noor', ago: 2, caption: 'First open letter of the season. If you find it, it’s yours. #openletter #spring', l: {
    medium: 'page', paperId: 'starsruled', fontId: 'caveat',
    front: `Dear whoever finds this,

The jasmine on the back stairs came back this week, a month early and very pleased with itself. My neighbour says it means a short summer. My mother says it means nothing, it's a plant.

I have decided it means I should write to somebody, so here you are. What came back early where you live?

Noor`,
    stickers: [st('gold07', 91, 12, 14, 1), st('seal_lily_sage', 80, 84, -8, 1.1)], polaroids: [photo(22, 'not my stairs, sadly', 62, 80, -4)] } },
  { id: 'day212', by: 'teo', ago: 4, caption: 'One a day, still going. #postcardaday', l: {
    medium: 'postcard', paperId: 'cream', fontId: 'special-elite',
    front: `Day 212.

The Muggia ferry left on time today. The captain looked as surprised as anyone.

A dog got on alone, rode across, and got off. Nobody asked it for a ticket.

T.`,
    address: ['Anyone waiting', 'at any harbour', 'Anywhere'], stickers: [st('stampMalta', 91, 17, 4, 1.1), st('mark_wave_ink', 76, 19, -4, 1.1)] } },
  { id: 'printer', by: 'kit', ago: 6, caption: 'I have asked for a response within 14 working days. #stronglyworded', l: {
    medium: 'page', paperId: 'notebook', fontId: 'patrick-hand',
    front: `To the printer on the second floor,

I am writing to complain in the strongest terms.

On Tuesday you told me you were out of cyan. The document was black and white. I did not ask for cyan. Nobody has ever asked you for cyan.

On Wednesday you printed eleven copies of page four and none of page three. When I opened the tray you were warm, and I think you were laughing.

I have worked here for six years. In that time I have given you paper, toner, and on one occasion an apology. I have received, in return, a sheet that said PC LOAD LETTER.

I have loaded letter. This is the letter.

I look forward to hearing from you, though I expect it will come out sideways.

Yours, with a paper cut,
Kit Okafor
(3rd desk from the window)`,
    stickers: [st('mark_ref_box', 80, 9, -6, 1.1), st('foil07', 88, 90, 12, 1.3)] } },
  { id: 'tram22', by: 'ines', ago: 9, caption: 'Drawn on the 22, written on the 22, spilled coffee on the 22. #diary #porto', l: {
    medium: 'diary', paperId: 'vintage', fontId: 'la-belle-aurore',
    front: `Tuesday, the 22, end to end

8:10  Got the wooden seat by the back window. Somebody has carved ANA into it and somebody else has carved SIM underneath, which is either an answer or a very short love story.

8:25  A man boarded with a cello and no case. He held it like a sleepy child the whole way up the hill.

8:40  The brakes sing in B flat. I have checked against the cello.

9:00  Terminus. Everyone got off but me and the driver, who has stopped asking. He turned the pole round by hand and we went back down the other way.

I drew the cello on the facing page and then spilled coffee on it, so you will have to believe me.

Things I want to remember: the light on Batalha at ten to nine. The driver's yellow scarf. ANA. SIM.`,
    stickers: [st('paper04', 90, 78, 10, 1.1)], polaroids: [photo(5, 'top of the line', 74, 70, 4)] } },
  { id: 'gran1', by: 'sam', ago: 13, caption: 'She wrote to me every month when I was at school. I answered twice. Starting again. #lettershome', l: {
    medium: 'page', paperId: 'cream', fontId: 'eb-garamond',
    front: `Dear Mama Agba,

You wrote to me every month for six years. I found the letters on Sunday, all of them, in a biscuit tin that still smells faintly of ginger. Seventy-one letters. I counted my replies too. There were two, and one of those was asking for shoes.

So I am going to answer them now, in order, one a week. I know you will not read them. I think you would say that is no reason to be rude.

In the first one you ask whether the food is enough. It was not, but I had friends who shared, and I learned to be somebody who shares. You ask whether I am cold. I was, and then I wore the green jumper you knitted, under everything, until it was more hole than jumper. I never told you that. I should have told you that.

You ask whether I have made a friend. His name was Tunde. He is still my friend. He has a daughter now and she has your way of folding her arms.

I will write again on Sunday. Next is the one about the goat.

Your grandson,
Samuel`,
    stickers: [st('seal_crown_wine', 82, 91, 7, 1.1)] } },
  { id: 'orange', by: 'lucia', ago: 16, caption: 'To the last orange of the winter. #loveletter', l: {
    medium: 'page', paperId: 'cardbow', fontId: 'parisienne',
    front: `My dear orange,

You were the last one in the bowl, and I left you a day too long because I could not bear it.

You were worth waiting for. You were all over my sleeves.

Until November,
Lucía`,
    stickers: [st('seal_rose_crimson', 84, 82, -6, 1.05)] } },
  { id: 'gale', by: 'wren', ago: 20, caption: 'Wind took the bin, the gate and most of my hat. #diary #orkney', l: {
    medium: 'diary', paperId: 'creamruled', fontId: 'nothing-you-could-do',
    front: `Thursday. Gale nine.

Ferry off. Shop shut. The wind took the bin at six and the gate at seven, and I watched them go over the headland one after the other like they had somewhere to be.

Made soup with what was in: one leek, two potatoes, half a jar of something from my sister marked DO NOT.

At four the power went. I lit the lamp and read out loud to the cat, who prefers the shipping forecast.

It is very loud and I am very happy. I wanted to write that down in case I forget it by Saturday.`,
    stickers: [st('gold07', 92, 88, 20, 1.2)] } },
  { id: 'chaiwala', by: 'bilal', ago: 23, caption: 'Left this under the cup. He has framed it, which has made buying tea very awkward. #thankyou', l: {
    medium: 'page', paperId: 'thankyou', fontId: 'indie-flower',
    front: `Dear Rafiq sahib,

For nine years of tea, always too hot, always on time. For never once writing down what I owed you in March 2019.

You remember everybody's sugar. I hope somebody remembers yours.

Bilal (two sugars, no lecture)`, stickers: [] } },
  { id: 'jelly', by: 'jun', ago: 27, caption: 'Night shift report. #nightshift', l: {
    medium: 'postcard', paperId: 'crayon', fontId: 'reenie-beanie',
    front: `3:14 a.m.

All quiet. Tank six is glowing on purpose. Tank two is glowing by accident.

One of the moon jellies has been following my torch for an hour. I think I have a colleague.

Jun`,
    address: ['The day shift', 'Please feed Gerald', ''], stickers: [st('jellyfish', 73, 71, -10, 1.4), st('stampNippon', 88, 19, 6, 1)] } },
  { id: 'hands', by: 'priya', ago: 31, caption: 'He asked me to post this one after. I asked if I could keep a copy, and he said tell everyone. Shared with his family’s blessing. #lettersforothers', l: {
    medium: 'page', paperId: 'ivory', fontId: 'kalam',
    front: `Dear Leela,

The nurse is writing this because my hands shake, but the words are mine, so don't correct the grammar, it's her fault.

I have had a good look at my life this week. There is not much else to look at in here, the window faces a wall. And I want you to know that most of what I found when I looked was you, standing in some doorway, telling me I was late.

I was always late. I'm sorry. I was usually buying mangoes.

The good knife is behind the flour. The bank papers are in the blue file. The radio only works if you hit it on the left.

Forty-four years. I would like it noted that I was never once bored.

Your late husband (see, still funny),
Joseph`,
    stickers: [st('seal_bloom_pink', 84, 91, -10, 1)] } },
  { id: 'glue', by: 'felix', ago: 36, caption: 'Finally, somebody asked. #bookbinding', l: {
    medium: 'page', paperId: 'kraft', fontId: 'im-fell-english',
    front: `Dear Hana,

You asked me about glue. I had to sit down.

There are three. Wheat paste is patient: it lets you change your mind for ten minutes. Hide glue is honest: it holds for two hundred years and then lets go when asked nicely, with steam. The white kind in the bottle is for people who never expect to be forgiven.

I use the first for paper, the second for spines, and the third when the shop calls and says it is urgent.

A book is only a promise that some pages will stay together. The glue is the part that means it.

Now you must tell me about the 63 pens. All of them. In order.

Felix`,
    stickers: [st('seal_sprig_olive', 78, 80, 5, 1.2)] } },
  { id: 'platform', by: 'hana', ago: 40, caption: 'Kyoto, platform 4, the first warm evening. #smallthings', l: {
    medium: 'postcard', paperId: 'goldstars', fontId: 'shadows-into-light',
    front: `A schoolgirl on platform 4 was teaching her grandfather to whistle.

He was terrible.

The whole platform missed the train.`,
    address: ['Inês Duarte', 'Rua das Flores', 'Porto'], stickers: [st('stampNippon', 89, 18, -5, 1.15), st('mark_postmark_ink', 76, 18, 8, 0.9)] } },
  { id: 'olympia', by: 'august', ago: 45, caption: 'The E sticks. It is staying. #typewriter', l: {
    medium: 'page', paperId: 'ivory', fontId: 'courier-prime',
    front: `Dear Olympia,

You were built in 1961 in Wilhelmshaven,
and you have outlived two owners, one
flood and the company that made you.

I have replaced your ribbon forty times.
You have replaced my handwriting, my
patience and most of my social life.

Your E sticks. I have stopped fixing it.
Whoever has a letter from me knows it was
me, because every "forever" comes out as
"for ver", and I have come to think that
is nearer the truth.

They ask why I don't use the laptop. The
laptop has never once rung a bell because
I got to the end of something.

Yours, one key at a time,

August`,
    polaroids: [{ shape: 'landscape', src: 'uploads/tidings/typewriter1.jpeg', caption: 'her good side', x: 73, y: 85, rot: 4, scale: 1.1 }] } },
  { id: 'round', by: 'odette', ago: 50, caption: 'Thirty-one years, same hill. #postwoman', l: {
    medium: 'page', paperId: 'cream', fontId: 'cedarville-cursive',
    front: `To the residents of Rue du Refuge,

I carried your post for thirty-one years, and I never read a word of it. But I knew.

I knew at number 4 that he had stopped writing, because you started waiting at the window and then you stopped that too. I knew at number 11 that the baby had come, because the envelopes turned pink and there were nine of them. At 17 I knew it was bad news by the weight. Bad news is always thin.

I walked slower on those days. I don't know if you noticed.

Now I have a chair, a view and bad knees, and I find I miss the weight of you all on my left shoulder.

Write more letters. Somebody has to carry them, and it is the best job in the world.

Your factrice,
Odette`,
    stickers: [st('mark_wave_red', 78, 7, 5, 1.1), st('sealSun', 82, 92, 0, 1)] } },
  { id: 'geese', by: 'kit', ago: 58, caption: 'We need to talk about the canal. #stronglyworded', l: {
    medium: 'page', paperId: 'indexcard', fontId: 'patrick-hand',
    front: `To the geese at Granary Wharf,

It is a PUBLIC towpath.

I have the council's letter.
You have only shouting.

K. Okafor`, stickers: [] } },
  { id: 'sorrybike', by: 'bilal', ago: 64, caption: 'To the person whose bicycle I knocked over. #sorry', l: {
    medium: 'page', paperId: 'noteyellow', fontId: 'indie-flower',
    front: `Hello,

I knocked over your bicycle at 9:05 and picked it up at 9:06. In that minute I aged ten years.

The bell still works. I tested it, twice, to be sure. The second time was for fun.

Sorry,
Bilal, blue door, third floor`, stickers: [st('conf03', 86, 78, 12, 1.2)] } },
  { id: 'pens', by: 'hana', ago: 70, caption: 'Pen no. 1 of 63, as requested by @felix. #smallthings #pens', l: {
    medium: 'page', paperId: 'starsgold', fontId: 'shadows-into-light',
    front: `Dear Felix,

Number one is green and it leaks.

It belonged to a stationmaster in Nara. I bought it for its box. When I filled it, it wrote his name by itself, or so I like to say. In fact there was dried ink in the feed and it made a mark like a small bird.

I have 62 pens that work. This is the one I'd save in a fire.

Two next week,
Hana`,
    stickers: [st('goldfish', 84, 80, -10, 0.8)] } },
  { id: 'recipe', by: 'noor', ago: 78, caption: 'My aunt’s lentils, in the form she dictated them. #recipes', l: {
    medium: 'diary', paperId: 'clipboard', fontId: 'caveat',
    front: `Aunt Samia's lentils
(as dictated over the phone)

"Lentils. How many? Enough.
Onions, more than you think.
More than that.

Oil until it looks wrong.
Fry them till you worry,
then five more minutes.

Cumin. No, more.
Salt when I would.
Lemon at the end or don't
bother calling me.

Who is it for? Then make
double."`,
    stickers: [st('gold11', 82, 88, 14, 1.4)] } },
  { id: 'proposal', by: 'lucia', ago: 90, caption: 'He said yes before he finished reading it, so please somebody else finish reading it. #loveletter #celebrations', l: {
    medium: 'page', paperId: 'cardgold', fontId: 'parisienne',
    front: `Marc,

You always say I never ask for directions, so here I am, asking.

Is it this way? The one with you in it, and the terrible car, and the balcony we can't afford, and the same argument about the window every night until we are eighty?

I think it is this way.

Say yes at the bottom. There is a pen in the envelope.

L.`,
    stickers: [st('seal_rose_burgundy', 50, 88, 0, 1)] } },
  { id: 'day201', by: 'teo', ago: 266, caption: 'From the box of ones I nearly didn’t send. #postcardaday', l: {
    medium: 'postcard', paperId: 'kraft', fontId: 'special-elite',
    front: `Day 201.

Bora wind. The whole town walks at an angle and says good morning sideways.

The bakery has tied its sign down with a scarf. It is a very good scarf.

T.`,
    address: ['Wren Ashby', 'by the lighthouse', 'Orkney'], stickers: [st('stampMalta', 90, 17, -3, 1), st('mark_airmail', 74, 14, -5, 1)] } },
  { id: 'student', by: 'rosa', ago: 98, caption: 'He is thirty-four now and he wrote to me. In joined-up. #thankyou', l: {
    medium: 'page', paperId: 'roses', fontId: 'satisfy',
    front: `Dear Daniel,
Your g's are still wrong.
I could not be prouder.

Miss Whitlock`, stickers: [] } },
  { id: 'moonjelly', by: 'jun', ago: 104, caption: 'Letter to the visitors, taped to tank six. #nightshift', l: {
    medium: 'page', paperId: 'starscrayon', fontId: 'reenie-beanie',
    front: `Dear visitors,

Please don't tap the glass. They have no brain, no heart and no bones, and they are still doing better than most of us.

If you stand quite still for one whole minute, you will start to breathe at the same speed they do. Everybody does. I've watched thousands of you.

It's my favourite part of the job, seeing you all slow down and not notice.

Jun (nights)`,
    stickers: [st('jellyfish', 85, 72, 12, 1.4)] } },
  { id: 'nightwatch', by: 'priya', ago: 116, caption: 'Four in the morning, ward 7. #nightshift', l: {
    medium: 'page', paperId: 'cream', fontId: 'kalam',
    front: `Dear four in the morning,

You are the only one who sees everybody.

You see the man in bed nine doing his crossword in pen. You see the new mother counting fingers again, in case the number changed. You see me eating somebody else's birthday cake in the linen room.

People are frightened of you. I was, my first year. Now I think you're just quiet, and nobody has taught them how to sit with that.

Be gentle with bed twelve. She's waiting for her son's flight, and it lands at six.

Yours, until the handover,
Priya`,
    stickers: [st('seal_saturn_lilac', 80, 88, 6, 1.1)] } },
  { id: 'thaw', by: 'august', ago: 128, caption: 'Nobody believes you about spring until it drips on them. #typewriter #spring', l: {
    medium: 'postcard', paperId: 'ivory', fontId: 'courier-prime',
    front: `4 degrees. ABOVE.

The gutter has been
dripping since noon.
My neighbour came out
in a T-shirt to stand
under it.

We did not speak.
We nodded.

A.`,
    address: ['Felix Braun', 'the bindery', 'Leipzig'], stickers: [st('stampNippon', 90, 18, 4, 1)] } },
  { id: 'gran2', by: 'sam', ago: 181, caption: 'Number two, the one about the goat. #lettershome', l: {
    medium: 'page', paperId: 'cream', fontId: 'eb-garamond',
    front: `Dear Mama Agba,

About the goat.

You wrote that he had eaten the calendar, and so you did not know what day it was, and so you were writing early, or late, and I should not worry either way.

I read it out in the dormitory. We laughed until the housemaster came. After that everybody asked, on the first of the month, what the goat had done. You were famous for six years and nobody told you. I should have told you.

By the way, he outlived the calendar and two bicycles. Uncle Femi says he died in 2016, on the step, in the sun, with a slipper.

I hope it was one of yours.

Samuel`,
    polaroids: [photo(46, 'the hill, not the goat', 70, 82, -5, 'landscape', 1.2)] } },
  { id: 'binding', by: 'felix', ago: 150, caption: 'Notes for my apprentice, page one. #bookbinding', l: {
    medium: 'diary', paperId: 'greenbook', fontId: 'im-fell-english',
    front: `For Paula, on her first day

1. Wash your hands. Not that one, the other sink.

2. The bone folder is not a letter opener. You will use it as a letter opener. Clean it after.

3. Measure twice. Then ask me, and I will measure once, and be wrong.

4. When a book comes in that somebody loved, do not make it new. Make it last.

5. If you cry on a dust jacket, blot, don't rub. It has happened to all of us. It was a cookbook. There was a note in the margin in her handwriting that said "Karl's favourite, half the salt."

6. Lunch is at one.`,
    stickers: [st('paper09', 88, 82, 14, 1.1)] } },
  { id: 'mapmaker', by: 'ines', ago: 160, caption: 'To the stranger who drew me a map on a napkin in 2014. #openletter', l: {
    medium: 'page', paperId: 'starspastel', fontId: 'la-belle-aurore',
    front: `Dear stranger,

You drew a map on a napkin and put a star on it, and said "here, but only at sunset." I went. You were right.

I illustrate maps now. I put a star on every one. Nobody ever asks what it's for.

It's for you.

Inês`,
    stickers: [st('foil01', 50, 87, 0, 1.1)] } },
  { id: 'note-kettle', by: 'wren', ago: 7, kind: 'note', caption: '', l: {
    medium: 'page', paperId: 'noteyellow', fontId: 'nothing-you-could-do',
    front: `Has anybody got a good ending for a letter that isn't "best"?

I have been staring at this one for an hour and the kettle has boiled three times.`, stickers: [] } },
  { id: 'note-stamps', by: 'odette', ago: 30, kind: 'note', caption: '', l: {
    medium: 'page', paperId: 'indexcard', fontId: 'cedarville-cursive',
    front: `Swap: I have four pomegranate stamps from Malta. I would like anything with a bird on it. Even a rude bird.`, stickers: [] } },
  { id: 'note-week', by: 'mira', ago: 52, kind: 'note', caption: '', l: {
    medium: 'page', paperId: 'cardbow', fontId: 'dancing-script',
    front: `New templates on Sunday.

Tell me what you never know how to write, and I will draw you somewhere to write it.`, stickers: [st('conf05', 86, 80, 10, 1.1)] } },
  { id: 'miraink', by: 'mira', ago: 33, caption: 'Tried the burgundy and gold for a friend’s wedding. Template is up. #stationery #celebrations', l: {
    medium: 'page', paperId: 'cardgold', fontId: 'dancing-script',
    front: `Dearest Anya and Dev,

May your house be loud, may your chai be strong, and may you always lose the same argument to each other in turns.

I have known you both since you couldn't stand each other. It has been a joy to be proved so wrong.

All my love,
Mira`,
    stickers: [st('seal_sun_gold', 84, 84, 8, 1), st('gold10', 12, 86, -14, 0.9)] } },
  { id: 'kochi', by: 'priya', ago: 210, caption: 'First rain. We all went out on the steps. #monsoon', l: {
    medium: 'postcard', paperId: 'gold', fontId: 'kalam',
    front: `It rained at 5:40.

Doctors, porters, a man with a drip on wheels: all of us out on the steps with our faces up.

Nobody was ill for about four minutes.`,
    address: ['Bilal Qureshi', 'blue door, 3rd floor', 'Lahore'], stickers: [st('stampMalta', 88, 20, 3, 1)] } },
  { id: 'cricket', by: 'bilal', ago: 230, caption: 'To my left knee, on its retirement. #cricket', l: {
    medium: 'page', paperId: 'ruled', fontId: 'indie-flower',
    front: `Dear left knee,

Thank you for your service.

You opened the bowling for the Model Town Tigers for fourteen seasons. You took the stairs at Gaddafi two at a time. You carried me through one century, forty-one ducks, and a run-out so stupid that people still act it out at weddings.

On Sunday you made a noise like a door, and I understood.

The doctor says swimming. I have told her that a swimmer has never once been carried off by his friends singing. She has written "swimming" and underlined it.

So, rest. The right one will do what it can. I will bring you to every match, and we will sit with the old men and explain to the young ones what they're doing wrong.

It was a wonderful innings.

Yours above and below,
Bilal`,
    stickers: [st('foil12', 86, 9, 10, 1.2)] } },
  { id: 'rosagarden', by: 'rosa', ago: 140, caption: 'A letter to seven-year-olds, past and present. #handwriting', l: {
    medium: 'diary', paperId: 'spiral', fontId: 'satisfy',
    front: `Dear Class Two,

Sit up. Feet flat. Now hold the pencil as if it were a bird: firmly enough that it stays, gently enough that it wants to.

You will hear that nobody writes by hand any more. Nobody told your grandmothers, who keep every single thing you send.

A crossed-out word is not a mistake. It is you, changing your mind in public, which is braver than most grown-ups.

Loop your l's. Close your a's. Write to somebody on Sundays.

And Daniel: tails on the g.

Miss Whitlock`,
    stickers: [st('foil03', 84, 91, 12, 1.4)] } },
  { id: 'seawall', by: 'teo', ago: 340, caption: 'A longer one, for once. #harbour', l: {
    medium: 'page', paperId: 'kraft', fontId: 'special-elite',
    front: `To my grandfather's bench,

Third from the end, facing the lighthouse. Somebody has painted you green. He would have had words.

He sat here every evening for forty years and told me the names of the ships. I thought he was reading them. Last week I learned he couldn't see that far since 1998.

He was making them up. All of them. The Stella Maris. The Good Intentions. The Widow Bianchi.

I sat down today and a boy asked me what that big one was called.

I said, that is the Second Helping, out of Rijeka, and she is late.

Teo`,
    polaroids: [photo(23, 'the Second Helping', 68, 80, 4, 'landscape', 1.1)] } },
  { id: 'hanarain', by: 'hana', ago: 170, caption: 'Umbrella, found. #smallthings', l: {
    medium: 'postcard', paperId: 'pastel', fontId: 'shadows-into-light',
    front: `Somebody left an umbrella at the shrine with a note:

"Take me. I have been rained on before."

I took it. I left mine.`,
    address: ['Jun Park', 'the aquarium', 'Busan'], stickers: [st('stampNippon', 86, 21, 0, 1)] } },
];

const turned = (p) => { const b = BACKS[p.id]; return b ? { ...p, l: { ...p.l, back: b.back, stickers: (p.l.stickers || []).concat(b.stickers || []) } } : p; };
export const POSTS = FIRST.map(turned).concat(MORE);

// Who said what underneath: post, person, minutes after it went up, words
export const COMMENTS = [
  ['jasmine', 'teo', 14, 'Here it was the swifts. Ten days early and shouting about it.'],
  ['jasmine', 'odette', 31, 'Your mother is right and your neighbour is right. That is how jasmine works.'],
  ['jasmine', 'priya', 55, 'The rain, a bit. Everyone pretended not to notice.'],
  ['day212', 'wren', 20, 'I need to know everything about the dog.'],
  ['day212', 'noor', 48, 'The dog has a season ticket, obviously.'],
  ['printer', 'august', 12, 'The Olympia would like to say it has never once asked anyone for cyan.'],
  ['printer', 'rosa', 40, 'Beautiful capital P, Kit. The rest we will work on.'],
  ['printer', 'bilal', 63, 'Read this out loud at work. The printer heard.'],
  ['printer', 'jun', 90, '"I have loaded letter. This is the letter." I am going to be thinking about this all night.'],
  ['tram22', 'hana', 35, 'ANA. SIM. I will never recover.'],
  ['tram22', 'felix', 80, 'Bring me the coffee page. Coffee can be saved. Tea cannot.'],
  ['gran1', 'odette', 25, 'She would have read each one standing up, and then again sitting down. They all do.'],
  ['gran1', 'lucia', 44, 'I rang my grandmother in the middle of this.'],
  ['gran1', 'noor', 70, '"I learned to be somebody who shares." Oh, Samuel.'],
  ['gran1', 'rosa', 120, 'Every teacher who ever watched a child not write home thanks you for this.'],
  ['orange', 'sam', 60, 'The oranges have never been written to like this.'],
  ['gale', 'teo', 30, 'What was in the DO NOT jar?'],
  ['gale', 'wren', 52, '@teo.m chutney. She was right.'],
  ['chaiwala', 'kit', 22, 'The awkwardness of being framed. You will have to move house.'],
  ['hands', 'noor', 18, 'Never once bored. I have had to go and stand on the balcony.'],
  ['hands', 'sam', 41, 'Thank you for writing it down for him, Priya.'],
  ['hands', 'mira', 77, 'The radio only works if you hit it on the left.'],
  ['glue', 'hana', 26, 'I knew it would be good, but I did not expect to be moved by paste.'],
  ['glue', 'august', 95, 'Lets go when asked nicely, with steam. Same.'],
  ['round', 'teo', 33, 'Bad news is always thin. I had to put the phone down for a while.'],
  ['round', 'wren', 58, 'Ours is called Magnus. I am going to give him cake tomorrow.'],
  ['proposal', 'mira', 9, 'LUCÍA.'],
  ['proposal', 'noor', 15, 'I am finishing it for him. I am crying on a bus.'],
  ['proposal', 'odette', 90, 'I would have run up the hill with that one.'],
  ['student', 'kit', 11, 'Checking all my g’s in a cold sweat.'],
  ['moonjelly', 'hana', 45, 'I did it. One whole minute, here at my desk, from memory.'],
  ['seawall', 'ines', 61, 'The Widow Bianchi! I want to draw all of them.'],
  ['gran2', 'bilal', 38, 'Long live the goat.'],
  ['note-kettle', 'rosa', 6, '"Yours, with ink on my cuff." It has worked since 1981.'],
  ['note-kettle', 'kit', 19, 'I use "Regards" when I want them to be frightened.'],
  ['note-stamps', 'teo', 44, 'I have a seagull. He is extremely rude. He’s yours.'],
  ['library', 'rosa', 20, 'Nineteen years is nothing. I once waited thirty for a protractor.'],
  ['library', 'felix', 46, 'If the spine has gone, send it to me first.'],
  ['newpost', 'wren', 25, '"Everybody runs once." I want this over my door.'],
  ['newpost', 'bilal', 70, 'Tyson, afraid of hats. I understand him completely.'],
  ['goosereply', 'hana', 15, 'Brenda!'],
  ['goosereply', 'jun', 44, 'You are her colleague now. It happens fast.'],
  ['handwriting2', 'ines', 30, 'Left-handed, smudged, thank you.'],
  ['bed12', 'noor', 12, 'You’ve got thin. He hasn’t. Every mother in the world.'],
  ['gran3', 'odette', 33, 'A brave idea is the best kind of voice.'],
  ['carbon', 'mira', 21, 'Turn it over, everybody. Turn it over.'],
  ['bus', 'kit', 18, 'Which shoe?'],
  ['bus', 'bilal', 29, '@kit the left. The bad knee side.'],
  ['octopus', 'august', 50, 'She will be reading the log.'],
];
