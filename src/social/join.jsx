import { useMemo, useRef, useState } from 'react';
import { Dialog, useUi } from '../app/ui';
import { claimDesk } from '../app/desk';
import { signUp, logIn, logInAs, usernameProblem, suggestUsername, passwordProblem, LIMITS } from '../store/accounts';
import { greet } from '../store/demo/engine';
import { PICTURES } from '../store/demo/people';
import { useLive } from '../store/live';
import { db } from '../store/db';
import { addPicture } from '../store/media';
import { blankLetter } from '../letter/format';
import { EnvelopeView } from './LetterView';
import { Avatar, Mark } from './bits';

/** A labelled field that says what is wrong with it, once there is something to say. */
export function Field({ label, error, good, hint, children }) {
  const say = error || good || hint;
  return (
    <label className={'lab' + (error ? ' bad' : '')}>
      <span className="lab-top">{label}</span>
      {children}
      <span className={'lab-say' + (good && !error ? ' good' : '')} aria-live="polite">{say || ' '}</span>
    </label>
  );
}

const face = blankLetter({ envId: 'plain', envColour: '#f7f5f2', seal: 'none', fontId: 'caveat', country: 'MALTA' });

/** The envelope that fills itself in as somebody signs up: this will be their address. */
export function AddressedEnvelope({ name, username, picture }) {
  const letter = useMemo(() => Object.assign({}, face, { envAddress: [name || 'Your name', '@' + (username || 'username'), ''] }), [name, username]);
  return (
    <div className="addressed">
      <EnvelopeView letter={letter} />
      {picture && <span className="addressed-face"><Avatar user={{ name: name || '?', avatar: picture }} size={64} /></span>}
    </div>
  );
}

export function SignUpForm({ onDone, onChange, picture }) {
  const { sorry } = useUi();
  const [f, setF] = useState({ name: '', username: '', password: '' });
  const [touched, setTouched] = useState({});
  const [ownName, setOwnName] = useState(false);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const refs = { name: useRef(null), username: useRef(null), password: useRef(null) };
  const taken = useLive(() => usernameProblem(f.username), [f.username]);

  const set = (k, v) => {
    const next = Object.assign({}, f, { [k]: v });
    if (k === 'name' && !ownName) next.username = suggestUsername(v);
    if (k === 'username') { next.username = v.toLowerCase().replace(/^@/, '').replace(/\s/g, ''); setOwnName(!!next.username); }
    setF(next);
    setError(null);
    if (onChange) onChange(next);
  };
  const bad = {
    name: touched.name && !f.name.trim() ? 'What should people call you?' : null,
    username: (touched.username || f.username) && taken,
    password: touched.password && passwordProblem(f.password),
  };
  const say = (k) => (error && error.field === k ? error.message : bad[k]) || null;

  const submit = async (e) => {
    e.preventDefault();
    setTouched({ name: true, username: true, password: true });
    const first = [['name', !f.name.trim()], ['username', !!taken], ['password', !!passwordProblem(f.password)]].find((x) => x[1]);
    if (first) { refs[first[0]].current.focus(); return; }
    setBusy(true);
    try {
      const user = await signUp(Object.assign({ avatar: picture || PICTURES[Math.floor(Math.random() * PICTURES.length)] }, f));
      claimDesk(user.id);
      greet(user.id);
      onDone(user);
    } catch (err) {
      setBusy(false);
      if (err.field && refs[err.field]) { setError(err); refs[err.field].current.focus(); } else sorry(err);
    }
  };

  return (
    <form className="join-form" onSubmit={submit} noValidate>
      <Field label="Your name" error={say('name')}><input ref={refs.name} className="field" value={f.name} maxLength={LIMITS.name} autoComplete="name" onChange={(e) => set('name', e.target.value)} onBlur={() => setTouched((t) => ({ ...t, name: !!f.name || t.name }))} data-autofocus="" /></Field>
      <Field label="Username" error={say('username')} good={f.username && !taken ? '@' + f.username + ' is free.' : null} hint="This is the address people write to.">
        <span className="field-at"><i>@</i><input ref={refs.username} className="field" value={f.username} maxLength={LIMITS.username} autoComplete="username" autoCapitalize="none" spellCheck="false" onChange={(e) => set('username', e.target.value)} /></span>
      </Field>
      <Field label="Password" error={say('password')} hint="This is a demo, kept only in this browser. Don’t use a password you use anywhere else."><input ref={refs.password} type="password" className="field" value={f.password} autoComplete="new-password" onChange={(e) => set('password', e.target.value)} onBlur={() => setTouched((t) => ({ ...t, password: !!f.password || t.password }))} /></Field>
      <button className="btn-ink btn-block" disabled={busy}>{busy ? 'One moment…' : 'Create my account'}</button>
    </form>
  );
}

export function LogInForm({ onDone }) {
  const { sorry } = useUi();
  const [f, setF] = useState({ username: '', password: '' });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    if (!f.username.trim()) { setError({ field: 'username', message: 'Type your username.' }); return; }
    setBusy(true);
    try { const user = await logIn(f); claimDesk(user.id); onDone(user); } catch (err) { setBusy(false); if (err.field) setError(err); else sorry(err); }
  };
  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); setError(null); };
  const say = (k) => (error && error.field === k ? error.message : null);
  return (
    <form className="join-form" onSubmit={submit} noValidate>
      <Field label="Username" error={say('username')}><input className="field" value={f.username} autoComplete="username" autoCapitalize="none" spellCheck="false" onChange={set('username')} data-autofocus="" /></Field>
      <Field label="Password" error={say('password')}><input type="password" className="field" value={f.password} autoComplete="current-password" onChange={set('password')} /></Field>
      <button className="btn-ink btn-block" disabled={busy}>{busy ? 'One moment…' : 'Log in'}</button>
    </form>
  );
}

/** Step straight into one of the demo accounts. */
export function DemoAccounts({ onDone, limit = 6 }) {
  const { sorry } = useUi();
  const [all, setAll] = useState(false);
  const list = useLive(() => db.where('users', (u) => u.demo && !u.official), []);
  return (
    <div className="demo-list">
      {list.slice(0, all ? 99 : limit).map((u) => (
        <button key={u.id} type="button" onClick={() => logInAs(u.id).then(() => { claimDesk(u.id); onDone(u); }, sorry)}>
          <Avatar user={u} size={40} /><span><b>{u.name.split(' ')[0]}</b><small>@{u.username}</small></span>
        </button>
      ))}
      {!all && list.length > limit && <button type="button" className="demo-more" onClick={() => setAll(true)}>Show all {list.length}</button>}
    </div>
  );
}

export function PicturePicker({ value, onChange }) {
  const input = useRef(null);
  const { toast } = useUi();
  const take = (file) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) { toast('That file isn’t a picture.'); return; }
    onChange(addPicture(file));
  };
  return (
    <div className="pictures" role="group" aria-label="Your picture">
      <button type="button" className="pic-own" onClick={() => input.current.click()} aria-label="Use a picture of your own"><Mark name="picture" size={22} /><small>Your own</small></button>
      <input ref={input} type="file" accept="image/*" hidden onChange={(e) => { take(e.target.files[0]); e.target.value = ''; }} />
      {value && !PICTURES.includes(value) && <button type="button" className="on" aria-pressed="true" aria-label="Your picture"><Avatar user={{ name: '?', avatar: value }} size={56} /></button>}
      {PICTURES.map((p) => <button key={p} type="button" className={p === value ? 'on' : ''} aria-pressed={p === value} aria-label={'Picture: ' + p.match(/(\w+)\.jpg/)[1]} onClick={() => onChange(p)}><Avatar user={{ name: '?', avatar: p }} size={56} /></button>)}
    </div>
  );
}

/** What a visitor sees on reaching for something only members can do. */
export default function JoinDialog({ why, onClose, onJoined }) {
  const [tab, setTab] = useState('new');
  return (
    <Dialog title={'Join to ' + why} onClose={onClose}>
      <div className="dlg-body">
        {tab === 'new' && <><SignUpForm onDone={onJoined} /><p className="swap">Been here before? <button type="button" onClick={() => setTab('old')}>Log in</button></p></>}
        {tab === 'old' && <><LogInForm onDone={onJoined} /><p className="swap">New here? <button type="button" onClick={() => setTab('new')}>Make an account</button></p></>}
        <h3>Or look around as somebody else</h3>
        <DemoAccounts onDone={onJoined} limit={4} />
      </div>
    </Dialog>
  );
}
