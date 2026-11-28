import { useEffect, useRef, type ReactNode } from 'react'
import { X, ArrowUpRight, ChevronRight, Box, CheckCircle2 } from 'lucide-react'
import { ink, Blueprint } from './visuals'
import { progress, type Project, type Activity } from '../shared/domain'
import { activityStyle } from './modules'
export function Modal({
  title,
  children,
  close,
}: {
  title: string
  children: ReactNode
  close: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current!
    d.showModal()
    return () => d.close()
  }, [])
  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === ref.current) {
          const r = ref.current!.getBoundingClientRect()
          if (
            e.clientX < r.left ||
            e.clientX > r.right ||
            e.clientY < r.top ||
            e.clientY > r.bottom
          )
            close()
        }
      }}
      aria-label={title}
    >
      <div className="dialogHead">
        <h2>{title}</h2>
        <button className="iconBtn" aria-label="Close dialog" onClick={close}>
          <X size={18} />
        </button>
      </div>
      <div className="dialogBody">{children}</div>
    </dialog>
  )
}
export function Field({
  label,
  children,
}: {
  label: string
  children: ReactNode
}) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  )
}
export function Empty({ children }: { children: ReactNode }) {
  return <div className="empty">{children}</div>
}
export function LinkButton({
  children,
  onClick,
}: {
  children: ReactNode
  onClick: () => void
}) {
  return (
    <button className="textBtn" onClick={onClick}>
      {children}
      <ChevronRight size={14} />
    </button>
  )
}
export function timeAgo(date: string) {
  const minutes = Math.max(
    0,
    Math.floor((Date.now() - Date.parse(date)) / 60000),
  )
  return minutes < 1
    ? 'just now'
    : minutes < 60
      ? minutes + 'm ago'
      : minutes < 1440
        ? Math.floor(minutes / 60) + 'h ago'
        : Math.floor(minutes / 1440) + 'd ago'
}
export function Stream({
  events,
  all = false,
}: {
  events: Activity[]
  all?: boolean
}) {
  return (
    <div className="stream">
      {(all ? events : events.slice(0, 4)).map((a) => {
        const style = activityStyle[a.kind]
        const Icon = a.verified ? CheckCircle2 : style.icon
        return (
          <div className="streamRow" key={a.id}>
            <span
              className={'streamIcon ' + (a.verified ? 'green' : style.color)}
            >
              <Icon size={15} />
            </span>
            <div>
              <strong>{a.title}</strong>
              <div className="streamDetail">{a.detail}</div>
            </div>
            <time dateTime={a.date} title={new Date(a.date).toLocaleString()}>
              {timeAgo(a.date)}
            </time>
          </div>
        )
      })}
      {!events.length && (
        <Empty>Workspace activity will appear here as you make changes.</Empty>
      )}
    </div>
  )
}
export function ProjectCard({
  p,
  onClick,
}: {
  p: Project
  onClick: () => void
}) {
  const value = progress(p)
  return (
    <button
      className="projectCard"
      style={{ '--tone': ink[p.color] } as React.CSSProperties}
      onClick={onClick}
    >
      <div className="art">
        <span className="artId">{p.category.toUpperCase()}</span>
        <Blueprint
          color={p.color}
          variant={['amber', 'cyan', 'violet', 'green', 'blue', 'rose'].indexOf(
            p.color,
          )}
        />
        <span className="artCross">+</span>
      </div>
      <div className="cardBody">
        <div className="projectName">
          <h3>{p.name}</h3>
          <ArrowUpRight size={15} />
        </div>
        <p>{p.description || 'No description yet.'}</p>
        <div className="progressLabel">
          <span>Progress</span>
          <b>{value}%</b>
        </div>
        <div className="progressRail">
          <i style={{ width: value + '%' }} />
        </div>
        <div className="cardMeta">
          <Box size={12} />
          {p.items.length} work items{p.archived && ' · Archived'}
        </div>
      </div>
    </button>
  )
}
