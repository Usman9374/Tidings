import { useMemo, useState } from 'react';
import { Link, goBack, navigate, paths, useRoute } from '../app/router';
import { beginFromTemplate, openDesk } from '../app/desk';
import { Confirm, useUi } from '../app/ui';
import { useLive, useMe } from '../store/live';
import { userOf } from '../store/accounts';
import { CATEGORIES, categoryName, templatesFor, templateOf, deleteTemplate } from '../store/templates';
import { EnvelopeView } from '../social/LetterView';
import Reader from '../social/Reader';
import { SaveButton, ReportDialog } from '../social/post';
import { TemplateBoard } from '../social/tiles';
import { Avatar, Empty, FollowButton, Mark, MoreMenu, Tabs, count } from '../social/bits';

export default function Templates() {
  const me = useMe();
  const { query } = useRoute();
  const category = CATEGORIES.some((c) => c.id === query.get('for')) ? query.get('for') : null;
  const [sort, setSort] = useState('popular');
  const list = useLive(() => templatesFor(me && me.id, { category, sort }), [me && me.id, category, sort]);
  const pick = (id) => navigate('/templates' + (id ? '?for=' + id : ''), { replace: true });
  return (
    <div className="page">
      <header className="page-top"><div><h1>Templates</h1><p>Letters other people designed for you to write on. Yours is always a copy.</p></div><button type="button" className="btn-line" onClick={openDesk}>Design one</button></header>
      <div className="chips">
        <button type="button" aria-pressed={!category} onClick={() => pick(null)}>All</button>
        {CATEGORIES.map((c) => <button key={c.id} type="button" aria-pressed={category === c.id} onClick={() => pick(c.id)}>{c.name}</button>)}
      </div>
      <Tabs label="Order" value={sort} onChange={setSort} tabs={[{ id: 'popular', name: 'Popular' }, { id: 'new', name: 'New' }]} />
      {list.length ? <TemplateBoard templates={list} /> : <Empty title={'Nothing for ' + categoryName(category).toLowerCase() + ' yet'} action={<button type="button" className="btn-ink" onClick={openDesk}>Design the first</button>}>Write one you like, and choose “Share as a template” when you finish.</Empty>}
    </div>
  );
}

export function TemplatePage({ id }) {
  const me = useMe();
  const { asMember, sorry, toast } = useUi();
  const [dialog, setDialog] = useState(null);
  const t = useLive(() => templateOf(id, me && me.id), [id, me && me.id]);
  const all = useLive(() => templatesFor(me && me.id), [me && me.id]);
  const more = useMemo(() => (t ? all.filter((x) => x.id !== id && x.category === t.category).concat(all.filter((x) => x.id !== id && x.category !== t.category)).slice(0, 8) : []), [id]);
  if (!t) return <Empty title="This template isn’t here" action={<Link to="/templates" className="btn-ink">See the others</Link>}>Its maker may have taken it down.</Empty>;
  const by = userOf(t.authorId);
  const mine = me && me.id === by.id;
  const use = () => { try { if (beginFromTemplate(id)) toast('Your other letter is in Drafts.'); } catch (err) { sorry(err); } };
  return (
    <div className="page post-page">
      <button type="button" className="btn-quiet page-back" onClick={() => goBack('/templates')}><Mark name="back" size={18} />Back</button>
      <div className="post-split">
        <Reader key={id} letter={t.letter} title={t.title} />
        <section className="post-talk" aria-label="About this template">
          <h1 className="tpl-title">{t.title}</h1>
          <p className="tpl-about">{t.about}</p>
          <p className="fine"><Link to={'/templates?for=' + t.category}>{categoryName(t.category)}</Link> · Used {count(t.uses)} {t.uses === 1 ? 'time' : 'times'}</p>
          <button type="button" className="btn-ink btn-block" onClick={use}><Mark name="write" size={17} />Use this template</button>
          <div className="post-acts"><SaveButton type="template" id={id} label />
            <MoreMenu items={mine ? [{ label: 'Take it down', warn: true, go: () => setDialog('delete') }] : [{ label: 'Report', go: () => asMember('report this', () => setDialog('report')) }]} /></div>
          <header className="tpl-by"><Link to={paths.person(by)} className="post-by"><Avatar user={by} size={46} /><span><b>{by.name}</b><small>@{by.username}</small></span></Link><FollowButton user={by} small /></header>
          {t.letter.envId !== 'none' && t.letter.medium !== 'diary' && <div className="tpl-env"><div><EnvelopeView letter={t.letter} /></div><small className="fine">Comes with its own envelope and seal.</small></div>}
        </section>
      </div>
      <section className="band"><header><h2>More to write on</h2><Link to="/templates">See all</Link></header><TemplateBoard templates={more} /></section>
      {dialog === 'report' && <ReportDialog type="template" id={id} onClose={() => setDialog(null)} />}
      {dialog === 'delete' && <Confirm title="Take this template down?" yes="Take it down" onClose={() => setDialog(null)} onYes={() => deleteTemplate(id).then(() => { toast('Taken down.'); navigate(paths.person(by, 'templates'), { replace: true }); }, sorry)}>Letters people have already written on it stay as they are.</Confirm>}
    </div>
  );
}
