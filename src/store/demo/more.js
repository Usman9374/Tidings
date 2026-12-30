// More of the demo's public letters, and what is on the back of the older ones.
// The wall takes a handful of all of these every time somebody comes in, so the
// more there are, and the less alike, the less often it is the same wall twice.

const bg = (n) => 'uploads/backgrounds/bg' + n + '.jpg';
const photo = (n, caption, x, y, rot = 3, shape = 'landscape', scale = 1) => ({ shape, src: bg(n), caption, x, y, rot, scale });
const st = (kind, x, y, rot = 0, scale = 1) => ({ kind, x, y, rot, scale });
const back = (o) => Object.assign(o, { side: 'back' });

const of = (medium) => (id, by, ago, caption, paperId, fontId, front, more = {}) => ({ id, by, ago, caption, fresh: true, l: { medium, paperId, fontId, front, stickers: [], ...more } });
const page = of('page');
const diary = of('diary');
const card = (id, by, ago, caption, paperId, fontId, front, address, more = {}) => of('postcard')(id, by, ago, caption, paperId, fontId, front, { address, ...more });
const note = (...a) => Object.assign(page(...a), { kind: 'note' });

const stamp = (kind = 'stampMalta', rot = 3) => st(kind, 90, 17, rot, 1);

export const MORE = [
  // — postcards —
  card('day207', 'teo', 124, 'Fog again. #postcardaday', 'cream', 'special-elite',
    `Day 207.

Fog. The harbour is taking it on trust that the sea is still there.

Somebody on a boat is playing the accordion. Nobody knows which boat.

T.`, ['Odette Marin', 'top of the hill', 'Marseille'], { stickers: [stamp(), st('mark_wave_ink', 75, 18, -4, 1)] }),
  card('day188', 'teo', 580, 'The one with the wedding. #postcardaday #harbour', 'gold', 'special-elite',
    `Day 188.

A wedding took the 4 o'clock ferry. The bride steered for a bit.

We were nine minutes late and the captain wrote "weather" in the log.

T.`, ['Lucía Ferrer', 'the balcony', 'Valencia'], { stickers: [stamp('stampMalta', -4)] }),
  card('day165', 'teo', 1130, 'Found this behind the radiator, posted it anyway. #postcardaday', 'yellow', 'special-elite',
    `Day 165.

Bought one fish. The man gave me two and said the second was lonely.

T.`, ['Jun Park', 'night entrance', 'Busan'], { stickers: [st('stampMalta', 78, 18, -5, 1)] }),
  card('kyotosnow', 'hana', 260, 'It lasted until lunch. #smallthings', 'cream', 'shadows-into-light',
    `Snow, for one morning.

The man who sweeps the temple steps swept a path exactly as wide as himself.

Then he came back and swept it a little wider.`, ['Rosa Whitlock', 'the school house', 'Hay-on-Wye'], { stickers: [stamp('stampNippon', 5)] }),
  card('tofu', 'hana', 395, 'He has the horn. We have the bowls. #smallthings', 'ruledstars', 'shadows-into-light',
    `The tofu man still comes on Fridays with his horn.

My neighbour's parrot has learned the horn.

Now it is Friday most days.`, ['Kit Okafor', '3rd desk from the window', 'Leeds'], { stickers: [stamp('stampNippon', -3)] }),
  card('octopus', 'jun', 88, 'Incident report, informal. #nightshift', 'kraft', 'reenie-beanie',
    `The octopus has worked out the lid.

She didn't leave. She just wanted us to know.

Lid is back on. She is watching me write this.`, ['Priya Nair', 'ward 7, nights', 'Kochi'], { stickers: [stamp('stampNippon', 6)] }),
  card('gerald', 'jun', 470, 'Several people asked. Gerald is a crab. #nightshift', 'goldstars', 'reenie-beanie',
    `Gerald update.

He has a new shell. The old one is on my desk with my pens in it.

He looks at it when I do paperwork.`, ['The day shift', 'staff room fridge', ''], { stickers: [stamp('stampNippon', 0)] }),
  card('ferryday', 'wren', 150, 'It came. #orkney', 'ivory', 'nothing-you-could-do',
    `Ferry's running!

It brought: post, bread, a vet, eleven bags of coal and my sister, who has questions about the jar.`, ['Teo Marchetti', 'the harbour', 'Trieste'], { stickers: [stamp()] }),
  card('aurora', 'wren', 620, 'Two in the morning, in wellingtons. #orkney', 'kraft', 'nothing-you-could-do',
    `Lights last night. Green, then a bit of red at the edge like it was embarrassed.

I rang the shop to tell them. They were already outside.`, ['August Lindqvist', 'the third floor', 'Uppsala'], { stickers: [stamp()] }),
  card('mosque', 'bilal', 310, 'From the roof, with a mango. #smallthings', 'gold', 'kalam',
    `Kite season. The whole sky over the old city is arguing.

I lost mine to a girl of about seven. She waved it at me afterwards.`, ['Samuel Adeyemi', 'Bodija', 'Ibadan'], { stickers: [stamp('stampMalta', -6)] }),
  card('calanque', 'odette', 205, 'My first holiday postcard in thirty-one years of carrying them. #postwoman', 'cream', 'cedarville-cursive',
    `I went to the sea for a week and sat down.

It turns out people write these standing at the kiosk, with the pen on a string. I had wondered about the handwriting.`, ['Whoever has my round now', 'La Poste', 'Marseille'], { stickers: [stamp('stampMalta', 4)] }),
  card('sleeper', 'ines', 430, 'Written on the night train, sorry about the lines. #smallthings', 'kraft', 'la-belle-aurore',
    `The man in the bunk below snores in 3/4 time.

At the border they woke us to ask if we were asleep.`, ['Hana Sato', 'Teramachi', 'Kyoto'], { stickers: [stamp()] }),
  card('leipzigfair', 'felix', 540, 'I went to look at one book. #bookbinding', 'ivory', 'im-fell-english',
    `Book fair. I came for one and have carried home nineteen.

The tram driver asked if I was moving house. I said not yet.`, ['Paula, the bindery', 'please clear a shelf', 'Leipzig'], { stickers: [stamp()] }),
  card('zero', 'august', 690, 'STILL WINTER. #typewriter', 'yellow', 'courier-prime',
    `-19 degrees.

The ribbon has frozen.
I am typing this with
the machine on my lap,
under a blanket, like
an aunt.

A.`, ['Teo Marchetti', 'somewhere warmer', 'Trieste'], { stickers: [st('stampNippon', 78, 18, 4, 1)] }),

  // — typed —
  page('keys', 'august', 17, 'A list, in the order they give up. #typewriter', 'cream', 'cutive-mono',
    `REPAIRS, THIS MONTH

E    sticks. Leaving it.
Q    has never been asked to do much
     and is in perfect health.
;    bent. I bent it. I was making a
     point.
Bell now rings four letters early,
     like somebody who already knows
     how the sentence ends.

Oil on Sunday.

August`, { stickers: [st('foil10', 84, 88, 10, 1.2)], back: `ALSO

The space bar is worn on the left, where
the man who had it before me hit it with
his thumb. I use my right.

Between us we are wearing it level.` }),
  page('landlord', 'kit', 74, 'Third and final letter about the boiler. #stronglyworded', 'ivory', 'special-elite',
    `Dear Mr Hargreaves,

Re: the boiler

You asked me to describe the noise.

It is the noise a brass band would make if it fell down a flight of stairs and then, at the bottom, apologised.

It does this at 6 a.m. I no longer own an alarm clock. I do not see why I should pay rent to a boiler that is living here more loudly than I am.

I enclose a drawing.

Yours, in two jumpers,
Kit Okafor`, { stickers: [st('mark_ref_circle', 82, 9, -8, 1.1)], back: `THE DRAWING

(I can't draw. Please imagine a boiler, but guilty.)` }),
  page('weather', 'kit', 190, 'To the Met Office, but only because I couldn’t find an address for the sky. #stronglyworded', 'notebook', 'space-mono',
    `To the sky over Leeds,

You said "light showers".

I have been wearing these
shoes since Tuesday and they
are still making a sound.

I'd like the word "light"
withdrawn.

K. Okafor`, { stickers: [st('paper06', 84, 84, 10, 1.1)] }),
  page('teoletter', 'teo', 460, 'Somebody asked how it started. #harbour', 'cream', 'special-elite',
    `To whoever asked why postcards,

Because a letter wants to know how you are, and I didn't know.

A postcard only wants one thing you saw. So I went out each day and found one thing. Some days it was a bad one. Day 9 is just the word "rain".

Around day 40 I noticed I was going out to look before I had my coffee.

That's all. It costs one stamp.

Teo`, { polaroids: [photo(20, 'day 40, more or less', 68, 82, 4, 'landscape', 1.1)], back: `Day 9, in full, since you asked:

Rain.` }),
  page('carbon', 'august', 350, 'The carbon copy. She has the original. #typewriter #loveletter', 'ivory', 'courier-prime',
    `Dear Ebba,

You said nobody has ever
written you a letter, so I
got the machine out.

I had a speech. It is four
pages. It's in the bin.

Would you like to come and
hear the bell?

August`, { stickers: [st('seal_rose_bronze', 84, 82, 6, 1)], back: `She came.

She pressed the tab key eleven
times and said it was the best
sound in the house.` }),
  page('minutes', 'felix', 285, 'Somebody has to write these down. #bookbinding', 'kraft', 'cutive-mono',
    `BINDERY, MONDAY MEETING

Present: Felix, Paula, the cat.

1. The glue pot. Whoever left it on:
   it was me.
2. Paula has sewn her first headband.
   It is better than mine. This is to
   be written down. It is written down.
3. The cat is not a paperweight. The
   cat disagrees.
4. Cake.`, { stickers: [st('seal_sprig_olive', 78, 84, -6, 1.1)] }),
  page('telegram', 'lucia', 57, 'I wanted to send a telegram. They don’t do them any more, so I did. #celebrations', 'indexcard', 'special-elite',
    `MARC STOP
CAR HAS STOPPED STOP
NOT STOP AS IN TELEGRAM STOP
STOP AS IN ROAD
BRING ROPE AND SANDWICH`, {}),
  diary('log', 'jun', 222, 'The official log is less honest. #nightshift #diary', 'clipboard', 'ibm-plex-mono',
    `NIGHT LOG, TANKS 1-9

22:00  All in.
23:30  Rays asleep, or
       pretending.
01:15  Filter 4 humming.
       Hummed back.
02:40  Sat with the
       jellies.
03:14  Same.
05:50  Light coming under
       the door. Nobody
       in here has noticed.
06:00  Handed over.
       Nothing to report.`, { stickers: [st('goldfish', 74, 88, -8, 0.7)] }),
  page('hotel', 'ines', 510, 'The hotel had a typewriter in the lobby, so. #typewriter', 'thankyou', 'special-elite',
    `Dear Room 12,

I'm in Room 11. Thank you for singing.

You stopped when you heard me through the wall. Please don't. I was only clapping quietly.

Inês`, {}),

  // — diary pages —
  diary('market', 'noor', 63, 'Saturday, mostly bread. #diary', 'redspiral', 'caveat',
    `Saturday

Bread man says his knee knows it will rain. Bought two extra loaves on the advice of a knee.

Mrs Khoury has a new cat and has given it her late husband's name, so now she shouts "Georges, get off the table" out of the window like the last forty years.

I think she's happier. I think Georges would be too.

Rain at four. The knee was right.`, { stickers: [st('gold04', 88, 84, 12, 1.1)] }),
  diary('sketch', 'ines', 245, 'Line 1, end to end, for a change. #diary #porto', 'dot', 'la-belle-aurore',
    `I tried the number 1 today. I felt like I was cheating on the 22.

It goes along the river the whole way. Two fishermen, one bucket, nothing in the bucket, no sign that this was a problem.

At the end there's the sea, and a man who sells one kind of cake.

I'll go back to the 22 tomorrow. I'll bring it a cake.`, { polaroids: [photo(18, 'end of line 1, as I remember it', 72, 76, -4)] }),
  diary('lamp', 'wren', 330, 'They let me go up. #diary #orkney', 'lined', 'nothing-you-could-do',
    `Monday. Flat calm, which is suspicious.

Magnus had the key to the lighthouse and an hour to spare, so I've been up.

176 steps. The lamp is smaller than you'd think. You could carry it home. The glass round it is what does the work.

I thought about that all the way down.

Tea. Cat. Bed at nine.`, { stickers: [st('foil05', 88, 86, 8, 1.2)] }),
  diary('ward', 'priya', 370, 'Things people have said to me this week. #diary #nightshift', 'greenbook', 'kalam',
    `Said to me this week:

"You have cold hands, but you warm them first. I noticed."

"Is it Tuesday? Good. I never liked Monday."

"Don't tell my wife I ate it."

(His wife, an hour later:) "He ate it, didn't he."

"Are you the nurse or the angel?" The nurse. "Oh good. I've got a question about my pills."`, { stickers: [st('paper03', 88, 84, 10, 1)] }),
  diary('inks', 'mira', 175, 'Swatches, and an accident. #stationery #diary', 'creamruled', 'dancing-script',
    `Colours tried today

Oxblood: too serious before lunch.
Marigold: disappears on cream, like a guest who hates parties.
Peacock: yes. Yes yes yes.
Indigo: my grandmother's shop sign.

Then I knocked over the peacock. The desk looks wonderful.`, { stickers: [st('gold08', 90, 85, 14, 1)] }),
  diary('allotment', 'rosa', 420, 'Retirement, week 38. #diary', 'spiral', 'satisfy',
    `Beans: up.
Slugs: also up.

A former pupil runs the seed shop. He spelled "chrysanthemum" on the label, correctly, and stood there until I noticed.

Gold star.`, { stickers: [st('gold01', 80, 82, 10, 1.4)] }),

  // — letters —
  page('library', 'noor', 11, 'I returned it. It only took nineteen years. #openletter #sorry', 'ruled', 'caveat',
    `Dear Library,

Please find enclosed one book, due back in the spring of 2007.

I was fourteen. I told you I'd lost it. I hadn't. I had got to the page where she opens the door, and I couldn't give it back without knowing, and then I knew, and I couldn't give it back at all.

I've worked out the fine. It comes to more than my car.

I'd like to offer soup instead, every Thursday, for as long as you'll have me.

Noor Haddad
(card number 0881, if it still counts)`, { stickers: [st('seal_lily_sage', 82, 88, -8, 1)], back: `They wrote back.

"Dear Noor, the card still counts. What kind of soup?"` }),
  page('gran3', 'sam', 100, 'Number three. She asked about the choir. #lettershome', 'cream', 'eb-garamond',
    `Dear Mama Agba,

You asked if I was singing.

I told you yes. It wasn't true. I had stood at the back for one whole term moving my mouth, because Mr Bello said my voice was "a brave idea".

But on the last night, when the lights went out in the middle of the hymn, everybody carried on in the dark, and nobody could tell who was who. So I sang. I sang the way you do when you're washing up.

Tunde says that was me? I said that was me.

I sing now. In the car, mostly. My wife says I'm a brave idea.

Your Samuel`, { stickers: [st('seal_crown_wine', 82, 90, 5, 1)], back: `P.S. Tunde's daughter is in a choir. Front row. Arms folded.` }),
  page('gran4', 'sam', 385, 'Number four, short, because so was hers. #lettershome', 'notebook', 'eb-garamond',
    `Dear Mama Agba,

Your fourth letter is one line. "The rain has come and I thought of you under it."

I've been trying all evening to write a better one.

I can't.

The rain has come here too.

Samuel`, { stickers: [st('paper11', 84, 80, 8, 1.1)] }),
  page('oranges2', 'lucia', 240, 'Season’s over. I took it badly. #loveletter', 'cardbow', 'parisienne',
    `My dears,

The last crate went today.

I kept one back. It is on the windowsill, being looked at.

Until November,
L.`),
  page('marcreply', 'lucia', 134, 'He wrote back. On the back of a parking ticket, but he wrote back. #loveletter', 'cardbow', 'parisienne',
    `Marc,

I found your note in the car, under the ticket.

"Sorry about the ticket. I stopped to look at a balcony."

Which balcony?

L.`, { back: `The balcony.` , stickers: [st('seal_rose_crimson', 82, 80, -6, 0.9)] }),
  page('bus', 'bilal', 39, 'To the driver of the 5:15. #thankyou', 'ruled', 'indie-flower',
    `Dear driver of the 5:15,

You saw me running. I know you saw me, because you laughed.

And then you waited. Eleven seconds. I had a bag of onions in each hand and one shoe.

Forty people clapped when I got on. I have never been so popular.

Thank you for the eleven seconds.

Bilal`, { stickers: [st('foil04', 84, 84, 12, 1.2)] }),
  page('umpire', 'bilal', 275, 'It has been six years. I’m ready to talk about it. #cricket', 'ruled', 'indie-flower',
    `Dear Umpire,

It was not out.

I've carried this for six years, through two jobs and a wedding, and I've tried to see it from where you were standing. You were standing behind a very large man eating a samosa.

I heard the ball miss. The wicketkeeper heard it miss. The wicketkeeper, may he be blessed, said "oh, bad luck" to HIMSELF.

I forgive you.

It was not out.

Bilal`, { stickers: [st('foil12', 84, 88, -8, 1.1)], back: `He wrote back too.

"Dear Bilal, I've thought about it as well. I think it was the samosa. Sorry."` }),
  page('newpost', 'odette', 77, 'For the young man who has my round now. #postwoman', 'cream', 'cedarville-cursive',
    `Dear Mathis,

They tell me you have my hill.

Number 9 has a dog called Tyson. He's afraid of hats. Take yours off and he'll walk you to the corner.

At number 22 ring twice, then wait. She's ninety-one, and she will be cross if you leave before she gets there, and she'll have made something.

Don't run on the steps when it's wet. Everybody runs once.

And if a letter comes with no stamp and a child's writing, you didn't see that it had no stamp.

It's a good hill. Say hello to it.

Odette`, { stickers: [st('mark_wave_red', 78, 8, 5, 1), st('sealSun', 82, 91, 0, 1)], back: `Shoes: buy them half a size too big. By noon you'll see.` }),
  page('pen2', 'hana', 215, 'Pen no. 2 of 63. #pens #smallthings', 'starsgold', 'shadows-into-light',
    `Dear Felix,

Number two is black and very proper. It came from a bank.

It has only ever written numbers. I'm teaching it "hello".

It keeps trying to add me up.

Hana`, { stickers: [st('goldfish', 84, 80, -10, 0.7)] }),
  page('felixreply', 'felix', 160, 'In reply to pen no. 1. #bookbinding #pens', 'kraft', 'im-fell-english',
    `Dear Hana,

A pen that signs a stationmaster's name by itself is not leaking. It is still at work.

I looked at the mark you sent through a glass. It is a bird. I have bound four books about birds and I would put it on a spine.

May I put it on a spine?

Yours, with clean hands for once,
Felix`, { stickers: [st('seal_sprig_olive', 78, 82, 5, 1.1)], back: `Blind stamped, I think. No gold. So you only see it when the light comes from the side.` }),
  page('gloves', 'priya', 145, 'For the person who left them at the nurses’ station. #thankyou #nightshift', 'cardbow', 'kalam',
    `To whoever left the gloves,

You didn't sign it. The note says "for the one with cold hands".

That's all of us. We take turns.

Ward 7`, {}),
  page('bed12', 'priya', 112, 'He landed at 5:50. #nightshift', 'ivory', 'kalam',
    `Dear four in the morning,

You were gentle with bed twelve. Thank you.

His flight was early. He came up the stairs because the lift was slow, with his coat still on and a neck pillow round him like a horse.

She said, "You've got thin." He hasn't.

I went and stood in the linen room for a minute. There was cake again.

Yours, until the next one,
Priya`, { stickers: [st('seal_bloom_pink', 82, 89, -6, 1)] }),
  page('handwriting2', 'rosa', 195, 'To every left-handed child I ever taught. #handwriting #sorry', 'cream', 'satisfy',
    `Dear left-handers,

For my first three years I was told to move the pencil to your other hand, and I did. I was twenty-three and I thought they knew.

Then a girl called Bethan looked at me and said, "But Miss, it lives in this one."

I never moved another pencil.

I'm sorry to the ones before Bethan. I think about your smudged sleeves.

You were right. It lives in that one.

Miss Whitlock`, { stickers: [st('sealFlower', 82, 90, 4, 1)], back: `Bethan is a sign painter now. I have one of hers over the door.` }),
  page('invite', 'mira', 48, 'You’re all invited, obviously. #celebrations #stationery', 'cardgold', 'dancing-script',
    `Dear everyone,

The shop is one year old on Friday.

There will be samosas, there will be paper, and nobody is allowed to say they have bad handwriting.

Six o'clock, the blue door.

Mira`, { stickers: [st('seal_sun_gold', 84, 84, 8, 0.9)] }),
  page('sister', 'wren', 90, 'She read the diary entry about the soup. #sorry', 'cardgold', 'nothing-you-could-do',
    `Dear Isla,

It was chutney.

You wrote DO NOT on it. You didn't write do not what.

I'm sorry. It was very good. I've sent you a jar of something back, and I've written DO on it.

Wren`, { stickers: [st('foil08', 84, 82, 10, 1.1)] }),
  page('tooth', 'noor', 320, 'My nephew asked me to post this for him. #openletter', 'starscrayon', 'reenie-beanie',
    `Dear tooth fairy,

I swallowed it. It was in the bread.

My aunt says you will understand and she will be a witness.

I would like the normal amount.

Karim (6)

I am the witness. It was my bread. Noor`),
  page('snail', 'hana', 128, 'Two walks, same snail. #smallthings', 'noteyellow', 'shadows-into-light',
    `To the snail on the garden wall,

When I left you were by the gate. When I came home you were by the tap.

We both had a long day.

Hana`),
  page('spring2', 'noor', 505, 'I keep one of these every year. #spring', 'starsruled', 'caveat',
    `Dear last winter,

You can go now.

You were long and you took the lemon tree, and there was that week in January when nobody rang.

But you also had the soup, and the power cuts where we all sat on the stairs, and Mrs Khoury teaching us to cheat at cards.

So thank you. Shut the door on your way out.

Noor`, { polaroids: [photo(44, 'proof', 68, 80, -4)] }),
  page('train', 'ines', 72, 'For the woman across the aisle. #openletter', 'cream', 'la-belle-aurore',
    `Dear woman across the aisle,

You were reading a letter. A real one, four sheets, both sides. You laughed on the second page, and on the third you put your hand flat on the paper, as if to keep it from blowing away. We were indoors.

I drew you. I hope that's all right. I left out the ticket inspector.

I'd like to be written to like that. I'd like to write like that.

Inês`, { polaroids: [photo(47, 'the window, about then', 68, 82, 5)], back: `If you're the one who wrote it: well done. Page three.` }),
  page('goosereply', 'kit', 29, 'An update on the geese. #stronglyworded', 'notebook', 'patrick-hand',
    `To the geese at Granary Wharf,

Further to my card of last week.

One of you has now followed me to work. She waited outside. She was there at lunch. My colleagues have named her Brenda, and Brenda has been given a biscuit, which I'd like it noted I did not approve.

She walked me home along the towpath and shouted at a cyclist on my behalf.

I withdraw paragraph two.

Yours,
K. Okafor
cc: Brenda`, { stickers: [st('paper09', 84, 90, 12, 1.1)], back: `MINUTES

Present: K. Okafor, Brenda.
Apologies: none. She has none.` }),

  // — quick notes —
  note('note-bird', 'hana', 26, '', 'indexcard', 'shadows-into-light', `@odette I have a stamp with a crane on it. He isn't rude, but he looks at you as if you were.`),
  note('note-envelope', 'felix', 95, '', 'cardgold', 'im-fell-english', `Lost: one bone folder, on a tram. If found, please don't open letters with it.`),
  note('note-jar', 'bilal', 118, '', 'noteyellow', 'indie-flower', `Who else keeps the envelopes? I keep the envelopes. My brother says this is a problem.`),
  note('note-dog', 'teo', 61, '', 'indexcard', 'special-elite', `The ferry dog is called Capitano. I asked. He was on time again today.`),
  note('note-word', 'rosa', 140, '', 'cardbow', 'satisfy', `Word for today: "whilst". Nobody needs it. Lovely w, though.`),
];

/** What the letters in posts.js have on their other side. */
export const BACKS = {
  jasmine: { back: `I'm leaving three of these on the stairs and one at the bakery.

If yours smells of bread, that's why.` },
  printer: { back: `P.S. It came out sideways.` },
  gran1: { stickers: [back(st('seal_crown_wine', 80, 88, 4, 1))], back: `The green jumper is in my drawer. There's a sleeve and most of a neck.

I'm not throwing it away. You'd say it could still be a hat.` },
  hands: { back: `He asked me to turn it over and write "turn over" on the other side, so she would laugh.

I forgot. Leela, he said to tell you: turn over.

Priya` },
  glue: { back: `Wheat paste, since you'll ask:

one part flour, five parts water, stir until your arm complains. Strain it. Keep it cold.

If the cat eats it, the cat is fine.` },
  olympia: { back: `the quick brown fox jumps ov r the
lazy dog

the quick brown fox jumps ov r the
lazy dog

(see what I mean)` },
  round: { back: `Number 4: he did write again. It took two years. I ran up the steps with that one, bad knees and all.` },
  sorrybike: { back: `P.S. Whoever you are, your tyre was flat before me.` },
  pens: { back: `(this is where I tested it)

Hana  Hana  Hana
Sato  sato
a bird` },
  recipe: { back: `She rang back.

"Did you put the lemon?"` },
  proposal: { back: `Yes.

(The pen was in the envelope. I'd have used anything.)

Marc` },
  tram22: { back: `Later. I asked the driver about ANA and SIM.

He is Simão. She drives the 18.` },
  gale: { back: `Friday. Found the gate. It's in the Flett's field, standing up, shut.` },
  student: { back: `P.S. So were mine, at first.` },
  moonjelly: { back: `(if you are reading this side, you are inside the tank. Please call the front desk)` },
  nightwatch: { back: `Bed nine: 14 across was "patience".` },
  gran2: { back: `The first of the month was yesterday. Tunde rang and said, "What has the goat done?"

He does it every year.` },
  binding: { back: `7. You'll want to keep the bits that fall out. Bus tickets, pressed flowers, one time a tooth. We put them back where they were. They're holding the place.` },
  mapmaker: { stickers: [back(st('gold10', 50, 46, 0, 1.6))], back: `Here, but only at sunset.` },
  miraink: { back: `Anya, he cried at the menu tasting. I thought you should have that in writing.` },
  cricket: { back: `P.S. Right knee: don't get ideas.` },
  seawall: { back: `Ships seen today:

The Second Helping (late)
The Quiet Aunt
The Two Brothers Not Speaking` },
  chaiwala: { back: `It was 340 rupees. I've put it in the envelope. Please don't argue.` },
  rosagarden: { back: `Daniel, I can see you from here.` },
};
