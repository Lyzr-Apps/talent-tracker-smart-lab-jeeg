'use client'

import React, { useState, useEffect, useCallback, useRef } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { uploadAndTrainDocument, getDocuments, deleteDocuments } from '@/lib/ragKnowledgeBase'
import { cn } from '@/lib/utils'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Switch } from '@/components/ui/switch'
import { Skeleton } from '@/components/ui/skeleton'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import {
  HiOutlineSquares2X2,
  HiOutlineMagnifyingGlass,
  HiOutlineUserGroup,
  HiOutlineChevronLeft,
  HiOutlineChevronRight,
  HiOutlineChevronDown,
  HiOutlineChevronUp,
  HiOutlinePlus,
  HiOutlineXMark,
  HiOutlineDocumentArrowUp,
  HiOutlineTrash,
  HiOutlineArrowPath,
  HiOutlineStar,
  HiOutlineCheckCircle,
  HiOutlineBriefcase,
  HiOutlineUserCircle,
  HiOutlineSparkles,
  HiOutlineFunnel,
  HiOutlineInformationCircle,
  HiOutlineBars3,
  HiOutlineDocumentText,
  HiOutlineClock,
} from 'react-icons/hi2'

// ============================================================
// Constants
// ============================================================
const AGENT_ID = '699ebb107993f7359c99725a'
const RAG_ID = '699ebaecb45a5c2df190a1ea'
const STORAGE_KEY = 'talentmatch_history'

// ============================================================
// Types
// ============================================================
interface Recommendation {
  member_name: string
  current_role: string
  match_score: number
  matching_skills: string[]
  availability_status: string
  reasoning: string
}

interface AgentResult {
  recommendations: Recommendation[]
  summary: string
  total_matches_found: number
  search_criteria: string
}

interface SearchQuery {
  projectName: string
  industry: string
  skills: string[]
  experienceLevel: string
  teamSize: number
  startDate: string
  endDate: string
  specialNotes: string
}

interface HistoryEntry {
  id: string
  timestamp: string
  query: SearchQuery
  result: AgentResult
}

interface KBDocument {
  fileName: string
  fileType?: string
  status?: string
  uploadedAt?: string
}

type Screen = 'dashboard' | 'new-match' | 'team-profiles' | 'history'

// ============================================================
// Sample Data
// ============================================================
const SAMPLE_HISTORY: HistoryEntry[] = [
  {
    id: 'sample-1',
    timestamp: '2026-02-23T10:30:00.000Z',
    query: {
      projectName: 'Cloud Migration Platform',
      industry: 'Technology',
      skills: ['AWS', 'Terraform', 'Python', 'Docker'],
      experienceLevel: 'Senior',
      teamSize: 3,
      startDate: '2026-03-01',
      endDate: '2026-06-30',
      specialNotes: 'Prior cloud migration experience preferred',
    },
    result: {
      recommendations: [
        {
          member_name: 'Elena Vasquez',
          current_role: 'Senior Cloud Architect',
          match_score: 94,
          matching_skills: ['AWS', 'Terraform', 'Docker'],
          availability_status: 'Available',
          reasoning: 'Elena has 8 years of cloud architecture experience with deep AWS expertise and has led 3 large-scale migration projects. Her Terraform proficiency and Docker containerization skills make her an ideal fit for infrastructure-as-code driven migration work.',
        },
        {
          member_name: 'Marcus Chen',
          current_role: 'DevOps Engineer',
          match_score: 87,
          matching_skills: ['Terraform', 'Docker', 'Python'],
          availability_status: 'Available',
          reasoning: 'Marcus specializes in infrastructure-as-code with Terraform and has strong containerization skills. He has automated CI/CD pipelines for multiple cloud-native applications.',
        },
        {
          member_name: 'Sarah Okonkwo',
          current_role: 'Full Stack Developer',
          match_score: 72,
          matching_skills: ['Python', 'AWS'],
          availability_status: 'Partially Available',
          reasoning: 'Sarah has backend Python expertise and AWS experience, but is currently on a part-time engagement ending mid-March.',
        },
      ],
      summary: 'Found 3 strong candidates for the Cloud Migration Platform project. Elena Vasquez is the top recommendation with a 94% match score, followed by Marcus Chen at 87%.',
      total_matches_found: 3,
      search_criteria: 'Cloud migration with AWS, Terraform, Python, Docker expertise at Senior level',
    },
  },
  {
    id: 'sample-2',
    timestamp: '2026-02-18T14:15:00.000Z',
    query: {
      projectName: 'Healthcare Analytics Dashboard',
      industry: 'Healthcare',
      skills: ['React', 'D3.js', 'TypeScript', 'PostgreSQL'],
      experienceLevel: 'Mid',
      teamSize: 2,
      startDate: '2026-03-15',
      endDate: '2026-05-15',
      specialNotes: 'HIPAA compliance knowledge a plus',
    },
    result: {
      recommendations: [
        {
          member_name: 'James Liu',
          current_role: 'Frontend Developer',
          match_score: 89,
          matching_skills: ['React', 'D3.js', 'TypeScript'],
          availability_status: 'Available',
          reasoning: 'James has extensive data visualization experience with D3.js and React, and has worked on 2 healthcare projects before with HIPAA-compliant data handling.',
        },
        {
          member_name: 'Priya Sharma',
          current_role: 'Data Engineer',
          match_score: 78,
          matching_skills: ['PostgreSQL', 'TypeScript'],
          availability_status: 'Available',
          reasoning: 'Priya has strong database skills and TypeScript experience. She previously built analytics pipelines for a hospital network.',
        },
      ],
      summary: 'Found 2 well-matched candidates for the Healthcare Analytics Dashboard. James Liu leads with strong frontend visualization skills.',
      total_matches_found: 2,
      search_criteria: 'Healthcare analytics with React, D3.js, TypeScript, PostgreSQL at Mid level',
    },
  },
  {
    id: 'sample-3',
    timestamp: '2026-02-12T09:00:00.000Z',
    query: {
      projectName: 'FinTech Mobile App',
      industry: 'Finance',
      skills: ['React Native', 'Node.js', 'GraphQL'],
      experienceLevel: 'Lead',
      teamSize: 4,
      startDate: '2026-04-01',
      endDate: '2026-09-30',
      specialNotes: 'Mobile-first approach, PCI DSS awareness needed',
    },
    result: {
      recommendations: [
        {
          member_name: 'David Park',
          current_role: 'Lead Mobile Developer',
          match_score: 91,
          matching_skills: ['React Native', 'Node.js', 'GraphQL'],
          availability_status: 'Partially Available',
          reasoning: 'David is a mobile development lead with 6 years React Native experience and has built 3 fintech apps. Currently wrapping up another project by end of March.',
        },
      ],
      summary: 'Found 1 strong match for the FinTech Mobile App project. David Park has excellent mobile development leadership experience with fintech domain knowledge.',
      total_matches_found: 1,
      search_criteria: 'FinTech mobile development with React Native, Node.js, GraphQL at Lead level',
    },
  },
]

// ============================================================
// Helpers
// ============================================================
function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## '))
          return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# '))
          return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* '))
          return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line))
          return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm leading-relaxed">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part
  )
}

function getScoreColor(score: number): string {
  if (score >= 70) return 'bg-green-100 text-green-800 border-green-300'
  if (score >= 40) return 'bg-amber-100 text-amber-800 border-amber-300'
  return 'bg-red-100 text-red-800 border-red-300'
}

function getScoreBarColor(score: number): string {
  if (score >= 70) return 'bg-green-500'
  if (score >= 40) return 'bg-amber-500'
  return 'bg-red-500'
}

function getAvailabilityColor(status: string): string {
  const s = (status || '').toLowerCase()
  if (s.includes('available') && !s.includes('partially')) return 'bg-green-500'
  if (s.includes('partially')) return 'bg-amber-500'
  return 'bg-red-500'
}

function getAvailabilityBadge(status: string): string {
  const s = (status || '').toLowerCase()
  if (s.includes('available') && !s.includes('partially')) return 'border-green-300 bg-green-50 text-green-700'
  if (s.includes('partially')) return 'border-amber-300 bg-amber-50 text-amber-700'
  return 'border-red-300 bg-red-50 text-red-700'
}

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 9)
}

function formatDate(dateStr: string): string {
  try {
    return new Date(dateStr).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })
  } catch {
    return dateStr
  }
}

function parseAgentResult(rawResult: unknown): AgentResult | null {
  let parsed = rawResult
  if (typeof parsed === 'string') {
    try {
      parsed = JSON.parse(parsed)
    } catch {
      return null
    }
  }
  if (!parsed || typeof parsed !== 'object') return null
  const obj = parsed as Record<string, unknown>
  return {
    recommendations: Array.isArray(obj.recommendations) ? obj.recommendations : [],
    summary: typeof obj.summary === 'string' ? obj.summary : '',
    total_matches_found: typeof obj.total_matches_found === 'number' ? obj.total_matches_found : 0,
    search_criteria: typeof obj.search_criteria === 'string' ? obj.search_criteria : '',
  }
}

// ============================================================
// ErrorBoundary
// ============================================================
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button
              onClick={() => this.setState({ hasError: false, error: '' })}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm"
            >
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ============================================================
// Lists
// ============================================================
const INDUSTRIES = [
  'Technology',
  'Healthcare',
  'Finance',
  'Education',
  'Retail',
  'Manufacturing',
  'Legal',
  'Consulting',
  'Other',
]

const EXPERIENCE_LEVELS = ['Junior', 'Mid', 'Senior', 'Lead']

// ============================================================
// Sidebar
// ============================================================
function Sidebar({
  currentScreen,
  onNavigate,
  collapsed,
  onToggle,
}: {
  currentScreen: Screen
  onNavigate: (s: Screen) => void
  collapsed: boolean
  onToggle: () => void
}) {
  const navItems: { id: Screen; label: string; icon: React.ReactNode }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: <HiOutlineSquares2X2 className="w-5 h-5" /> },
    { id: 'new-match', label: 'New Project Match', icon: <HiOutlineMagnifyingGlass className="w-5 h-5" /> },
    { id: 'team-profiles', label: 'Team Profiles', icon: <HiOutlineUserGroup className="w-5 h-5" /> },
    { id: 'history', label: 'Allocation History', icon: <HiOutlineClock className="w-5 h-5" /> },
  ]

  return (
    <div
      className={cn(
        'h-full bg-card border-r border-border/30 flex flex-col transition-all duration-300 shadow-sm',
        collapsed ? 'w-16' : 'w-64'
      )}
    >
      <div className="p-4 flex items-center justify-between border-b border-border/20">
        {!collapsed && (
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
              <HiOutlineBriefcase className="w-4 h-4 text-primary-foreground" />
            </div>
            <span className="font-semibold text-foreground tracking-wide text-sm">TalentMatch</span>
          </div>
        )}
        {collapsed && (
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center mx-auto">
            <HiOutlineBriefcase className="w-4 h-4 text-primary-foreground" />
          </div>
        )}
        {!collapsed && (
          <button
            onClick={onToggle}
            className="p-1.5 rounded-md hover:bg-muted transition-colors text-muted-foreground"
          >
            <HiOutlineChevronLeft className="w-4 h-4" />
          </button>
        )}
      </div>
      {collapsed && (
        <div className="px-2 pt-2">
          <button
            onClick={onToggle}
            className="w-full p-1.5 rounded-md hover:bg-muted transition-colors text-muted-foreground flex justify-center"
          >
            <HiOutlineChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
      <nav className="flex-1 p-2 space-y-1">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => onNavigate(item.id)}
            className={cn(
              'w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all duration-200',
              currentScreen === item.id
                ? 'bg-primary text-primary-foreground shadow-md'
                : 'text-muted-foreground hover:bg-muted hover:text-foreground'
            )}
            title={collapsed ? item.label : undefined}
          >
            {item.icon}
            {!collapsed && <span className="tracking-wide">{item.label}</span>}
          </button>
        ))}
      </nav>
      <div className="p-3 border-t border-border/20">
        <div className={cn('flex items-center gap-2', collapsed ? 'justify-center' : 'px-2')}>
          <HiOutlineSparkles className="w-4 h-4 text-accent flex-shrink-0" />
          {!collapsed && <span className="text-xs text-muted-foreground">AI-Powered Matching</span>}
        </div>
      </div>
    </div>
  )
}

// ============================================================
// Header
// ============================================================
function AppHeader({
  screenTitle,
  sampleData,
  onSampleDataToggle,
  onMobileMenu,
}: {
  screenTitle: string
  sampleData: boolean
  onSampleDataToggle: (v: boolean) => void
  onMobileMenu: () => void
}) {
  return (
    <header className="h-14 border-b border-border/20 bg-card/80 backdrop-blur-sm flex items-center justify-between px-4 md:px-6 shadow-sm">
      <div className="flex items-center gap-3">
        <button onClick={onMobileMenu} className="md:hidden p-1.5 rounded-md hover:bg-muted">
          <HiOutlineBars3 className="w-5 h-5 text-foreground" />
        </button>
        <h1 className="text-base font-semibold text-foreground tracking-wide">{screenTitle}</h1>
      </div>
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground cursor-pointer hidden sm:inline">
            Sample Data
          </Label>
          <Switch
            id="sample-toggle"
            checked={sampleData}
            onCheckedChange={onSampleDataToggle}
          />
        </div>
        <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center">
          <HiOutlineUserCircle className="w-5 h-5 text-primary" />
        </div>
      </div>
    </header>
  )
}

// ============================================================
// StatCard
// ============================================================
function StatCard({
  icon,
  title,
  value,
  subtitle,
}: {
  icon: React.ReactNode
  title: string
  value: string | number
  subtitle?: string
}) {
  return (
    <Card className="shadow-md hover:shadow-lg transition-shadow duration-300">
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <div className="space-y-2">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{title}</p>
            <p className="text-2xl font-semibold text-foreground">{value}</p>
            {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
          </div>
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
            {icon}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// ============================================================
// RecommendationCard
// ============================================================
function RecommendationCard({
  rec,
  expanded,
  onToggle,
}: {
  rec: Recommendation
  expanded: boolean
  onToggle: () => void
}) {
  const score = typeof rec.match_score === 'number' ? rec.match_score : 0
  const skills = Array.isArray(rec.matching_skills) ? rec.matching_skills : []

  return (
    <Card className="shadow-md hover:shadow-lg transition-all duration-300">
      <CardContent className="p-5">
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary/15 flex items-center justify-center flex-shrink-0">
              <span className="text-sm font-semibold text-primary">
                {(rec.member_name || 'U')[0].toUpperCase()}
              </span>
            </div>
            <div className="min-w-0">
              <h3 className="font-semibold text-foreground text-sm">{rec.member_name || 'Unknown'}</h3>
              <p className="text-xs text-muted-foreground">{rec.current_role || 'No role specified'}</p>
            </div>
          </div>
          <div className={cn('px-3 py-1 rounded-full text-sm font-semibold border flex-shrink-0', getScoreColor(score))}>
            {score}%
          </div>
        </div>

        <div className="mb-3">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs text-muted-foreground">Match Score</span>
            <span className="text-xs font-medium">{score}%</span>
          </div>
          <div className="w-full h-2 rounded-full bg-muted overflow-hidden">
            <div
              className={cn('h-full rounded-full transition-all duration-500', getScoreBarColor(score))}
              style={{ width: `${score}%` }}
            />
          </div>
        </div>

        <div className="flex items-center gap-2 mb-3">
          <div className={cn('w-2 h-2 rounded-full flex-shrink-0', getAvailabilityColor(rec.availability_status || ''))} />
          <Badge variant="outline" className={cn('text-xs', getAvailabilityBadge(rec.availability_status || ''))}>
            {rec.availability_status || 'Unknown'}
          </Badge>
        </div>

        {skills.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-3">
            {skills.map((skill, idx) => (
              <Badge key={idx} variant="secondary" className="text-xs px-2 py-0.5">
                {skill}
              </Badge>
            ))}
          </div>
        )}

        <button
          onClick={onToggle}
          className="flex items-center gap-1 text-xs text-primary hover:text-primary/80 transition-colors font-medium"
        >
          {expanded ? <HiOutlineChevronUp className="w-3 h-3" /> : <HiOutlineChevronDown className="w-3 h-3" />}
          {expanded ? 'Hide Reasoning' : 'Show Reasoning'}
        </button>
        {expanded && rec.reasoning && (
          <div className="mt-3 p-3 bg-muted/50 rounded-lg border border-border/30">
            {renderMarkdown(rec.reasoning)}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

// ============================================================
// Dashboard Screen
// ============================================================
function DashboardScreen({
  history,
  onNavigate,
}: {
  history: HistoryEntry[]
  onNavigate: (s: Screen) => void
}) {
  const totalProjects = history.length
  const allRecs = history.flatMap((h) =>
    Array.isArray(h?.result?.recommendations) ? h.result.recommendations : []
  )
  const uniqueMembers = new Set(allRecs.map((r) => r?.member_name).filter(Boolean)).size
  const avgScore =
    allRecs.length > 0
      ? Math.round(
          allRecs.reduce((sum, r) => sum + (typeof r?.match_score === 'number' ? r.match_score : 0), 0) /
            allRecs.length
        )
      : 0

  const recentHistory = history.slice(0, 5)

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatCard
          icon={<HiOutlineBriefcase className="w-5 h-5 text-primary" />}
          title="Projects Matched"
          value={totalProjects}
          subtitle="All-time project queries"
        />
        <StatCard
          icon={<HiOutlineUserGroup className="w-5 h-5 text-primary" />}
          title="Members Utilized"
          value={uniqueMembers}
          subtitle="Unique recommendations"
        />
        <StatCard
          icon={<HiOutlineStar className="w-5 h-5 text-primary" />}
          title="Avg Match Score"
          value={avgScore > 0 ? `${avgScore}%` : '--'}
          subtitle="Across all recommendations"
        />
      </div>

      <Card className="shadow-md">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">Recent Allocations</CardTitle>
            <Button variant="outline" size="sm" onClick={() => onNavigate('history')} className="text-xs">
              View All
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {recentHistory.length === 0 ? (
            <div className="text-center py-8">
              <HiOutlineInformationCircle className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
              <p className="text-sm text-muted-foreground mb-1">No allocations yet</p>
              <p className="text-xs text-muted-foreground">Start a project match to see results here</p>
            </div>
          ) : (
            <div className="space-y-3">
              {recentHistory.map((entry) => {
                const topRec =
                  Array.isArray(entry?.result?.recommendations) && entry.result.recommendations.length > 0
                    ? entry.result.recommendations[0]
                    : null
                return (
                  <div
                    key={entry.id}
                    className="flex items-center justify-between p-3 rounded-lg bg-muted/30 border border-border/20 hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                        <HiOutlineBriefcase className="w-4 h-4 text-primary" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">
                          {entry?.query?.projectName || 'Unnamed Project'}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {topRec ? topRec.member_name : 'No match'} | {formatDate(entry.timestamp)}
                        </p>
                      </div>
                    </div>
                    {topRec && (
                      <Badge
                        variant="outline"
                        className={cn('text-xs flex-shrink-0 ml-2', getScoreColor(topRec?.match_score ?? 0))}
                      >
                        {topRec?.match_score ?? 0}%
                      </Badge>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="shadow-md bg-primary/5 border-primary/20">
        <CardContent className="p-6 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="text-center md:text-left">
            <h3 className="font-semibold text-foreground mb-1">Start a New Project Match</h3>
            <p className="text-sm text-muted-foreground">
              Find the best team members for your next project using AI-powered matching
            </p>
          </div>
          <Button onClick={() => onNavigate('new-match')} className="gap-2 shadow-md">
            <HiOutlineMagnifyingGlass className="w-4 h-4" />
            New Project Match
          </Button>
        </CardContent>
      </Card>

      <Card className="shadow-sm border-border/20">
        <CardContent className="p-4">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <HiOutlineSparkles className="w-3.5 h-3.5 text-accent" />
            <span>
              Powered by <span className="font-medium text-foreground">Team Match Advisor Agent</span>
            </span>
            <span className="mx-1">|</span>
            <span>Agent ID: {AGENT_ID.slice(0, 8)}...</span>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

// ============================================================
// New Project Match Screen
// ============================================================
function NewMatchScreen({ onSaveResult }: { onSaveResult: (entry: HistoryEntry) => void }) {
  const [formData, setFormData] = useState<SearchQuery>({
    projectName: '',
    industry: '',
    skills: [],
    experienceLevel: '',
    teamSize: 1,
    startDate: '',
    endDate: '',
    specialNotes: '',
  })
  const [skillInput, setSkillInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<AgentResult | null>(null)
  const [error, setError] = useState('')
  const [expandedCards, setExpandedCards] = useState<Set<number>>(new Set())
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  const handleAddSkill = () => {
    const trimmed = skillInput.trim()
    if (trimmed && !formData.skills.includes(trimmed)) {
      setFormData((prev) => ({ ...prev, skills: [...prev.skills, trimmed] }))
      setSkillInput('')
    }
  }

  const handleRemoveSkill = (skill: string) => {
    setFormData((prev) => ({ ...prev, skills: prev.skills.filter((s) => s !== skill) }))
  }

  const handleSkillKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      handleAddSkill()
    }
  }

  const handleSubmit = async () => {
    if (!formData.projectName.trim()) {
      setError('Please provide a project name')
      return
    }
    if (formData.skills.length === 0) {
      setError('Please add at least one required skill')
      return
    }
    setError('')
    setLoading(true)
    setResult(null)
    setActiveAgentId(AGENT_ID)

    const message = `Project Requirements:
- Project Name: ${formData.projectName}
- Client Industry: ${formData.industry || 'Not specified'}
- Required Skills: ${formData.skills.join(', ')}
- Experience Level: ${formData.experienceLevel || 'Not specified'}
- Team Size Needed: ${formData.teamSize}
- Timeline: ${formData.startDate || 'TBD'} to ${formData.endDate || 'TBD'}
- Special Notes: ${formData.specialNotes || 'None'}

Please analyze these requirements against the team profiles in the knowledge base and provide ranked recommendations.`

    try {
      const agentResult = await callAIAgent(message, AGENT_ID)
      setActiveAgentId(null)

      if (agentResult.success) {
        const parsed = parseAgentResult(agentResult?.response?.result)
        if (parsed) {
          setResult(parsed)
          const entry: HistoryEntry = {
            id: generateId(),
            timestamp: new Date().toISOString(),
            query: { ...formData },
            result: parsed,
          }
          onSaveResult(entry)
        } else {
          setError('Could not parse agent response. Please ensure your knowledge base has team profiles uploaded.')
        }
      } else {
        setError('Agent call failed. Please check your knowledge base has team profiles uploaded.')
      }
    } catch (err) {
      setActiveAgentId(null)
      setError('Network error. Please try again.')
    }
    setLoading(false)
  }

  const handleReset = () => {
    setFormData({
      projectName: '',
      industry: '',
      skills: [],
      experienceLevel: '',
      teamSize: 1,
      startDate: '',
      endDate: '',
      specialNotes: '',
    })
    setResult(null)
    setError('')
    setExpandedCards(new Set())
    setSkillInput('')
  }

  const toggleCard = (idx: number) => {
    setExpandedCards((prev) => {
      const next = new Set(prev)
      if (next.has(idx)) next.delete(idx)
      else next.add(idx)
      return next
    })
  }

  return (
    <div className="space-y-6">
      {!result && (
        <Card className="shadow-md">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <HiOutlineMagnifyingGlass className="w-5 h-5 text-primary" />
              Project Requirements
            </CardTitle>
            <CardDescription className="text-xs">
              Describe your project needs and the AI agent will match the best team members from the knowledge base.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="project-name" className="text-xs font-medium">
                  Project Name *
                </Label>
                <Input
                  id="project-name"
                  placeholder="e.g., Cloud Migration Platform"
                  value={formData.projectName}
                  onChange={(e) => setFormData((prev) => ({ ...prev, projectName: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="industry" className="text-xs font-medium">
                  Client Industry
                </Label>
                <Select
                  value={formData.industry}
                  onValueChange={(v) => setFormData((prev) => ({ ...prev, industry: v }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select industry" />
                  </SelectTrigger>
                  <SelectContent>
                    {INDUSTRIES.map((ind) => (
                      <SelectItem key={ind} value={ind}>
                        {ind}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Required Skills *</Label>
              <div className="flex gap-2">
                <Input
                  placeholder="Type a skill and press Enter"
                  value={skillInput}
                  onChange={(e) => setSkillInput(e.target.value)}
                  onKeyDown={handleSkillKeyDown}
                  className="flex-1"
                />
                <Button variant="outline" size="sm" onClick={handleAddSkill} className="gap-1">
                  <HiOutlinePlus className="w-3 h-3" /> Add
                </Button>
              </div>
              {formData.skills.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {formData.skills.map((skill) => (
                    <Badge key={skill} variant="secondary" className="gap-1 pr-1">
                      {skill}
                      <button
                        onClick={() => handleRemoveSkill(skill)}
                        className="ml-0.5 p-0.5 rounded hover:bg-muted-foreground/20"
                      >
                        <HiOutlineXMark className="w-3 h-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="experience" className="text-xs font-medium">
                  Experience Level
                </Label>
                <Select
                  value={formData.experienceLevel}
                  onValueChange={(v) => setFormData((prev) => ({ ...prev, experienceLevel: v }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select level" />
                  </SelectTrigger>
                  <SelectContent>
                    {EXPERIENCE_LEVELS.map((level) => (
                      <SelectItem key={level} value={level}>
                        {level}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="team-size" className="text-xs font-medium">
                  Team Size Needed
                </Label>
                <Input
                  id="team-size"
                  type="number"
                  min={1}
                  max={50}
                  value={formData.teamSize}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, teamSize: parseInt(e.target.value) || 1 }))
                  }
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="start-date" className="text-xs font-medium">
                  Start Date
                </Label>
                <Input
                  id="start-date"
                  type="date"
                  value={formData.startDate}
                  onChange={(e) => setFormData((prev) => ({ ...prev, startDate: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="end-date" className="text-xs font-medium">
                  End Date
                </Label>
                <Input
                  id="end-date"
                  type="date"
                  value={formData.endDate}
                  onChange={(e) => setFormData((prev) => ({ ...prev, endDate: e.target.value }))}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="notes" className="text-xs font-medium">
                Special Notes
              </Label>
              <Textarea
                id="notes"
                placeholder="Any additional requirements, preferences, or constraints..."
                value={formData.specialNotes}
                onChange={(e) => setFormData((prev) => ({ ...prev, specialNotes: e.target.value }))}
                rows={3}
              />
            </div>

            {error && (
              <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-sm text-destructive">
                {error}
              </div>
            )}

            <Button onClick={handleSubmit} disabled={loading} className="w-full gap-2 shadow-md">
              {loading ? (
                <>
                  <HiOutlineArrowPath className="w-4 h-4 animate-spin" />
                  Analyzing team profiles...
                </>
              ) : (
                <>
                  <HiOutlineMagnifyingGlass className="w-4 h-4" />
                  Find Best Match
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      )}

      {loading && !result && (
        <div className="space-y-4">
          <Card className="shadow-md">
            <CardContent className="p-5">
              <Skeleton className="h-4 w-3/4 mb-3" />
              <Skeleton className="h-3 w-full mb-2" />
              <Skeleton className="h-3 w-5/6" />
            </CardContent>
          </Card>
          {[1, 2, 3].map((i) => (
            <Card key={i} className="shadow-md">
              <CardContent className="p-5">
                <div className="flex items-center gap-3 mb-4">
                  <Skeleton className="w-10 h-10 rounded-full" />
                  <div className="space-y-2 flex-1">
                    <Skeleton className="h-4 w-1/3" />
                    <Skeleton className="h-3 w-1/4" />
                  </div>
                  <Skeleton className="h-8 w-16 rounded-full" />
                </div>
                <Skeleton className="h-2 w-full mb-3" />
                <div className="flex gap-2">
                  <Skeleton className="h-5 w-16 rounded" />
                  <Skeleton className="h-5 w-20 rounded" />
                  <Skeleton className="h-5 w-14 rounded" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {result && (
        <div className="space-y-4">
          <Card className="shadow-md bg-primary/5 border-primary/20">
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold text-foreground flex items-center gap-2">
                  <HiOutlineCheckCircle className="w-5 h-5 text-green-600" />
                  Match Results
                </h3>
                <Badge variant="outline" className="text-xs">
                  {result.total_matches_found} {result.total_matches_found === 1 ? 'match' : 'matches'} found
                </Badge>
              </div>
              {result.summary && (
                <div className="text-sm text-muted-foreground">{renderMarkdown(result.summary)}</div>
              )}
              {result.search_criteria && (
                <p className="text-xs text-muted-foreground mt-2 italic">Search: {result.search_criteria}</p>
              )}
            </CardContent>
          </Card>

          {Array.isArray(result.recommendations) && result.recommendations.length > 0 ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {result.recommendations.map((rec, idx) => (
                <RecommendationCard
                  key={idx}
                  rec={rec}
                  expanded={expandedCards.has(idx)}
                  onToggle={() => toggleCard(idx)}
                />
              ))}
            </div>
          ) : (
            <Card className="shadow-md">
              <CardContent className="p-8 text-center">
                <HiOutlineInformationCircle className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                <p className="text-sm text-muted-foreground">No strong matches found for these requirements.</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Try adjusting skills or experience level, or upload more team profiles.
                </p>
              </CardContent>
            </Card>
          )}

          <div className="flex justify-center">
            <Button variant="outline" onClick={handleReset} className="gap-2">
              <HiOutlineArrowPath className="w-4 h-4" />
              Start New Search
            </Button>
          </div>
        </div>
      )}

      {activeAgentId && (
        <Card className="shadow-sm border-border/20">
          <CardContent className="p-3">
            <div className="flex items-center gap-2 text-xs">
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
              <span className="text-muted-foreground">
                Agent active: <span className="font-medium text-foreground">Team Match Advisor</span>
              </span>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

// ============================================================
// Team Profiles (KB Management) Screen
// ============================================================
function TeamProfilesScreen() {
  const [documents, setDocuments] = useState<KBDocument[]>([])
  const [loadingDocs, setLoadingDocs] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [uploadStatus, setUploadStatus] = useState('')
  const [deleteStatus, setDeleteStatus] = useState('')
  const [dragOver, setDragOver] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const fetchDocuments = useCallback(async () => {
    setLoadingDocs(true)
    try {
      const result = await getDocuments(RAG_ID)
      if (result.success && Array.isArray(result.documents)) {
        setDocuments(
          result.documents.map((d: any) => ({
            fileName: d?.fileName || d?.name || 'Unknown',
            fileType: d?.fileType || '',
            status: d?.status || 'active',
            uploadedAt: d?.uploadedAt || '',
          }))
        )
      }
    } catch {
      // silently handle
    }
    setLoadingDocs(false)
  }, [])

  useEffect(() => {
    fetchDocuments()
  }, [fetchDocuments])

  const handleUpload = async (files: FileList | File[]) => {
    const fileArray = Array.from(files)
    if (fileArray.length === 0) return

    setUploading(true)
    setUploadStatus('')
    let successCount = 0
    let errorCount = 0

    for (const file of fileArray) {
      try {
        const result = await uploadAndTrainDocument(RAG_ID, file)
        if (result.success) {
          successCount++
        } else {
          errorCount++
        }
      } catch {
        errorCount++
      }
    }

    if (successCount > 0) {
      setUploadStatus(
        `Successfully uploaded ${successCount} file(s)${errorCount > 0 ? `, ${errorCount} failed` : ''}`
      )
    } else {
      setUploadStatus(`Upload failed for ${errorCount} file(s)`)
    }
    setUploading(false)
    await fetchDocuments()
  }

  const handleDelete = async (fileName: string) => {
    setDeleteStatus('')
    try {
      const result = await deleteDocuments(RAG_ID, [fileName])
      if (result.success) {
        setDeleteStatus(`Deleted "${fileName}"`)
        await fetchDocuments()
      } else {
        setDeleteStatus(`Failed to delete "${fileName}"`)
      }
    } catch {
      setDeleteStatus('Delete operation failed')
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    if (e.dataTransfer.files.length > 0) {
      handleUpload(e.dataTransfer.files)
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <Card className="shadow-md">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <HiOutlineDocumentArrowUp className="w-5 h-5 text-primary" />
                Upload Team Profiles
              </CardTitle>
              <CardDescription className="text-xs">
                Upload team member profiles (PDF, DOCX, TXT) to the knowledge base for AI-powered matching.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div
                onDragOver={(e) => {
                  e.preventDefault()
                  setDragOver(true)
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={cn(
                  'border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all duration-200',
                  dragOver
                    ? 'border-primary bg-primary/5'
                    : 'border-border/50 hover:border-primary/50 hover:bg-muted/30'
                )}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.docx,.txt"
                  multiple
                  onChange={(e) => {
                    if (e.target.files) handleUpload(e.target.files)
                    e.target.value = ''
                  }}
                  className="hidden"
                />
                {uploading ? (
                  <div className="space-y-2">
                    <HiOutlineArrowPath className="w-8 h-8 text-primary mx-auto animate-spin" />
                    <p className="text-sm text-muted-foreground">Uploading and training...</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <HiOutlineDocumentArrowUp className="w-8 h-8 text-muted-foreground mx-auto" />
                    <p className="text-sm font-medium text-foreground">
                      {dragOver ? 'Drop files here' : 'Click or drag files to upload'}
                    </p>
                    <p className="text-xs text-muted-foreground">Supports PDF, DOCX, TXT</p>
                  </div>
                )}
              </div>

              {uploadStatus && (
                <div
                  className={cn(
                    'mt-3 p-3 rounded-lg text-sm border',
                    uploadStatus.includes('failed') || uploadStatus.includes('Failed')
                      ? 'bg-destructive/10 border-destructive/20 text-destructive'
                      : 'bg-green-50 border-green-200 text-green-700'
                  )}
                >
                  {uploadStatus}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="shadow-md">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">Uploaded Documents</CardTitle>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={fetchDocuments}
                  disabled={loadingDocs}
                  className="gap-1 text-xs"
                >
                  <HiOutlineArrowPath className={cn('w-3 h-3', loadingDocs && 'animate-spin')} />
                  Refresh
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {deleteStatus && (
                <div
                  className={cn(
                    'mb-3 p-2 rounded-lg text-xs border',
                    deleteStatus.includes('Failed') || deleteStatus.includes('failed')
                      ? 'bg-destructive/10 border-destructive/20 text-destructive'
                      : 'bg-green-50 border-green-200 text-green-700'
                  )}
                >
                  {deleteStatus}
                </div>
              )}
              {loadingDocs ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="flex items-center gap-3">
                      <Skeleton className="w-8 h-8 rounded" />
                      <div className="flex-1 space-y-1.5">
                        <Skeleton className="h-3 w-2/3" />
                        <Skeleton className="h-2 w-1/3" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : documents.length === 0 ? (
                <div className="text-center py-8">
                  <HiOutlineDocumentText className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                  <p className="text-sm text-muted-foreground">No documents uploaded yet</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Upload team profiles to enable AI matching
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {documents.map((doc, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between p-3 rounded-lg bg-muted/30 border border-border/20"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-8 h-8 rounded bg-primary/10 flex items-center justify-center flex-shrink-0">
                          <HiOutlineDocumentText className="w-4 h-4 text-primary" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-foreground truncate">{doc.fileName}</p>
                          <div className="flex items-center gap-2">
                            {doc.fileType && (
                              <span className="text-xs text-muted-foreground uppercase">{doc.fileType}</span>
                            )}
                            {doc.status && (
                              <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                                {doc.status}
                              </Badge>
                            )}
                            {doc.uploadedAt && (
                              <span className="text-xs text-muted-foreground">
                                {formatDate(doc.uploadedAt)}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(doc.fileName)}
                        className="text-destructive hover:text-destructive hover:bg-destructive/10 flex-shrink-0"
                      >
                        <HiOutlineTrash className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <Card className="shadow-md">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <HiOutlineInformationCircle className="w-4 h-4 text-primary" />
                Profile Guidelines
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-xs text-muted-foreground leading-relaxed">
                For the best matching results, include the following in each team member profile:
              </p>
              <ul className="space-y-2">
                {[
                  'Full name and current role/title',
                  'Technical skills and proficiencies',
                  'Years of experience by domain',
                  'Past project highlights',
                  'Industry expertise areas',
                  'Certifications and qualifications',
                  'Current availability status',
                  'Preferred working style/timezone',
                ].map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-xs text-muted-foreground">
                    <HiOutlineCheckCircle className="w-3.5 h-3.5 text-primary mt-0.5 flex-shrink-0" />
                    {item}
                  </li>
                ))}
              </ul>
              <Separator className="my-2" />
              <p className="text-[10px] text-muted-foreground">Knowledge Base ID: {RAG_ID.slice(0, 12)}...</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

// ============================================================
// Allocation History Screen
// ============================================================
function HistoryScreen({ history }: { history: HistoryEntry[] }) {
  const [searchTerm, setSearchTerm] = useState('')
  const [expandedRow, setExpandedRow] = useState<string | null>(null)
  const [expandedReasonings, setExpandedReasonings] = useState<Set<string>>(new Set())

  const filtered = history.filter((entry) => {
    const term = searchTerm.toLowerCase()
    if (!term) return true
    const projectMatch = (entry?.query?.projectName || '').toLowerCase().includes(term)
    const industryMatch = (entry?.query?.industry || '').toLowerCase().includes(term)
    const memberMatch = Array.isArray(entry?.result?.recommendations)
      ? entry.result.recommendations.some((r) => (r?.member_name || '').toLowerCase().includes(term))
      : false
    return projectMatch || industryMatch || memberMatch
  })

  const toggleReasoning = (key: string) => {
    setExpandedReasonings((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  return (
    <div className="space-y-4">
      <Card className="shadow-md">
        <CardHeader className="pb-3">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <CardTitle className="text-base flex items-center gap-2">
              <HiOutlineClock className="w-5 h-5 text-primary" />
              Allocation History
            </CardTitle>
            <div className="relative w-full md:w-64">
              <HiOutlineFunnel className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
              <Input
                placeholder="Search project, industry, member..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9 text-sm"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {filtered.length === 0 ? (
            <div className="text-center py-8">
              <HiOutlineClock className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
              <p className="text-sm text-muted-foreground">
                {history.length === 0 ? 'No allocation history yet' : 'No results match your search'}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                {history.length === 0
                  ? 'Complete a project match to see results here'
                  : 'Try a different search term'}
              </p>
            </div>
          ) : (
            <ScrollArea className="w-full">
              <div className="min-w-[640px]">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-xs">Project</TableHead>
                      <TableHead className="text-xs">Industry</TableHead>
                      <TableHead className="text-xs">Date</TableHead>
                      <TableHead className="text-xs">Top Match</TableHead>
                      <TableHead className="text-xs text-right">Score</TableHead>
                      <TableHead className="text-xs text-center">Matches</TableHead>
                      <TableHead className="text-xs w-8"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filtered.map((entry) => {
                      const topRec =
                        Array.isArray(entry?.result?.recommendations) &&
                        entry.result.recommendations.length > 0
                          ? entry.result.recommendations[0]
                          : null
                      const isExpanded = expandedRow === entry.id

                      return (
                        <React.Fragment key={entry.id}>
                          <TableRow
                            className="cursor-pointer hover:bg-muted/50"
                            onClick={() => setExpandedRow(isExpanded ? null : entry.id)}
                          >
                            <TableCell className="text-sm font-medium">
                              {entry?.query?.projectName || 'Unnamed'}
                            </TableCell>
                            <TableCell className="text-xs text-muted-foreground">
                              {entry?.query?.industry || '--'}
                            </TableCell>
                            <TableCell className="text-xs text-muted-foreground">
                              {formatDate(entry.timestamp)}
                            </TableCell>
                            <TableCell className="text-sm">{topRec?.member_name || '--'}</TableCell>
                            <TableCell className="text-right">
                              {topRec ? (
                                <Badge
                                  variant="outline"
                                  className={cn('text-xs', getScoreColor(topRec?.match_score ?? 0))}
                                >
                                  {topRec?.match_score ?? 0}%
                                </Badge>
                              ) : (
                                '--'
                              )}
                            </TableCell>
                            <TableCell className="text-center text-xs">
                              {entry?.result?.total_matches_found ?? 0}
                            </TableCell>
                            <TableCell>
                              {isExpanded ? (
                                <HiOutlineChevronUp className="w-4 h-4 text-muted-foreground" />
                              ) : (
                                <HiOutlineChevronDown className="w-4 h-4 text-muted-foreground" />
                              )}
                            </TableCell>
                          </TableRow>
                          {isExpanded && (
                            <TableRow>
                              <TableCell colSpan={7} className="bg-muted/20 p-4">
                                <div className="space-y-4">
                                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                                    <div>
                                      <span className="font-medium text-muted-foreground">Skills: </span>
                                      <span className="text-foreground">
                                        {Array.isArray(entry?.query?.skills)
                                          ? entry.query.skills.join(', ')
                                          : '--'}
                                      </span>
                                    </div>
                                    <div>
                                      <span className="font-medium text-muted-foreground">Level: </span>
                                      <span className="text-foreground">
                                        {entry?.query?.experienceLevel || '--'}
                                      </span>
                                    </div>
                                    <div>
                                      <span className="font-medium text-muted-foreground">Team Size: </span>
                                      <span className="text-foreground">{entry?.query?.teamSize ?? '--'}</span>
                                    </div>
                                  </div>
                                  {entry?.result?.summary && (
                                    <div className="text-sm text-muted-foreground">
                                      {renderMarkdown(entry.result.summary)}
                                    </div>
                                  )}
                                  {Array.isArray(entry?.result?.recommendations) &&
                                    entry.result.recommendations.length > 0 && (
                                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                        {entry.result.recommendations.map((rec, rIdx) => {
                                          const cardKey = `${entry.id}-${rIdx}`
                                          const isReasoningOpen = expandedReasonings.has(cardKey)
                                          return (
                                            <div
                                              key={rIdx}
                                              className="p-3 rounded-lg bg-card border border-border/30 shadow-sm"
                                            >
                                              <div className="flex items-center justify-between mb-2">
                                                <div>
                                                  <p className="text-sm font-medium">
                                                    {rec?.member_name || 'Unknown'}
                                                  </p>
                                                  <p className="text-xs text-muted-foreground">
                                                    {rec?.current_role || ''}
                                                  </p>
                                                </div>
                                                <Badge
                                                  variant="outline"
                                                  className={cn(
                                                    'text-xs',
                                                    getScoreColor(rec?.match_score ?? 0)
                                                  )}
                                                >
                                                  {rec?.match_score ?? 0}%
                                                </Badge>
                                              </div>
                                              <div className="flex items-center gap-1.5 mb-2">
                                                <div
                                                  className={cn(
                                                    'w-1.5 h-1.5 rounded-full',
                                                    getAvailabilityColor(rec?.availability_status || '')
                                                  )}
                                                />
                                                <span className="text-[10px] text-muted-foreground">
                                                  {rec?.availability_status || 'Unknown'}
                                                </span>
                                              </div>
                                              {Array.isArray(rec?.matching_skills) &&
                                                rec.matching_skills.length > 0 && (
                                                  <div className="flex flex-wrap gap-1 mb-2">
                                                    {rec.matching_skills.map((s, sIdx) => (
                                                      <Badge
                                                        key={sIdx}
                                                        variant="secondary"
                                                        className="text-[10px] px-1.5 py-0"
                                                      >
                                                        {s}
                                                      </Badge>
                                                    ))}
                                                  </div>
                                                )}
                                              {rec?.reasoning && (
                                                <>
                                                  <button
                                                    onClick={(e) => {
                                                      e.stopPropagation()
                                                      toggleReasoning(cardKey)
                                                    }}
                                                    className="text-[10px] text-primary hover:text-primary/80 flex items-center gap-1"
                                                  >
                                                    {isReasoningOpen ? (
                                                      <HiOutlineChevronUp className="w-2.5 h-2.5" />
                                                    ) : (
                                                      <HiOutlineChevronDown className="w-2.5 h-2.5" />
                                                    )}
                                                    {isReasoningOpen ? 'Hide' : 'Show'} reasoning
                                                  </button>
                                                  {isReasoningOpen && (
                                                    <div className="mt-2 p-2 bg-muted/50 rounded text-xs text-muted-foreground">
                                                      {renderMarkdown(rec.reasoning)}
                                                    </div>
                                                  )}
                                                </>
                                              )}
                                            </div>
                                          )
                                        })}
                                      </div>
                                    )}
                                </div>
                              </TableCell>
                            </TableRow>
                          )}
                        </React.Fragment>
                      )
                    })}
                  </TableBody>
                </Table>
              </div>
            </ScrollArea>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

// ============================================================
// Main Page
// ============================================================
export default function Page() {
  const [currentScreen, setCurrentScreen] = useState<Screen>('dashboard')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false)
  const [sampleData, setSampleData] = useState(false)
  const [history, setHistory] = useState<HistoryEntry[]>([])

  // Load history from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY)
      if (stored) {
        const parsed = JSON.parse(stored)
        if (Array.isArray(parsed)) {
          setHistory(parsed)
        }
      }
    } catch {
      // ignore parse errors
    }
  }, [])

  // Save history to localStorage whenever it changes
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(history))
    } catch {
      // ignore storage errors
    }
  }, [history])

  const displayHistory = sampleData
    ? [...history, ...SAMPLE_HISTORY]
    : history

  const handleSaveResult = (entry: HistoryEntry) => {
    setHistory((prev) => [entry, ...prev])
  }

  const handleNavigate = (screen: Screen) => {
    setCurrentScreen(screen)
    setMobileSidebarOpen(false)
  }

  const screenTitles: Record<Screen, string> = {
    dashboard: 'Dashboard',
    'new-match': 'New Project Match',
    'team-profiles': 'Team Profiles',
    history: 'Allocation History',
  }

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background text-foreground flex">
        {/* Mobile sidebar overlay */}
        {mobileSidebarOpen && (
          <div
            className="fixed inset-0 bg-black/30 z-40 md:hidden"
            onClick={() => setMobileSidebarOpen(false)}
          />
        )}

        {/* Sidebar - desktop */}
        <div className="hidden md:block flex-shrink-0">
          <div className="h-screen sticky top-0">
            <Sidebar
              currentScreen={currentScreen}
              onNavigate={handleNavigate}
              collapsed={sidebarCollapsed}
              onToggle={() => setSidebarCollapsed((p) => !p)}
            />
          </div>
        </div>

        {/* Sidebar - mobile */}
        <div
          className={cn(
            'fixed inset-y-0 left-0 z-50 md:hidden transition-transform duration-300',
            mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full'
          )}
        >
          <Sidebar
            currentScreen={currentScreen}
            onNavigate={handleNavigate}
            collapsed={false}
            onToggle={() => setMobileSidebarOpen(false)}
          />
        </div>

        {/* Main content */}
        <div className="flex-1 flex flex-col min-w-0">
          <AppHeader
            screenTitle={screenTitles[currentScreen]}
            sampleData={sampleData}
            onSampleDataToggle={setSampleData}
            onMobileMenu={() => setMobileSidebarOpen(true)}
          />
          <ScrollArea className="flex-1">
            <main className="p-4 md:p-6 max-w-6xl mx-auto w-full">
              {currentScreen === 'dashboard' && (
                <DashboardScreen history={displayHistory} onNavigate={handleNavigate} />
              )}
              {currentScreen === 'new-match' && <NewMatchScreen onSaveResult={handleSaveResult} />}
              {currentScreen === 'team-profiles' && <TeamProfilesScreen />}
              {currentScreen === 'history' && <HistoryScreen history={displayHistory} />}
            </main>
          </ScrollArea>
        </div>
      </div>
    </ErrorBoundary>
  )
}
