import { useState } from 'react';
import { openDesk, openDraft } from '../app/desk';
import { Confirm, useUi } from '../app/ui';
import { useLive, useMe } from '../store/live';
import { draftsOf, deleteDraft } from '../store/drafts';
import { userOf } from '../store/accounts';
import { excerpt } from '../letter/format';
import { LetterView } from '../social/LetterView';
import { Panel } from '../ui';
import { Empty, Mark, When } from '../social/bits';

export default function Drafts() {
  const me = useMe();
  const { sorry, toast } = useUi();
  const [asking, setAsking] = useState(null);
  const list = useLive(() => draftsOf(me && me.id), [me && me.id]);
  return (
    <div className="page narrow drafts">
      <header className="page-top"><div><h1>Drafts</h1><p>Letters you’ve put aside. Opening one puts it back on your desk.</p></div><button type="button" className="btn-line" onClick={openDesk}>What’s on my desk</button></header>
      {list.length > 0 && <Panel title={list.length === 1 ? 'One put aside' : list.length + ' put aside'} tone="leaf">{list.map((d) => {
        const to = d.to && userOf(d.to);
        return (
          <div key={d.id} className="draft">
            <button type="button" className="draft-go" onClick={() => { if (openDraft(d.id)) toast('The letter that was on your desk is in Drafts.'); }}>
              <span className="draft-art"><LetterView letter={d.letter} /></span>
              <span><b>{to ? 'To ' + to.name : 'To nobody yet'}</b><span>{excerpt(d.letter, 110) || (d.twText ? 'Typed: ' + d.twText.trim().slice(0, 90) : 'Nothing written yet')}</span><small><When at={d.at} /></small></span>
            </button>
            <button type="button" className="icon-btn" aria-label="Throw this draft away" title="Throw away" onClick={() => setAsking(d.id)}><Mark name="cross" size={18} /></button>
          </div>
        );
      })}</Panel>}
      {!list.length && <Empty title="No drafts" action={<button type="button" className="btn-ink" onClick={openDesk}>Write a letter</button>}>If you start something new with a letter on your desk, the old one waits here.</Empty>}
      {asking && <Confirm title="Throw this draft away?" yes="Throw it away" onClose={() => setAsking(null)} onYes={() => deleteDraft(asking).catch(sorry)}>It can’t be got back out of the bin.</Confirm>}
    </div>
  );
}
