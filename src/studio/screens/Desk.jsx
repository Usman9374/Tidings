import ImageSlot from '../../components/ImageSlot';
import Transformable from '../../components/Transformable';
import Postmark from '../../components/Postmark';
import Words from '../../letter/Words';

const hiddenInput = { position: 'absolute', width: 1, height: 1, opacity: 0, pointerEvents: 'none' };
const fxLayer = { position: 'absolute', inset: 0, pointerEvents: 'none' };

// Darkens the sheet as it turns away from the light, mid-turn (motion.turn).
const shadeStyle = {
  position: 'absolute', inset: 0, zIndex: 1002, pointerEvents: 'none', opacity: 0,
  background: 'linear-gradient(90deg, rgba(32,30,29,.30), rgba(32,30,29,.06) 62%, rgba(255,255,255,.10))',
};

/**
 * Screens 3–5 — the writing surface itself, everything pinned to it, and the
 * envelope it travels in. The column carries min-height:100% with its content
 * centred, which is what keeps the sheet in the middle of the field.
 *
 * The column is also the stage the motion plays on: its perspective gives the
 * sheet's turn and the envelope's flight their depth, and it clips what flies
 * past its edges (the field already clipped there) so a letter being posted
 * away never adds a scrollbar that would resize everything mid-flight.
 */
export default function Desk({ v }) {
  if (!v.isDesk) return null;

  return (
    <div style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      gap: '20px', width: '100%', minHeight: '100%', padding: '6px 26px 10px',
      perspective: '1700px', overflow: 'clip',
    }}>
      {v.showLetter && (
        <div ref={v.surfRef} data-m-sheet="" onMouseDown={v.surfaceMouseDown} onClick={v.surfaceClick} style={v.surfaceStyle} {...v.sheetButton}>
          <div style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
            <img src={v.paperSrc} alt="" draggable="false" style={v.paperImgStyle} />
          </div>

          {!!v.paper.margin && <div style={v.marginRuleStyle} />}
          {v.drawnRules && <div style={v.rulesStyle} />}

          {v.isPostcard && (
            <>
              <div style={v.cardDividerStyle} />
              <div style={v.cardAddressStyle}>
                {v.addressLines.map((a) => (
                  <input
                    key={a.key} data-address="" value={a.value} onChange={a.onChange} aria-label={a.label}
                    readOnly={!v.editable} tabIndex={v.editable ? 0 : -1} spellCheck={v.spell}
                    maxLength={60} autoComplete="off" style={v.addressStyle}
                  />
                ))}
              </div>
            </>
          )}

          {v.editable && <div ref={v.mirrorRef} aria-hidden="true" style={v.mirrorStyle} />}

          {v.editable && (
            <div
              ref={v.writeRef}
              contentEditable="plaintext-only"
              suppressContentEditableWarning
              role="textbox" aria-multiline="true" aria-label="Your letter" data-text="" data-m-ink=""
              spellCheck={v.spell}
              style={v.writeStyle}
            />
          )}

          {v.readOnly && <Words data-text="" data-m-ink="" text={v.shownText} marks={v.shownMarks} on={v.shownOn} style={v.readStyle} />}

          {/* where the pen comes down when the writer clicks blank paper (flourish.nib) */}
          {v.editable && <div data-f-nib="" aria-hidden="true" style={{ ...fxLayer, zIndex: 3, overflow: 'hidden' }} />}

          {v.stickers.map((k) => (
            <Transformable key={k.id} {...k.t} extra={k.recut && <button type="button" data-m-handle="recut" onPointerDown={(e) => e.stopPropagation()} onClick={k.recut} style={{ ...v.underButtonStyle, border: 0 }}>Remove background</button>}>
              <img src={k.src || undefined} alt={k.title} draggable="false" style={k.imgStyle} />
            </Transformable>
          ))}

          {v.boxes.map((b) => (
            <Transformable key={b.id} {...b.t}>
              {b.editing ? (
                <div
                  key="writing" ref={b.ref} data-editing="" className="tb-edit" style={b.style} contentEditable="plaintext-only" suppressContentEditableWarning
                  role="textbox" aria-multiline="true" aria-label="Text box" spellCheck={b.spell}
                />
              ) : <Words key="still" text={b.text} marks={b.marks} on={b.on} style={b.style} />}
            </Transformable>
          ))}

          {v.polaroids.map((p) => (
            <Transformable
              key={p.id} {...p.t}
              extra={p.canReplace && (
                <label onPointerDown={(e) => e.stopPropagation()} style={v.underButtonStyle}>
                  Replace photo
                  <input
                    type="file" accept="image/*" style={hiddenInput}
                    onChange={(e) => { p.onFile(e.target.files && e.target.files[0]); e.target.value = ''; }}
                  />
                </label>
              )}
            >
              <div style={p.frameStyle}>
                <div style={p.photoStyle}>
                  <ImageSlot
                    src={p.src} onFile={p.onFile} fit="cover" placeholder="Add a photo"
                    interactive={p.editable} pickOnClick={p.editable && !p.src}
                  />
                </div>
                <input
                  value={p.caption} onChange={p.setCaption} readOnly={!p.editable} tabIndex={p.editable ? 0 : -1}
                  maxLength={30} placeholder={p.editable ? 'Caption' : ''} aria-label="Photo caption"
                  style={p.captionStyle}
                />
              </div>
            </Transformable>
          ))}

          {v.signature && (
            <div data-obj="" data-m-sig="" style={v.sigStyle}>
              <ImageSlot
                src={v.signatureSrc} onFile={v.setSignature} fit="contain" placeholder="Add your signature"
                interactive={v.editable} pickOnClick={v.editable}
              />
            </div>
          )}

          <div aria-hidden="true" style={v.glareStyle} />
          <div data-m-shade="" aria-hidden="true" style={shadeStyle} />
        </div>
      )}

      {v.showEnvelope && (
        <div data-m-envwrap="" style={v.envWrapStyle}>
          <div data-m-env="" onClick={v.envelopeClick} style={v.envStyle} {...v.envButton}>
            {v.envImgSrc && (
              <img
                src={v.envImgSrc} alt="An envelope" draggable="false"
                style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'contain', zIndex: 1 }}
              />
            )}
            {v.envFlapStyle && <div data-m-flap="" style={v.envFlapStyle} />}
            {/* The address keeps clicks to itself only while it can be typed in.
                On the reader's screen that was swallowing the click that opens
                the envelope, so an addressed envelope could not be opened. */}
            {v.envAddrStyle && (
              <div style={v.envAddrStyle} onClick={v.isS4 ? (e) => e.stopPropagation() : undefined}>
                <div style={v.envAddrLabelStyle}>To</div>
                {v.envAddressLines.map((a) => (
                  <input
                    key={a.key} value={a.value} onChange={a.onChange} aria-label={a.label} placeholder={a.placeholder}
                    readOnly={!v.isS4} tabIndex={v.isS4 ? 0 : -1} spellCheck={v.spell}
                    maxLength={40} autoComplete="off" style={v.envAddressStyle}
                  />
                ))}
              </div>
            )}
            {v.envStamp && <img data-m-stamp="" src={v.envStamp.img} alt="Stamp" style={v.envStampStyle} />}
            {v.postmark && <Postmark {...v.postmark} />}
            {v.envSealStyle && <img data-m-seal="" src={v.envSealSrc} alt="Wax seal" style={v.envSealStyle} />}
            {/* where the seal's ripples, its cracked halves and its glint are drawn */}
            <div data-m-fx="" aria-hidden="true" style={{ ...fxLayer, zIndex: 6 }} />
          </div>
        </div>
      )}

      {v.centreHint && <div data-m-hint="" style={v.hintStyle}>{v.centreHint}</div>}
    </div>
  );
}
