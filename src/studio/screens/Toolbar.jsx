import Menu from '../../components/Menu';
import ColorWheel from '../../components/ColorWheel';
import { MENU_BODIES } from './Menus';
import FormatBar from './FormatBar';

const wheelDot = {
  display: 'block', width: 22, height: 22, borderRadius: '50%',
  background: 'conic-gradient(red, yellow, lime, cyan, blue, magenta, red)',
  boxShadow: '0 1px 2px color-mix(in srgb, #201e1d 24%, transparent)',
};

/**
 * The bar below the field: on S4 the envelope's colours, seals and stamps;
 * then the row of dropdown menus and quiet toggles, with the running count and
 * the screen's primary action held right-most even when the row wraps.
 *
 * Everything here is a [data-m-tool]: on each new screen the bar's contents
 * rise in one after another (App.enterScreen).
 */
export default function Toolbar({ v }) {
  return (
    <div className={'td-bar' + (v.menus.length || v.toggles.length || v.primary ? '' : ' bare')} style={{ gridRow: 3, display: 'flex', flexDirection: 'column', gap: '10px', zIndex: 20 }}>
      {v.showEnvBar && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0, flexWrap: 'wrap' }}>
          {v.showColours && (
            <>
              {v.envColours.map((c) => (
                <span
                  key={c.title} data-m-tool="" onClick={c.pick} title={c.title} className="td-dot" style={c.style}
                  role="button" tabIndex={0} aria-label={c.label} aria-pressed={c.on} onKeyDown={c.onKeyDown}
                />
              ))}
              <Menu
                label={<span aria-hidden="true" style={wheelDot} />} title="Any colour" chevron={false} width={204}
                className="td-wheel"
                style={{ display: 'grid', placeItems: 'center', width: 26, height: 26, padding: 0, border: 0, background: 'none', cursor: 'pointer', transition: 'transform 320ms cubic-bezier(.34,1.45,.62,1)' }}
              >
                {() => (
                  <div style={{ padding: '8px 0 4px' }}>
                    <ColorWheel value={v.envColour} onChange={v.setEnvColour} />
                  </div>
                )}
              </Menu>
              <span style={{ width: '14px' }} />
            </>
          )}

          {/* the stamps and their country stay together when the row wraps */}
          <span style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          {v.stamps.map((s) => (
            <img
              key={s.key} data-m-tool="" src={s.img} alt={s.title} draggable="false" onClick={s.pick} title={s.title} className="td-stamp" style={s.style}
              role="button" tabIndex={0} aria-pressed={s.on} onKeyDown={s.onKeyDown}
            />
          ))}

          <select
            data-m-tool="" value={v.country} onChange={v.setCountry} className="td-ink" aria-label="Stamp country"
            style={{
              background: 'none', border: 0, padding: 0, cursor: 'pointer', minHeight: 44, font: '600 15px/1 var(--font-ui)',
              color: 'color-mix(in srgb, var(--color-text) 80%, transparent)', transition: 'color 160ms ease',
            }}
          >
            {v.countries.map((c) => <option key={c} value={c}>{c.charAt(0) + c.slice(1).toLowerCase()}</option>)}
          </select>
          </span>
        </div>
      )}

      {v.tools && <FormatBar f={v.tools} />}

      <div className="td-tools">
        <div className="td-tools-row">
        {v.menus.map((m) => {
          const Body = MENU_BODIES[m.id];
          return (
            <Menu
              key={m.id} label={m.label} title={m.label} width={m.width} maxHeight={m.maxHeight}
              align={m.align} onOpen={m.onOpen} style={m.style}
            >
              {(close) => <Body m={m} close={close} />}
            </Menu>
          );
        })}

        {v.stickerWord && <button type="button" onClick={v.stickerWord.go} aria-haspopup="dialog" data-m-tool="" className="td-word" style={{ ...v.stickerWord.style, order: 0 }}>Stickers</button>}

        {v.menus.length > 0 && v.toggles.length > 0 && (
          <span data-m-tool="" aria-hidden="true" style={{ width: '1px', height: '16px', background: 'color-mix(in srgb, var(--color-text) 18%, transparent)' }} />
        )}

        {/* keyed by what the word does, not what it says: "Copy the link" turning
            into "Link copied" must not swap the button out from under the keyboard */}
        {v.toggles.map((w) => (
          <button
            key={w.key || w.label} type="button" onClick={w.go} title={w.title} aria-pressed={w.pressed}
            data-m-tool="" data-m-word={w.key} className="td-word" style={w.style}
          >{w.label}</button>
        ))}

        </div>

        <span className="td-tools-end">
          {v.counter && <span data-m-tool="" data-m-counter="" style={v.counterStyle}>{v.counter}</span>}
          {v.primary && (
            <button type="button" data-m-tool="" data-m-primary="" onClick={v.primary.go} className="td-primary" style={v.primary.style}>{v.primary.label}</button>
          )}
        </span>
      </div>
    </div>
  );
}
