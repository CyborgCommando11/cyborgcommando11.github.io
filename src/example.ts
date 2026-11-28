import {
  blank,
  type Workspace,
  type Color,
  type Stage,
  type Project,
  type Activity,
} from '../shared/domain'
export function example(): Workspace {
  const w = blank()
  w.name = 'Example workspace'
  const ago = (minutes: number) =>
    new Date(Date.now() - minutes * 60000).toISOString()
  const project = (
    id: string,
    name: string,
    category: string,
    color: Color,
    description: string,
    states: Stage[],
  ): Project => ({
    id,
    name,
    category,
    color,
    description,
    architecture: description,
    archived: false,
    depends: [],
    items: states.map((stage, n) => ({
      id: id + '-' + n,
      title: [
        'Core runtime',
        'Event routing',
        'Package interfaces',
        'Release validation',
      ][n],
      kind: n === 3 ? 'Milestone' : 'Feature',
      stage,
      evidence:
        stage === 'Verified' ? 'Example acceptance record ' + id + '/' + n : '',
      depends: [],
    })),
  })
  w.projects = [
    project(
      'atlas',
      'Atlas Engine',
      'Infrastructure',
      'amber',
      'A modular runtime for distributed services and shared workloads.',
      ['Verified', 'Verified', 'Tested', 'Implemented'],
    ),
    project(
      'relay',
      'Relay Studio',
      'Developer tools',
      'cyan',
      'An event-driven workspace for building and testing integrations.',
      ['Tested', 'Implemented', 'Tested', 'Implemented'],
    ),
    project(
      'vector',
      'Vector Index',
      'Research',
      'violet',
      'A semantic indexing layer for searchable engineering knowledge.',
      ['Implemented', 'Proposed', 'Tested', 'Implemented'],
    ),
    project(
      'flux',
      'Flux Pipeline',
      'Data systems',
      'green',
      'A streaming pipeline for structured events and telemetry.',
      ['Verified', 'Tested', 'Tested', 'Proposed'],
    ),
  ]
  w.components = [
    {
      id: 'bus',
      name: 'Event Bus',
      projects: ['atlas', 'relay'],
      description: 'A common contract for asynchronous events.',
    },
    {
      id: 'auth',
      name: 'Auth Core',
      projects: ['atlas', 'vector'],
      description: 'Shared account and session interfaces.',
    },
    {
      id: 'data',
      name: 'Data Adapter',
      projects: ['flux', 'vector'],
      description: 'A reusable storage abstraction.',
    },
  ]
  const references = [
    [
      'Distributed tracing',
      'Documentation',
      'https://opentelemetry.io/docs/',
      'Instrument service boundaries with trace context. Compare collector overhead under representative workloads.',
      'atlas',
    ],
    [
      'Event transport patterns',
      'Article',
      'https://www.w3.org/TR/eventsource/',
      'Compare event delivery semantics, reconnection and browser transport overhead.',
      'relay',
    ],
    [
      'SQLite query planning',
      'Documentation',
      'https://sqlite.org/queryplanner.html',
      'Inspect query plans and benchmark representative index lookups.',
      'vector',
    ],
    [
      'Streaming interfaces',
      'Documentation',
      'https://nodejs.org/api/stream.html',
      'Measure pipeline memory and backpressure across stream boundaries.',
      'flux',
    ],
    [
      'Vector similarity search',
      'GitHub',
      'https://github.com/facebookresearch/faiss',
      'Evaluate approximate index recall and memory requirements.',
      'vector',
    ],
    [
      'HTTP caching',
      'Documentation',
      'https://www.rfc-editor.org/rfc/rfc9111',
      'Compare cache validation and freshness policies.',
      'atlas',
    ],
  ]
  w.sources = references.map(([name, kind, url, text, project], i) => ({
    id: 's' + i,
    name,
    kind: kind as 'Documentation',
    url,
    text,
    project,
    date: ago(40 + i * 200),
  }))
  w.ideas = [
    {
      id: 'i1',
      name: 'Schema drift detector',
      description: 'Compare public event schemas between releases.',
      requirements: 'Node.js and a versioned schema archive.',
      method: '',
      outline: '',
    },
    {
      id: 'i2',
      name: 'Local research assistant',
      description: 'Find related engineering notes with an offline index.',
      requirements: 'A local model and a searchable document store.',
      method: '',
      outline: '',
    },
  ]
  const events: [string, string, Activity['kind'], string, number][] = [
    ['Milestone verified', 'Atlas Engine', 'project', 'atlas', 18],
    ['Research source added', 'Vector Index', 'research', 'vector', 52],
    ['Component linked', 'Relay Studio', 'component', 'relay', 123],
    ['Idea captured', 'Schema drift detector', 'idea', '', 236],
    ['Project updated', 'Flux Pipeline', 'project', 'flux', 340],
    ['Research source added', 'Atlas Engine', 'research', 'atlas', 1500],
    ['Feature tested', 'Relay Studio', 'project', 'relay', 1630],
    ['Component registered', 'Data Adapter', 'component', '', 3000],
    ['Idea captured', 'Local research assistant', 'idea', '', 4200],
  ]
  w.activity = events.map(([title, detail, kind, project, minutes], i) => ({
    id: 'a' + i,
    title,
    detail,
    kind,
    project,
    date: ago(minutes),
    verified: i === 0,
    evidence: i === 0 ? 'Example acceptance record atlas/0' : '',
  }))
  return w
}
