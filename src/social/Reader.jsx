import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import * as M from '../motion';
import { Dialog } from '../app/ui';
import { paperOf } from '../letter/styles';
import { nothingOnBack } from '../letter/format';
import { LetterView } from './LetterView';
import { Mark } from './bits';

/** The letter's words in plain type, for small screens, tired eyes and screen readers. */
export function WordsDialog({ letter, title, onClose }) {
  const pages = letter.sheets.flatMap((sh, i) => [[sh.front, letter.sheets.length > 1 ? 'Sheet ' + (i + 1) : ''], [sh.back, 'On the back']]).filter(([t]) => t.trim());
  return (
    <Dialog title={title} onClose={onClose}>
      <div className="dlg-body words">{pages.map(([t, name], i) => <div key={i}>{name && <h3>{name}</h3>}<p>{t.trim()}</p></div>)}</div>
    </Dialog>
  );
}

/** A letter in your hands: it leans with the pointer, turns over, and goes through its sheets. */
export default function Reader({ letter, title, stageRef, at: posted }) {
  const [at, setAt] = useState({ sheet: 0, side: 'front' });
  const [words, setWords] = useState(false);
  const el = useRef(null);
  const busy = useRef(false);
  const p = paperOf(letter.medium, letter.paperId);
  const n = letter.sheets.length;
  const more = at.side === 'front' && !!letter.sheets[at.sheet].back.trim();
  const bare = at.side === 'back' && nothingOnBack(letter, at.sheet);

  useEffect(() => {
    const stop = M.follow(el.current, { k: 0.5 });
    return () => { if (stop) stop(); };
  }, []);

  const move = (run) => { if (busy.current) return; busy.current = true; Promise.resolve(run()).finally(() => { busy.current = false; }); };
  const flip = () => move(() => M.turn(el.current, () => flushSync(() => setAt((a) => ({ ...a, side: a.side === 'front' ? 'back' : 'front' })))));
  const go = (d) => move(() => M.pageTurn(el.current, d, () => flushSync(() => setAt((a) => ({ sheet: a.sheet + d, side: 'front' })))));

  return (
    <div className="reader">
      <div ref={stageRef} className="reader-stage" data-solid="" style={{ '--fit': p.aspect, '--read': Math.min(p.maxW, Math.round(1200 / p.fs)) + 'px', maxWidth: p.maxW }}>
        <LetterView sheetRef={el} letter={letter} sheet={at.sheet} side={at.side} at={posted} eager label={title} />
      </div>
      <div className="reader-acts" data-solid="" data-part="">
        {n > 1 && <span className="reader-pages"><button type="button" className="icon-btn" disabled={at.sheet === 0} onClick={() => go(-1)} aria-label="Previous sheet"><Mark name="back" /></button><span>Sheet {at.sheet + 1} of {n}</span><button type="button" className="icon-btn" disabled={at.sheet === n - 1} onClick={() => go(1)} aria-label="Next sheet"><Mark name="next" /></button></span>}
        {bare && <span className="reader-bare" role="status">Nothing on the back</span>}
        <button type="button" className="btn-line reader-turn" onClick={flip}><Mark name="turn" size={20} />{more ? 'There’s more on the back' : at.side === 'front' ? 'Turn it over' : 'Turn it back'}</button>
        <button type="button" className="btn-quiet" onClick={() => setWords(true)}><Mark name="words" size={18} />Plain text</button>
      </div>
      {words && <WordsDialog letter={letter} title={title} onClose={() => setWords(false)} />}
    </div>
  );
}
