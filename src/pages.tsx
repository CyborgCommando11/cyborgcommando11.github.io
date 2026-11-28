import { useState, type ReactNode } from 'react'
import {
  ArrowRight,
  BookOpen,
  Boxes,
  Check,
  Code2,
  Download,
  FileText,
  GitFork,
  Lightbulb,
  Link2,
  Plus,
  Search,
  Settings2,
  Shuffle,
  SlidersHorizontal,
} from 'lucide-react'
import { overlaps, report, type Workspace } from '../shared/domain'
import { useApp } from './context'
import { Graph } from './visuals'
import { Empty, Field, ProjectCard } from './ui'
import type { Page } from './modules'
import { exportReport } from './exports'
export function Row({
  title,
  sub,
  children,
  onClick,
}: {
  title: string
  sub?: string
  children?: ReactNode
  onClick: () => void
}) {
  return (
    <button className="listRow" onClick={onClick}>
      <div>
        <b>{title}</b>
        {sub && <small>{sub}</small>}
      </div>
      {children}
      <ArrowRight size={14} />
    </button>
  )
}
function Settings() {
  const { w, save, busy, notify } = useApp()
  const [name, setName] = useState(w.name),
    [template, setTemplate] = useState(w.template),
    [portfolioSize, setPortfolioSize] = useState(w.portfolioSize || 3)
  return (
    <div className="settingsGrid">
      <form
        className="panel formPanel"
        onSubmit={async (e) => {
          e.preventDefault()
          if (
            !template.includes('{{verified}}') ||
            !template.includes('{{observations}}')
          )
            return notify(
              'Include both evidence sections in the report template.',
            )
          if (
            await save((d) =>
              Object.assign(d, {
                name: name.trim(),
                provider: 'offline',
                template,
                portfolioSize,
              }),
            )
          )
            notify('Workspace settings saved.')
        }}
      >
        <div className="sectionTitle">
          <SlidersHorizontal size={17} />
          <h2>Workspace preferences</h2>
        </div>
        <Field label="Workspace name">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={80}
            required
          />
        </Field>
        <Field label="Projects on overview">
          <select
            value={portfolioSize}
            onChange={(e) => setPortfolioSize(Number(e.target.value))}
          >
            {[3, 6, 9].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </Field>
        <p className="help">
          The offline planner generates outlines in your browser.
        </p>
        <Field label="Report template">
          <textarea
            rows={9}
            value={template}
            onChange={(e) => setTemplate(e.target.value)}
            required
          />
        </Field>
        <p className="help">
          Available fields:{' '}
          {
            '{{workspace}}, {{period}}, {{dates}}, {{verified}}, {{observations}}'
          }
          .
        </p>
        <button className="primary" disabled={busy}>
          <Check size={15} />
          Save settings
        </button>
      </form>
      <div className="stack">
        <section className="panel formPanel">
          <div className="sectionTitle">
            <Settings2 size={16} />
            <h2>Browser storage</h2>
          </div>
          <p>
            Changes are saved in this browser on this device. Clearing site data
            removes this workspace.
          </p>
        </section>
        <section className="panel formPanel">
          <div className="sectionTitle">
            <Code2 size={17} />
            <h2>Application source</h2>
          </div>
          <a
            className="btn"
            href="https://github.com/CyborgCommando11/cyborgcommando11.github.io"
          >
            View on GitHub
          </a>
        </section>
      </div>
    </div>
  )
}
function Reports() {
  const { w, notify, go } = useApp()
  const [period, setPeriod] = useState<'Daily' | 'Weekly'>('Daily'),
    [format, setFormat] = useState('md'),
    [busy, setBusy] = useState(false),
    [now, setNow] = useState(() => new Date())
  const r = report(w, period, now)
  return (
    <section className="panel formPanel">
      <div className="toolbar">
        <div className="tabs">
          {(['Daily', 'Weekly'] as const).map((p) => (
            <button
              key={p}
              className={p === period ? 'active' : ''}
              onClick={() => {
                setPeriod(p)
                setNow(new Date())
              }}
            >
              {p}
            </button>
          ))}
        </div>
        <button className="btn" onClick={() => go('Settings')}>
          <SlidersHorizontal size={14} />
          Edit template
        </button>
      </div>
      <div className="reportMeta">
        <span>{r.verified.length} verified entries</span>
        <span>{r.observations.length} observations</span>
      </div>
      <pre className="docText">{r.markdown}</pre>
      <div className="toolbar">
        <select
          aria-label="Export format"
          value={format}
          onChange={(e) => setFormat(e.target.value)}
        >
          {[
            ['md', 'Markdown'],
            ['json', 'JSON'],
            ['pdf', 'PDF'],
            ['zip', 'ZIP bundle'],
          ].map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
        <button
          className="primary"
          disabled={busy}
          onClick={async () => {
            setBusy(true)
            try {
              await exportReport(w, period, format, now)
            } catch (e) {
              notify((e as Error).message)
            } finally {
              setBusy(false)
            }
          }}
        >
          <Download size={15} />
          Export report
        </button>
      </div>
    </section>
  )
}
function Projects() {
  const { w, show } = useApp()
  const [q, setQ] = useState(''),
    [cat, setCat] = useState(''),
    [arch, setArch] = useState(false)
  const list = w.projects.filter(
    (p) =>
      p.archived === arch &&
      (!cat || p.category === cat) &&
      (p.name + ' ' + p.description).toLowerCase().includes(q.toLowerCase()),
  )
  return (
    <>
      <div className="toolbar">
        <div className="tabs">
          {['Active', 'Archived'].map((x, i) => (
            <button
              key={x}
              className={Number(arch) === i ? 'active' : ''}
              onClick={() => setArch(!!i)}
            >
              {x}
            </button>
          ))}
        </div>
        <div className="actions">
          <label className="find">
            <Search size={14} />
            <input
              placeholder="Find a project…"
              aria-label="Find a project"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </label>
          <select
            aria-label="Category filter"
            value={cat}
            onChange={(e) => setCat(e.target.value)}
          >
            <option value="">All categories</option>
            {[...new Set(w.projects.map((p) => p.category))].map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
      </div>
      <div className="projectGrid">
        {list.map((p) => (
          <ProjectCard
            key={p.id}
            p={p}
            onClick={() => show({ type: 'project', id: p.id })}
          />
        ))}
      </div>
      {!list.length && <Empty>No projects match this view.</Empty>}
    </>
  )
}
function Architecture() {
  const { w, show } = useApp(),
    matches = overlaps(w)
  return (
    <div className="stack">
      <Graph
        w={w}
        large
        open={(type, id) => show({ type, id })}
        expand={() => {}}
      />
      <section className="panel">
        <div className="panelHead">
          <div className="sectionTitle">
            <Boxes size={16} />
            <h2>Component registry</h2>
          </div>
          <button className="btn" onClick={() => show({ type: 'component' })}>
            <Plus size={14} />
            Add component
          </button>
        </div>
        {w.components.map((c) => (
          <Row
            key={c.id}
            title={c.name}
            sub={c.description}
            onClick={() => show({ type: 'component', id: c.id })}
          >
            <span className="pill">{c.projects.length} projects</span>
          </Row>
        ))}
        {!w.components.length && (
          <Empty>
            Register a component and choose the projects that use it.
          </Empty>
        )}
      </section>
      <section className="panel">
        <div className="panelHead">
          <div className="sectionTitle">
            <Shuffle size={16} />
            <h2>Possible overlaps</h2>
          </div>
        </div>
        {matches.length ? (
          matches.map((m) => (
            <div className="infoRow" key={m.name}>
              <b>{m.name}</b>
              <small>{m.projects.join(' · ')}</small>
            </div>
          ))
        ) : (
          <Empty>
            No work items share the same normalized title across active
            projects.
          </Empty>
        )}
      </section>
    </div>
  )
}
function Library({ page }: { page: 'Ideas' | 'Research' | 'Repositories' }) {
  const { w, show } = useApp()
  const owner = (id: string, w: Workspace) =>
    w.projects.find((p) => p.id === id)?.name || 'Workspace'
  const [query, setQuery] = useState('')
  const cfg =
    page === 'Ideas'
      ? {
          type: 'idea' as const,
          label: 'Capture idea',
          icon: Lightbulb,
          title: 'Idea backlog',
          rows: w.ideas.map((i) => ({
            id: i.id,
            name: i.name,
            sub: i.description,
            tag: i.outline ? 'Outlined' : 'Captured',
          })),
        }
      : page === 'Research'
        ? {
            type: 'source' as const,
            label: 'Import source',
            icon: BookOpen,
            title: 'Source references',
            rows: w.sources.map((s) => ({
              id: s.id,
              name: s.name,
              sub:
                owner(s.project, w) +
                ' · ' +
                new Date(s.date).toLocaleDateString(),
              tag: s.kind,
            })),
          }
        : {
            type: 'repo' as const,
            label: 'Connect repository',
            icon: GitFork,
            title: 'Connected repositories',
            rows: w.repos.map((r) => ({
              id: r.id,
              name: r.slug,
              sub: owner(r.project, w) + ' · ' + r.history[0].sha.slice(0, 7),
              tag: 'Read-only',
            })),
          }
  const list = cfg.rows.filter((r) =>
    (r.name + ' ' + r.sub).toLowerCase().includes(query.toLowerCase()),
  )
  return (
    <>
      <div className="toolbar">
        <label className="find">
          <Search size={14} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={'Search ' + page.toLowerCase() + '…'}
            aria-label={'Search ' + page.toLowerCase()}
          />
        </label>
        <div className="actions">
          {page === 'Research' && (
            <button
              className="btn"
              disabled={w.sources.length < 2}
              onClick={() => show({ type: 'compare' })}
            >
              <Link2 size={14} />
              Compare
            </button>
          )}
          <button className="primary" onClick={() => show({ type: cfg.type })}>
            <Plus size={15} />
            {cfg.label}
          </button>
        </div>
      </div>
      <section className="panel">
        <div className="panelHead">
          <div className="sectionTitle">
            <cfg.icon size={16} />
            <h2>{cfg.title}</h2>
            <span className="numberTag">{list.length}</span>
          </div>
        </div>
        {list.map((r) => (
          <Row
            key={r.id}
            title={r.name}
            sub={r.sub}
            onClick={() => show({ type: cfg.type, id: r.id })}
          >
            <span className="pill">{r.tag}</span>
          </Row>
        ))}
        {!list.length && (
          <Empty>
            {page === 'Repositories'
              ? 'Connect a public GitHub repository to inspect its files and latest commit.'
              : 'No matching records.'}
          </Empty>
        )}
      </section>
    </>
  )
}
export function Pages({ page }: { page: Page }) {
  if (page === 'Projects') return <Projects />
  if (page === 'Settings') return <Settings />
  if (page === 'Architecture') return <Architecture />
  if (page === 'Reports') return <Reports />
  if (page === 'Ideas' || page === 'Research' || page === 'Repositories')
    return <Library key={page} page={page} />
  return <FileText />
}
