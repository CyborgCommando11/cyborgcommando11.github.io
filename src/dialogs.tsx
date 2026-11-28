import { useState, type FormEvent, type ReactNode } from 'react'
import {
  Archive,
  Check,
  ExternalLink,
  Lightbulb,
  Plus,
  RefreshCw,
  Search,
  Settings2,
  Sparkles,
} from 'lucide-react'
import {
  activity,
  colors,
  compare,
  progress,
  reusable,
  stages,
  type Color,
  type Idea,
  type Source,
  type Stage,
  type WorkItem,
} from '../shared/domain'
import { planners, recommendation } from '../shared/plugins'
import { inspectRepo, repositorySlug } from '../shared/integrations'
import { useApp, type Dialog } from './context'
import { Empty, Field, Modal, Stream } from './ui'
import { modules } from './modules'
import { Row } from './pages'
const uid = () => crypto.randomUUID()
const data = (e: FormEvent<HTMLFormElement>) => {
  e.preventDefault()
  return new FormData(e.currentTarget)
}
const val = (f: FormData, k: string) => String(f.get(k) || '').trim()
function Frame({ title, children }: { title: string; children: ReactNode }) {
  const { show } = useApp()
  return (
    <Modal title={title} close={() => show(null)}>
      {children}
    </Modal>
  )
}
function Submit({
  label = 'Save',
  disabled = false,
}: {
  label?: string
  disabled?: boolean
}) {
  const { busy } = useApp()
  return (
    <div className="formEnd">
      <button type="submit" className="primary" disabled={busy || disabled}>
        <Check size={15} />
        {busy ? 'Saving…' : label}
      </button>
    </div>
  )
}
function ProjectSelect({ value = '' }: { value?: string }) {
  const { w } = useApp()
  return (
    <Field label="Linked project">
      <select name="project" defaultValue={value}>
        <option value="">Workspace-wide</option>
        {w.projects.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
      </select>
    </Field>
  )
}
function EditProject({ id }: { id?: string }) {
  const { w, save, show } = useApp(),
    p = w.projects.find((p) => p.id === id)
  const [color, setColor] = useState<Color>(p?.color || 'amber')
  return (
    <Frame title={p ? 'Edit project' : 'New project'}>
      <form
        onSubmit={async (e) => {
          const f = data(e),
            key = id || uid()
          if (
            await save((d) => {
              const old = d.projects.find((x) => x.id === id)
              const fields = {
                name: val(f, 'name'),
                description: val(f, 'description'),
                category: val(f, 'category'),
                architecture: val(f, 'architecture'),
                depends: f.getAll('depends').map(String),
                color,
              }
              if (old) Object.assign(old, fields)
              else
                d.projects.push({
                  ...fields,
                  id: key,
                  archived: false,
                  items: [],
                })
              activity(
                d,
                old ? 'Project updated' : 'Project created',
                fields.name,
                'project',
                key,
              )
            })
          )
            show({ type: 'project', id: key })
        }}
      >
        <Field label="Project name">
          <input
            name="name"
            required
            maxLength={90}
            defaultValue={p?.name}
            autoFocus
          />
        </Field>
        <Field label="Description">
          <textarea
            name="description"
            maxLength={3000}
            defaultValue={p?.description}
          />
        </Field>
        <Field label="Category">
          <input
            name="category"
            list="categories"
            required
            defaultValue={p?.category || 'Development'}
            maxLength={50}
          />
          <datalist id="categories">
            {[...new Set(w.projects.map((p) => p.category))].map((c) => (
              <option key={c}>{c}</option>
            ))}
          </datalist>
        </Field>
        <Field label="Project color">
          <select
            value={color}
            onChange={(e) => setColor(e.target.value as Color)}
          >
            {colors.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </Field>
        <Field label="Architecture documentation">
          <textarea
            name="architecture"
            rows={4}
            maxLength={12000}
            defaultValue={p?.architecture}
          />
        </Field>
        {w.projects.some((x) => x.id !== id) && (
          <fieldset>
            <legend>Depends on projects</legend>
            {w.projects
              .filter((x) => x.id !== id)
              .map((x) => (
                <label className="checkRow" key={x.id}>
                  <input
                    type="checkbox"
                    name="depends"
                    value={x.id}
                    defaultChecked={p?.depends.includes(x.id)}
                  />
                  {x.name}
                </label>
              ))}
          </fieldset>
        )}
        <Submit label={p ? 'Save project' : 'Create project'} />
      </form>
    </Frame>
  )
}
function ProjectView({ id }: { id: string }) {
  const { w, show, save } = useApp(),
    p = w.projects.find((p) => p.id === id)!
  return (
    <Frame title={p.name}>
      <div className="toolbar">
        <span className="pill">{p.category}</span>
        <button
          className="btn"
          onClick={() => show({ type: 'editProject', id })}
        >
          <Settings2 size={14} />
          Edit project
        </button>
      </div>
      <p>{p.description || 'No description yet.'}</p>
      <div className="summaryBar">
        <b>{progress(p)}% progress</b>
        <span>{p.items.length} work items</span>
      </div>
      <h3>Architecture documentation</h3>
      <p className="preserve">
        {p.architecture || 'No architecture notes yet.'}
      </p>
      {p.depends.length > 0 && (
        <p>
          Depends on{' '}
          {p.depends
            .map((x) => w.projects.find((t) => t.id === x)?.name)
            .join(', ')}
          .
        </p>
      )}
      <div className="toolbar">
        <h3>Work items</h3>
        <button className="btn" onClick={() => show({ type: 'item', id })}>
          <Plus size={14} />
          Add work item
        </button>
      </div>
      {p.items.map((i) => (
        <Row
          key={i.id}
          title={i.title}
          sub={i.kind}
          onClick={() => show({ type: 'item', id, item: i.id })}
        >
          <span className="pill">{i.stage}</span>
        </Row>
      ))}
      {!p.items.length && (
        <Empty>Add a milestone, checkpoint, feature, or task.</Empty>
      )}
      <div className="formEnd">
        <button
          className="btn"
          onClick={async () => {
            if (
              await save((d) => {
                d.projects.find((x) => x.id === id)!.archived = !p.archived
                activity(
                  d,
                  p.archived ? 'Project restored' : 'Project archived',
                  p.name,
                  'project',
                  id,
                )
              })
            )
              show(null)
          }}
        >
          <Archive size={14} />
          {p.archived ? 'Restore project' : 'Archive project'}
        </button>
      </div>
    </Frame>
  )
}
function ItemForm({ id, item }: { id: string; item?: string }) {
  const { w, save, show } = useApp(),
    p = w.projects.find((x) => x.id === id)!,
    original = p.items.find((x) => x.id === item)
  const [stage, setStage] = useState<Stage>(original?.stage || 'Proposed')
  return (
    <Frame title={original ? 'Edit work item' : 'New work item'}>
      <form
        onSubmit={async (e) => {
          const f = data(e),
            record: WorkItem = {
              id: item || uid(),
              title: val(f, 'title'),
              kind: val(f, 'kind') as WorkItem['kind'],
              stage,
              evidence: val(f, 'evidence'),
              depends: f.getAll('depends').map(String),
            }
          if (
            await save((d) => {
              const project = d.projects.find((x) => x.id === id)!
              const prev = project.items.find((x) => x.id === item)
              if (prev) Object.assign(prev, record)
              else project.items.push(record)
              activity(
                d,
                record.title + ' · ' + stage,
                p.name,
                'project',
                id,
                stage === 'Verified' ? record.evidence : '',
              )
            })
          )
            show({ type: 'project', id })
        }}
      >
        <Field label="Title">
          <input
            name="title"
            defaultValue={original?.title}
            required
            maxLength={160}
          />
        </Field>
        <Field label="Type">
          <select name="kind" defaultValue={original?.kind}>
            {['Task', 'Feature', 'Milestone', 'Checkpoint'].map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </Field>
        <Field label="Delivery state">
          <select
            value={stage}
            onChange={(e) => setStage(e.target.value as Stage)}
          >
            {stages.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </Field>
        <Field
          label={
            stage === 'Verified'
              ? 'Evidence reference (required)'
              : 'Evidence reference'
          }
        >
          <textarea
            name="evidence"
            defaultValue={original?.evidence}
            required={stage === 'Verified'}
            placeholder="Test run URL, review record, or acceptance notes"
            maxLength={2000}
          />
        </Field>
        {p.items.some((x) => x.id !== item) && (
          <fieldset>
            <legend>Work item dependencies</legend>
            {p.items
              .filter((x) => x.id !== item)
              .map((i) => (
                <label className="checkRow" key={i.id}>
                  <input
                    type="checkbox"
                    name="depends"
                    value={i.id}
                    defaultChecked={original?.depends.includes(i.id)}
                  />
                  {i.title}
                </label>
              ))}
          </fieldset>
        )}
        <Submit label="Save work item" />
      </form>
    </Frame>
  )
}
function ComponentForm({ id, prefill }: { id?: string; prefill?: string }) {
  const { w, save, show } = useApp(),
    c = w.components.find((x) => x.id === id)
  return (
    <Frame title={c ? 'Shared component' : 'Register component'}>
      <form
        onSubmit={async (e) => {
          const f = data(e),
            name = val(f, 'name')
          if (
            await save((d) => {
              const record = {
                id: id || uid(),
                name,
                description: val(f, 'description'),
                projects: f.getAll('projects').map(String),
              }
              if (c)
                Object.assign(
                  d.components.find((x) => x.id === id)!,
                  record,
                )
              else d.components.push(record)
              activity(
                d,
                c ? 'Component updated' : 'Component registered',
                name,
                'component',
              )
            })
          )
            show(null)
        }}
      >
        <Field label="Component name">
          <input
            required
            maxLength={90}
            name="name"
            defaultValue={c?.name || prefill?.slice(0, 90)}
          />
        </Field>
        <Field label="Purpose">
          <textarea
            name="description"
            maxLength={2000}
            defaultValue={c?.description}
          />
        </Field>
        <fieldset>
          <legend>Used by projects</legend>
          {w.projects.map((p) => (
            <label className="checkRow" key={p.id}>
              <input
                type="checkbox"
                name="projects"
                value={p.id}
                defaultChecked={c?.projects.includes(p.id)}
              />
              {p.name}
            </label>
          ))}
          {!w.projects.length && (
            <p className="help">Create a project to link it here.</p>
          )}
        </fieldset>
        <Submit label="Save component" />
      </form>
    </Frame>
  )
}
function IdeaForm({ id }: { id?: string }) {
  const { w, save, show, notify } = useApp(),
    original = w.ideas.find((i) => i.id === id)
  const [loading, setLoading] = useState(false)
  return (
    <Frame title={original ? original.name : 'Capture idea'}>
      <form
        onSubmit={async (e) => {
          const submit = (e.nativeEvent as SubmitEvent)
            .submitter as HTMLButtonElement
          const f = data(e)
          const i: Idea = {
            id: id || uid(),
            name: val(f, 'name'),
            description: val(f, 'description'),
            requirements: val(f, 'requirements'),
            outline: original?.outline || '',
            method: original?.method || '',
          }
          const generate = submit?.value === 'generate'
          if (
            !generate &&
            original &&
            (original.name !== i.name ||
              original.description !== i.description ||
              original.requirements !== i.requirements)
          ) {
            i.outline = ''
            i.method = ''
          }
          setLoading(true)
          try {
            if (generate) {
              const plugin = planners.get('offline')
              i.outline = await plugin.generate(i)
              i.method = plugin.label
            }
            if (
              await save((d) => {
                if (original)
                  Object.assign(
                    d.ideas.find((x) => x.id === id)!,
                    i,
                  )
                else d.ideas.unshift(i)
                activity(
                  d,
                  generate
                    ? 'Outline generated'
                    : original
                      ? 'Idea updated'
                      : 'Idea captured',
                  i.name,
                  'idea',
                )
              })
            ) {
              if (generate) show({ type: 'idea', id: i.id })
              else show(null)
            }
          } catch (e) {
            notify((e as Error).message)
          } finally {
            setLoading(false)
          }
        }}
      >
        <Field label="Idea name">
          <input
            name="name"
            maxLength={120}
            required
            defaultValue={original?.name}
          />
        </Field>
        <Field label="Objective">
          <textarea
            name="description"
            required
            maxLength={5000}
            defaultValue={original?.description}
          />
        </Field>
        <Field label="Known hardware and software requirements">
          <textarea
            name="requirements"
            maxLength={3000}
            defaultValue={original?.requirements}
          />
        </Field>
        {original?.outline && (
          <>
            <h3>Development outline</h3>
            <p className="help">{original.method} · Proposed for review</p>
            <pre className="docText">{original.outline}</pre>
          </>
        )}
        <div className="formEnd">
          <button
            className="btn"
            name="action"
            value="generate"
            disabled={loading}
          >
            <Sparkles size={14} />
            {loading ? 'Working…' : 'Generate outline'}
          </button>
          <button className="primary" disabled={loading}>
            Save idea
          </button>
        </div>
      </form>
    </Frame>
  )
}
function SourceForm({ id }: { id?: string }) {
  const { w, save, show, notify } = useApp(),
    s = w.sources.find((x) => x.id === id)
  const [text, setText] = useState('')
  if (s)
    return (
      <Frame title={s.name}>
        <div className="toolbar">
          <span className="pill">{s.kind}</span>
          <a className="textBtn" href={s.url} target="_blank" rel="noreferrer">
            Original source <ExternalLink size={13} />
          </a>
        </div>
        <p className="help">
          Imported {new Date(s.date).toLocaleString()} ·{' '}
          {w.projects.find((p) => p.id === s.project)?.name || 'Workspace-wide'}
        </p>
        <pre className="docText">{s.text}</pre>
        <h3>Implementation recommendation</h3>
        <p className="help">
          Rule-based suggestion · Review against the original source
        </p>
        <p>{recommendation(s)}</p>
        <button
          className="btn"
          onClick={async () => {
            const idea: Idea = {
              id: uid(),
              name: ('Evaluate ' + s.name).slice(0, 120),
              description: recommendation(s) + '\n\nSource: ' + s.url,
              requirements: '',
              outline: '',
              method: '',
            }
            if (
              await save((d) => {
                d.ideas.unshift(idea)
                activity(
                  d,
                  'Research idea captured',
                  idea.name,
                  'idea',
                  s.project,
                )
              })
            )
              show({ type: 'idea', id: idea.id })
          }}
        >
          <Lightbulb size={14} />
          Capture as idea
        </button>
      </Frame>
    )
  return (
    <Frame title="Import research source">
      <form
        onSubmit={async (e) => {
          const f = data(e),
            record: Source = {
              id: uid(),
              name: val(f, 'name'),
              url: val(f, 'url'),
              kind: val(f, 'kind') as Source['kind'],
              project: val(f, 'project'),
              text: text.trim(),
              date: new Date().toISOString(),
            }
          if (
            await save((d) => {
              d.sources.unshift(record)
              activity(
                d,
                'Research source added',
                record.name,
                'research',
                record.project,
              )
            })
          )
            show({ type: 'source', id: record.id })
        }}
      >
        <Field label="Source title">
          <input name="name" required maxLength={160} />
        </Field>
        <Field label="Reference URL">
          <input
            name="url"
            type="url"
            required
            placeholder="https://…"
            maxLength={2000}
          />
        </Field>
        <Field label="Source type">
          <select name="kind">
            {['Article', 'Documentation', 'GitHub'].map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </Field>
        <ProjectSelect />
        <Field label="Import a text or Markdown file">
          <input
            type="file"
            accept=".txt,.md,text/plain,text/markdown"
            onChange={async (e) => {
              const f = e.target.files?.[0]
              if (f) {
                if (f.size > 48000)
                  return notify('Use an excerpt of up to 12,000 characters.')
                try {
                  const value = await f.text()
                  if (value.length > 12000)
                    return notify('Use an excerpt of up to 12,000 characters.')
                  setText(value)
                } catch {
                  notify('Unable to read the selected file.')
                }
              }
            }}
          />
        </Field>
        <Field label="Source text or excerpt">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={6}
            required
            maxLength={12000}
          />
        </Field>
        <Submit label="Import source" />
      </form>
    </Frame>
  )
}
function Comparison() {
  const { w } = useApp()
  const [a, setA] = useState(w.sources[0]?.id),
    [b, setB] = useState(w.sources[1]?.id)
  const first = w.sources.find((s) => s.id === a)!,
    second = w.sources.find((s) => s.id === b)!,
    result = compare(first, second)
  return (
    <Frame title="Compare research sources">
      {[
        { label: 'First source', value: a, set: setA },
        { label: 'Second source', value: b, set: setB },
      ].map((f) => (
        <Field key={f.label} label={f.label}>
          <select value={f.value} onChange={(e) => f.set(e.target.value)}>
            {w.sources.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </Field>
      ))}
      {a === b ? (
        <p>Choose two different sources.</p>
      ) : (
        <>
          <h3>Technology comparison</h3>
          <p className="help">
            Evidence from each imported excerpt, grouped by evaluation
            criterion.
          </p>
          {result.dimensions.map((row) => (
            <div className="infoRow" key={row.label}>
              <b>{row.label}</b>
              {row.excerpts.map((excerpt, i) => (
                <div key={i}>
                  <small>{i === 0 ? first.name : second.name}</small>
                  <p>{excerpt || 'Unspecified in this excerpt.'}</p>
                </div>
              ))}
            </div>
          ))}
          {[
            ['Shared terminology', result.shared],
            [first.name, result.first],
            [second.name, result.second],
          ].map(([title, words], i) => (
            <div className="infoRow" key={i}>
              <b>{title}</b>
              <p>{(words as string[]).join(' · ') || 'No matching terms.'}</p>
            </div>
          ))}
          <h3>Evaluation plan</h3>
          <p>{recommendation(first)}</p>
          {recommendation(first) !== recommendation(second) && (
            <p>{recommendation(second)}</p>
          )}
        </>
      )}
    </Frame>
  )
}
function RepoForm({ id }: { id?: string }) {
  const { w, save, show, notify } = useApp(),
    repo = w.repos.find((x) => x.id === id)
  const [loading, setLoading] = useState(false)
  async function inspect(input: string, project: string) {
    setLoading(true)
    try {
      const slug = repositorySlug(input)
      if (
        !repo &&
        w.repos.some(
          (r) =>
            r.slug.toLowerCase() === slug.toLowerCase() &&
            r.project === project,
        )
      )
        throw new Error(
          'This project already has a connection to that repository.',
        )
      const snapshot = await inspectRepo(slug)
      const key = id || uid()
      if (
        await save((d) => {
          const prev = d.repos.find((r) => r.id === id)
          if (prev) prev.history = [snapshot, ...prev.history].slice(0, 10)
          else d.repos.unshift({ id: key, slug, project, history: [snapshot] })
          activity(
            d,
            prev ? 'Repository refreshed' : 'Repository connected',
            slug,
            'repository',
            project,
            'https://github.com/' + slug + '/commit/' + snapshot.sha,
          )
        })
      )
        show({ type: 'repo', id: key })
    } catch (e) {
      notify((e as Error).message)
    } finally {
      setLoading(false)
    }
  }
  if (!repo)
    return (
      <Frame title="Connect repository">
        <form
          onSubmit={(e) => {
            const f = data(e)
            void inspect(val(f, 'slug'), val(f, 'project'))
          }}
        >
          <p className="help">
            Reads the latest commit and file tree from a public GitHub
            repository.
          </p>
          <Field label="GitHub repository">
            <input name="slug" placeholder="owner/repository" required />
          </Field>
          <ProjectSelect />
          <Submit
            label={loading ? 'Reading GitHub…' : 'Connect repository'}
            disabled={loading}
          />
        </form>
      </Frame>
    )
  const head = repo.history[0],
    prev = repo.history[1]
  return (
    <Frame title={repo.slug}>
      <div className="toolbar">
        <span className="pill">Read-only access</span>
        <button
          className="btn"
          disabled={loading}
          onClick={() => void inspect(repo.slug, repo.project)}
        >
          <RefreshCw size={14} />
          {loading ? 'Refreshing…' : 'Refresh snapshot'}
        </button>
      </div>
      <p>
        {head.total} files observed ·{' '}
        {head.partial ? 'Partial tree' : 'Complete tree'}
      </p>
      <h3>Snapshot history</h3>
      {repo.history.map((s, i) => (
        <div key={s.date + i} className="infoRow">
          <a
            href={'https://github.com/' + repo.slug + '/commit/' + s.sha}
            target="_blank"
            rel="noreferrer"
          >
            {s.sha.slice(0, 8)}
          </a>
          <span>{s.message}</span>
          <small>{new Date(s.date).toLocaleString()}</small>
        </div>
      ))}
      {prev && (
        <p>
          {prev.sha === head.sha ? 'Commit unchanged.' : 'New commit observed.'}{' '}
          {head.files.filter((f) => !prev.files.includes(f)).length} added and{' '}
          {prev.files.filter((f) => !head.files.includes(f)).length} removed
          paths within the snapshots.
        </p>
      )}
      <h3>Potential reusable components</h3>
      <p className="help">
        Candidates are selected by directory name. Choose a path to register it
        for review.
      </p>
      {reusable(head.files).map((f) => (
        <Row
          title={f}
          key={f}
          onClick={() => show({ type: 'component', item: f })}
        />
      ))}
      {!reusable(head.files).length && (
        <Empty>No matching paths in this snapshot.</Empty>
      )}
      <details>
        <summary>Repository structure ({head.files.length} paths)</summary>
        <pre className="docText">{head.files.join('\n')}</pre>
      </details>
    </Frame>
  )
}
function SearchDialog() {
  const { w, go, show } = useApp()
  const [q, setQ] = useState('')
  const hits = [
    ...modules.map((m) => ({
      name: m.title,
      kind: 'Page',
      open: () => go(m.id),
    })),
    ...(
      [
        { key: 'projects', type: 'project', label: 'Project' },
        { key: 'ideas', type: 'idea', label: 'Idea' },
        { key: 'components', type: 'component', label: 'Component' },
        { key: 'sources', type: 'source', label: 'Research' },
      ] as const
    ).flatMap((k) =>
      w[k.key].map((r) => ({
        name: r.name,
        kind: k.label,
        open: () => show({ type: k.type, id: r.id }),
      })),
    ),
    ...w.repos.map((r) => ({
      name: r.slug,
      kind: 'Repository',
      open: () => show({ type: 'repo', id: r.id }),
    })),
  ]
    .filter((r) => r.name.toLowerCase().includes(q.toLowerCase()))
    .slice(0, 25)
  return (
    <Frame title="Search workspace">
      <label className="find">
        <Search size={15} />
        <input
          autoFocus
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Find projects, sources, or pages…"
          aria-label="Search workspace records"
        />
      </label>
      {hits.map((r, i) => (
        <Row key={i} title={r.name} sub={r.kind} onClick={r.open} />
      ))}
      {!hits.length && <Empty>No matching records.</Empty>}
    </Frame>
  )
}
export function Dialogs({ d }: { d: Dialog }) {
  const { w } = useApp()
  switch (d.type) {
    case 'activity':
      return (
        <Frame title="Activity log">
          <Stream events={w.activity} all />
        </Frame>
      )
    case 'project':
      return <ProjectView id={d.id!} />
    case 'editProject':
      return <EditProject id={d.id} />
    case 'item':
      return <ItemForm id={d.id!} item={d.item} />
    case 'component':
      return <ComponentForm id={d.id} prefill={d.item} />
    case 'idea':
      return <IdeaForm id={d.id} />
    case 'source':
      return <SourceForm id={d.id} />
    case 'repo':
      return <RepoForm id={d.id} />
    case 'compare':
      return <Comparison />
    case 'search':
      return <SearchDialog />
  }
}
