/**
 * Screens 6 and 7 — the machine, and the page it typed. The sheet is fed up out
 * of the platen, so the machine image sits over the sheet's bottom edge and a
 * gradient does the contact shading where the paper disappears behind the roller.
 *
 * The keys are lit by motion.keyFlash in the empty [data-m-keys] box, on the
 * machine's own photograph; the sheet [data-m-twsheet] jolts on each strike and
 * travels with the carriage.
 */
export default function Typewriter({ v }) {
  if (!v.isTypewriter) return null;

  return (
    <div style={{
      // twAssemblyStyle carries margin:auto 0, which is what centres the
      // machine in the field — the justification stays flex-start as designed.
      // min-height rather than height: the column grows with a machine taller
      // than a short window, so it can still be scrolled to, and clips only what
      // flies past it (the page pulled out, the machine stepping away).
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-start',
      width: '100%', minHeight: '100%', padding: '4px 20px 0', perspective: '1800px', overflow: 'clip',
    }}>
      <div data-m-asm="" style={v.twAssemblyStyle}>
        <div data-m-twsheet="" style={v.sheetStyle}>
          <img src={v.twSheetSrc} alt="" draggable="false" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />

          {v.isS6 && (
            <textarea
              ref={v.twRef}
              value={v.twText}
              onChange={v.setTwText}
              onSelect={v.twSelect}
              spellCheck={v.spell}
              placeholder="Type. The machine follows."
              style={v.twWriteStyle}
            />
          )}

          {v.isS7 && <div data-m-ink="" style={v.twReadStyle}>{v.twText}</div>}

          {v.feedShadeStyle && <div style={v.feedShadeStyle} />}
          <div aria-hidden="true" style={v.glareStyle} />
        </div>

        {v.isS6 && (
          <div data-m-machine="" style={v.machineWrapStyle}>
            <img
              src={v.machineSrc} alt={v.machineLabel} draggable="false"
              style={{ width: '100%', height: '100%', display: 'block', objectFit: 'fill', filter: 'drop-shadow(0 14px 22px color-mix(in srgb, #201e1d 16%, transparent))' }}
            />
            <div data-m-keys="" aria-hidden="true" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }} />
          </div>
        )}
      </div>
    </div>
  );
}
