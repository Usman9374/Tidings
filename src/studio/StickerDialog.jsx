import { useEffect, useRef, useState } from 'react';
import { Dialog } from '../app/ui';
import { R } from '../assets';
import { pic, useMedia } from '../store/media';
import { myStickers, forgetSticker } from '../store/stickers';
import { LOOKS, OWN, SUBJECTS, findStickers, fetchSticker, draw, drawingOf } from './library';
import { ACCEPT, openPicture, trimmed, removeBackground } from './cutout';

const PAGE = 60;
const hidden = { position: 'absolute', width: 1, height: 1, opacity: 0, pointerEvents: 'none' };
const Glass = () => <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M8 13.5a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11ZM12.2 12.2 16 16" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" /></svg>;

function Cell({ it, on, pick, add }) {
  const [ready, setReady] = useState(false);
  const [bad, setBad] = useState(false);
  const d = it.set ? drawingOf(it) : null;
  const src = it.set ? d && d.url : (it.kind ? R(it.thumb) : it.thumb);
  if (bad || (it.set && d === null)) return null;
  if (!src) return <span className="lib-cell lib-soon" aria-hidden="true" />;
  return (
    <button type="button" className={'lib-cell' + (ready ? ' in' : '')} aria-pressed={on} aria-label={it.title} title={it.title} onClick={() => pick({ ...it, shown: src })} onDoubleClick={() => add({ ...it, shown: src })}>
      <img src={src} alt="" loading="lazy" decoding="async" draggable="false" onLoad={() => setReady(true)} onError={() => setBad(true)} />
    </button>
  );
}

const Grid = ({ items, picked, pick, add }) => <div className="lib-grid">{items.map((it) => <Cell key={it.id} it={it} on={!!picked && picked.id === it.id} pick={pick} add={add} />)}</div>;

/**
 * Every sticker there is: the app's own cut-outs, the library that is searched
 * live (library.js), and whatever the writer brings themselves, with its
 * background taken off (cutout/). One is picked up, looked at properly, and then
 * put on the letter.
 */
export default function StickerDialog({ owner, mode, setMode, redo, onAdd, onClose }) {
  useMedia();
  const [text, setText] = useState('');
  const [subject, setSubject] = useState(null);       // a subject's id, or 'yours'
  const [look, setLook] = useState('all');
  const [res, setRes] = useState({ state: 'home', own: [], items: [] });
  const [shown, setShown] = useState(PAGE);
  const [picked, setPicked] = useState(null);
  const [adding, setAdding] = useState('');           // '' · 'busy' · what went wrong
  const [again, setAgain] = useState(0);
  const [mine, setMine] = useState(() => myStickers(owner));
  const [bringing, setBringing] = useState(redo || null); // a picture being made into a sticker
  const [fault, setFault] = useState('');
  const [, setDrawn] = useState(0);
  const body = useRef(null);
  const end = useRef(null);
  const q = text.trim();

  useEffect(() => {
    if (subject === 'yours' || (!q && !subject)) { setRes({ state: 'home', own: [], items: [] }); return undefined; }
    const stop = new AbortController();
    setRes((r) => ({ ...r, state: 'looking' }));
    const t = setTimeout(() => {
      findStickers({ text: q, subject: q ? null : subject, look }, stop.signal).then(
        (r) => { if (!stop.signal.aborted) setRes({ state: 'found', ...r }); },
        (err) => { if (!stop.signal.aborted) setRes({ state: 'away', own: err.own || [], items: [] }); },
      );
    }, q ? 320 : 0);
    return () => { clearTimeout(t); stop.abort(); };
  }, [q, subject, look, again]);

  useEffect(() => { setShown(PAGE); if (body.current) body.current.scrollTop = 0; }, [q, subject, look]);
  // the drawings of what is on show, and no more than that
  useEffect(() => {
    if (res.state !== 'found' || !res.items.length) return undefined;
    const stop = new AbortController();
    draw(res.items.slice(0, shown), stop.signal).then(
      () => { if (!stop.signal.aborted) setDrawn((n) => n + 1); },
      () => { if (!stop.signal.aborted) setRes((r) => ({ ...r, state: 'away', items: [] })); },
    );
    return () => stop.abort();
  }, [res, shown]);
  // more of them as the end comes into view
  useEffect(() => {
    if (!end.current || !window.IntersectionObserver) return undefined;
    const io = new IntersectionObserver((e) => { if (e[0].isIntersecting) setShown((n) => n + PAGE); }, { root: body.current, rootMargin: '300px' });
    io.observe(end.current);
    return () => io.disconnect();
  }, [res, shown]);

  const pick = (it) => { setPicked(it); setAdding(''); };
  const add = async (it) => {
    if (adding === 'busy') return;
    if (it.kind) { onAdd({ kind: it.kind }); return; }
    if (it.src) { onAdd({ src: it.src, aspect: it.aspect, title: it.title, cut: it.cut }); return; }
    setPicked(it);
    setAdding('busy');
    try {
      const { blob, w, h } = await fetchSticker(it);
      onAdd({ blob, aspect: h / w, title: it.title, lib: true });
    } catch (err) { setAdding('That one couldn’t be fetched. Check your connection and try again.'); }
  };
  const bring = (file) => {
    setFault('');
    if (!file) return;
    openPicture(file).then((canvas) => setBringing({ canvas, title: (file.name || '').replace(/\.\w+$/, '').slice(0, 40) || 'Your sticker' }), (err) => setFault(err.message));
  };
  const upload = (label, cls) => (
    <label className={cls}>
      {label}
      <input type="file" accept={ACCEPT} style={hidden} aria-label="Choose a picture for a sticker" onChange={(e) => { bring(e.target.files && e.target.files[0]); e.target.value = ''; }} />
    </label>
  );

  if (bringing) {
    return (
      <Dialog title={redo ? 'Remove the background' : 'Your own sticker'} onClose={onClose} wide className="lib">
        <Cutter {...bringing} back={redo ? onClose : () => setBringing(null)} done={(s) => onAdd({ ...s, title: bringing.title, own: true })} replacing={!!redo} />
      </Dialog>
    );
  }

  const chip = (id, label) => <button key={id || 'all'} type="button" aria-pressed={!q && subject === id} onClick={() => { setText(''); setSubject(id); }}>{label}</button>;
  const searching = q || (subject && subject !== 'yours');
  const name = q ? '“' + q + '”' : (SUBJECTS.find((s) => s.id === subject) || {}).label;
  const items = res.items.slice(0, shown);

  return (
    <Dialog title="Stickers" onClose={onClose} wide className="lib">
      <div className="lib-top">
        <div className="lib-find">
          <label className="search-box">
            <Glass />
            <input
              type="search" value={text} onChange={(e) => { setText(e.target.value); if (e.target.value.trim()) setSubject(null); }} data-autofocus=""
              placeholder="Search stickers: roses, cats, birthday" aria-label="Search stickers" enterKeyHint="search" autoComplete="off" spellCheck="false" maxLength={60}
            />
          </label>
          {upload(<span>Use your own<i> picture</i></span>, 'btn-ink lib-own')}
        </div>
        {fault && <p className="lib-fault" role="alert">{fault}</p>}
        <div className="chips" role="group" aria-label="Kinds of sticker">
          {chip(null, 'Tidings')}{chip('yours', 'Yours')}{SUBJECTS.map((s) => chip(s.id, s.label))}
        </div>
      </div>
      <div className="lib-body">
        <div className="lib-list" ref={body} aria-busy={res.state === 'looking'}>
          {subject === 'yours' && !q && (mine.length ? (
            <Grid items={mine.map((s) => ({ ...s, id: s.src, thumb: pic(s.src) })).filter((s) => s.thumb)} picked={picked} pick={pick} add={add} />
          ) : (
            <div className="lib-none">
              <h3>Nothing of yours yet</h3>
              <p>Choose a photo and its background is taken off for you. The sticker is kept here for your next letter.</p>
              {upload('Choose a picture', 'btn-ink')}
            </div>
          ))}
          {!q && !subject && OWN.map((g) => <section key={g.id}><h3>{g.label}</h3><Grid items={g.items} picked={picked} pick={pick} add={add} /></section>)}

          {searching && (
            <>
              <div className="lib-said">
                <p role="status">
                  {res.state === 'looking' && 'Looking for ' + name + '…'}
                  {res.state === 'found' && (res.own.length + res.items.length ? (res.near ? 'Nothing is called ' + name + ', but these are close' : (res.own.length + res.items.length) + ' for ' + name) : '')}
                  {res.state === 'away' && res.own.length > 0 && 'From Tidings’ own stickers'}
                </p>
                <label>Style
                  <select value={look} onChange={(e) => setLook(e.target.value)}>{LOOKS.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}</select>
                </label>
              </div>
              {res.state === 'looking' && !res.items.length && <div className="lib-grid lib-wait" aria-hidden="true">{Array.from({ length: 24 }, (_, i) => <span key={i} />)}</div>}
              <div className={res.state === 'looking' ? 'lib-old' : undefined}>
                {(res.own.length > 0 || items.length > 0) && <Grid items={res.own.concat(items)} picked={picked} pick={pick} add={add} />}
              </div>
              {res.state === 'found' && !res.own.length && !res.items.length && (
                <div className="lib-none"><h3>No stickers for {name}</h3><p>Try one simpler word, like “flower” or “cake”{look === 'all' ? '' : ', or look in every style'}.</p>
                  {look !== 'all' && <button type="button" className="btn-line" onClick={() => setLook('all')}>Every style</button>}</div>
              )}
              {res.state === 'away' && (
                <div className="lib-none"><h3>The sticker library can’t be reached</h3><p>Searching it needs the internet. Tidings’ own stickers and yours still work.</p>
                  <button type="button" className="btn-ink" onClick={() => setAgain((n) => n + 1)}>Try again</button></div>
              )}
              {res.items.length > shown && <div ref={end} className="lib-end" />}
            </>
          )}
        </div>
        <aside className={'lib-look' + (picked ? ' on' : '')} aria-label="The sticker you picked">
          {picked ? (
            <>
              <div className="lib-big"><img key={picked.id} src={picked.shown} alt={picked.title} draggable="false" /></div>
              <div className="lib-what"><b>{picked.title}</b><small>{picked.by || (picked.src ? 'Made by you' : 'Tidings')}</small></div>
              <button type="button" className="btn-ink" onClick={() => add(picked)} disabled={adding === 'busy'}>{adding === 'busy' ? 'Fetching it…' : 'Add to letter'}</button>
              {adding && adding !== 'busy' && <p className="lib-fault" role="alert">{adding}</p>}
              {picked.src && <button type="button" className="btn-quiet" onClick={() => { setMine(forgetSticker(owner, picked.src)); setPicked(null); }}>Remove from yours</button>}
            </>
          ) : <p className="lib-hint">Pick a sticker to see it up close.</p>}
          <div className="lib-sit" role="group" aria-label="How stickers sit on the letter">
            {[['shadow', 'Soft shadow'], ['outline', 'White edge']].map(([m, l]) => <button key={m} type="button" aria-pressed={mode === m} onClick={() => setMode(m)}>{l}</button>)}
          </div>
        </aside>
      </div>
    </Dialog>
  );
}

const SAY = { opening: 'Getting ready…', model: 'Fetching the background remover. This happens once…', cutting: 'Taking the background off…' };

/** One picture of the writer's own, with its background and without. */
function Cutter({ canvas, back, done, replacing }) {
  const [step, setStep] = useState('opening');       // opening · model · cutting · done · none · failed
  const [cut, setCut] = useState(null);
  const [whole, setWhole] = useState(null);
  const [use, setUse] = useState('cut');
  const [tries, setTries] = useState(0);
  useEffect(() => {
    let live = true;
    const urls = [];
    const show = (r) => { const url = URL.createObjectURL(r.blob); urls.push(url); return { ...r, url }; };
    setStep('opening');
    trimmed(canvas).then((r) => { if (live && r) setWhole(show(r)); });
    removeBackground(canvas, (s) => { if (live) setStep(s); }).then((r) => {
      if (!live) return;
      if (r.none) { setStep('none'); setUse('whole'); return; }
      setCut(show(r));
      setUse('cut');
      setStep('done');
    }, () => { if (live) { setStep('failed'); setUse('whole'); } });
    return () => { live = false; urls.forEach((u) => URL.revokeObjectURL(u)); };
  }, [canvas, tries]);
  const now = use === 'cut' ? cut : whole;
  const busy = !!SAY[step];
  return (
    <>
      <div className="cutter">
        <div className={'cutter-stage' + (use === 'cut' && cut ? ' clear' : '')}>
          {(now || whole) && <img src={(now || whole).url} alt={use === 'cut' && cut ? 'Your picture without its background' : 'Your picture'} className={busy ? 'busy' : ''} draggable="false" />}
          {busy && <p role="status">{SAY[step]}</p>}
        </div>
        <div className="cutter-side">
          {step === 'done' && cut && cut.already && <p>This picture had no background to begin with, so it is ready to use.</p>}
          {step === 'done' && cut && !cut.already && <p>The background is off. Switch between the two to compare.</p>}
          {step === 'none' && <p role="alert">Nothing in this picture stands out clearly from its background. You can use the whole picture, or try one with a plainer background.</p>}
          {step === 'failed' && <p role="alert">The background remover couldn’t start. Check your connection and try again, or use the whole picture.</p>}
          {busy && <p>Your picture stays on this device.</p>}
          <div className="lib-sit" role="group" aria-label="Which to use">
            <button type="button" aria-pressed={use === 'cut'} disabled={!cut} onClick={() => setUse('cut')}>Background off</button>
            <button type="button" aria-pressed={use === 'whole'} disabled={!whole || busy} onClick={() => setUse('whole')}>Whole picture</button>
          </div>
          {step === 'failed' && <button type="button" className="btn-line" onClick={() => setTries((n) => n + 1)}>Try again</button>}
        </div>
      </div>
      <footer className="dlg-foot">
        <button type="button" className="btn-quiet" onClick={back}>{replacing ? 'Cancel' : 'Choose another'}</button>
        <button type="button" className="btn-ink" disabled={busy || !now} onClick={() => done({ blob: now.blob, aspect: now.h / now.w, cut: use === 'cut' })}>{replacing ? 'Use this' : 'Add to letter'}</button>
      </footer>
    </>
  );
}
