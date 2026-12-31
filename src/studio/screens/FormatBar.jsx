import Menu from '../../components/Menu';
import ColorWheel from '../../components/ColorWheel';
import { FOILS, EFFECTS, INKS, STYLES, SIZE, SPREAD, LEADING, BARE, richHtml } from '../../letter/rich';
import { FONT_GROUPS, LETTER_FONTS, fontById, previewScale } from '../../fonts';

/**
 * The row of writing tools above the toolbar: what the words look like. It acts
 * on what is selected — some words, the text box that is picked up, or the whole
 * page — and says which. Nothing in it takes the keyboard away from the writing,
 * so the selection stays where it is while a menu is open.
 */

const SIZES = [0.5, 0.65, 0.8, 0.9, 1, 1.15, 1.3, 1.5, 1.75, 2, 2.5, 3, 3.5, 4, 5];
const PT = 12;
const hold = (e) => { if (!e.target.closest('input')) e.preventDefault(); };
const round = (n) => Math.round(n * 100) / 100;
const next = (z, dir) => (dir > 0 ? SIZES.find((n) => n > z + 0.01) : SIZES.slice().reverse().find((n) => n < z - 0.01));

const Icon = ({ d }) => <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d={d} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>;
const ALIGN = [
  ['left', 'Left', 'M2 3.5h12M2 7h8M2 10.5h12M2 14h6'], ['center', 'Centre', 'M2 3.5h12M4 7h8M2 10.5h12M5 14h6'],
  ['right', 'Right', 'M2 3.5h12M6 7h8M2 10.5h12M8 14h6'], ['justify', 'Justified', 'M2 3.5h12M2 7h12M2 10.5h12M2 14h12'],
];

function Step({ label, value, less, more }) {
  return (
    <div className="fmt-step" role="group" aria-label={label}>
      <span>{label}</span>
      <button type="button" onClick={less} disabled={!less} aria-label={label + ': less'}>−</button>
      <b aria-live="polite">{value}</b>
      <button type="button" onClick={more} disabled={!more} aria-label={label + ': more'}>+</button>
    </div>
  );
}

// a look, shown in itself; the dark ones and the light ones both read on the menu's cream
const Shown = ({ words, look, size }) => <span className="fmt-shown" style={{ fontSize: size }} dangerouslySetInnerHTML={{ __html: richHtml(words, Object.keys(look).length ? [[0, words.length, look]] : [], { k: 1, fs: 1 }) }} />;

export default function FormatBar({ f }) {
  const { look, style } = f;
  const z = look.z || 1;
  const ls = look.ls || 0;
  const lh = look.lh || 1;
  const font = fontById(look.f || f.fontId);
  const size = (to) => (to ? () => style({ z: to === 1 ? null : to }) : undefined);
  const flag = (k, name, mark) => (
    <button key={k} type="button" className={'fmt-flag fmt-' + k} aria-pressed={!!look[k]} aria-label={name} title={name} onClick={() => style({ [k]: look[k] ? null : 1 })}>{mark}</button>
  );
  const menu = { className: 'fmt-btn', keep: true };
  return (
    <div className="fmt" role="toolbar" aria-label="Writing tools" onMouseDown={hold}>
      <button type="button" className="fmt-btn fmt-add" onClick={f.addBox} title="Put a text box anywhere on the page"><span aria-hidden="true">+</span> Text box</button>
      <span className="fmt-rule" aria-hidden="true" />
      <Menu
        {...menu} title="Font" width={290} maxHeight={460} onOpen={f.warmFonts}
        label={<span className="fmt-font" style={{ fontFamily: font.family }}>{font.label}</span>}
      >
        {(close) => FONT_GROUPS.map((g) => (
          <div key={g} role="group" aria-label={g}>
            <div className="fmt-head">{g}</div>
            {LETTER_FONTS.filter((o) => o.group === g).map((o) => (
              <button key={o.id} type="button" className="fmt-row td-row" aria-pressed={o.id === font.id} data-m-row="" onClick={() => { f.font(o); close(); }}>
                <span style={{ fontFamily: o.family, fontSize: Math.round(18 * previewScale(o.id)), lineHeight: 1.3, whiteSpace: 'nowrap' }}>{o.label}</span>
              </button>
            ))}
          </div>
        ))}
      </Menu>
      <span className="fmt-size" role="group" aria-label="Text size">
        <button type="button" onClick={size(next(z, -1))} disabled={z <= SIZE.min} aria-label="Smaller" title="Smaller">−</button>
        <b aria-live="polite">{Math.round(z * PT)}</b>
        <button type="button" onClick={size(next(z, 1))} disabled={z >= SIZE.max} aria-label="Bigger" title="Bigger">+</button>
      </span>
      <span className="fmt-flags">{flag('b', 'Bold', 'B')}{flag('i', 'Italic', 'I')}{flag('u', 'Underline', 'U')}</span>
      <Menu {...menu} title="Colour" width={236} maxHeight={460} label={<><span className={'fmt-dot' + (look.m ? ' foil-' + look.m : '')} style={look.m ? undefined : { background: look.c || INKS[0] }} />Colour</>}>
        {() => (
          <>
            <div className="fmt-head">Ink</div>
            <div className="fmt-inks">
              {INKS.map((c) => <button key={c} type="button" style={{ background: c }} aria-label={'Ink ' + c} aria-pressed={!look.m && (look.c || INKS[0]) === c} onClick={() => style({ c: c === INKS[0] ? null : c, m: null })} />)}
            </div>
            <div className="fmt-head">Metallic</div>
            <div className="fmt-foils">
              {FOILS.map((o) => <button key={o.id} type="button" className={'foil-' + o.id} title={o.label} aria-label={o.label} aria-pressed={look.m === o.id} onClick={() => style({ m: look.m === o.id ? null : o.id })} />)}
            </div>
            <div className="fmt-head">Any colour</div>
            <div style={{ padding: '6px 0 4px' }}><ColorWheel value={look.c || INKS[0]} onChange={(c) => style({ c, m: null })} size={132} /></div>
          </>
        )}
      </Menu>
      <Menu {...menu} title="Styles" width={250} maxHeight={520} label="Styles" onOpen={f.warmFonts}>
        {(close) => STYLES.map((o) => (
          <button key={o.id} type="button" className="fmt-row td-row" data-m-row="" onClick={() => { style({ ...BARE, ...o.look }); close(); }}>
            <Shown words={o.label} look={o.look} size={14} />
          </button>
        ))}
      </Menu>
      <Menu {...menu} title="Effects" width={220} maxHeight={420} label="Effects">
        {(close) => [{ id: null, label: 'None' }].concat(EFFECTS).map((o) => (
          <button key={o.id || 'none'} type="button" className="fmt-row td-row" aria-pressed={(look.e || null) === o.id} data-m-row="" onClick={() => { style({ e: o.id }); close(); }}>
            <Shown words={o.label} look={{ ...(look.m ? { m: look.m } : {}), z: 1.3, b: 1, ...(o.id ? { e: o.id } : {}) }} size={14} />
          </button>
        ))}
      </Menu>
      <Menu {...menu} title="Spacing" width={250} label="Spacing">
        {() => (
          <>
            <div className="fmt-head">Alignment</div>
            <div className="fmt-aligns">
              {ALIGN.map(([id, name, d]) => <button key={id} type="button" title={name} aria-label={name} aria-pressed={(look.al || 'left') === id} onClick={() => style({ al: id === 'left' ? null : id })}><Icon d={d} /></button>)}
            </div>
            <Step
              label="Between letters" value={Math.round(ls * 100)}
              less={ls > SPREAD.min ? () => style({ ls: round(ls - 0.02) || null }) : undefined}
              more={ls < SPREAD.max ? () => style({ ls: round(ls + 0.02) || null }) : undefined}
            />
            <Step
              label="Between lines" value={lh.toFixed(1)}
              less={lh > LEADING.min + 0.05 ? () => style({ lh: round(lh - 0.1) === 1 ? null : round(lh - 0.1) }) : undefined}
              more={lh < LEADING.max ? () => style({ lh: round(lh + 0.1) === 1 ? null : round(lh + 0.1) }) : undefined}
            />
          </>
        )}
      </Menu>
      <button type="button" className="fmt-btn" onClick={() => style({ ...BARE, al: null, lh: null })} title="Back to plain writing">Clear</button>
      <span className="fmt-scope">
        <span>{f.scope}</span>
        {f.selectAll && <button type="button" onClick={f.selectAll}>Select all</button>}
      </span>
    </div>
  );
}
