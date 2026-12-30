import { useLayoutEffect, useRef } from 'react';
import * as M from '../motion';
import { useUi } from '../app/ui';
import { beginLetter, beginTyping } from '../app/desk';
import { sceneStyle } from '../scenes';
import Choice from '../studio/Choice';

/** The way in, above the wall: a letter and a typewriter, set down and ready to be picked up. */
export default function WayIn() {
  const { toast } = useUi();
  const root = useRef(null);
  const start = (begin) => () => { if (begin()) toast('Your other letter is in Drafts.'); };
  useLayoutEffect(() => {
    const objs = [...root.current.querySelectorAll('[data-m-obj]')];
    objs.forEach((el, i) => (M.full() ? M.drop(el, i, { delay: 60, persp: 1100 }) : M.fadeIn(el)));
    return () => objs.forEach((el) => M.reset(el));
  }, []);
  return (
    <section ref={root} className="way-in scene" style={sceneStyle()} aria-labelledby="way-in">
      <h2 id="way-in">Somebody would love to hear from you</h2>
      <div className="choices">
        <Choice thing="letter" label="Write a letter" onClick={start(beginLetter)} />
        <Choice thing="typewriter" label="Use the typewriter" onClick={start(beginTyping)} />
      </div>
    </section>
  );
}
