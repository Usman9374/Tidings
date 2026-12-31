import { richHtml } from './rich';

/** Words with their looks — or, plain, just the words. `on` is what they are set on (richHtml). */
export default function Words({ text, marks, on, ...rest }) {
  return marks.length ? <div {...rest} dangerouslySetInnerHTML={{ __html: richHtml(text, marks, on) }} /> : <div {...rest}>{text}</div>;
}
