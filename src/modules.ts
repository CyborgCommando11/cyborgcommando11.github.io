import {
  LayoutDashboard,
  FolderKanban,
  Lightbulb,
  BookOpen,
  GitFork,
  Workflow,
  FileBarChart2,
  Settings2,
  Box,
  Activity,
  Component,
  BookMarked,
} from 'lucide-react'
export const modules = [
  {
    id: 'Overview',
    icon: LayoutDashboard,
    section: 'Workspace',
    title: 'Workspace overview',
    description:
      'Project health, architecture, and engineering activity at a glance.',
  },
  {
    id: 'Projects',
    icon: FolderKanban,
    section: 'Workspace',
    title: 'Project portfolio',
    description:
      'Manage your projects, delivery evidence, and development milestones.',
  },
  {
    id: 'Ideas',
    icon: Lightbulb,
    section: 'Intelligence',
    title: 'Idea lab',
    description:
      'Develop experimental ideas into reviewable implementation roadmaps.',
  },
  {
    id: 'Research',
    icon: BookOpen,
    section: 'Intelligence',
    title: 'Research library',
    description:
      'Collect sources, compare technologies, and document implementation decisions.',
  },
  {
    id: 'Repositories',
    icon: GitFork,
    section: 'Intelligence',
    title: 'Repository intelligence',
    description:
      'Inspect read-only GitHub snapshots and identify reusable code.',
  },
  {
    id: 'Architecture',
    icon: Workflow,
    section: 'Intelligence',
    title: 'Architecture map',
    description:
      'Explore dependencies and the components shared across projects.',
  },
  {
    id: 'Reports',
    icon: FileBarChart2,
    section: 'Workspace tools',
    title: 'Project reports',
    description:
      'Review evidence and export a daily or weekly engineering report.',
  },
  {
    id: 'Settings',
    icon: Settings2,
    section: 'Workspace tools',
    title: 'Workspace settings',
    description:
      'Configure your workspace, reporting template, and portfolio view.',
  },
] as const
export type Page = (typeof modules)[number]['id']
export const activityStyle = {
  project: { icon: Box, color: 'amber' },
  research: { icon: BookMarked, color: 'violet' },
  component: { icon: Component, color: 'cyan' },
  idea: { icon: Lightbulb, color: 'green' },
  repository: { icon: GitFork, color: 'blue' },
  report: { icon: Activity, color: 'rose' },
} as const
