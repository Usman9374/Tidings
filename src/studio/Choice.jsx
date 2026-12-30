import { useEffect, useRef } from 'react';
import * as M from '../motion';
import { MACHINES, keyMapFor } from '../data';
import { DIARY_HERO, LETTER_HERO, POSTCARD_HERO, TYPEWRITER_HERO } from '../assets';

/** A key of a machine, lit. */
export const keyLight = (k, MACH) => ({
  position: 'absolute', zIndex: 3, left: k.x + '%', top: k.y + '%', transform: 'translate(-50%, -50%)',
  width: (k.wide ? MACH.space.w : MACH.keyW) + '%', height: k.wide ? MACH.space.h + '%' : 'auto',
  aspectRatio: k.wide ? 'auto' : '1', borderRadius: k.wide ? '3px' : '50%',
  background: 'color-mix(in srgb, var(--key-light, var(--color-accent)) 38%, transparent)',
  boxShadow: '0 0 12px color-mix(in srgb, var(--key-light, var(--color-accent)) 55%, transparent)', pointerEvents: 'none',
});

// The things you can pick up to write with or on. `tall` is height over width;
// a cut-out casts its own shadow, and a flat sheet a sheet's.
export const THINGS = {
  letter: { src: LETTER_HERO, alt: 'A sheet of ruled writing paper', tall: 0.7073, rot: -2.4 },
  typewriter: { src: TYPEWRITER_HERO, alt: 'A burgundy portable typewriter', tall: 0.7894, cut: true, keys: true },
  diary: { src: DIARY_HERO, alt: 'An open notebook', tall: 0.6161, cut: true },
  page: { src: LETTER_HERO, alt: 'A sheet of ruled writing paper', tall: 0.7073, rot: 1.8 },
  postcard: { src: POSTCARD_HERO, alt: 'A card bordered with gold stars', tall: 0.6664, rot: -1.4 },
};

// The light that catches an object as it turns toward the pointer. On a cut-out
// it is masked to the object's own silhouette, so it never lights the air around it.
const glare = (src, cut) => Object.assign({
  position: 'absolute', inset: 0, pointerEvents: 'none', opacity: 'calc(var(--glare, 0) * 0.9)', mixBlendMode: 'soft-light',
  background: 'radial-gradient(circle at var(--gx, 50%) var(--gy, 50%), rgba(255,255,255,.7), rgba(255,255,255,0) 58%)',
}, cut ? { WebkitMaskImage: `url("${src}")`, maskImage: `url("${src}")`, WebkitMaskSize: '100% 100%', maskSize: '100% 100%' } : {});

/**
 * One object to pick up. The layers each carry one kind of motion so none
 * overwrites another: [data-m-obj] drops in and idles, [data-m-tilt] turns to
 * the pointer and lifts (and holds the object's resting angle), and the
 * caption steps away on its own when the object is chosen. Its size is set by
 * whatever row it stands in (.choice in shop.css).
 */
export default function Choice({ thing, label, onClick }) {
  const { src, alt, tall, rot, cut, keys } = THINGS[thing];
  const stop = useRef(null);
  const quiet = () => { if (stop.current) { stop.current(); stop.current = null; } };
  useEffect(() => quiet, []);
  const tilt = (e) => e.currentTarget.querySelector('[data-m-tilt]');
  // reached for, the burgundy types its own name on its own keys
  const type = (e) => {
    const map = keyMapFor('burgundy');
    quiet();
    stop.current = M.typeKeys(e.currentTarget.querySelector('[data-m-keys]'), 'TIDINGS'.split('').filter((ch) => map[ch]).map((ch) => keyLight(map[ch], MACHINES.burgundy)));
  };
  return (
    <button
      type="button" className={'choice choice-' + thing} data-m-choice={thing} style={{ '--tall': tall }}
      onClick={(e) => { quiet(); M.release(tilt(e)); onClick(e); }}
      onPointerEnter={(e) => { if (e.pointerType === 'touch') return; M.hover(tilt(e), e, { lift: 10 }); if (keys) type(e); }}
      onPointerMove={(e) => { if (e.pointerType !== 'touch') M.hover(tilt(e), e, { lift: 10 }); }}
      onPointerLeave={(e) => { M.release(tilt(e)); quiet(); }}
    >
      <span data-m-obj="" className="choice-obj">
        <span data-m-tilt="" className="choice-tilt" style={{ transform: rot ? `rotate(${rot}deg)` : 'none' }}>
          <img src={src} alt={alt} draggable="false" className={cut ? 'cut' : ''} />
          <span aria-hidden="true" style={glare(src, cut)} />
          {keys && <span data-m-keys="" aria-hidden="true" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }} />}
        </span>
      </span>
      <span data-m-caption="" className="choice-name">{label}</span>
    </button>
  );
}
