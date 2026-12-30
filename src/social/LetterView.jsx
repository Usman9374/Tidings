import { memo, useEffect, useState } from 'react';
import Postmark, { postDate } from '../components/Postmark';
import { R } from '../assets';
import { OBJECTS, POLAROID_SHAPES } from '../data';
import { fontById, isFitted, prepareFont } from '../fonts';
import { pic, useMedia } from '../store/media';
import * as L from '../letter/styles';
import { nothingOnBack, onSide } from '../letter/format';

// A letter's own hand, fetched and fitted before its words are shown, so they
// arrive once and on the line rather than jumping into place.
function useHand(fontId) {
  const [ready, setReady] = useState(() => isFitted(fontId));
  useEffect(() => {
    if (isFitted(fontId)) { setReady(true); return undefined; }
    let live = true;
    prepareFont(fontById(fontId)).catch(() => null).then(() => { if (live) setReady(true); });
    return () => { live = false; };
  }, [fontId]);
  return ready;
}

/**
 * A still picture of a letter: the paper, the writing, the cut-outs and the
 * photographs, drawn from the same numbers the editor uses (letter/styles.js).
 * It fills whatever width it is given and everything on it scales with that.
 */
export const LetterView = memo(function LetterView({ letter, side = 'front', sheet = 0, eager = false, className = '', label, sheetRef, at }) {
  useMedia();
  const ready = useHand(letter.fontId);
  const p = L.paperOf(letter.medium, letter.paperId);
  const w = L.writing(p, letter.fontId, L.INK, 0);
  const sh = letter.sheets[sheet] || letter.sheets[0];
  const load = eager ? 'eager' : 'lazy';
  const over = side === 'back';
  // a card with nothing written on its back still has the side that went through the post
  const posted = over && !!p.card && !sh.back.trim();
  const lines = sh.addresses[side].some((t) => t.trim()) || !posted ? sh.addresses[side] : (sh.addresses.front.some((t) => t.trim()) ? sh.addresses.front : letter.envAddress);
  const stamp = posted && L.stampOf(letter);

  return (
    <div
      ref={sheetRef} className={'lv ' + (p.cut ? 'lv-cut ' : '') + className} role="img"
      aria-label={label || 'A letter'}
      style={{ position: 'relative', width: '100%', aspectRatio: '1 / ' + p.aspect, containerType: 'inline-size', color: L.INK, '--color-text': L.INK }}
    >
      <div style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
        <img src={R(p.img)} alt="" draggable="false" loading={load} decoding="async" style={L.paperImg(p)} />
      </div>
      {!!p.margin && <div style={L.marginRule(p)} />}
      {p.rule === 'drawn' && <div style={L.rules(p, w.rulesBg)} />}
      {p.card && (
        <>
          <div style={L.cardDivider()} />
          <div style={L.cardAddress(p)}>
            {lines.map((line, i) => <div key={i} style={{ ...L.cardAddressLine(w), whiteSpace: 'nowrap', overflow: 'hidden' }}>{line}</div>)}
          </div>
        </>
      )}
      {posted && <><img src={R(stamp.src)} alt="" draggable="false" loading={load} style={{ position: 'absolute', zIndex: 4, right: ((p.edge || 7) - 1) + 'cqw', top: '5cqw', width: '11cqw', height: 'auto', rotate: '2deg', filter: 'drop-shadow(0 .3cqw .4cqw rgba(32,30,29,.3))' }} /><Postmark country={letter.country} date={postDate(new Date(at || 0))} seed={letter.postmark.seed} style={{ position: 'absolute', zIndex: 5, left: (90.5 - (p.edge || 7)) + 'cqw', top: '13cqw', width: '34cqw', aspectRatio: '260 / 120', overflow: 'visible', transform: 'translate(-73.1%, -50%) rotate(' + letter.postmark.rot + 'deg)', transformOrigin: '73.1% 50%', color: '#272b3b', opacity: 0.8, mixBlendMode: 'multiply' }} /></>}
      <div data-text="" style={{ ...w.text, opacity: ready ? 1 : 0, transition: 'opacity 260ms ease' }}>{sh[side]}</div>

      {onSide(letter.stickers, side).map((k) => (
        <div key={k.id} style={L.placed(k, OBJECTS[k.kind].w, 0.6)}>
          <img src={R(OBJECTS[k.kind].src)} alt="" draggable="false" loading={load} decoding="async" style={L.stickerImg(k.mode || letter.stickerMode)} />
        </div>
      ))}

      {onSide(letter.polaroids, side).map((o) => {
        const shape = POLAROID_SHAPES[o.shape];
        const look = L.polaroid(shape, o.scale || 1);
        const src = pic(o.src);
        return (
          <div key={o.id} style={L.placed(o, shape.w, 1)}>
            <div style={look.frame}>
              <div style={look.photo}>
                {src && <img src={src} alt="" draggable="false" loading={load} decoding="async" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />}
              </div>
              <div style={{ ...look.caption, minHeight: 'calc(1.1em + ' + 1.8 * (o.scale || 1) + 'cqw)', whiteSpace: 'nowrap', overflow: 'hidden' }}>{o.caption}</div>
            </div>
          </div>
        );
      })}

      {letter.signature.on && letter.signature.src && !(over && nothingOnBack(letter, sheet)) && !posted && (
        <div style={L.signature(p, true)}>
          <img src={pic(letter.signature.src)} alt="" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
        </div>
      )}
    </div>
  );
});

/**
 * The envelope a letter travels in, sealed: its paper, address, stamp, wax and
 * — once it has been posted — the postmark. `to` addresses it when the writer
 * left the lines blank. A letter sent without an envelope is simply itself.
 */
export const EnvelopeView = memo(function EnvelopeView({ letter, at, to, broken = false, className = '' }) {
  useMedia();
  useHand(letter.fontId);
  const env = L.envelopeOf(letter.envId);
  if (!env || letter.medium === 'diary') return <LetterView letter={letter} className={'ev-bare ' + className} label="A letter without an envelope" />;
  const address = L.envelopeAddress(env, fontById(letter.fontId).family, 0);
  const lines = letter.envAddress.some((l) => l.trim()) || !to ? letter.envAddress : [to.name, '@' + to.username, ''];
  const stamp = L.stampOf(letter);
  const flap = L.envelopeFlap(env);
  return (
    <div className={'ev ' + className} style={L.envelopeBody(env, letter.envColour)}>
      {!env.plain && <img src={R(env.img)} alt="" draggable="false" loading="lazy" decoding="async" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'contain', zIndex: 1 }} />}
      {flap && <div style={flap} />}
      {address.block && (
        <div style={address.block}>
          <div style={address.label}>To</div>
          {lines.map((l, i) => <div key={i} style={{ ...address.line, height: 'calc(6.825cqw + 1px)', whiteSpace: 'nowrap', overflow: 'hidden' }}>{l}</div>)}
        </div>
      )}
      <img src={R(stamp.src)} alt="" draggable="false" loading="lazy" style={L.envelopeStamp(env)} />
      {at && stamp.franked && <Postmark country={letter.country} date={postDate(new Date(at))} seed={letter.postmark.seed} style={L.envelopePostmark(env, letter.postmark.rot)} />}
      {letter.seal !== 'none' && !broken && <img className="ev-seal" src={R(OBJECTS[letter.seal].src)} alt="" draggable="false" loading="lazy" style={L.envelopeSeal(env)} />}
    </div>
  );
});
