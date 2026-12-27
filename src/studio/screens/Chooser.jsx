import { LETTER_HERO, POSTCARD_HERO, DIARY_HERO, TYPEWRITER_HERO } from '../../assets';

// The objects share a ground line — align-items:flex-end is what makes them
// read as things resting on a desk rather than floating. The row itself is
// auto-height so the field can centre the whole group; giving it height:100%
// is what used to strand everything at the bottom of the window.
const row = (gap) => ({
  display: 'flex', alignItems: 'flex-end', justifyContent: 'center',
  gap, width: '100%', padding: '8px 26px 0',
});

const pick = (gapLabel) => ({
  display: 'flex', flexDirection: 'column', alignItems: 'center', gap: gapLabel,
  background: 'none', border: 0, padding: 0, cursor: 'pointer', color: 'inherit',
});

// Set in the UI face to match the masthead and toolbar.
const caption = { display: 'inline-block', fontFamily: 'var(--font-ui)', fontWeight: 600, fontSize: '14px', letterSpacing: '0.01em' };

// A ceiling on width derived from the height left over once the caption, the
// gap and the padding are paid for (~90px). Capping WIDTH rather than height
// keeps each object's aspect ratio intact as it shrinks. At any ordinary window
// size these never bind — they only stop a short window from clipping the row.
const fitW = (aspect) => `calc((100cqh - 90px) / ${aspect})`;

// The same idea across: on a phone the row's fixed minimums would run off both
// edges, so each picture is also capped at its share of the width left once the
// row's padding (26px a side) and gaps are paid for. The shares are the design's
// own minimum widths over their sum, so a cap only binds below the width where
// the row first stopped fitting (~500px on screen 1, ~685px on screen 2) and
// never at an ordinary window size. 100cqw is the field, which declares
// container-type: size.
const S1_GAP = 'clamp(38px, 8vw, 110px)';
const S2_GAP = 'clamp(30px, 6vw, 84px)';
const fitRow = (share, gaps) => `calc((100cqw - 52px - ${gaps}) * ${share})`;
const capW = (aspect, share, gaps) => `min(${fitW(aspect)}, ${fitRow(share, gaps)})`;

// A cut-out casts its own silhouette; a flat sheet of paper casts a rectangle.
const cutOut = (y, blur, pct) => ({
  filter: `drop-shadow(0 ${y}px ${blur}px color-mix(in srgb, #201e1d ${pct}%, transparent)) drop-shadow(0 3px 5px color-mix(in srgb, #201e1d 13%, transparent))`,
});
const sheet = {
  boxShadow: '0 20px 30px color-mix(in srgb, #201e1d 16%, transparent), 0 2px 5px color-mix(in srgb, #201e1d 12%, transparent)',
};

// The light that catches an object as it turns toward the pointer. On a cut-out
// it is masked to the object's own silhouette, so it never lights the air around it.
const glare = (src, cut) => Object.assign({
  position: 'absolute', inset: 0, pointerEvents: 'none', opacity: 'calc(var(--glare, 0) * 0.9)', mixBlendMode: 'soft-light',
  background: 'radial-gradient(circle at var(--gx, 50%) var(--gy, 50%), rgba(255,255,255,.7), rgba(255,255,255,0) 58%)',
}, cut ? { WebkitMaskImage: `url("${src}")`, maskImage: `url("${src}")`, WebkitMaskSize: '100% 100%', maskSize: '100% 100%' } : {});

/**
 * One object on the desk. The layers each carry one kind of motion so none
 * overwrites another: [data-m-obj] drops in and idles, [data-m-tilt] turns to
 * the pointer and lifts (and holds the object's resting angle), and the
 * caption steps away on its own when the object is chosen.
 */
function Choice({ v, choice, gapLabel, onClick, src, alt, rot, imgStyle, cut, keys, label }) {
  return (
    <button
      type="button" onClick={onClick} data-m-choice={choice} style={pick(gapLabel)}
      onPointerEnter={(e) => v.objEnter(e, keys)} onPointerMove={v.objMove} onPointerLeave={v.objLeave}
    >
      <span data-m-obj="" style={{ position: 'relative', display: 'block', perspective: '1000px' }}>
        <span data-m-tilt="" style={{ position: 'relative', display: 'block', transform: rot ? `rotate(${rot}deg)` : 'none' }}>
          <img src={src} alt={alt} style={Object.assign({ display: 'block', height: 'auto' }, imgStyle)} />
          <span aria-hidden="true" style={glare(src, cut)} />
          {keys && <span data-m-keys="" aria-hidden="true" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }} />}
        </span>
      </span>
      <span data-m-caption="" style={caption}>{label}</span>
    </button>
  );
}

/** Screens 1 and 2 — choose how to write, then what to write on. */
export default function Chooser({ v }) {
  if (v.isS1) {
    return (
      <div style={row(S1_GAP)}>
        <Choice
          key="letter" v={v} choice="letter" gapLabel="20px" onClick={v.pickLetterPath} label="Write a letter"
          src={LETTER_HERO} alt="A sheet of ruled writing paper" rot={-2.4}
          imgStyle={{ width: 'clamp(180px, 24vw, 330px)', maxWidth: capW(0.7073, 0.439, S1_GAP), ...sheet }}
        />
        <Choice
          key="typewriter" v={v} choice="typewriter" gapLabel="20px" onClick={v.pickTypewriterPath} label="Use the typewriter"
          src={TYPEWRITER_HERO} alt="A burgundy portable typewriter" cut keys
          imgStyle={{ width: 'clamp(230px, 34vw, 470px)', maxWidth: capW(0.7894, 0.561, S1_GAP), ...cutOut(26, 30, 20) }}
        />
      </div>
    );
  }

  if (v.isS2) {
    return (
      <div style={row(S2_GAP)}>
        <Choice
          key="diary" v={v} choice="diary" gapLabel="18px" onClick={v.pickDiary} label="Diary"
          src={DIARY_HERO} alt="An open notebook" cut
          imgStyle={{ width: 'clamp(210px, 30vw, 430px)', maxWidth: capW(0.6161, 0.382, '2 * ' + S2_GAP), ...cutOut(24, 30, 18) }}
        />
        <Choice
          key="page" v={v} choice="page" gapLabel="18px" onClick={v.pickPage} label="Letter"
          src={LETTER_HERO} alt="A sheet of ruled writing paper" rot={1.8}
          imgStyle={{ width: 'clamp(170px, 23vw, 310px)', maxWidth: capW(0.7073, 0.309, '2 * ' + S2_GAP), ...sheet }}
        />
        <Choice
          key="postcard" v={v} choice="postcard" gapLabel="18px" onClick={v.pickPostcard} label="Postcard"
          src={POSTCARD_HERO} alt="A card bordered with gold stars" rot={-1.4}
          imgStyle={{ width: 'clamp(170px, 23vw, 310px)', maxWidth: capW(0.6664, 0.309, '2 * ' + S2_GAP), ...sheet }}
        />
      </div>
    );
  }

  return null;
}
