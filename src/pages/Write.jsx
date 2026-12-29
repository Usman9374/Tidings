import { useMemo, useRef, useState } from 'react';
import Studio from '../studio/Studio';
import FinishDialog from '../studio/FinishDialog';
import { goBack, navigate, paths } from '../app/router';
import { useUi } from '../app/ui';
import { beginLetter, deskNumber } from '../app/desk';
import { useLive, useMe } from '../store/live';
import { userOf } from '../store/accounts';
import { db } from '../store/db';
import { draftsOf, putInDrafts } from '../store/drafts';
import { letterFor, breakSeal, toggleKept, openedAtFor } from '../store/mail';
import { WordsDialog } from '../social/Reader';
import { Empty, ago, dayWords, firstName } from '../social/bits';
import { Link } from '../app/router';

/** The editor, with the letter on your desk. */
export function Write() {
  const me = useMe();
  const { toast } = useUi();
  const [asking, setAsking] = useState(null);
  const [n, setN] = useState(0);
  const drafts = useLive(() => draftsOf(me && me.id).length, [me && me.id]);
  const answer = useRef(null);
  const finish = (letter, about) => new Promise((resolve) => { answer.current = resolve; setAsking({ letter, about }); });
  const settle = (res) => { setAsking(null); if (answer.current) answer.current(res); answer.current = null; };
  return (
    <>
      <Studio
        key={deskNumber() + '.' + n} mode="compose" owner={me ? me.id : 'guest'} personOf={userOf} draftCount={drafts}
        onHome={() => navigate('/')} onDrafts={() => navigate('/drafts')}
        onPutAside={(d) => { putInDrafts(d); toast('Your letter is in Drafts.'); }}
        onFinish={finish}
        onSent={(s) => navigate(paths.talk(userOf(s.to)))}
        onAnother={() => { beginLetter(); setN((x) => x + 1); }}
      />
      {asking && <FinishDialog {...asking} onClose={() => settle(null)} onDone={settle} />}
    </>
  );
}

/** Somebody's letter, in your hands: sealed the first time, lying open after that. */
export function Read({ id }) {
  const me = useMe();
  const { sorry, toast } = useUi();
  const [words, setWords] = useState(false);
  const l = useLive(() => letterFor(id, me && me.id), [id, me && me.id]);
  const wasOpen = useMemo(() => !!l && (l.fromId === (me && me.id) || !!l.openedAt), [id, me && me.id]);
  const [open, setOpen] = useState(wasOpen);
  const answered = useLive(() => !!me && db.all('letters').some((x) => x.replyTo === id && x.fromId === me.id), [id, me && me.id]);
  if (!l) {
    return (
      <div className="gate-lone"><Empty title={me ? 'This letter isn’t yours to open' : 'Letters are private'} action={me ? <Link to="/letters" className="btn-ink">Your letters</Link> : <Link to="/login" className="btn-ink">Log in</Link>}>
        {me ? 'Only the person it was sent to, and the person who wrote it, can read it.' : 'Log in as the person it was sent to, and it will be here.'}
      </Empty></div>
    );
  }
  const mine = l.fromId === me.id;
  const other = userOf(mine ? l.toId : l.fromId);
  const opened = openedAtFor(l, me.id);
  const asks = !mine && !(db.get('conversations', l.conversationId) || { accepted: [] }).accepted.includes(me.id);
  const status = mine
    ? (!l.deliveredAt ? 'Arrives ' + dayWords(l.arriveAt) : (opened ? firstName(other) + ' has opened it' : 'With ' + firstName(other) + ', still sealed'))
    : (asks ? 'A letter request from ' : 'From ') + other.name + (ago(l.sentAt) === 'now' ? '' : ' · ' + ago(l.sentAt));
  const actions = [
    open && { key: 'words', label: 'Plain text', go: () => setWords(true) },
    !mine && open && { key: 'keep', label: l.kept ? 'Kept' : 'Keep it', on: l.kept, pressed: l.kept, title: 'Keep it on your shelf', go: () => toggleKept(id).then((k) => toast(k ? 'Kept. It’s on your shelf in Letters.' : 'Taken off your shelf.'), sorry) },
    { key: 'all', label: 'All your letters', title: 'Every letter between you and ' + firstName(other), go: () => navigate(paths.talk(other)) },
  ].filter(Boolean);
  return (
    <>
      <Studio
        key={id} mode="read" letter={l.letter} opened={wasOpen} postedAt={l.sentAt} status={status}
        onHome={() => navigate('/')} onBack={() => goBack('/letters')} backTitle="your letters"
        onOpened={() => { setOpen(true); breakSeal(id, me.id); }}
        actions={actions}
        primary={mine || (!open && !wasOpen) || other.official ? null : { label: answered ? 'Write again' : 'Write back', go: () => { if (beginLetter({ to: other.id, replyTo: id })) toast('Your other letter is in Drafts.'); } }}
      />
      {words && <WordsDialog letter={l.letter} title={mine ? 'To ' + other.name : 'From ' + other.name} onClose={() => setWords(false)} />}
    </>
  );
}
