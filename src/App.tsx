import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Activity,
  ArrowRight,
  BookOpen,
  Box,
  Boxes,
  ChevronDown,
  ChevronRight,
  Command,
  Folder,
  Layers3,
  Lightbulb,
  Menu,
  Plus,
  Search,
  Terminal,
  X,
  PanelLeft,
} from 'lucide-react'
import { blank, validate, type Workspace } from '../shared/domain'
import { example } from './example'
import { modules, type Page } from './modules'
import { AppContext, useApp, type Dialog } from './context'
import { Graph, Spark } from './visuals'
import { Empty, LinkButton, ProjectCard, Stream } from './ui'
import { Pages } from './pages'
import { Dialogs } from './dialogs'
const demoKey = 'cyborg.project-intelligence.pages.v1'
function readExample() {
  const saved = localStorage.getItem(demoKey)
  if (saved) {
    const w = JSON.parse(saved)
    validate(w)
    return w as Workspace
  }
  const w = example()
  localStorage.setItem(demoKey, JSON.stringify(w))
  return w
}
function pagePath(page: Page) {
  return page === 'Overview' ? '/' : '/' + page.toLowerCase() + '/'
}
function currentPage(): Page {
  const legacy = modules.find(
    (m) => location.hash.slice(1).toLowerCase() === m.id.toLowerCase(),
  )
  if (legacy) history.replaceState(null, '', pagePath(legacy.id))
  return (
    modules.find((m) => pagePath(m.id) === location.pathname)?.id ?? 'Overview'
  )
}
function Brand() {
  return (
    <div className="brand">
      <div className="brandMark">
        <svg viewBox="0 0 36 36" aria-hidden="true">
          <path
            d="M18 2 32.7 10.5v7.1l-6.1-3.5v-0.2L18 9l-9 5.2v8L18 27l8.6-5v-2.8l6.1 3.5v2.8L18 34 3.3 25.5v-15Z"
            fill="currentColor"
          />
          <path
            d="m18 13 8 4.5v4L18 26l-8-4.5v-4Z"
            fill="currentColor"
            opacity=".7"
          />
        </svg>
      </div>
      <div>
        <b>CYBORG</b>
        <span>PROJECT INTELLIGENCE</span>
      </div>
    </div>
  )
}
function Overview() {
  const { w, go, show } = useApp()
  const active = w.projects.filter((p) => !p.archived)
  const stats = [
    {
      label: 'Active projects',
      value: active.length,
      icon: Folder,
      color: 'amber' as const,
      kind: 'project',
      page: 'Projects' as Page,
    },
    {
      label: 'Shared components',
      value: w.components.length,
      icon: Boxes,
      color: 'cyan' as const,
      kind: 'component',
      page: 'Architecture' as Page,
    },
    {
      label: 'Research sources',
      value: w.sources.length,
      icon: BookOpen,
      color: 'violet' as const,
      kind: 'research',
      page: 'Research' as Page,
    },
    {
      label: 'Open ideas',
      value: w.ideas.length,
      icon: Lightbulb,
      color: 'green' as const,
      kind: 'idea',
      page: 'Ideas' as Page,
    },
  ]
  return (
    <>
      <div className="stats">
        {stats.map(({ label, value, icon: Icon, color, kind, page }) => (
          <button
            className={'stat ' + color}
            key={label}
            onClick={() => go(page)}
          >
            <div className="statLabel">
              <span className="statIcon">
                <Icon size={17} />
              </span>
              <span>{label}</span>
            </div>
            <div className="statValue">
              <b>{String(value).padStart(2, '0')}</b>
              <Spark
                color={color}
                events={w.activity.filter((a) => a.kind === kind)}
              />
            </div>
          </button>
        ))}
      </div>
      <div className="middleGrid">
        <Graph
          w={w}
          open={(type, id) => show({ type, id })}
          expand={() => go('Architecture')}
        />
        <section className="panel activityPanel">
          <div className="panelHead">
            <div className="sectionTitle">
              <Activity size={16} />
              <h2>Activity stream</h2>
            </div>
            <button
              className="iconBtn"
              title="View all activity"
              onClick={() => show({ type: 'activity' })}
            >
              <ArrowRight size={15} />
            </button>
          </div>
          <Stream events={w.activity} />
          <button
            className="activityFoot"
            onClick={() => show({ type: 'activity' })}
          >
            View activity log <ArrowRight size={13} />
          </button>
        </section>
      </div>
      <section>
        <div className="portfolioHead">
          <div className="sectionTitle">
            <Layers3 size={17} />
            <h2>Project portfolio</h2>
            <span className="numberTag">{active.length}</span>
          </div>
          <LinkButton onClick={() => go('Projects')}>All projects</LinkButton>
        </div>
        <div className="projectGrid">
          {active.slice(0, w.portfolioSize || 3).map((p) => (
            <ProjectCard
              p={p}
              key={p.id}
              onClick={() => show({ type: 'project', id: p.id })}
            />
          ))}
        </div>
        {!active.length && (
          <Empty>
            Create your first project to start tracking its architecture and
            progress.
          </Empty>
        )}
      </section>
    </>
  )
}
export default function App() {
  const [w, setW] = useState<Workspace>(blank),
    [ready, setReady] = useState(false),
    [bootError, setBootError] = useState(''),
    [notice, setNotice] = useState(''),
    [busy, setBusy] = useState(false),
    [page, setPage] = useState(currentPage),
    [dialog, show] = useState<Dialog | null>(null),
    [mobile, setMobile] = useState(false)
  const lock = useRef(false),
    ref = useRef(w)
  ref.current = w
  const reload = useCallback(async () => {
    setReady(false)
    setBootError('')
    try {
      const next = readExample()
      setW(next)
      ref.current = next
      setReady(true)
    } catch (e) {
      setBootError((e as Error).message)
    }
  }, [])
  useEffect(() => {
    void reload()
    const route = () => {
      setPage(currentPage())
      setMobile(false)
      show(null)
    }
    const key = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        show({ type: 'search' })
      }
    }
    window.addEventListener('popstate', route)
    window.addEventListener('hashchange', route)
    window.addEventListener('keydown', key)
    return () => {
      window.removeEventListener('popstate', route)
      window.removeEventListener('hashchange', route)
      window.removeEventListener('keydown', key)
    }
  }, [reload])
  useEffect(() => {
    if (notice) {
      const t = setTimeout(() => setNotice(''), 7000)
      return () => clearTimeout(t)
    }
  }, [notice])
  const go = (p: Page) => {
    if (pagePath(p) !== location.pathname)
      history.pushState(null, '', pagePath(p))
    setPage(p)
    show(null)
    setMobile(false)
    window.scrollTo(0, 0)
  }
  const save = async (fn: (doc: Workspace) => void) => {
    if (lock.current) return false
    lock.current = true
    setBusy(true)
    try {
      const next = structuredClone(ref.current)
      fn(next)
      validate(next)
      const saved = localStorage.getItem(demoKey)
      if (saved && JSON.stringify(ref.current) !== saved)
        throw new Error(
          'Example workspace changed in another tab. Reload before saving.',
        )
      localStorage.setItem(demoKey, JSON.stringify(next))
      ref.current = next
      setW(next)
      return true
    } catch (e) {
      setNotice((e as Error).message)
      return false
    } finally {
      lock.current = false
      setBusy(false)
    }
  }
  const m = modules.find((m) => m.id === page)!
  useEffect(() => {
    document.title = m.title + ' · Cyborg Project Intelligence'
  }, [m])
  return (
    <AppContext.Provider
      value={{
        w,
        busy,
        save,
        show,
        go,
        notify: setNotice,
      }}
    >
      <div className="appShell">
        {mobile && (
          <button
            className="scrim"
            aria-label="Close navigation"
            onClick={() => setMobile(false)}
          />
        )}
        <aside className={mobile ? 'sidebar open' : 'sidebar'}>
          <Brand />
          <button className="workspaceSwitch" onClick={() => go('Settings')}>
            <span className="wsIcon">
              <Box size={17} />
            </span>
            <div>
              <small>WORKSPACE</small>
              <strong>{ready ? w.name : 'Workspace'}</strong>
            </div>
            <ChevronDown size={13} />
          </button>
          <nav>
            {['Workspace', 'Intelligence', 'Workspace tools'].map((group) => (
              <div className="navGroup" key={group}>
                <h3>{group}</h3>
                {modules
                  .filter((m) => m.section === group)
                  .map(({ id, icon: Icon }) => (
                    <a
                      href={pagePath(id)}
                      key={id}
                      className={id === page ? 'navItem selected' : 'navItem'}
                      aria-current={id === page ? 'page' : undefined}
                      onClick={(event) => {
                        if (
                          event.metaKey ||
                          event.ctrlKey ||
                          event.shiftKey ||
                          event.altKey
                        )
                          return
                        event.preventDefault()
                        go(id)
                      }}
                    >
                      <Icon size={17} />
                      {id}
                      {id === 'Projects' && ready && (
                        <small>
                          {w.projects.filter((p) => !p.archived).length}
                        </small>
                      )}
                    </a>
                  ))}
              </div>
            ))}
          </nav>
          <div className="sidebarBottom">
            <div className="version">
              <span className="statusDot" />
              CPI Console <span>v1.0</span>
            </div>
            <button className="account" onClick={() => go('Settings')}>
              <span className="avatar">
                <Terminal size={18} />
              </span>
              <span>
                <b>Browser workspace</b>
                <small>Saved on this device</small>
              </span>
            </button>
          </div>
        </aside>
        <main>
          <header className="topbar">
            <div className="bread">
              <button
                className="mobileNav iconBtn"
                aria-label="Open navigation"
                onClick={() => setMobile(true)}
              >
                <Menu size={21} />
              </button>
              <PanelLeft size={16} className="desktopPanel" />
              <span className="breadLine" />
              <span>Workspace</span>
              <ChevronRight size={13} />
              <b>{page}</b>
            </div>
            <button
              className="searchBtn"
              onClick={() => show({ type: 'search' })}
            >
              <Search size={14} />
              <span>Search workspace…</span>
              <kbd>
                <Command size={9} /> K
              </kbd>
            </button>
          </header>
          <div className="content">
            {!ready ? (
              <div className="panel empty">
                {bootError || 'Opening workspace…'}
                {bootError && (
                  <button className="btn" onClick={reload}>
                    Retry
                  </button>
                )}
              </div>
            ) : (
              <>
                <div className="pageHeading">
                  <div>
                    <div className="eyebrow">
                      <span className="indicator" />{' '}
                      {page === 'Overview'
                        ? 'OPERATIONS CONSOLE'
                        : m.section.toUpperCase()}
                    </div>
                    <h1>{m.title}</h1>
                    <p>{m.description}</p>
                  </div>
                  {(page === 'Overview' || page === 'Projects') && (
                    <button
                      className="primary"
                      onClick={() => show({ type: 'editProject' })}
                    >
                      <Plus size={16} />
                      New project
                    </button>
                  )}
                </div>
                {page === 'Overview' ? <Overview /> : <Pages page={page} />}
              </>
            )}
          </div>
        </main>
      </div>
      {dialog && ready && (
        <Dialogs
          key={dialog.type + (dialog.id || '') + (dialog.item || '')}
          d={dialog}
        />
      )}{' '}
      {notice && (
        <div
          popover="manual"
          ref={(el) => {
            if (el && !el.matches(':popover-open')) el.showPopover()
          }}
          className="toast"
          role="alert"
        >
          {notice}
          <button aria-label="Dismiss message" onClick={() => setNotice('')}>
            <X size={14} />
          </button>
        </div>
      )}
    </AppContext.Provider>
  )
}
