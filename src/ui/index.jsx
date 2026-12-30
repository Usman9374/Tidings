// Tidings — the stationery shop's own furniture. Every page is built out of
// these, so a panel in Settings and a panel in Letters are the same object.

/**
 * A panel standing on the page, its title on a strip of dyed cloth. `tone` picks
 * the dye.
 */
export function Panel({ title, tone = 'ox', action, children, className = '', as: Tag = 'section', ...rest }) {
  return (
    <Tag className={'panel tone-' + tone + ' ' + className} {...rest}>
      {title && <header className="panel-tab"><h2>{title}</h2>{action}</header>}
      <div className="panel-in">{children}</div>
    </Tag>
  );
}

/** A small typed label, stuck on. */
export const Label = ({ children, tone = 'ink', tilt = 0, className = '' }) => <span className={'label label-' + tone + ' ' + className} style={tilt ? { rotate: tilt + 'deg' } : undefined}>{children}</span>;
