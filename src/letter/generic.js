// Tidings — a letter's design with somebody else's words taken out.
//
// Everything that was made stays: paper, hand, colours, stickers, envelope,
// where each thing sits. Everything that was said goes, and plain text stands
// where it stood, with the same number of words on every line and close to the
// same length, so the page keeps its balance until it is written over.

import { copyLetter, withMarks, marksOf } from './format.js';
import { carryMarks } from './rich.js';

// Whole sentences of every length, so any number of words can be made without
// breaking one off in the middle.
const SENTENCES = `Write your opening line here, the way you would say it out loud.
Tell them what made you think of them today.
A small thing is enough to begin with.
Say where you are sitting and what you can hear from there.
Then tell them the news, even if it is only the weather.
This is a good place for a story that nobody else has heard yet.
Ask them a question they will enjoy answering.
Take your time.
Remind them of something you both remember, and say why it stayed with you.
You can change every word on this page, and move anything you like.
Let the middle of the letter wander a little, because that is usually the best part.
Say thank you for something they may have forgotten.
Keep going.
Tell them what you are looking forward to.
If you run out of things to say, describe the view.
Nobody has ever minded a letter being too long.
Your words go here.
Short lines work well too.
Put the most important thing near the end.
It does not have to be perfect to be worth sending.
What did you notice this morning?
Add a detail only you would know.
Write it down.
Ask them to write back when they have a quiet hour.
One true sentence is plenty.
Say it simply.
End with something they can keep.
What would they laugh at?
Leave a little room at the bottom for a drawing or a postscript.
Tell them something good.
Then say the thing you came to say.
Breathe.
This line can say whatever you want it to.
Begin again if you like.
And then?`.split('\n').map((t) => ({ t, w: t.split(' ') }));
const STREAM = SENTENCES.flatMap((s) => s.w);

const GREETING = [null, 'Hello,', 'Dear friend,', 'My dear friend,', 'To my dear friend,', 'To my very dear friend,', 'Hello to my very dear friend,', 'To somebody I think about very often,', 'To somebody I think about almost every day,'];
const PARTING = [null, 'Yours,', 'With love,', 'With much love,', 'With all my love,', 'With all my love always,'];
const NAME = [null, 'Name', 'Your name', 'Your name here', 'Sign your name here'];
const CAPTION = [null, 'caption', 'your caption', 'a caption here', 'write a caption here'];

const count = (t) => t.split(/\s+/).filter(Boolean).length;
const shout = (was, now) => (/\p{Lu}/u.test(was) && was === was.toUpperCase() && was.replace(/[^\p{L}]/gu, '').length > 1 ? now.toUpperCase() : now);

/** Put these words where the old ones stood, keeping every space and indent between. */
function pour(line, words) {
  let i = 0;
  return shout(line, line.split(/(\s+)/).map((part) => (part && /\S/.test(part) ? words[i++] || '' : part)).join(''));
}

/** Whole sentences that come to exactly this many words, beginning from a place in the list. */
function sentences(total, start, taken) {
  const out = [];
  let left = total;
  // unused ones first, then any, until the count comes out exactly
  for (let round = 0; left && round < 40; round += 1) {
    for (let k = 0; left && k < SENTENCES.length; k += 1) {
      const i = (start + k) % SENTENCES.length;
      const n = SENTENCES[i].w.length;
      const spare = left - n;
      if (spare < 0 || out[out.length - 1] === i || (round === 0 && (taken.has(i) || out.includes(i)))) continue;
      if (n < 3 && spare > 0) continue; // the very short ones are for making up the number
      out.push(i);
      left = spare;
    }
  }
  return left ? null : out;
}

/** A run of plain text shaped like these lines: as many words on each, about as long. */
function like(lines, taken) {
  const need = lines.map(count);
  const total = need.reduce((a, b) => a + b, 0);
  const long = lines.reduce((n, l) => n + l.trim().length, 0);
  let best = null;
  SENTENCES.forEach((_, start) => {
    const pick = sentences(total, start, taken);
    if (!pick) return;
    const again = pick.filter((i) => taken.has(i)).length + pick.length - new Set(pick).size;
    const off = Math.abs(pick.reduce((n, i) => n + SENTENCES[i].t.length + 1, -1) - long) + again * 9;
    if (!best || off < best.off) best = { off, pick };
  });
  const flow = best ? best.pick.flatMap((i) => SENTENCES[i].w) : Array.from({ length: total }, (_, i) => STREAM[i % STREAM.length]);
  if (best) best.pick.forEach((i) => taken.add(i));
  // a line that ran on, or ended on nothing, still does
  const end = (lines[lines.length - 1].trim().match(/[\p{L}\p{N},:]$/u) || [''])[0];
  if (end) flow[flow.length - 1] = flow[flow.length - 1].replace(/[.?]$/, '') + (/[,:]/.test(end) ? end : '');
  let i = 0;
  return lines.map((l, k) => { const w = flow.slice(i, i + need[k]); i += need[k]; return pour(l, w); });
}

/** Writing with no spaces in it is measured by its length instead. */
function solid(line) {
  let t = '';
  for (let i = 0; t.length < line.trim().length; i += 1) t += (t ? ' ' : '') + STREAM[i % STREAM.length];
  return t.slice(0, line.trim().length).trim();
}

/** Plain text in the shape of this text. */
export function genericText(text, taken = new Set()) {
  if (!String(text || '').trim()) return '';
  const parts = String(text).split(/(\n[^\S\n]*\n\s*|\n[^\S\n]*\n)/); // paragraphs, with the gaps between them kept
  const paras = parts.map((p, i) => i).filter((i) => /\S/.test(parts[i]));
  const firstP = paras[0];
  const lastP = paras[paras.length - 1];
  return parts.map((part, i) => {
    if (!/\S/.test(part)) return part;
    const lines = part.split('\n');
    const full = lines.map((l, k) => k).filter((k) => /\S/.test(lines[k]));
    const done = {};
    if (i === firstP && paras.length > 1) {
      const l = lines[full[0]];
      const g = /[,:!]\s*$/.test(l) && GREETING[count(l)];
      if (g) done[full[0]] = shout(l, l.replace(/\S[\s\S]*$/, g));
    }
    if (i === lastP && (paras.length > 1 || full.length > 1)) {
      const end = full[full.length - 1];
      const name = full.length <= 4 && lines[end].trim().length < 32 && NAME[count(lines[end])];
      if (name) {
        done[end] = shout(lines[end], lines[end].replace(/\S[\s\S]*$/, name));
        const before = full[full.length - 2];
        const p = before !== undefined && done[before] === undefined && /,\s*$/.test(lines[before]) && PARTING[count(lines[before])];
        if (p) done[before] = shout(lines[before], lines[before].replace(/\S[\s\S]*$/, p));
      }
    }
    const left = full.filter((k) => done[k] === undefined);
    left.filter((k) => lines[k].trim().length / count(lines[k]) > 16).forEach((k) => { done[k] = solid(lines[k]); });
    const rest = left.filter((k) => done[k] === undefined);
    if (rest.length) like(rest.map((k) => lines[k]), taken).forEach((t, n) => { done[rest[n]] = t; });
    return lines.map((l, k) => (done[k] === undefined ? l : done[k])).join('\n');
  }).join('');
}

const theirs = (src) => /^media:/.test(src || '');

/** The same letter, ready for somebody else to write. The original is not touched. */
export function asDesign(letter) {
  const own = copyLetter(letter);
  const taken = new Set();
  own.sheets = own.sheets.map((sh) => {
    const next = { front: genericText(sh.front, taken), back: genericText(sh.back, taken), addresses: { front: ['', '', ''], back: ['', '', ''] } };
    const m = (side) => carryMarks(sh[side], next[side], marksOf(sh, side));
    return withMarks(next, { front: m('front'), back: m('back') });
  });
  own.texts = own.texts.map((b) => {
    const text = genericText(b.text, taken);
    return Object.assign({}, b, { text, marks: carryMarks(b.text, text, b.marks) });
  }).filter((b) => b.text.trim());
  // a sticker cut from their own picture goes with them; one from the library stays
  own.stickers = own.stickers.filter((k) => k.kind !== 'pic' || k.lib);
  // a picture the writer added is theirs, so its frame stays and waits for another
  own.polaroids = own.polaroids.map((o) => Object.assign({}, o, {
    src: theirs(o.src) ? '' : o.src,
    caption: o.caption.trim() ? CAPTION[Math.min(4, count(o.caption))] : '',
  }));
  own.signature = { on: own.signature.on, src: '' };
  own.envAddress = ['', '', ''];
  if (theirs(own.backdropSrc)) own.backdropSrc = '';
  return own;
}
