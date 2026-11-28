import { createContext, useContext } from 'react'
import type { Workspace } from '../shared/domain'
import type { Page } from './modules'
export type Dialog = {
  type:
    | 'project'
    | 'editProject'
    | 'item'
    | 'component'
    | 'idea'
    | 'source'
    | 'repo'
    | 'search'
    | 'activity'
    | 'compare'
  id?: string
  item?: string
}
export interface Context {
  w: Workspace
  busy: boolean
  save: (fn: (w: Workspace) => void) => Promise<boolean>
  show: (dialog: Dialog | null) => void
  go: (p: Page) => void
  notify: (s: string) => void
}
export const AppContext = createContext<Context>(null!)
export const useApp = () => useContext(AppContext)
