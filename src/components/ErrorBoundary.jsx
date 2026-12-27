import React from 'react';
import { clearAllDesks } from '../studio/draft';

// Set the moment something throws, before anything is taken down, so the editor
// knows not to keep the letter that crashed it.
export const failure = { now: false };

// The safety net: if anything on the desk throws while drawing, the page shows
// this instead of going blank. Reload keeps the letter saved on this device; the
// quieter way out clears it first, so a saved draft can never trap the app.

const INK = '#201e1d';

const primary = {
  backgroundColor: 'transparent', backgroundImage: `linear-gradient(${INK}, ${INK})`, backgroundRepeat: 'no-repeat',
  backgroundPosition: '50% 100%', backgroundSize: '100% 0%',
  border: `1.5px solid ${INK}`, borderRadius: 'var(--radius-md)', padding: '8px 20px', cursor: 'pointer', color: INK,
  fontFamily: 'var(--font-ui)', fontWeight: 700, fontSize: '13px', letterSpacing: '0.02em', lineHeight: 1.2,
  transition: 'background-size 340ms cubic-bezier(.2,.7,.2,1), color 220ms ease, transform 140ms ease',
};

const quiet = {
  border: 0, padding: '7px 0', cursor: 'pointer', whiteSpace: 'nowrap',
  backgroundColor: 'transparent', backgroundImage: 'linear-gradient(currentColor, currentColor)', backgroundRepeat: 'no-repeat',
  backgroundPosition: '0 calc(100% - 3px)', backgroundSize: '0% 1px',
  fontFamily: 'var(--font-ui)', fontWeight: 600, fontSize: '13px', lineHeight: 1.2,
  color: `color-mix(in srgb, ${INK} 58%, transparent)`,
  transition: 'color 160ms ease, background-size 320ms cubic-bezier(.2,.7,.2,1)',
};

export default class ErrorBoundary extends React.Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    failure.now = true;
    return { failed: true };
  }

  componentDidCatch(error, info) {
    console.error('Tidings stopped drawing:', error, info && info.componentStack);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div role="alert" style={{ minHeight: '100dvh', display: 'grid', placeItems: 'center', padding: '24px', background: '#f3f2f2', color: INK }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '14px', textAlign: 'center', maxWidth: 360 }}>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '28px', lineHeight: 1.1, letterSpacing: '-0.01em' }}>Tidings</div>
          <p style={{ margin: 0, fontFamily: 'var(--font-ui)', fontWeight: 600, fontSize: '14px', lineHeight: 1.5 }}>
            Something went wrong on the desk.
          </p>
          <button type="button" className="td-primary" style={primary} onClick={() => window.location.reload()}>Reload</button>
          <button
            type="button" className="td-word" style={quiet}
            onClick={() => { clearAllDesks(); window.location.assign('/'); }}
          >Clear the letter on your desk and start again</button>
        </div>
      </div>
    );
  }
}
