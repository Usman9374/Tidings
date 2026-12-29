import { useState } from 'react';
import { Link, navigate, paths } from '../app/router';
import { Confirm, useUi } from '../app/ui';
import { SwitchDialog } from '../app/Shell';
import { useLive, useMe } from '../store/live';
import { db } from '../store/db';
import { updateProfile, settingsOf, updateSettings, blockedBy, unblock, logOut, userOf, usernameProblem, LIMITS } from '../store/accounts';
import { permitsOf, withdraw } from '../store/permits';
import { ensureDemo } from '../store/demo/seed';
import { restartDemo } from '../store/demo/engine';
import { setSession } from '../store/session';
import { clearAllDesks } from '../studio/draft';
import { Field, PicturePicker } from '../social/join';
import { Panel } from '../ui';
import { Avatar, Empty, PersonRow } from '../social/bits';

const WHO = [
  ['everyone', 'Everyone', 'Letters from anybody come straight to you.'],
  ['requests', 'Everyone, but strangers ask first', 'A first letter from somebody new arrives as a request. You read it, then decide.'],
  ['penpals', 'Only my pen pals', 'Your pen pals, and anybody you’ve let in below. Nobody new can write to you.'],
];
const TELL = [['letter', 'Somebody sends you a letter'], ['opened', 'Somebody opens your letter'], ['penpal', 'Somebody becomes your pen pal'], ['like', 'Somebody likes your letter'], ['comment', 'Somebody comments'], ['template', 'Somebody uses your template']];

function ProfileForm({ me }) {
  const { sorry, toast } = useUi();
  const [f, setF] = useState({ name: me.name, username: me.username, bio: me.bio, location: me.location, avatar: me.avatar });
  const [error, setError] = useState(null);
  const [picking, setPicking] = useState(false);
  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); setError(null); };
  const say = (k) => (error && error.field === k ? error.message : null);
  const taken = f.username !== me.username && usernameProblem(f.username, me.id);
  const same = ['name', 'username', 'bio', 'location', 'avatar'].every((k) => (f[k] || '') === (me[k] || ''));
  const save = (e) => { e.preventDefault(); updateProfile(f).then((u) => { setF({ name: u.name, username: u.username, bio: u.bio, location: u.location, avatar: u.avatar }); toast('Saved.', { label: 'See your profile', go: () => navigate(paths.person(u)) }); }, (err) => (err.field ? setError(err) : sorry(err))); };
  return (
    <form className="set-profile" onSubmit={save} noValidate>
      <div className="set-face"><Avatar user={f} size={96} /><button type="button" className="btn-line" onClick={() => setPicking((v) => !v)} aria-expanded={picking}>{picking ? 'Done choosing' : 'Change picture'}</button></div>
      {picking && <PicturePicker value={f.avatar} onChange={(avatar) => setF((x) => ({ ...x, avatar }))} />}
      <div className="two-up">
        <Field label="Name" error={say('name')}><input className="field" value={f.name} maxLength={LIMITS.name} onChange={set('name')} /></Field>
        <Field label="Username" error={say('username') || taken}><span className="field-at"><i>@</i><input className="field" value={f.username} maxLength={LIMITS.username} autoCapitalize="none" spellCheck="false" onChange={(e) => { setF({ ...f, username: e.target.value.toLowerCase().replace(/\s/g, '') }); setError(null); }} /></span></Field>
      </div>
      <Field label="About you" hint={`${LIMITS.bio - (f.bio || '').length} left`}><textarea className="field" rows={3} value={f.bio} maxLength={LIMITS.bio} onChange={set('bio')} placeholder="What do you write about?" /></Field>
      <Field label="Where you write from"><input className="field" value={f.location || ''} maxLength={LIMITS.location} onChange={set('location')} placeholder="A town, a kitchen, a train" /></Field>
      <button className="btn-ink" disabled={same || !!taken}>Save profile</button>
    </form>
  );
}

export default function Settings() {
  const me = useMe();
  const { sorry, toast } = useUi();
  const [dialog, setDialog] = useState(null);
  const s = useLive(() => (me ? settingsOf(me.id) : null), [me && me.id]);
  const blocked = useLive(() => (me ? blockedBy(me.id) : []), [me && me.id]);
  const letIn = useLive(() => (me ? permitsOf(me.id).map((p) => userOf(p.personId)).filter(Boolean) : []), [me && me.id]);
  const reset = () => {
    setSession(null);
    clearAllDesks();
    db.wipe();
    try { localStorage.removeItem('tidings.demo'); } catch (err) { /* refused */ }
    ensureDemo();
    restartDemo();
    toast('Everything is as it was on the first day.');
    navigate('/');
  };
  const change = (x) => updateSettings(x).catch(sorry);
  return (
    <div className="page narrow settings">
      <header className="page-top"><h1>Settings</h1></header>
      {me ? (
        <>
          <Panel title="Your profile" tone="rasp"><ProfileForm key={me.id} me={me} /></Panel>
          <Panel title="Who can write to you" tone="sky">
            {WHO.map(([id, name, line]) => <label key={id} className="tick-row"><input type="radio" name="who" checked={s.whoCanWrite === id} onChange={() => change({ whoCanWrite: id })} /><span><b>{name}</b><small>{line}</small></span></label>)}
            <label className="tick-row"><input type="checkbox" checked={s.tellOpened} onChange={(e) => change({ tellOpened: e.target.checked })} /><span><b>Tell people when I open their letter</b><small>They see that the seal is broken, and when.</small></span></label>
          </Panel>
          {letIn.length > 0 && (
            <Panel title="People you’ve let in" tone="leaf">
              <p className="fine">They can write to you without asking first. Taking somebody off changes that from now on, and doesn’t touch the letters you have. They won’t be told.</p>
              {letIn.map((u) => <PersonRow key={u.id} user={u} action={<button type="button" className="btn-line" onClick={() => { withdraw(me.id, u.id); toast(u.name.split(' ')[0] + ' will have to ask first now.'); }}>Remove</button>} />)}
            </Panel>
          )}
          <Panel title="Tell me when" tone="butter">
            {TELL.map(([id, name]) => <label key={id} className="tick-row"><input type="checkbox" checked={s.notify[id]} onChange={(e) => change({ notify: { ...s.notify, [id]: e.target.checked } })} /><span>{name}</span></label>)}
          </Panel>
          <Panel title="Blocked people" tone="lilac">
            {blocked.map((u) => <PersonRow key={u.id} user={u} action={<button type="button" className="btn-line" onClick={() => unblock(u.id).then(() => toast('Unblocked.'), sorry)}>Unblock</button>} />)}
            {!blocked.length && <p className="fine">Nobody. Long may it last.</p>}
          </Panel>
          <Panel title="Account" tone="pink"><div className="row"><button type="button" className="btn-line" onClick={() => setDialog('switch')}>Switch account</button><button type="button" className="btn-line" onClick={() => logOut().then(() => navigate('/'))}>Log out</button></div></Panel>
        </>
      ) : <Empty as="h1" title="Settings are for members" action={<Link to="/login" className="btn-ink">Log in</Link>}>Log in to change your profile and who can write to you.</Empty>}
      <Panel title="The demo" tone="leaf">
        <p className="fine">Tidings has no server yet. Accounts, letters and pictures live in this browser only, so nobody on another computer can see them.</p>
        <button type="button" className="btn-line warn" onClick={() => setDialog('reset')}>Start the demo again</button>
      </Panel>
      {dialog === 'switch' && <SwitchDialog onClose={() => setDialog(null)} />}
      {dialog === 'reset' && <Confirm title="Start the demo again?" yes="Erase and start again" onClose={() => setDialog(null)} onYes={reset}>Every account you made in this browser goes, with its letters and drafts, and the demo people go back to the beginning. This can’t be undone.</Confirm>}
    </div>
  );
}

