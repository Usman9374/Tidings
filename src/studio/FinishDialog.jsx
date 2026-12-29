import { useEffect, useMemo, useState } from 'react';
import { Dialog, useUi } from '../app/ui';
import { navigate, paths } from '../app/router';
import { useLive, useMe } from '../store/live';
import { userOf } from '../store/accounts';
import { publish, CAPTION_MAX } from '../store/posts';
import { shareTemplate, asTemplate, CATEGORIES, STARTERS } from '../store/templates';
import { sendLetter, wouldAsk, writingProblem } from '../store/mail';
import { putInDrafts } from '../store/drafts';
import { picturesKept } from '../store/media';
import { letterText, KIND_NAME } from '../letter/format';
import { LetterView, EnvelopeView } from '../social/LetterView';
import { Avatar, Mark, dayWords, firstName } from '../social/bits';
import { Field } from '../social/join';
import { PeoplePicker } from '../social/share';
import { isSample } from './draft';

const WAYS = [
  ['send', 'letters', 'Send it to somebody', 'Private. Only they can open it.'],
  ['public', 'globe', 'Post it', 'Public. On your profile, in search, and up for the wall.'],
  ['unlisted', 'link', 'Get a link', 'Unlisted. Only people with the link can read it.'],
  ['template', 'templates', 'Share it as a template', 'Public. The design, with your own words taken out.'],
  ['draft', 'draft', 'Put it in Drafts', 'Private. Finish it another day.'],
];

const pad = (n) => String(n).padStart(2, '0');
const dayKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const plusDays = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d; };
const morningOf = (key) => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d, 8, 0, 0).getTime(); };

/**
 * A letter is finished: what becomes of it? The one place that decides who gets
 * to read something, so every choice says so in plain words. Resolves with what
 * was done, and the editor plays it out.
 */
export default function FinishDialog({ letter, about, onClose, onDone }) {
  const me = useMe();
  const { asMember, sorry, toast } = useUi();
  const [way, setWay] = useState('send');
  const [to, setTo] = useState(about.to);
  const [picking, setPicking] = useState(!about.to);
  const [when, setWhen] = useState('now');
  const [date, setDate] = useState(dayKey(plusDays(2)));
  const [caption, setCaption] = useState('');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [aboutIt, setAboutIt] = useState('');
  const [words, setWords] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const person = useLive(() => (to ? userOf(to) : null), [to]);
  const problem = useLive(() => (me && to ? writingProblem(me.id, to) : null), [me && me.id, to]);
  const asks = useLive(() => !!me && !!to && wouldAsk(me.id, to), [me && me.id, to]);
  const kind = KIND_NAME[letter.medium];
  const empty = !letterText(letter);
  const sample = isSample(letter);
  const starter = words === null ? (STARTERS[category] || STARTERS.everyday) : words;
  const preview = useMemo(() => (way === 'template' ? asTemplate(letter, starter) : letter), [way, letter, starter]);
  useEffect(() => { setError(null); }, [way, to, title, category]);

  const arriveAt = when === 'now' ? null : (when === 'morning' ? morningOf(dayKey(plusDays(1))) : (date ? morningOf(date) : null));
  const badDate = when === 'date' && (!date || arriveAt <= Date.now());
  const stop = (empty && way !== 'draft' && 'There’s nothing written on it yet.')
    || (sample && way !== 'draft' && way !== 'template' && 'This is still our sample letter. Put your own words on it first.')
    || (way === 'send' && !to && 'Choose who it’s for.')
    || (way === 'send' && problem)
    || (way === 'send' && badDate && 'Choose a day after today.')
    || null;
  const label = { send: person ? (arriveAt ? 'Post it to ' : 'Send to ') + firstName(person) : 'Send', public: 'Post it', unlisted: 'Get the link', template: 'Share template', draft: 'Put it in Drafts' }[way];

  const act = async () => {
    setBusy(true);
    try {
      await picturesKept(); // its photographs travel with it
      if (way === 'send') {
        const l = await sendLetter(to, letter, { arriveAt, replyTo: about.replyTo });
        const p = userOf(to);
        onDone({ kind: 'send', to, id: l.id, name: p.name, line: l.deliveredAt ? `It’s with ${firstName(p)} now. This is what they’ll find.` : `It will reach ${firstName(p)} ${dayWords(l.arriveAt)}. Until then, it’s sealed.` });
        return;
      }
      if (way === 'template') {
        const t = await shareTemplate({ letter, title, category, about: aboutIt, text: starter });
        // the letter itself was only the pattern: it stays yours, in Drafts
        if (!sample) putInDrafts({ letter, ...about });
        onDone({ kind: way });
        toast(sample ? 'Your template is up.' : 'Your template is up. The letter itself is in Drafts.');
        navigate(paths.template(t));
        return;
      }
      if (way === 'draft') {
        putInDrafts({ letter, ...about });
        onDone({ kind: way });
        toast('It’s in Drafts.');
        navigate('/drafts');
        return;
      }
      const p = await publish({ letter, caption, visibility: way });
      onDone({ kind: way });
      if (way === 'public') toast('Posted. Everyone can read it now.');
      navigate(paths.post(p) + (way === 'unlisted' ? '?new=link' : ''));
    } catch (err) {
      setBusy(false);
      if (err.field) setError(err); else sorry(err);
    }
  };
  // a visitor may keep a draft; anything that reaches other people needs an account
  const go = () => { if (way === 'draft') act(); else asMember({ send: person ? 'send ' + firstName(person) + ' your letter' : 'send your letter', public: 'post your letter', unlisted: 'get a link', template: 'share a template' }[way], act); };

  return (
    <Dialog title={'Your ' + kind + ' is finished'} onClose={onClose} wide className="finish">
      <div className="finish-body">
        <div className="finish-art">
          {way === 'send' && letter.medium !== 'diary' && letter.envId !== 'none' ? <EnvelopeView letter={letter} to={person} /> : <LetterView letter={preview} eager />}
        </div>
        <div className="finish-form">
          <fieldset className="ways">
            <legend className="sr">What would you like to do with it?</legend>
            {WAYS.map(([id, mark, name, line]) => (
              <label key={id} className={way === id ? 'on' : ''}>
                <input type="radio" name="way" checked={way === id} onChange={() => setWay(id)} />
                <Mark name={mark} /><span><b>{name}</b><small>{line}</small></span>
              </label>
            ))}
          </fieldset>

          {way === 'send' && (
            <div className="way-more">
              {person && !picking ? (
                <div className="to-row"><Avatar user={person} size={40} /><span><b>{person.name}</b><small>@{person.username}</small></span><button type="button" className="btn-quiet" onClick={() => setPicking(true)}>Change</button></div>
              ) : <PeoplePicker chosen={to} onPick={(u) => { setTo(u.id); setPicking(false); }} label="Who is it for?" />}
              {person && !picking && asks && <p className="fine">You haven’t written to each other yet, so this arrives as a letter request. {firstName(person)} can read it, and you can write again once they answer.</p>}
              {person && !picking && (
                <fieldset className="when">
                  <legend>When should it arrive?</legend>
                  <div className="seg-row">{[['now', 'Right away'], ['morning', 'Tomorrow morning'], ['date', 'On a day']].map(([id, name]) => <button key={id} type="button" aria-pressed={when === id} onClick={() => setWhen(id)}>{name}</button>)}</div>
                  {when === 'date' && <input type="date" className="field" value={date} min={dayKey(plusDays(1))} max={dayKey(plusDays(365))} onChange={(e) => setDate(e.target.value)} aria-label="The day it should arrive" />}
                  {arriveAt && !badDate && <p className="fine">{firstName(person)} won’t know about it until it arrives, {dayWords(arriveAt)}. You can call it back before then.</p>}
                </fieldset>
              )}
            </div>
          )}

          {(way === 'public' || way === 'unlisted') && (
            <div className="way-more"><label className="lab"><span className="lab-top">Caption</span><textarea className="field" rows={2} value={caption} maxLength={CAPTION_MAX} onChange={(e) => setCaption(e.target.value)} placeholder="A line about it, if you like. #tags work here." /></label>
              {(letter.envAddress.concat(letter.sheets.flatMap((s) => s.addresses.front.concat(s.addresses.back))).some((x) => x.trim())) && letter.medium === 'postcard' && <p className="fine">The address you wrote on the card will be readable too.</p>}
            </div>
          )}

          {way === 'template' && (
            <div className="way-more">
              <Field label="What’s it called?" error={error && error.field === 'title' ? error.message : null}><input className="field" value={title} maxLength={50} onChange={(e) => setTitle(e.target.value)} placeholder="Birthday, with stars" /></Field>
              <Field label="What’s it for?" error={error && error.field === 'category' ? error.message : null}>
                <select className="field" value={category} onChange={(e) => setCategory(e.target.value)}><option value="">Choose…</option>{CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
              </Field>
              <label className="lab"><span className="lab-top">The words people start from</span><textarea className="field" rows={5} value={starter} onChange={(e) => setWords(e.target.value)} /></label>
              <label className="lab"><span className="lab-top">A tip for whoever uses it</span><input className="field" value={aboutIt} maxLength={160} onChange={(e) => setAboutIt(e.target.value)} placeholder="Optional" /></label>
            </div>
          )}
        </div>
      </div>
      <footer className="dlg-foot">
        <span className="finish-why" role="status">{stop || ''}</span>
        <button type="button" className="btn-quiet" onClick={onClose}>Keep writing</button>
        <button type="button" className="btn-ink" disabled={!!stop || busy} onClick={go}>{busy ? 'One moment…' : label}</button>
      </footer>
    </Dialog>
  );
}
