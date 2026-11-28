import { useState } from 'react'
import {
  Box,
  Boxes,
  Focus,
  Minus,
  Plus,
  Maximize2,
  Workflow,
  Layers3,
} from 'lucide-react'
import type { Workspace, Color, Activity } from '../shared/domain'
export const ink: Record<Color, string> = {
  amber: '#ffad54',
  cyan: '#5bd4e5',
  violet: '#ae93ff',
  green: '#79d4a4',
  blue: '#7baefa',
  rose: '#f89aaf',
}
const iso = (x: number, y: number, z: number) => [
  116 + (x - y) * 0.91,
  69 + (x + y) * 0.39 - z,
]
const coords = (points: number[][]) =>
  points.map(([x, y, z]) => iso(x, y, z).join(',')).join(' ')
export function Blueprint({
  color,
  variant = 0,
}: {
  color: Color
  variant?: number
}) {
  const stroke = ink[color],
    parts = []
  if (variant % 4 === 0) {
    for (let k = 0; k < 4; k++) {
      const z = k * 9 - 11,
        r = 29 - k * 1.7
      parts.push(
        <g key={k}>
          <polygon
            points={coords([
              [-r, -r, z],
              [r, -r, z],
              [r, r, z],
              [-r, r, z],
            ])}
            fill="#30271f"
          />
          <polygon
            points={coords([
              [-r, r, z],
              [r, r, z],
              [r, r, z - 5],
              [-r, r, z - 5],
            ])}
            fill="#392a1a"
          />
          <polygon
            points={coords([
              [r, -r, z],
              [r, r, z],
              [r, r, z - 5],
              [r, -r, z - 5],
            ])}
            fill="#241f1b"
          />
          {Array.from({ length: 7 }, (_, n) => (
            <polyline
              key={n}
              points={coords([
                [-r + (n * r) / 4, -r, z],
                [-r + (n * r) / 4, r, z],
              ])}
              opacity=".42"
            />
          ))}
        </g>,
      )
    }
  } else if (variant % 4 === 1) {
    for (let k = -4; k <= 4; k++) {
      const a = (k * Math.PI) / 10
      parts.push(
        <ellipse
          key={'lat' + k}
          cx="116"
          cy={55 + Math.sin(a) * 27}
          rx={Math.cos(a) * 36}
          ry={Math.cos(a) * 8}
        />,
      )
    }
    for (let k = 1; k <= 5; k++)
      parts.push(
        <ellipse
          key={k}
          cx="116"
          cy="55"
          rx={k * 7}
          ry="28"
          transform="rotate(-23 116 55)"
          opacity=".7"
        />,
      )
    parts.push(
      <ellipse
        key="orbit"
        cx="116"
        cy="55"
        rx="57"
        ry="14"
        transform="rotate(-27 116 55)"
      />,
    )
  } else if (variant % 4 === 2) {
    const height = (x: number, y: number) =>
      24 * Math.sin(x * 0.087 + y * 0.042) * Math.cos(y * 0.052) + 4
    for (let k = -30; k <= 30; k += 4) {
      for (const flip of [false, true]) {
        const points = []
        for (let j = -30; j <= 30; j += 3) {
          const [x, y] = flip ? [k, j] : [j, k]
          points.push([x, y, height(x, y)])
        }
        parts.push(<polyline key={k + ':' + flip} points={coords(points)} />)
      }
    }
  } else {
    for (let k = 0; k < 7; k++)
      parts.push(
        <ellipse
          key={k}
          cx={88 + k * 9}
          cy={65 - k * 3}
          rx="17"
          ry="27"
          transform={'rotate(-26 ' + (88 + k * 9) + ' ' + (65 - k * 3) + ')'}
        />,
      )
  }
  return (
    <svg viewBox="0 0 230 110" className="blueprint" aria-hidden="true">
      <g stroke={stroke} fill="none" strokeWidth=".9" strokeLinejoin="round">
        {parts}
      </g>
    </svg>
  )
}
export function Spark({ events, color }: { events: Activity[]; color: Color }) {
  const bins = Array.from(
    { length: 12 },
    (_, i) =>
      events.filter((a) => {
        const age = Date.now() - Date.parse(a.date)
        return age >= (11 - i) * 43200000 && age < (12 - i) * 43200000
      }).length,
  )
  let total = 0
  const vals = bins.map((n) => (total += n))
  const pts = vals
    .map((v, i) => i * 5 + ',' + (20 - (v / Math.max(1, total)) * 15))
    .join(' ')
  return (
    <svg
      className="spark"
      aria-label="Cumulative activity in the last six days"
      viewBox="0 0 56 24"
    >
      <polyline
        points={pts}
        stroke={ink[color]}
        fill="none"
        strokeWidth="1.5"
      />
    </svg>
  )
}
export function Graph({
  w,
  open,
  expand,
  large = false,
}: {
  w: Workspace
  open: (type: 'project' | 'component', id: string) => void
  expand: () => void
  large?: boolean
}) {
  const [zoom, setZoom] = useState(1)
  const projects = w.projects.filter((p) => !p.archived),
    cs = w.components
  const left = projects.filter((_, i) => i % 2 === 0),
    right = projects.filter((_, i) => i % 2 === 1)
  const height = Math.max(
    235,
    Math.max(left.length, right.length, cs.length) * 66 + 22,
  )
  const ypos = (i: number, count: number) => (height * (i + 1)) / (count + 1)
  const projectNodes = [
    ...left.map((p, i) => ({
      id: p.id,
      name: p.name,
      color: ink[p.color],
      x: 99,
      y: ypos(i, left.length),
      type: 'project' as const,
    })),
    ...right.map((p, i) => ({
      id: p.id,
      name: p.name,
      color: ink[p.color],
      x: 524,
      y: ypos(i, right.length),
      type: 'project' as const,
    })),
  ]
  const componentNodes = cs.map((c, i) => ({
    id: c.id,
    name: c.name,
    color: '#9ba8ba',
    x: 312,
    y: ypos(i, cs.length),
    type: 'component' as const,
  }))
  const links: {
    a: (typeof projectNodes)[number] | (typeof componentNodes)[number]
    b: (typeof projectNodes)[number] | (typeof componentNodes)[number]
    direct: boolean
  }[] = []
  cs.forEach((c, i) =>
    c.projects.forEach((id) => {
      const p = projectNodes.find((p) => p.id === id)
      if (p) links.push({ a: p, b: componentNodes[i], direct: false })
    }),
  )
  projects.forEach((p) =>
    p.depends.forEach((id) => {
      const a = projectNodes.find((x) => x.id === p.id),
        b = projectNodes.find((x) => x.id === id)
      if (a && b) links.push({ a, b, direct: true })
    }),
  )
  return (
    <section className={'panel graphPanel ' + (large ? 'largeGraph' : '')}>
      <div className="panelHead">
        <div className="sectionTitle">
          <Workflow size={16} />
          <h2>Architecture map</h2>
        </div>
        {!large && (
          <button
            className="iconBtn"
            title="Expand architecture map"
            onClick={expand}
          >
            <Maximize2 size={15} />
          </button>
        )}
      </div>
      <div className="graphCanvas">
        <div className="graphTag">
          <i />
          DEPENDENCY GRAPH
        </div>
        {projectNodes.length + cs.length === 0 ? (
          <p className="empty">
            Add a project or component to map its relationships.
          </p>
        ) : (
          <div className="svgScroll">
            <svg
              role="group"
              aria-label="Interactive project and component dependencies"
              viewBox={'0 0 624 ' + height}
              style={{
                width: zoom * 100 + '%',
                minWidth: zoom * 425 + 'px',
                height: large ? Math.max(325, height) * zoom : height * zoom,
              }}
            >
              <defs>
                <marker
                  id="arrow"
                  viewBox="0 0 10 10"
                  refX="9"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto"
                >
                  <path d="M 0 0 L 10 5 L 0 10" fill="#afb8c4" />
                </marker>
              </defs>
              {links.map(({ a, b, direct }, i) => {
                const dir = a.x <= b.x ? 1 : -1
                const x1 = a.x + dir * 66,
                  x2 = b.x - dir * 66
                return (
                  <g key={i}>
                    <path
                      d={
                        'M' +
                        x1 +
                        ' ' +
                        a.y +
                        ' C' +
                        (x1 + dir * 39) +
                        ' ' +
                        a.y +
                        ' ' +
                        (x2 - dir * 39) +
                        ' ' +
                        b.y +
                        ' ' +
                        x2 +
                        ' ' +
                        b.y
                      }
                      fill="none"
                      stroke={a.color}
                      opacity=".68"
                      strokeWidth="1.45"
                      strokeDasharray={direct ? '4 3' : undefined}
                      markerEnd={direct ? 'url(#arrow)' : undefined}
                    />
                    <circle cx={x1} cy={a.y} r="3" fill={a.color} />
                    <circle cx={x2} cy={b.y} r="2.6" fill={a.color} />
                  </g>
                )
              })}
              {[...projectNodes, ...componentNodes].map((n) => {
                const Icon = n.type === 'project' ? Box : Layers3
                return (
                  <g
                    key={n.type + n.id}
                    role="button"
                    tabIndex={0}
                    aria-label={'Open ' + n.name}
                    onClick={() => open(n.type, n.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        open(n.type, n.id)
                      }
                    }}
                    className="graphNode"
                  >
                    <rect
                      x={n.x - 66}
                      y={n.y - 19}
                      width="132"
                      height="38"
                      rx="5"
                      fill={n.type === 'component' ? '#20232a' : '#20211f'}
                      stroke={n.color}
                      strokeOpacity=".55"
                    />
                    <rect
                      x={n.x - 56}
                      y={n.y - 9}
                      width="18"
                      height="18"
                      rx="3"
                      fill={n.color}
                      opacity=".12"
                    />
                    <Icon
                      x={n.x - 54}
                      y={n.y - 7}
                      width="14"
                      height="14"
                      color={n.color}
                    />
                    <text
                      x={n.x - 29}
                      y={n.y + 4}
                      fill="#e2e3e5"
                      fontSize="12"
                      fontWeight="600"
                    >
                      {n.name.length > 13 ? n.name.slice(0, 12) + '…' : n.name}
                    </text>
                    <title>{n.name}</title>
                  </g>
                )
              })}
            </svg>
          </div>
        )}
        <div className="graphTools">
          <button
            title="Zoom out"
            onClick={() => setZoom(Math.max(0.7, zoom - 0.15))}
          >
            <Minus size={13} />
          </button>
          <button
            title="Zoom in"
            onClick={() => setZoom(Math.min(2, zoom + 0.15))}
          >
            <Plus size={13} />
          </button>
          <button title="Reset graph zoom" onClick={() => setZoom(1)}>
            <Focus size={13} />
          </button>
        </div>
      </div>
      <div className="graphFoot">
        <span>
          <Box size={11} />
          Project
        </span>
        <span>
          <Boxes size={12} />
          Shared component
        </span>
        <small>{links.length} connections</small>
      </div>
    </section>
  )
}
