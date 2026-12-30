import React from 'react';
import { clearAllDesks } from '../studio/draft';

// Set the moment something throws, before anything is taken down, so the editor
// knows not to keep the letter that crashed it.
export const failure = { now: false };

// The safety net: if anything on the desk throws while drawing, the page shows
// this instead of going blank. Reload keeps the letter saved on this device; the
// quieter way out clears it first, so a saved draft can never trap the app.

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
      <div role="alert" className="gate-lone">
        <div className="empty">
          <h2>Something went wrong</h2>
          <p>The letter you were writing is still on this device.</p>
          <p className="row"><button type="button" className="btn-ink" onClick={() => window.location.reload()}>Reload</button></p>
          <button type="button" className="btn-quiet" onClick={() => { clearAllDesks(); window.location.assign('/'); }}>Clear that letter and start again</button>
        </div>
      </div>
    );
  }
}
