import type { RepoSnapshot } from './domain.ts'
export function repositorySlug(input: string) {
  const slug = input
    .trim()
    .replace(/^https:\/\/github\.com\//i, '')
    .replace(/\/$/, '')
    .replace(/\.git$/, '')
  if (
    !/^[\w-]{1,100}\/[\w.-]{1,100}$/.test(slug) ||
    slug.includes('..') ||
    slug.endsWith('/.')
  )
    throw new Error('Enter a public GitHub repository as owner/name.')
  return slug
}
export async function inspectRepo(
  input: string,
  request: typeof fetch = fetch,
): Promise<RepoSnapshot> {
  const slug = repositorySlug(input)
  async function get(path: string) {
    const r = await request('https://api.github.com/repos/' + slug + path, {
      headers: { Accept: 'application/vnd.github+json' },
      signal: AbortSignal.timeout(15000),
    })
    if (!r.ok)
      throw new Error(
        'GitHub returned ' +
          r.status +
          '. Check repository access or try again after the rate limit resets.',
      )
    return r.json()
  }
  const commits = await get('/commits?per_page=1'),
    head = commits[0]
  if (!head?.commit?.tree?.sha)
    throw new Error('This repository has no readable commits.')
  const tree = await get(
    '/git/trees/' + encodeURIComponent(head.commit.tree.sha) + '?recursive=1',
  )
  const files = tree.tree
    .filter((f: { type: string }) => f.type === 'blob')
    .map((f: { path: string }) => f.path)
  return {
    date: new Date().toISOString(),
    sha: head.sha,
    message: head.commit.message.slice(0, 400),
    files: files.filter((f: string) => f.length <= 600).slice(0, 180),
    total: files.length,
    partial:
      !!tree.truncated ||
      files.length > 180 ||
      files.some((f: string) => f.length > 600),
  }
}
