import { NavLink } from 'react-router-dom'
import { Activity, Archive, BarChart3, GitBranch, LayoutDashboard, ListChecks, Radar, ScrollText, Settings2, Shield, ShieldAlert, Terminal } from 'lucide-react'

const items = [
	{ to: '/overview', label: 'Overview', icon: LayoutDashboard, roles: ['Admin'] },
	{ to: '/safety', label: 'Safety loop', icon: ListChecks, roles: ['Admin'] },
	{ to: '/console', label: 'Command console', icon: Terminal, roles: ['Admin'] },
	{ to: '/decoys', label: 'Decoy rooms', icon: Radar, roles: ['Admin', 'Analyst'] },
	{ to: '/clues', label: 'Clue graph', icon: GitBranch, roles: ['Admin'] },
	{ to: '/records', label: 'Records & exports', icon: Archive, roles: ['Admin', 'Analyst', 'Auditor'] },
	{ to: '/statistics', label: 'Statistics', icon: BarChart3, roles: ['Admin', 'Analyst', 'Auditor'] },
	{ to: '/settings', label: 'Settings', icon: Settings2, roles: ['Admin', 'Analyst', 'Auditor'] },
	{ to: '/audit', label: 'Audit logs', icon: ScrollText, roles: ['Admin', 'Auditor'] },
]

export default function Sidebar({ role }) {
	return <aside className="app-sidebar"><span className="sidebar-label">OPERATIONS</span><nav aria-label="Workspace views">{items.filter((item) => item.roles.includes(role)).map(({ to, label, icon: Icon }) => <NavLink key={to} to={to} className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}><Icon size={16} strokeWidth={1.8} /><span>{label}</span></NavLink>)}</nav><div className="sidebar-safety"><Shield size={15} /><span><strong>Sample environment</strong><small>No real records are used</small></span></div><div className="sidebar-build"><span className="live-dot" /> GRID VERSION 4.0.1</div></aside>
}
