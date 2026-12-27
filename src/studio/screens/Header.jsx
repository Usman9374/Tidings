import { Fragment } from 'react';

/** One arrow of the sheet pager; greyed and unclickable at either end of the stack. */
function Step({ onClick, label, d, dir }) {
  return (
    <button
      type="button" onClick={onClick || undefined} disabled={!onClick} aria-label={label} title={label}
      className={onClick ? (dir < 0 ? 'td-prev' : 'td-next') : undefined}
      style={{
        display: 'grid', placeItems: 'center', width: 18, height: 18, padding: 0, border: 0, borderRadius: '50%',
        background: 'none', color: 'inherit', cursor: onClick ? 'pointer' : 'default', opacity: onClick ? 1 : 0.3,
        transition: 'transform 200ms cubic-bezier(.2,.7,.2,1), opacity 200ms ease',
      }}
    >
      <svg width="13" height="13" viewBox="0 0 16 16" aria-hidden="true">
        <path d={d} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
}

// The wordmark is set letter by letter so it can be pressed in on arrival and
// ripple under the pointer; the 'i' takes back the kerning the split loses.
const LETTERS = ['T', 'i', 'd', 'i', 'n', 'g', 's'];
const letter = { display: 'inline-block', transformOrigin: '50% 85%' };

/** The masthead: the wordmark, the way back, the steps of the flow and the running status. */
export default function Header({ v }) {
  return (
    // td-head / td-head-end: on a narrow window the two sides wrap instead of
    // overlapping (app.css) — the sheet pager and status drop to a second line.
    <header className="td-head" style={{
      gridRow: 1, display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) auto minmax(0, 1fr)', alignItems: 'center',
      columnGap: '20px', padding: '14px 26px 6px', zIndex: 20,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '22px', minWidth: 0 }}>
        <button
          type="button" onClick={v.home} onPointerEnter={v.wordmarkWave} title="Tidings — home" aria-label="Tidings"
          className="td-wordmark"
          style={{
            display: 'flex', background: 'none', border: 0, padding: 0, cursor: 'pointer', color: 'var(--color-text)',
            fontFamily: 'var(--font-display)', fontWeight: 400, fontSize: '28px', lineHeight: 1.1, letterSpacing: '-0.01em',
            transition: 'color 200ms ease',
          }}
        >
          {LETTERS.map((ch, i) => (
            <span key={i} data-m-letter="" aria-hidden="true" style={i === 1 ? { ...letter, marginLeft: '-0.02em' } : letter}>{ch}</span>
          ))}
        </button>

        {v.backTitle && (
          <button
            type="button" onClick={v.back} title={'Back to ' + v.backTitle} className="td-back" data-m-back=""
            style={{
              display: 'inline-flex', alignItems: 'center', gap: '6px', background: 'none', border: 0, padding: '6px 0',
              cursor: 'pointer', fontFamily: 'var(--font-ui)', fontWeight: 600, fontSize: '14px', color: 'var(--color-text)',
              transition: 'gap 240ms cubic-bezier(.2,.7,.2,1), margin 240ms cubic-bezier(.2,.7,.2,1)',
            }}
          >
            <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
              <path d="M10 3.5 5.5 8l4.5 4.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Back
          </button>
        )}
      </div>

      <nav
        ref={v.stepsRef} aria-label="Steps" className="td-steps"
        style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: '10px', fontFamily: 'var(--font-ui)', fontSize: '13px', whiteSpace: 'nowrap' }}
      >
        {(v.steps || []).map((st, i) => (
          <Fragment key={st.label}>
            {i > 0 && <span aria-hidden="true" style={{ color: 'color-mix(in srgb, var(--color-text) 30%, transparent)' }}>›</span>}
            {st.go ? (
              <button
                type="button" onClick={st.go} className="td-step"
                style={{
                  background: 'none', border: 0, padding: '4px 0', cursor: 'pointer', font: 'inherit', fontWeight: 600,
                  color: 'color-mix(in srgb, var(--color-text) 62%, transparent)', transition: 'color 160ms ease',
                }}
              >{st.label}</button>
            ) : (
              <span
                aria-current={st.current ? 'step' : undefined}
                style={{
                  display: 'inline-block', transition: 'color 300ms ease',
                  fontWeight: st.current ? 700 : 600,
                  color: st.current ? 'var(--color-text)' : 'color-mix(in srgb, var(--color-text) 34%, transparent)',
                }}
              >{st.label}</span>
            )}
          </Fragment>
        ))}
        {/* An underline that slides to whichever step is current (App.placeStepBar). */}
        <span
          data-m-stepbar="" aria-hidden="true"
          style={{ position: 'absolute', bottom: -1, height: 1.5, borderRadius: 1, background: 'var(--color-text)', opacity: 0, pointerEvents: 'none' }}
        />
      </nav>

      <div className="td-head-end" style={{
        gridColumn: 3, justifySelf: 'end', display: 'flex', alignItems: 'center', gap: '12px',
        whiteSpace: 'nowrap', fontFamily: 'var(--font-ui)', fontWeight: 600, fontSize: '13px',
        color: 'color-mix(in srgb, var(--color-text) 55%, transparent)',
      }}>
        {v.sheetNav && (
          <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Step onClick={v.sheetNav.prev} label="Previous sheet" d="M10 3.5 5.5 8l4.5 4.5" dir={-1} />
            <span data-m-sheetlabel="" style={{ display: 'inline-block', fontVariantNumeric: 'tabular-nums' }}>{v.sheetNav.label}</span>
            <Step onClick={v.sheetNav.next} label="Next sheet" d="M6 3.5 10.5 8 6 12.5" dir={1} />
          </span>
        )}
        {v.forName && <span className="td-for">For {v.forName}</span>}
        {v.topRight && <span data-m-status="" style={{ display: 'inline-block' }}>{v.topRight}</span>}
      </div>
    </header>
  );
}
