import Choice from '../Choice';

/** Screens 1 and 2 — choose how to write, then what to write on. */
export default function Chooser({ v }) {
  if (v.isS1) {
    return (
      <div className="choices two">
        <Choice key="letter" thing="letter" onClick={v.pickLetterPath} label="Write a letter" />
        <Choice key="typewriter" thing="typewriter" onClick={v.pickTypewriterPath} label="Use the typewriter" />
      </div>
    );
  }
  if (v.isS2) {
    return (
      <div className="choices three">
        <Choice key="diary" thing="diary" onClick={v.pickDiary} label="Diary" />
        <Choice key="page" thing="page" onClick={v.pickPage} label="Letter" />
        <Choice key="postcard" thing="postcard" onClick={v.pickPostcard} label="Postcard" />
      </div>
    );
  }
  return null;
}
