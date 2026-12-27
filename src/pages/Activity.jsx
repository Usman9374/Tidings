import { useEffect, useState } from 'react';
import { Link, paths } from '../app/router';
import { useLive, useMe } from '../store/live';
import { db } from '../store/db';
import { activityFor, markActivityRead } from '../store/activity';
import { userOf } from '../store/accounts';
import { otherIn } from '../store/mail';
import { LetterView, EnvelopeView } from '../social/LetterView';
import { Avatar, Empty, FollowButton, When, firstName } from '../social/bits';

const VERB = {
  follow: 'followed you', like: 'liked your letter', comment: 'commented', letter: 'sent you a letter',
  opened: 'opened your letter', message: 'sent you a note', template: 'used your template',
};

function names(actors) {
  const [a, b] = actors;
  if (actors.length === 1) return <b>{a.name}</b>;
  if (actors.length === 2) return <><b>{firstName(a)}</b> and <b>{firstName(b)}</b></>;
  return <><b>{firstName(a)}</b>, <b>{firstName(b)}</b> and {actors.length - 2} {actors.length === 3 ? 'other' : 'others'}</>;
}

// Where each kind of thing leads, and the picture that goes with it. Null when it's gone.
function target(g, me) {
  if (g.targetType === 'post') { const p = db.get('posts', g.targetId); return p && { to: paths.post(p), art: <LetterView letter={p.letter} /> }; }
  if (g.targetType === 'template') { const t = db.get('templates', g.targetId); return t && { to: paths.template(t), art: <LetterView letter={t.letter} />, name: t.title }; }
  if (g.targetType === 'letter') { const l = db.get('letters', g.targetId); return l && { to: paths.read(l), art: l.openedAt ? <LetterView letter={l.letter} /> : <EnvelopeView letter={l.letter} at={l.sentAt} to={userOf(l.toId)} /> }; }
  if (g.targetType === 'conversation') { const c = db.get('conversations', g.targetId); const o = c && otherIn(c, me.id); return o && { to: paths.talk(o) }; }
  return { to: paths.person(g.actors[0]) };
}

export default function Activity() {
  const me = useMe();
  const id = me && me.id;
  const sections = useLive(() => (id ? activityFor(id) : []), [id]);
  // what was new when you came in stays marked while you look at it
  const [fresh, setFresh] = useState(() => new Set());
  useEffect(() => {
    if (!id) return undefined;
    const now = sections.flatMap((s) => s.groups).filter((g) => g.unread).flatMap((g) => g.ids);
    if (!now.length) return undefined;
    setFresh((f) => new Set([...f, ...now]));
    const t = setTimeout(() => markActivityRead(id, now), 1200);
    return () => clearTimeout(t);
  }, [id, sections]);

  if (!me) return <Empty title="News of your letters" action={<Link to="/signup" className="btn-ink">Make an account</Link>}>When people like, answer or open what you write, you’ll hear about it here.</Empty>;
  return (
    <div className="page narrow">
      <header className="page-top"><h1>Activity</h1></header>
      {sections.map((s) => (
        <section key={s.name} className="news">
          <h2>{s.name}</h2>
          {s.groups.map((g) => {
            const t = target(g, me);
            if (!t) return null;
            const isNew = g.unread || g.ids.some((i) => fresh.has(i));
            return (
              <div key={g.id} className={'news-row' + (isNew ? ' new' : '')}>
                <Link to={t.to} className="news-go">
                  <span className={'news-faces' + (g.actors.length > 1 ? ' two' : '')}>{g.actors.slice(0, 2).map((a) => <Avatar key={a.id} user={a} size={g.actors.length > 1 ? 34 : 46} />)}</span>
                  <span className="news-text"><span>{names(g.actors)} {VERB[g.type]}{t.name ? ' “' + t.name + '”' : ''}{g.type === 'comment' || g.type === 'message' ? ': ' + g.text : '.'}</span><small><When at={g.at} /></small></span>
                  {t.art && <span className="news-art">{t.art}</span>}
                </Link>
                {g.type === 'follow' && g.actors.length === 1 && <FollowButton user={g.actors[0]} small />}
              </div>
            );
          })}
        </section>
      ))}
      {!sections.length && <Empty title="Nothing yet" action={<Link to="/explore?tab=people" className="btn-ink">Find somebody to write to</Link>}>Post a letter or send one, and this is where you’ll hear what became of it.</Empty>}
    </div>
  );
}
