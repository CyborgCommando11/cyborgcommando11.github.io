import { outline, type Idea, type Source } from './domain.ts'
export interface PlanningPlugin {
  id: string
  label: string
  generate: (idea: Idea) => Promise<string>
}
export interface ResearchPlugin {
  id: string
  matches: (source: Source) => boolean
  recommend: (source: Source) => string
}
export function registry<T extends { id: string }>(entries: T[]) {
  const plugins = new Map<string, T>()
  function register(p: T) {
    if (!p.id || plugins.has(p.id))
      throw new Error('Duplicate or empty plugin ID.')
    plugins.set(p.id, p)
  }
  entries.forEach(register)
  return {
    register,
    list: () => [...plugins.values()],
    get: (id: string) => {
      const p = plugins.get(id)
      if (!p) throw new Error('Unknown plugin: ' + id)
      return p
    },
  }
}
export const planners = registry<PlanningPlugin>([
  {
    id: 'offline',
    label: 'Offline planning template',
    generate: async (idea) => outline(idea),
  },
])
export const researchRules = registry<ResearchPlugin>([
  {
    id: 'performance',
    matches: (s) =>
      /performance|latency|benchmark|memory|overhead/i.test(s.text),
    recommend: () =>
      'Benchmark the approach against the current implementation using representative workloads. Record latency and memory use before proposing a replacement.',
  },
  {
    id: 'interfaces',
    matches: (s) => /interface|schema|contract|integrat/i.test(s.text),
    recommend: () =>
      'Prototype an adapter for the documented interface. Verify compatibility against an existing project and evaluate sharing it across projects.',
  },
  {
    id: 'validation',
    matches: (s) => /test|quality|validat/i.test(s.text),
    recommend: () =>
      'Turn the documented behavior into an acceptance test. Run it against the current implementation and record any gaps as proposed changes.',
  },
])
export function recommendation(s: Source) {
  return (
    researchRules
      .list()
      .find((p) => p.matches(s))
      ?.recommend(s) ||
    'Extract one requirement from the imported passage, implement a small comparison prototype, and record what improves on the existing approach.'
  )
}
