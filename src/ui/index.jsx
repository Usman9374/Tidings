// Tidings — the stationery shop's own furniture. Every page is built out of
// these, so a panel in Settings and a panel in Letters are the same object.

import { A } from './art';

/**
 * A window onto something: a sheet with a coloured title tab, a thick outline
 * and another sheet showing behind it. `tone` picks the tab's colour.
 */
export function Panel({ title, tone = 'rasp', action, children, className = '', as: Tag = 'section', lace = false, ...rest }) {
  return (
    <Tag className={'panel tone-' + tone + (lace ? ' panel-lace' : '') + ' ' + className} {...rest}>
      {title && <header className="panel-tab"><h2>{title}</h2>{action}</header>}
      <div className="panel-in">{children}</div>
    </Tag>
  );
}

/** A small typed label, stuck on. */
export const Label = ({ children, tone = 'ink', tilt = 0, className = '' }) => <span className={'label label-' + tone + ' ' + className} style={tilt ? { rotate: tilt + 'deg' } : undefined}>{children}</span>;

/** A round ball pin, or a long push pin. Purely to look at. */
export function Pin({ colour = 'red', kind = 'ball', style, className = '' }) {
  return <img className={'pin pin-' + kind + ' ' + className} src={A('shared/pin-' + kind + '-' + colour + '.webp')} alt="" draggable="false" style={style} />;
}

export const Bow = ({ className = '', style }) => <img className={'bow ' + className} src={A('shared/bow.svg')} alt="" draggable="false" style={style} />;
