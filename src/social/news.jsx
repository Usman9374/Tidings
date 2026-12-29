// Tidings — what has happened to your letters. The ones waiting to be read come
// first; everything else is underneath.

import { useEffect, useState } from 'react';
import { Link, paths } from '../app/router';
import { useLive } from '../store/live';
import { db } from '../store/db';
import { activityFor, markActivityRead } from '../store/activity';
import { mailOf } from '../store/mail';
import { userOf } from '../store/accounts';
import { Panel } from '../ui';
import { LetterView, EnvelopeView } from './LetterView';
import { Avatar, Empty, When, firstName } from './bits';

const VERB = { like: 'liked your letter', comment: 'commented', letter: 'sent you a letter', opened: 'opened your letter', template: 'used your template', penpal: 'wrote back. You’re pen pals now' };

function names(actors) {
  const [a, b] = actors;
  if (actors.length === 1) return <b>{a.name}</b>;
  if (actors.length === 2) return <><b>{firstName(a)}</b> and <b>{firstName(b)}</b></>;
  return <><b>{firstName(a)}</b>, <b>{firstName(b)}</b> and {actors.length - 2} {actors.length === 3 ? 'other' : 'others'}</>;
}

// Where each kind of thing leads, and the picture that goes with it. Null when it's gone.
function target(g) {
  if (g.targetType === 'post') { const p = db.get('posts', g.targetId); return p && { to: paths.post(p), art: <LetterView letter={p.letter} />, hold: 'post/' + p.id }; }
  if (g.targetType === 'template') { const t = db.get('templates', g.targetId); return t && { to: paths.template(t), art: <LetterView letter={t.letter} />, name: t.title, hold: 'template/' + t.id }; }
  if (g.targetType === 'letter') { const l = db.get('letters', g.targetId); return l && { to: paths.read(l), art: l.openedAt ? <LetterView letter={l.letter} /> : <EnvelopeView letter={l.letter} at={l.sentAt} to={userOf(l.toId)} /> }; }
  if (g.type === 'penpal') return { to: paths.talk(g.actors[0]) };
  return VERB[g.type] ? { to: paths.person(g.actors[0]) } : null;
}

export default function News({ me }) {
  const id = me.id;
  const waiting = useLive(() => mailOf(id).filter((m) => m.sealed || m.request), [id]);
  const sections = useLive(() => activityFor(id), [id]);
  // what was new when you came in stays marked while you look at it
  const [fresh, setFresh] = useState(() => new Set());
  useEffect(() => {
    // a letter stays news until it is opened
    const now = sections.flatMap((s) => s.groups).filter((g) => g.unread && g.type !== 'letter').flatMap((g) => g.ids);
    if (!now.length) return undefined;
    setFresh((f) => new Set([...f, ...now]));
    const t = setTimeout(() => markActivityRead(id, now), 1200);
    return () => clearTimeout(t);
  }, [id, sections]);

  if (!waiting.length && !sections.length) return <Empty title="Nothing yet" action={<Link to={paths.penpals()} className="btn-ink">Find somebody to write to</Link>}>Post a letter or send one, and this is where you’ll hear what became of it.</Empty>;
  return (
    <div className="news-page">
      {waiting.length > 0 && (
        <Panel title="Letters you haven’t read" tone="rasp" className="news-mail">
          {waiting.map((m) => {
            const l = [...m.letters].reverse().find((x) => x.toId === id && !x.openedAt) || m.last;
            return (
              <Link key={m.id} to={m.request ? paths.talk(m.other) : paths.read(l)} className="news-go">
                <span className="news-env"><EnvelopeView letter={l.letter} at={l.sentAt} to={me} /></span>
                <span className="news-text"><span><b>{m.other.name}</b> {m.request ? 'would like to write to you.' : m.sealed > 1 ? `sent you ${m.sealed} letters.` : 'sent you a letter.'}</span><small><When at={m.at} /></small></span>
                <span className="btn-line" aria-hidden="true">{m.request ? 'See the request' : 'Open'}</span>
              </Link>
            );
          })}
        </Panel>
      )}
      {sections.map((s) => {
        const rows = s.groups.map((g) => ({ g, t: g.type === 'letter' && waiting.some((m) => m.other.id === g.actors[0].id) ? null : target(g) })).filter((x) => x.t);
        return rows.length > 0 && (
          <Panel key={s.name} title={s.name} tone={{ Today: 'butter', 'This week': 'sky', Earlier: 'lilac' }[s.name]}>
            {rows.map(({ g, t }) => (
              <Link key={g.id} to={t.to} className={'news-go' + (g.unread || g.ids.some((i) => fresh.has(i)) ? ' new' : '')}>
                <span className={'news-faces' + (g.actors.length > 1 ? ' two' : '')}>{g.actors.slice(0, 2).map((a) => <Avatar key={a.id} user={a} size={g.actors.length > 1 ? 34 : 46} />)}</span>
                <span className="news-text"><span>{names(g.actors)} {VERB[g.type]}{t.name ? ' “' + t.name + '”' : ''}{g.type === 'comment' ? ': ' + g.text : '.'}</span><small><When at={g.at} /></small></span>
                {t.art && <span className="news-art" data-hold={t.hold}>{t.art}</span>}
              </Link>
            ))}
          </Panel>
        );
      })}
    </div>
  );
}
