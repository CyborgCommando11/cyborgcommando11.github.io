export const stages = ['Proposed', 'Implemented', 'Tested', 'Verified'] as const
export type Stage = (typeof stages)[number]
export const colors = [
  'amber',
  'cyan',
  'violet',
  'green',
  'blue',
  'rose',
] as const
export type Color = (typeof colors)[number]
export interface WorkItem {
  id: string
  title: string
  kind: 'Task' | 'Feature' | 'Milestone' | 'Checkpoint'
  stage: Stage
  evidence: string
  depends: string[]
}
export interface Project {
  id: string
  name: string
  description: string
  category: string
  color: Color
  archived: boolean
  architecture: string
  depends: string[]
  items: WorkItem[]
}
export interface Component {
  id: string
  name: string
  description: string
  projects: string[]
}
export interface Idea {
  id: string
  name: string
  description: string
  requirements: string
  outline: string
  method: string
}
export interface Source {
  id: string
  name: string
  url: string
  kind: 'Article' | 'Documentation' | 'GitHub'
  text: string
  project: string
  date: string
}
export interface RepoSnapshot {
  date: string
  sha: string
  message: string
  files: string[]
  total: number
  partial: boolean
}
export interface Repo {
  id: string
  slug: string
  project: string
  history: RepoSnapshot[]
}
export interface Activity {
  id: string
  title: string
  detail: string
  kind: 'project' | 'research' | 'idea' | 'component' | 'repository' | 'report'
  date: string
  project: string
  verified: boolean
  evidence: string
}
export interface Workspace {
  schema: 1
  portfolioSize?: number
  name: string
  projects: Project[]
  components: Component[]
  ideas: Idea[]
  sources: Source[]
  repos: Repo[]
  activity: Activity[]
  template: string
  provider: string
}
export const defaultTemplate =
  '# {{workspace}} — {{period}} report\n\n{{dates}}\n\n## Verified information\n{{verified}}\n\n## Observations and assumptions\n{{observations}}'
export function blank(): Workspace {
  return {
    schema: 1,
    name: 'My workspace',
    projects: [],
    components: [],
    ideas: [],
    sources: [],
    repos: [],
    activity: [],
    template: defaultTemplate,
    provider: 'offline',
  }
}
export function progress(p: Project) {
  return p.items.length
    ? Math.round(
        (100 * p.items.reduce((n, i) => n + stages.indexOf(i.stage), 0)) /
          (3 * p.items.length),
      )
    : 0
}
export function projectStage(p: Project): Stage {
  if (!p.items.length) return 'Proposed'
  return stages[Math.min(...p.items.map((i) => stages.indexOf(i.stage)))]
}
export function activity(
  w: Workspace,
  title: string,
  detail: string,
  kind: Activity['kind'],
  project = '',
  evidence = '',
) {
  w.activity.unshift({
    id: crypto.randomUUID(),
    title,
    detail,
    kind,
    project,
    date: new Date().toISOString(),
    verified: !!evidence,
    evidence,
  })
}
const fail = (message: string): never => {
  throw new Error(message)
}
function strings(arr: unknown, max = 120): asserts arr is string[] {
  if (
    !Array.isArray(arr) ||
    arr.length > 500 ||
    arr.some((x) => typeof x !== 'string' || !x.trim() || x.length > max) ||
    new Set(arr).size !== arr.length
  )
    fail('Invalid list of references.')
}
function str(value: unknown, max: number, required = false) {
  if (
    typeof value !== 'string' ||
    value.length > max ||
    (required && !value.trim())
  )
    fail('A text field is missing or too long.')
}
function rows(list: { id: string }[]) {
  if (!Array.isArray(list) || list.length > 1000)
    fail('This collection exceeds its limit.')
  strings(list.map((x) => x.id))
}
function refs(ids: string[], allowed: Set<string>) {
  strings(ids)
  if (ids.some((x) => !allowed.has(x)))
    fail('A linked record no longer exists.')
}
function dag(nodes: { id: string; depends: string[] }[]) {
  const ids = new Set(nodes.map((x) => x.id))
  const all = new Map(nodes.map((x) => [x.id, x.depends]))
  const done = new Set<string>(),
    path = new Set<string>()
  function visit(id: string) {
    if (path.has(id)) fail('Dependencies must not form a cycle.')
    if (done.has(id)) return
    path.add(id)
    const links = all.get(id)!
    refs(links, ids)
    links.forEach(visit)
    path.delete(id)
    done.add(id)
  }
  nodes.forEach((n) => visit(n.id))
}
function date(s: string) {
  if (typeof s !== 'string' || !Number.isFinite(Date.parse(s)))
    fail('Invalid timestamp.')
}
export function url(s: string) {
  try {
    const parsed = new URL(s)
    return (
      ['http:', 'https:'].includes(parsed.protocol) &&
      !parsed.username &&
      !parsed.password
    )
  } catch {
    return false
  }
}
export function validate(w: Workspace) {
  if (!w || w.schema !== 1) fail('Unsupported workspace version.')
  if (new TextEncoder().encode(JSON.stringify(w)).length > 235000)
    fail(
      'Workspace exceeds the 235 KB storage limit. Export or shorten imported text.',
    )
  if (w.portfolioSize !== undefined && ![3, 6, 9].includes(w.portfolioSize))
    fail('Invalid portfolio setting.')
  str(w.name, 80, true)
  str(w.template, 10000, true)
  if (
    !w.template.includes('{{verified}}') ||
    !w.template.includes('{{observations}}')
  )
    fail('Keep both report evidence sections.')
  if (!['offline', 'compatible'].includes(w.provider)) fail('Unknown provider.')
  for (const list of [
    w.projects,
    w.components,
    w.sources,
    w.ideas,
    w.repos,
    w.activity,
  ])
    rows(list)
  const ids = new Set(w.projects.map((p) => p.id))
  dag(w.projects)
  for (const p of w.projects) {
    str(p.name, 90, true)
    str(p.category, 50, true)
    str(p.description, 3000)
    str(p.architecture, 12000)
    if (!colors.includes(p.color) || typeof p.archived !== 'boolean')
      fail('Invalid project settings.')
    rows(p.items)
    dag(p.items)
    for (const i of p.items) {
      str(i.title, 160, true)
      str(i.evidence, 2000)
      if (
        !stages.includes(i.stage) ||
        !['Task', 'Feature', 'Milestone', 'Checkpoint'].includes(i.kind)
      )
        fail('Invalid work item.')
      if (i.stage === 'Verified' && !i.evidence.trim())
        fail('Verified work requires an evidence reference.')
    }
  }
  for (const c of w.components) {
    str(c.name, 90, true)
    str(c.description, 2000)
    refs(c.projects, ids)
  }
  for (const s of w.sources) {
    str(s.name, 160, true)
    str(s.url, 2000)
    str(s.text, 12000, true)
    if (!url(s.url) || !['Article', 'Documentation', 'GitHub'].includes(s.kind))
      fail('Invalid source reference.')
    refs(s.project ? [s.project] : [], ids)
    date(s.date)
  }
  for (const i of w.ideas) {
    str(i.name, 120, true)
    str(i.description, 5000, true)
    str(i.requirements, 3000)
    str(i.outline, 14000)
    str(i.method, 100)
  }
  for (const r of w.repos) {
    if (!/^[\w.-]+\/[\w.-]+$/.test(r.slug) || r.slug.includes('..'))
      fail('Invalid repository.')
    refs(r.project ? [r.project] : [], ids)
    if (!Array.isArray(r.history) || !r.history.length || r.history.length > 10)
      fail('Invalid repository history.')
    for (const h of r.history) {
      date(h.date)
      str(h.sha, 64, true)
      str(h.message, 400)
      strings(h.files, 600)
      if (
        !Number.isSafeInteger(h.total) ||
        h.total < 0 ||
        typeof h.partial !== 'boolean'
      )
        fail('Invalid repository results.')
    }
  }
  for (const a of w.activity) {
    str(a.title, 220, true)
    str(a.detail, 300)
    str(a.evidence, 2000)
    date(a.date)
    if (
      ![
        'project',
        'research',
        'idea',
        'component',
        'repository',
        'report',
      ].includes(a.kind) ||
      typeof a.verified !== 'boolean' ||
      (a.verified && !a.evidence.trim())
    )
      fail('Invalid activity.')
    refs(a.project ? [a.project] : [], ids)
  }
}
export function report(
  w: Workspace,
  period: 'Daily' | 'Weekly',
  now = new Date(),
) {
  const end = now.getTime(),
    start = end - (period === 'Daily' ? 1 : 7) * 86400000
  const events = w.activity.filter(
    (a) => Date.parse(a.date) >= start && Date.parse(a.date) <= end,
  )
  const verified = events.filter((a) => a.verified),
    observations = events.filter((a) => !a.verified)
  const list = (arr: Activity[]) =>
    arr.length
      ? arr
          .map(
            (a) =>
              '- ' +
              a.title +
              ' · ' +
              a.detail +
              (a.evidence ? ' — Evidence: ' + a.evidence : ''),
          )
          .join('\n')
      : 'No entries in this period.'
  const fields: Record<string, string> = {
    workspace: w.name,
    period,
    dates: new Date(start).toISOString() + ' to ' + now.toISOString(),
    verified: list(verified),
    observations: list(observations),
  }
  return {
    period,
    workspace: w.name,
    from: new Date(start).toISOString(),
    to: now.toISOString(),
    verified,
    observations,
    markdown: w.template.replace(
      /{{(workspace|period|dates|verified|observations)}}/g,
      (_, k) => fields[k],
    ),
  }
}
export function outline(i: Idea) {
  return [
    'Objective\n' + i.description,
    'Feasibility · assumption\nValidate the highest-risk dependency with one small prototype. ' +
      (i.requirements
        ? 'Confirm the stated constraints before committing to a schedule.'
        : 'Hardware and software constraints still need discovery.'),
    'Requirements\n' +
      (i.requirements ||
        'Hardware: measure memory, storage and target-device needs. Software: identify runtime, interfaces and required libraries.'),
    'Implementation roadmap\n1. Define an acceptance test for ' +
      i.name +
      '.\n2. Build a minimal end-to-end prototype.\n3. Measure resource use and resolve integration risks.\n4. Test, document evidence and review for release.',
  ].join('\n\n')
}
export function reusable(files: string[]) {
  return files
    .filter((f) =>
      /(^|\/)(shared|common|components|packages|lib|utils)(\/|$)/i.test(f),
    )
    .slice(0, 16)
}
export function overlaps(w: Workspace) {
  const seen = new Map<string, Set<string>>()
  for (const p of w.projects.filter((p) => !p.archived)) {
    for (const title of p.items.map((i) => i.title)) {
      const key = title
        .toLowerCase()
        .replace(/[^a-z0-9 ]/g, '')
        .trim()
      if (key) {
        const s = seen.get(key) || new Set()
        s.add(p.name)
        seen.set(key, s)
      }
    }
  }
  return [...seen]
    .filter(([, ps]) => ps.size > 1)
    .map(([name, ps]) => ({ name, projects: [...ps] }))
}
export function compare(a: Source, b: Source) {
  const words = (s: string) =>
    new Set(
      (s.toLowerCase().match(/[a-z][a-z-]{3,}/g) || []).filter(
        (x) =>
          ![
            'that',
            'this',
            'with',
            'from',
            'have',
            'using',
            'into',
            'their',
            'which',
            'they',
            'your',
            'also',
            'than',
            'then',
            'will',
            'were',
            'there',
            'would',
            'these',
            'those',
          ].includes(x),
      ),
    )
  const criteria = [
    {
      label: 'Runtime and integration',
      pattern: /runtime|node\.js|python|interface|adapter|protocol|api\b/i,
    },
    {
      label: 'Performance and hardware',
      pattern: /latency|throughput|memory|storage|benchmark|hardware|cpu|gpu/i,
    },
    {
      label: 'Licensing and maintenance',
      pattern: /licen[cs]e|\bMIT\b|Apache|GPL|maintenance|release cycle/i,
    },
    {
      label: 'Reliability and testing',
      pattern: /reliab|test|validation|fault|recovery|durab/i,
    },
  ]
  const passages = (text: string) =>
    text
      .split(/(?<=[.!?])\s+|\n+/)
      .map((s) => s.trim())
      .filter(Boolean)
  const evidence = [passages(a.text), passages(b.text)]
  const dimensions = criteria.map(({ label, pattern }) => ({
    label,
    excerpts: evidence.map(
      (lines) => lines.find((line) => pattern.test(line))?.slice(0, 400) || '',
    ),
  }))
  const x = words(a.text),
    y = words(b.text)
  return {
    dimensions,
    shared: [...x].filter((v) => y.has(v)).slice(0, 12),
    first: [...x].filter((v) => !y.has(v)).slice(0, 12),
    second: [...y].filter((v) => !x.has(v)).slice(0, 12),
  }
}
