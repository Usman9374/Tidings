import { useLayoutEffect, useRef, useState } from 'react';
import * as M from '../motion';
import { Link, navigate, paths } from '../app/router';
import { Confirm, Dialog, useUi } from '../app/ui';
import { useLive, useMe } from '../store/live';
import { db } from '../store/db';
import { userByName, userOf, block } from '../store/accounts';
import { acceptRequest, conversationId, declineRequest, lettersWith, mailOf, openedAtFor, recallLetter, unopenedFor, writingProblem } from '../store/mail';
import { settle } from '../store/activity';
import { arePenPals, suggestPenPals } from '../store/penpals';
import { excerpt } from '../letter/format';
import { putInDrafts } from '../store/drafts';
import { LetterView, EnvelopeView } from '../social/LetterView';
import { PeoplePicker } from '../social/share';
import { useWriteTo } from '../social/post';
import { Bundle, PalCard } from '../social/pals';
import { Panel } from '../ui';
import { Avatar, Empty, Mark, MoreMenu, ago, dayWords, firstName, fullDate, plural } from '../social/bits';

const said = (at) => (ago(at) === 'now' ? 'just now' : ago(at) + (/^\d+[mhd]$/.test(ago(at)) ? ' ago' : ''));

/** Your letters: the ones to open, the ones asking to be, and everybody else's tied up in ribbon. */
export default function Letters({ username }) {
  const me = useMe();
  if (!me) {
    return (
      <Empty as="h1" title="Your letters will come here" action={<div className="row"><Link to="/signup" className="btn-ink">Make an account</Link><Link to="/login" className="btn-quiet">Log in</Link></div>}>
        Sealed ones, from people who sat down and wrote to you. All you need is an address.
      </Empty>
    );
  }
  return username ? <History key={username} me={me} username={username} /> : <Room me={me} />;
}

function NewDialog({ onClose }) {
  const writeTo = useWriteTo();
  const [who, setWho] = useState(null);
  return (
    <Dialog title="Who are you writing to?" onClose={onClose}>
      <div className="dlg-body"><PeoplePicker autoFocus chosen={who && who.id} onPick={setWho} /></div>
      <footer className="dlg-foot">
        <button type="button" className="btn-quiet" onClick={onClose}>Cancel</button>
        <button type="button" className="btn-ink" disabled={!who} onClick={() => { onClose(); writeTo(who); }}><Mark name="write" size={17} />{who ? 'Write to ' + firstName(who) : 'Write a letter'}</button>
      </footer>
    </Dialog>
  );
}

/** What can be done about somebody who has written for the first time. */
function Answer({ convId, other, letter }) {
  const { sorry, toast } = useUi();
  const writeTo = useWriteTo();
  return (
    <div className="ask-acts">
      <button type="button" className="btn-ink" onClick={() => writeTo(other, letter.id)}><Mark name="write" size={17} />Reply</button>
      <button type="button" className="btn-line" onClick={() => acceptRequest(convId).then(() => toast(firstName(other) + ' can write to you now.'), sorry)}>Accept</button>
      <button type="button" className="btn-quiet warn" onClick={() => declineRequest(convId).then(() => { toast('Turned down. They won’t be told.'); navigate('/letters'); }, sorry)}>Decline</button>
    </div>
  );
}

function Room({ me }) {
  const [picking, setPicking] = useState(false);
  const mail = useLive(() => mailOf(me.id), [me.id]);
  const sealed = useLive(() => unopenedFor(me.id), [me.id]);
  const away = useLive(() => db.where('letters', (l) => l.fromId === me.id && !l.deliveredAt && !!userOf(l.toId)).sort((a, b) => a.arriveAt - b.arriveAt), [me.id]);
  const kept = useLive(() => db.where('letters', (l) => l.toId === me.id && l.kept && !!userOf(l.fromId)).sort((a, b) => b.openedAt - a.openedAt), [me.id]);
  const some = useLive(() => (mail.length ? [] : suggestPenPals(me.id, 3)), [me.id, mail.length]);
  const asking = mail.filter((m) => m.request);
  const bundles = mail.filter((m) => !m.request);
  return (
    <div className="page post-room">
      <header className="page-top"><div><h1>Letters</h1><p>{sealed.length ? plural(sealed.length, 'letter') + ' waiting for you to open.' : 'Everything you’ve been sent has been opened.'}</p></div><button type="button" className="btn-ink" onClick={() => setPicking(true)}><Mark name="write" size={17} />New letter</button></header>

      {sealed.length > 0 && (
        <Panel title="To open" tone="rasp" className="tray">
          <div className={'tray-envs n' + Math.min(sealed.length, 3)}>
            {sealed.slice(0, 6).map((l, i) => {
              const from = userOf(l.fromId);
              return (
                <Link key={l.id} to={paths.read(l)} className="tray-env" style={{ '--tilt': [-2.2, 1.6, -1, 2.4, -1.8, 1.2][i] + 'deg' }} aria-label={'Open the letter from ' + from.name}>
                  <EnvelopeView letter={l.letter} at={l.sentAt} to={me} />
                  <span className="tray-from"><Avatar user={from} size={36} /><span><b>{from.name}</b><small>{said(l.deliveredAt)}</small></span></span>
                </Link>
              );
            })}
          </div>
        </Panel>
      )}

      {asking.length > 0 && (
        <Panel title="Letter requests" tone="butter" className="tray asks">
          <p className="fine">First letters from people you haven’t written to. Read them before you decide. They’re only told if you answer.</p>
          {asking.map((m) => {
            const l = m.letters.find((x) => x.toId === me.id) || m.last;
            return (
              <article key={m.id} className="ask">
                <Link to={paths.read(l)} className="ask-env" aria-label={'Read the letter from ' + m.other.name}>{l.openedAt ? <LetterView letter={l.letter} label={excerpt(l.letter)} /> : <EnvelopeView letter={l.letter} at={l.sentAt} to={me} />}</Link>
                <div>
                  <Link to={paths.person(m.other)} className="ask-who"><Avatar user={m.other} size={44} /><span><b>{m.other.name}</b><small>{m.other.location || '@' + m.other.username}</small></span></Link>
                  {m.other.bio && <p>{m.other.bio}</p>}
                  <Answer convId={m.id} other={m.other} letter={l} />
                </div>
              </article>
            );
          })}
        </Panel>
      )}

      {bundles.length > 0 && (
        <section>
          <h2 className="room-title">Tied up with ribbon</h2>
          <div className="bundles">{bundles.map((m, i) => <Bundle key={m.id} entry={m} i={i} />)}</div>
        </section>
      )}
      {!mail.length && (
        <section>
          <Empty title="No letters yet" action={<button type="button" className="btn-ink" onClick={() => setPicking(true)}><Mark name="write" size={17} />Write to somebody</button>}>The quickest way to get a letter is to send one.</Empty>
          <h2 className="room-title">You might get on with</h2>
          <div className="pals">{some.map((p) => <PalCard key={p.user.id} id={me.id} {...p} />)}</div>
        </section>
      )}

      {(away.length > 0 || kept.length > 0) && (
        <div className="room-two">
          {away.length > 0 && <Panel title="On their way" tone="sky"><ul className="away">{away.map((l) => <li key={l.id}><Link to={paths.talk(userOf(l.toId))}><EnvelopeView letter={l.letter} at={l.sentAt} to={userOf(l.toId)} /><span><b>To {userOf(l.toId).name}</b><small>Arrives {dayWords(l.arriveAt)}</small></span></Link></li>)}</ul></Panel>}
          {kept.length > 0 && <Panel title="Kept" tone="lilac"><div className="kept">{kept.map((l) => <Link key={l.id} to={paths.read(l)}><LetterView letter={l.letter} label={'From ' + userOf(l.fromId).name + '. ' + excerpt(l.letter)} /><small>{firstName(userOf(l.fromId))}</small></Link>)}</div></Panel>}
        </div>
      )}
      {picking && <NewDialog onClose={() => setPicking(false)} />}
    </div>
  );
}

const month = (at) => new Date(at).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
const at = (l) => l.deliveredAt || l.sentAt;

/** The first time each of you has a letter from the other. */
function Franked({ me, other }) {
  const box = useRef(null);
  useLayoutEffect(() => { M.frank(box.current); settle(me.id, 'penpal', other.id); }, []);
  return (
    <div className="franked" ref={box} role="status">
      <span className="franked-pair">
        <span className="stamp" data-frank="a"><span><Avatar user={me} size={92} /></span></span>
        <span className="stamp" data-frank="b"><span><Avatar user={other} size={92} /></span></span>
        <span className="postmark" data-frank="mark" aria-hidden="true"><i>PEN PALS</i><b>{new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</b><i>TIDINGS</i></span>
      </span>
      <p>You and {firstName(other)} are pen pals.</p>
    </div>
  );
}

/** Every letter that has gone between you and one other person, the latest on top. */
function History({ me, username }) {
  const { sorry, toast } = useUi();
  const writeTo = useWriteTo();
  const other = useLive(() => userByName(username), [username]);
  const id = other ? other.id : '';
  const convId = other ? conversationId(me.id, id) : '';
  const conv = useLive(() => db.get('conversations', convId), [convId]);
  const letters = useLive(() => (id ? lettersWith(me.id, id).reverse() : []), [id, me.id]);
  const problem = useLive(() => (id ? writingProblem(me.id, id) : null), [id, me.id]);
  const pals = useLive(() => arePenPals(me.id, id), [id, me.id]);
  const [blocking, setBlocking] = useState(false);
  // read once: being shown it settles the news of it
  const [justMet] = useState(() => !!id && db.all('notifications').some((n) => n.userId === me.id && n.type === 'penpal' && n.targetId === id && !n.readAt));
  if (!other) return <Empty as="h1" title="Nobody at this address" action={<Link to="/letters" className="btn-ink">Back to your letters</Link>}>There’s no @{username} on Tidings.</Empty>;
  const first = firstName(other);
  const theirs = letters.find((l) => l.toId === me.id);
  const request = !!conv && !conv.accepted.includes(me.id) && !!theirs;
  return (
    <div className="page narrow history">
      <Link to="/letters" className="btn-quiet history-back"><Mark name="back" size={18} />All your letters</Link>
      <header className="history-top">
        <Avatar user={other} size={84} />
        <div>
          <h1>{other.name}</h1>
          <p>{pals ? 'Your pen pal' : request ? 'Would like to write to you' : letters.length ? 'Not pen pals until you’ve each had a letter' : 'You haven’t written to each other yet'}{letters.length ? ' · ' + plural(letters.length, 'letter') : ''}</p>
        </div>
        <MoreMenu items={[{ label: 'Visit profile', go: () => navigate(paths.person(other)) }, { label: 'Block', warn: true, go: () => setBlocking(true) }]} />
      </header>
      {justMet && pals && <Franked me={me} other={other} />}
      {request ? <div className="history-ask"><p>This is {first}’s first letter to you. Answering it lets {first} write again.</p><Answer convId={convId} other={other} letter={theirs} /></div>
        : other.official ? null
          : problem ? <p className="history-ask">{problem}</p>
            : <button type="button" className="btn-ink history-new" onClick={() => writeTo(other)}><Mark name="write" size={17} />{letters.length ? 'New letter' : 'Write the first letter'}</button>}

      <ol className="line">
        {letters.map((l, i) => (
          <li key={l.id} className={l.fromId === me.id ? 'mine' : ''}>
            {(!i || month(at(letters[i - 1])) !== month(at(l))) && <h2 className="line-month"><span>{month(at(l))}</span></h2>}
            <Entry l={l} me={me} other={other} first={first} canReply={!request && !problem && !other.official} onReply={() => writeTo(other, l.id)} toast={toast} sorry={sorry} />
          </li>
        ))}
      </ol>
      {blocking && <Confirm title={'Block ' + other.name + '?'} yes="Block" onClose={() => setBlocking(false)} onYes={() => block(id).then(() => navigate('/letters'), sorry)}>You won’t see each other’s letters or be able to write to each other. They won’t be told.</Confirm>}
    </div>
  );
}

function Entry({ l, me, other, first, canReply, onReply, toast, sorry }) {
  const mine = l.fromId === me.id;
  const opened = openedAtFor(l, me.id);
  const seen = mine || !!l.openedAt;
  const state = !l.deliveredAt ? 'Arrives ' + dayWords(l.arriveAt) : mine ? (opened ? `Opened ${said(opened)}` : 'Delivered, not opened yet') : seen ? '' : 'Still sealed';
  const takeBack = () => recallLetter(l.id).then((row) => { putInDrafts({ letter: row.letter, to: row.toId, replyTo: row.replyTo }); toast('Called back. It’s in your drafts.', { label: 'Drafts', go: () => navigate('/drafts') }); }, sorry);
  return (
    <article className="entry">
      <Link to={paths.read(l)} className={'entry-art' + (seen ? '' : ' sealed')} aria-label={(mine ? 'Your letter to ' + other.name : 'Letter from ' + other.name) + (state ? '. ' + state : '')}>
        {seen ? <LetterView letter={l.letter} label={excerpt(l.letter)} /> : <EnvelopeView letter={l.letter} at={l.sentAt} to={me} />}
      </Link>
      <div className="entry-text">
        <b>{mine ? 'You wrote' : first + ' wrote'}</b>
        <time dateTime={new Date(at(l)).toISOString()} title={fullDate(at(l))}>{new Date(at(l)).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</time>
        {seen && <p>{excerpt(l.letter, 130)}</p>}
        {state && <small>{state}</small>}
        <div className="row">
          {!seen && <Link to={paths.read(l)} className="btn-ink">Break the seal</Link>}
          {!mine && seen && canReply && <button type="button" className="btn-line" onClick={onReply}><Mark name="write" size={16} />Reply</button>}
          {seen && <Link to={paths.read(l)} className="btn-quiet">Read it</Link>}
          {mine && !l.deliveredAt && <button type="button" className="btn-quiet" onClick={takeBack}>Call it back</button>}
        </div>
      </div>
    </article>
  );
}
