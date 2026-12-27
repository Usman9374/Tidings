import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react';
import * as M from '../motion';
import { Link, navigate, paths } from '../app/router';
import { beginLetter } from '../app/desk';
import { Confirm, Dialog, useUi } from '../app/ui';
import { useLive, useMe } from '../store/live';
import { db } from '../store/db';
import { userByName, userOf, suggestPeople, block } from '../store/accounts';
import { inboxOf, lastLine, unopenedFor, conversationId, messagesIn, markRead, sendNote, acceptRequest, declineRequest, writingProblem, openedAtFor, recallLetter, deleteNote, NOTE_MAX } from '../store/mail';
import { postOf } from '../store/posts';
import { isWriting } from '../store/demo/engine';
import { plain } from '../store/search';
import { excerpt } from '../letter/format';
import { paperOf } from '../letter/styles';
import { putInDrafts } from '../store/drafts';
import { LetterView, EnvelopeView } from '../social/LetterView';
import { PeoplePicker } from '../social/share';
import { Avatar, Empty, Mark, MoreMenu, Tabs, When, ago, dayWords, firstName, plural } from '../social/bits';

/** The inbox: who has written, and the letters still sealed. */
export default function Letters({ username }) {
  const me = useMe();
  const [picking, setPicking] = useState(false);
  if (!me) {
    return (
      <Empty title="Your letters will come here" action={<div className="row"><Link to="/signup" className="btn-ink">Make an account</Link><Link to="/login" className="btn-quiet">Log in</Link></div>}>
        Sealed ones, from people who sat down and wrote to you. All you need is an address.
      </Empty>
    );
  }
  return (
    <div className={'mail' + (username ? ' talking' : '')}>
      <MailList me={me} username={username} onNew={() => setPicking(true)} />
      <div className="mail-main">{username ? <Conversation key={username} me={me} username={username} /> : <LetterDesk me={me} onNew={() => setPicking(true)} />}</div>
      {picking && <NewDialog onClose={() => setPicking(false)} />}
    </div>
  );
}

function NewDialog({ onClose }) {
  const { toast } = useUi();
  const [who, setWho] = useState(null);
  return (
    <Dialog title="Who are you writing to?" onClose={onClose}>
      <div className="dlg-body"><PeoplePicker autoFocus chosen={who && who.id} onPick={setWho} /></div>
      <footer className="dlg-foot">
        <button type="button" className="btn-line" disabled={!who} onClick={() => { onClose(); navigate(paths.talk(who)); }}>Send a note</button>
        <button type="button" className="btn-ink" disabled={!who} onClick={() => { onClose(); if (beginLetter({ to: who.id })) toast('Your other letter is in Drafts.'); }}><Mark name="write" size={17} />Write a letter</button>
      </footer>
    </Dialog>
  );
}

function MailList({ me, username, onNew }) {
  const [q, setQ] = useState('');
  const [tab, setTab] = useState('all');
  const all = useLive(() => inboxOf(me.id), [me.id]);
  const sealed = useLive(() => unopenedFor(me.id), [me.id]);
  const requests = all.filter((c) => c.request);
  const open = all.filter((c) => !c.request);
  const shownTab = tab === 'requests' && !requests.length ? 'all' : tab;
  const list = (shownTab === 'requests' ? requests : open)
    .filter((c) => shownTab !== 'letters' || c.letters)
    .filter((c) => shownTab !== 'unread' || c.unread || c.sealed)
    .filter((c) => { const w = plain(q).trim(); return !w || plain(c.other.name).includes(w) || c.other.username.includes(w.replace(/^@/, '')) || messagesIn(c.conv.id, me.id).some((m) => plain(m.text).includes(w)); });
  return (
    <section className="mail-list" aria-label="Conversations">
      <header><h1>Letters</h1><button type="button" className="icon-btn" onClick={onNew} aria-label="Write to somebody" title="Write to somebody"><Mark name="write" size={22} /></button></header>
      {sealed.length > 0 && (
        <div className="sealed-strip" aria-label="Unopened letters">
          {sealed.map((l) => { const from = userOf(l.fromId); return <Link key={l.id} to={paths.read(l)} aria-label={'Open the letter from ' + from.name}><EnvelopeView letter={l.letter} at={l.sentAt} to={me} /><span><Avatar user={from} size={24} />{firstName(from)}</span></Link>; })}
        </div>
      )}
      <div className="search-box"><Mark name="explore" size={18} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search your letters" aria-label="Search conversations" /></div>
      <Tabs label="Show" value={shownTab} onChange={setTab} tabs={[{ id: 'all', name: 'All' }, { id: 'letters', name: 'Letters' }, { id: 'unread', name: 'Unread' }].concat(requests.length ? [{ id: 'requests', name: 'Requests', n: requests.length }] : [])} />
      <div className="talks">
        {list.map((c) => (
          <Link key={c.conv.id} to={paths.talk(c.other)} className={'talk' + (c.unread || c.sealed ? ' unread' : '')} aria-current={username === c.other.username ? 'page' : undefined}>
            <Avatar user={c.other} size={52} />
            <span className="talk-text"><b>{c.other.name}</b><span>{lastLine(c, me.id)}</span></span>
            <span className="talk-end"><time>{ago(c.at)}</time>{c.sealed ? <span className="talk-sealed" title={plural(c.sealed, 'sealed letter')}><Mark name="letters" size={18} /></span> : c.unread ? <i aria-label={plural(c.unread, 'new note')} /> : null}</span>
          </Link>
        ))}
        {!list.length && <p className="fine talks-none">{q ? 'Nothing found for “' + q + '”.' : { all: 'No letters yet. Write to somebody and see what comes back.', letters: 'No letters in here yet, only notes.', unread: 'You’ve read everything.', requests: '' }[shownTab]}</p>}
      </div>
    </section>
  );
}

/** Beside the list, when nobody is chosen: what is waiting, what is on its way, what was kept. */
function LetterDesk({ me, onNew }) {
  const sealed = useLive(() => unopenedFor(me.id), [me.id]);
  const away = useLive(() => db.where('letters', (l) => l.fromId === me.id && !l.deliveredAt).sort((a, b) => a.arriveAt - b.arriveAt), [me.id]);
  const kept = useLive(() => db.where('letters', (l) => l.toId === me.id && l.kept).sort((a, b) => b.openedAt - a.openedAt), [me.id]);
  const people = useLive(() => suggestPeople(me.id, 3), [me.id]);
  return (
    <div className="desk-pane">
      {sealed.length > 0 ? (
        <section>
          <h2 className="desk-title">{sealed.length === 1 ? 'A letter is waiting for you' : sealed.length + ' letters are waiting for you'}</h2>
          <div className={'desk-envs n' + Math.min(sealed.length, 3)}>
            {sealed.slice(0, 6).map((l, i) => {
              const from = userOf(l.fromId);
              return (
                <Link key={l.id} to={paths.read(l)} style={{ '--tilt': [-2.2, 1.6, -1, 2.4, -1.8, 1.2][i] + 'deg' }} aria-label={'Open the letter from ' + from.name}>
                  <EnvelopeView letter={l.letter} at={l.sentAt} to={me} />
                  <span className="desk-from"><Avatar user={from} size={36} /><span><b>{from.name}</b><small><When at={l.deliveredAt} />{l.deliveredAt > Date.now() - 6e4 ? '' : ' ago'}</small></span></span>
                </Link>
              );
            })}
          </div>
        </section>
      ) : (
        <Empty title="Nothing sealed on your desk" action={<button type="button" className="btn-ink" onClick={onNew}><Mark name="write" size={17} />Write to somebody</button>}>The quickest way to get a letter is to send one.</Empty>
      )}
      {away.length > 0 && (
        <section className="desk-row"><h3>On their way</h3>{away.map((l) => <Link key={l.id} to={paths.talk(userOf(l.toId))}><Mark name="clock" size={18} />To {userOf(l.toId).name}, arriving {dayWords(l.arriveAt)}</Link>)}</section>
      )}
      {kept.length > 0 && (
        <section className="desk-row"><h3>Letters you’ve kept</h3><div className="kept">{kept.map((l) => <Link key={l.id} to={paths.read(l)} title={'From ' + userOf(l.fromId).name}><LetterView letter={l.letter} label={'From ' + userOf(l.fromId).name + '. ' + excerpt(l.letter)} /><small>{firstName(userOf(l.fromId))}</small></Link>)}</div></section>
      )}
      {!sealed.length && people.length > 0 && (
        <section className="desk-row"><h3>They’d write back</h3><div className="desk-people">{people.map(({ user }) => <button key={user.id} type="button" onClick={() => beginLetter({ to: user.id })}><Avatar user={user} size={56} /><b>{firstName(user)}</b></button>)}</div></section>
      )}
    </div>
  );
}

const sameDay = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();
const dayName = (at) => {
  const days = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(at).setHours(0, 0, 0, 0)) / 86400000);
  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  return new Date(at).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
};

function Conversation({ me, username }) {
  const { sorry, toast } = useUi();
  const other = useLive(() => userByName(username), [username]);
  const convId = other ? conversationId(me.id, other.id) : '';
  const conv = useLive(() => db.get('conversations', convId), [convId]);
  const list = useLive(() => messagesIn(convId, me.id), [convId, me.id]);
  const problem = useLive(() => (other ? writingProblem(me.id, other.id) : 'x'), [other && other.id, me.id]);
  const writing = !!other && isWriting(other.id, me.id); // read afresh each second: it depends on the time
  const [text, setText] = useState('');
  const [blocking, setBlocking] = useState(false);
  const scroller = useRef(null);
  const box = useRef(null);
  const count = useRef(0);
  const [, tick] = useState(0);

  // the "is writing" line comes and goes with the clock
  useEffect(() => { const t = setInterval(() => tick((n) => n + 1), 1000); return () => clearInterval(t); }, []);
  useEffect(() => { if (convId && !document.hidden) markRead(convId, me.id); }, [convId, list.length, me.id]);
  useLayoutEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const arrived = count.current && list.length > count.current;
    if (arrived) {
      const near = el.scrollHeight - el.scrollTop - el.clientHeight < 400;
      const last = list[list.length - 1];
      if (near || last.fromId === me.id) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
      const row = el.querySelector('[data-last]');
      if (row) M.rise(row, 0, { y: 14, duration: 420 });
    } else el.scrollTop = el.scrollHeight;
    count.current = list.length;
  }, [list.length, writing]);

  if (!other) return <Empty title="Nobody at this address" action={<Link to="/letters" className="btn-ink">Back to your letters</Link>}>There’s no @{username} on Tidings.</Empty>;
  const first = firstName(other);
  const request = conv && !conv.accepted.includes(me.id);
  const send = (e) => {
    if (e) e.preventDefault();
    const t = text.trim();
    if (!t) return;
    setText('');
    if (box.current) box.current.style.height = '';
    sendNote(other.id, t).catch((err) => { setText(t); sorry(err); });
  };
  const write = () => { if (beginLetter({ to: other.id })) toast('Your other letter is in Drafts.'); };

  return (
    <section className="conv" aria-label={'You and ' + other.name}>
      <header className="conv-top">
        <Link to="/letters" className="icon-btn conv-back" aria-label="Back to your letters"><Mark name="back" /></Link>
        <Link to={paths.person(other)} className="conv-who"><Avatar user={other} size={40} /><span><b>{other.name}</b><small>@{other.username}</small></span></Link>
        <MoreMenu items={[{ label: 'Visit profile', go: () => navigate(paths.person(other)) }, { label: 'Block', warn: true, go: () => setBlocking(true) }]} />
      </header>

      <div className="conv-list" ref={scroller} role="log" aria-label="Letters and notes" tabIndex={0}>
        <div className="conv-start"><Avatar user={other} size={84} /><b>{other.name}</b><p>{other.bio}</p>{!list.length && !problem && <p className="fine">Nothing between you yet. Start with a note, or do it properly.</p>}</div>
        {list.map((m, i) => {
          const prev = list[i - 1];
          const day = !prev || !sameDay(prev.at, m.at);
          return (
            <Fragment key={m.id}>
              {day && <div className="conv-day"><span>{dayName(m.at)}</span></div>}
              <Entry m={m} me={me} other={other} tail={!list[i + 1] || list[i + 1].fromId !== m.fromId || list[i + 1].kind === 'letter' || !sameDay(list[i + 1].at, m.at)} last={i === list.length - 1} />
            </Fragment>
          );
        })}
        {writing && <div className="typing" aria-live="polite"><Avatar user={other} size={28} /><span>{first} is writing<i>.</i><i>.</i><i>.</i></span></div>}
      </div>

      {request ? (
        <div className="conv-ask">
          <p><b>{other.name}</b> would like to write to you. They won’t know you’ve seen this unless you let them in.</p>
          <div className="row"><button type="button" className="btn-quiet warn" onClick={() => declineRequest(convId).then(() => { toast('Turned away.'); navigate('/letters'); }, sorry)}>No, thank you</button><button type="button" className="btn-ink" onClick={() => acceptRequest(convId).catch(sorry)}>Let them in</button></div>
        </div>
      ) : problem ? <p className="conv-ask fine">{problem}</p> : (
        <form className="conv-say" onSubmit={send}>
          <button type="button" className="btn-line conv-write" onClick={write}><Mark name="write" size={18} /><span>Write a letter</span></button>
          <textarea
            ref={box} rows={1} value={text} maxLength={NOTE_MAX} placeholder={'A quick note to ' + first} aria-label={'A quick note to ' + first} enterKeyHint="send"
            onChange={(e) => { setText(e.target.value); e.target.style.height = 'auto'; e.target.style.height = Math.min(140, e.target.scrollHeight) + 'px'; }}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(); } }}
          />
          <button className="conv-send" disabled={!text.trim()} aria-label="Send the note" title="Send"><Mark name="share" /></button>
        </form>
      )}
      {blocking && <Confirm title={'Block ' + other.name + '?'} yes="Block" onClose={() => setBlocking(false)} onYes={() => block(other.id).then(() => navigate('/letters'), sorry)}>You won’t see each other’s letters or be able to write to each other. They won’t be told.</Confirm>}
    </section>
  );
}

const POST_LINK = /https?:\/\/[^\s/]+\/p\/([\w-]+)/;

function Entry({ m, me, other, tail, last }) {
  const mine = m.fromId === me.id;
  const { sorry } = useUi();
  if (m.kind === 'letter') return <LetterEntry m={m} me={me} other={other} last={last} />;
  const link = m.text.match(POST_LINK);
  const post = link && postOf(link[1], me.id);
  const said = post ? m.text.replace(POST_LINK, '').trim() : m.text;
  return (
    <div className={'note' + (mine ? ' mine' : '') + (tail ? ' tail' : '')} data-last={last ? '' : undefined}>
      {!mine && (tail ? <Avatar user={other} size={28} /> : <span className="note-gap" />)}
      <div className="note-slip" title={new Date(m.at).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}>
        {said && <p>{said}</p>}
        {post && <Link to={paths.post(post)} className="note-post"><LetterView letter={post.letter} label={excerpt(post.letter)} /><small>By {userOf(post.authorId).name}</small></Link>}
      </div>
      {mine && <button type="button" className="note-del" aria-label="Take this note back" title="Take back" onClick={() => deleteNote(m.id).catch(sorry)}><Mark name="cross" size={13} /></button>}
    </div>
  );
}

/** A letter in the conversation is an envelope on the table, not an attachment. */
function LetterEntry({ m, me, other, last }) {
  const { sorry, toast } = useUi();
  const l = useLive(() => db.get('letters', m.letterId), [m.letterId]);
  if (!l) return null;
  const mine = l.fromId === me.id;
  const opened = openedAtFor(l, me.id);
  const first = firstName(other);
  let line;
  if (!l.deliveredAt) line = 'On its way. Arrives ' + dayWords(l.arriveAt) + '.';
  else if (mine) line = opened ? `${first} opened it ${ago(opened) === 'now' ? 'just now' : ago(opened) + (/^\d+[mhd]$/.test(ago(opened)) ? ' ago' : '')}.` : 'With ' + first + '. Not opened yet.';
  else line = opened ? 'From ' + first + '.' : first + ' sent you a letter.';
  const takeBack = () => recallLetter(l.id).then((row) => { putInDrafts({ letter: row.letter, to: row.toId, replyTo: row.replyTo }); toast('Called back. It’s in your drafts.', { label: 'Drafts', go: () => navigate('/drafts') }); }, sorry);
  return (
    <div className={'env-row' + (mine ? ' mine' : '')} data-last={last ? '' : undefined}>
      <Link to={paths.read(l)} className={'env-card' + (l.openedAt && !mine ? ' opened' : '') + (!l.openedAt && !mine ? ' sealed' : '')} style={{ '--shape': paperOf(l.letter.medium, l.letter.paperId).aspect }} aria-label={(mine ? 'Your letter to ' + other.name : 'Letter from ' + other.name) + '. ' + line}>
        {l.openedAt && !mine ? <LetterView letter={l.letter} label={excerpt(l.letter)} /> : <EnvelopeView letter={l.letter} at={l.sentAt} to={userOf(l.toId)} />}
      </Link>
      <div className="env-line">
        <span>{line}</span>
        {!mine && <Link to={paths.read(l)}>{l.openedAt ? 'Read it again' : 'Break the seal'}</Link>}
        {mine && !l.deliveredAt && <button type="button" onClick={takeBack}>Call it back</button>}
      </div>
    </div>
  );
}
