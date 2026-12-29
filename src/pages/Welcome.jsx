import { useEffect, useState } from 'react';
import { Link, navigate } from '../app/router';
import { useUi } from '../app/ui';
import { useMe } from '../store/live';
import { updateProfile, LIMITS } from '../store/accounts';
import { suggestPenPals } from '../store/penpals';
import { useWriteTo } from '../social/post';
import { PICTURES } from '../store/demo/people';
import { AddressedEnvelope, DemoAccounts, Field, LogInForm, PicturePicker, SignUpForm } from '../social/join';
import { Avatar, firstName } from '../social/bits';

/** Getting an address: sign up, dress it, and find somebody to write to. */
export function SignUp() {
  const me = useMe();
  const { sorry } = useUi();
  const writeTo = useWriteTo();
  const [step, setStep] = useState(me ? 1 : 0);
  const [f, setF] = useState({ name: me ? me.name : '', username: me ? me.username : '' });
  const [picture, setPicture] = useState(me ? me.avatar : PICTURES[Math.floor(Math.random() * 12)]);
  const [bio, setBio] = useState('');
  const [people, setPeople] = useState([]);
  useEffect(() => { if (step === 2 && me) setPeople(suggestPenPals(me.id, 4)); }, [step]);

  return (
    <div className="gate">
      <div className="gate-art">
        <Link to="/" className="wordmark">Tidings</Link>
        <AddressedEnvelope name={f.name} username={f.username} picture={picture} />
        <p>{['This is where your letters will come.', 'That’s your stamp, up in the corner.', 'Now somebody to write to.'][step]}</p>
      </div>
      <div className="gate-form">
        <p className="fine gate-step">Step {step + 1} of 3</p>
        {step === 0 && (
          <>
            <h1>Get your address</h1>
            <SignUpForm picture={picture} onChange={setF} onDone={() => setStep(1)} />
            <p className="swap">Been here before? <Link to="/login">Log in</Link></p>
          </>
        )}
        {step === 1 && (
          <>
            <h1>Choose your picture</h1>
            <PicturePicker value={picture} onChange={setPicture} />
            <Field label="About you" hint={`${LIMITS.bio - bio.length} left. You can leave it for now.`}><textarea className="field" rows={2} value={bio} maxLength={LIMITS.bio} onChange={(e) => setBio(e.target.value)} placeholder="What do you write about?" /></Field>
            <button type="button" className="btn-ink btn-block" onClick={() => updateProfile({ avatar: picture, bio }).then(() => setStep(2), sorry)}>Next</button>
          </>
        )}
        {step === 2 && (
          <>
            <h1>Find a pen pal</h1>
            <p className="gate-say">Write to one of them now, or look round the wall first. You’ll find more people under Pen pals.</p>
            <div className="gate-pals">
              {people.map(({ user, reason }) => (
                <button key={user.id} type="button" onClick={() => writeTo(user)}><Avatar user={user} size={54} /><span><b>{user.name}</b><small>{reason}</small></span><i>Write to {firstName(user)}</i></button>
              ))}
            </div>
            <button type="button" className="btn-ink btn-block" onClick={() => navigate('/', { replace: true })}>{me ? `Come in, ${firstName(me)}` : 'Come in'}</button>
          </>
        )}
      </div>
    </div>
  );
}

export function LogIn() {
  const done = () => navigate('/', { replace: true });
  return (
    <div className="gate">
      <div className="gate-art"><Link to="/" className="wordmark">Tidings</Link><AddressedEnvelope name="You, again" username="welcome.back" /><p>Your letters have been kept safe.</p></div>
      <div className="gate-form">
        <h1>Welcome back</h1>
        <LogInForm onDone={done} />
        <p className="swap">New here? <Link to="/signup">Get an address</Link></p>
        <h2>Or step into a demo account</h2>
        <DemoAccounts onDone={done} />
      </div>
    </div>
  );
}
