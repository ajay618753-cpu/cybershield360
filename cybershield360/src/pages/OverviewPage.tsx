import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  Award,
  BookOpen,
  CheckSquare,
  Compass,
  Link2,
  Presentation,
  QrCode,
  ScanEye,
  ShieldCheck,
  Sparkles,
  Swords,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '../context/AppContext';
import { CYBERRANGE_SCENARIOS } from '../data/cyberRangeData';
import { SECURITY_CHECKUP_ITEMS } from '../data/securityCheckupData';
import { ACADEMY_COURSES } from '../data/academyData';
import {
  NoticeBanner,
  PageHeader,
  RiskBadge,
  SampleDataBadge,
  StatCard,
} from '../components/ui/Primitives';

export function OverviewPage() {
  const {
    reports,
    activities,
    training,
    checkup,
    setDemoTourOpen,
    loadSampleDemoData,
  } = useApp();
  const navigate = useNavigate();

  const urlAnalysesCount = useMemo(
    () => reports.filter((r) => r.module === 'phishguard').length,
    [reports]
  );
  const imageInspectionsCount = useMemo(
    () => reports.filter((r) => r.module === 'truthlens').length,
    [reports]
  );

  const cyberRangePct = Math.round(
    (training.completedScenarioIds.length / CYBERRANGE_SCENARIOS.length) * 100
  );
  const checkupPct = Math.round(
    (checkup.checkedIds.length / SECURITY_CHECKUP_ITEMS.length) * 100
  );
  const academyPct = Math.round(
    (training.completedCourseIds.length / ACADEMY_COURSES.length) * 100
  );

  const hasAnyRealActivity =
    activities.some((a) => !a.isSample) ||
    training.completedScenarioIds.length > 0 ||
    training.completedCourseIds.length > 0 ||
    training.completedIncidentIds.length > 0 ||
    checkup.checkedIds.length > 0;

  const hasAnyRecords = activities.length > 0 || reports.length > 0 || hasAnyRealActivity;

  const moduleBreakdown = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const r of reports) {
      counts[r.moduleLabel] = (counts[r.moduleLabel] || 0) + 1;
    }
    return Object.entries(counts).map(([name, count]) => ({ name, count }));
  }, [reports]);

  const riskDistribution = useMemo(() => {
    const map: Record<string, { name: string; value: number; color: string }> = {
      'Low Risk': { name: 'Low Risk', value: 0, color: '#10b981' },
      Suspicious: { name: 'Suspicious', value: 0, color: '#f59e0b' },
      'High Risk': { name: 'High Risk', value: 0, color: '#f43f5e' },
      Informational: { name: 'Informational', value: 0, color: '#06b6d4' },
    };
    for (const r of reports) {
      if (map[r.riskLevel]) map[r.riskLevel].value += 1;
    }
    return Object.values(map).filter((x) => x.value > 0);
  }, [reports]);

  const advisorTips = useMemo(() => {
    const tips: Array<{ title: string; detail: string; route: string }> = [];
    const highRiskCount = reports.filter((r) => r.riskLevel === 'High Risk').length;
    if (highRiskCount > 0) {
      tips.push({
        title: `${highRiskCount} High-Risk Finding(s) Recorded`,
        detail: 'Review detailed indicators and recommended mitigations in Reports Center.',
        route: '/security-advisor',
      });
    }
    if (checkupPct < 100) {
      tips.push({
        title: `Security Checkup at ${checkupPct}%`,
        detail: 'Complete remaining MFA, backup, and device security checklist items.',
        route: '/security-checkup',
      });
    }
    if (training.completedScenarioIds.length < CYBERRANGE_SCENARIOS.length) {
      tips.push({
        title: 'Continue CyberRange Defensive Drills',
        detail: `${CYBERRANGE_SCENARIOS.length - training.completedScenarioIds.length} scenarios remaining to sharpen threat recognition.`,
        route: '/cyberrange',
      });
    }
    return tips.slice(0, 3);
  }, [checkupPct, reports, training.completedScenarioIds.length]);

  const quickTools = [
    {
      title: 'PhishGuard URL Analyzer',
      desc: 'Deterministic phishing & URL structure inspection',
      icon: Link2,
      path: '/phishguard',
    },
    {
      title: 'TruthLens Image Inspector',
      desc: 'Local EXIF metadata, format & transparency analysis',
      icon: ScanEye,
      path: '/truthlens',
    },
    {
      title: 'QR Shield Scanner',
      desc: 'Decode QR payloads & analyze embedded links',
      icon: QrCode,
      path: '/qr-shield',
    },
    {
      title: 'CyberRange Simulator',
      desc: 'Interactive defensive scenarios & XP progression',
      icon: Swords,
      path: '/cyberrange',
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Security Operations Overview"
        subtitle="Unified telemetry computed strictly from your verified local analyses, training progress, and safety checkups."
        badge="Local-First Telemetry"
        actions={
          <>
            <button
              type="button"
              onClick={() => setDemoTourOpen(true)}
              className="cs-btn-secondary text-xs"
            >
              <Presentation className="h-4 w-4 text-cyan-500" />
              Guided Demo Tour
            </button>
            <button
              type="button"
              onClick={() => navigate('/phishguard')}
              className="cs-btn-primary text-xs"
            >
              <Link2 className="h-4 w-4" />
              New URL Analysis
            </button>
          </>
        }
      />

      {!hasAnyRecords ? (
        <div className="cs-card overflow-hidden border-blue-500/30 p-6 sm:p-8">
          <div className="grid gap-6 lg:grid-cols-5 lg:items-center">
            <div className="space-y-3 lg:col-span-3">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-500/30 bg-blue-500/10 px-3 py-1 text-xs font-semibold text-blue-600 dark:text-blue-400">
                <Compass className="h-3.5 w-3.5" />
                Welcome to Your CyberShield 360 Workspace
              </span>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white sm:text-2xl">
                No security analyses or training sessions recorded yet
              </h2>
              <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                CyberShield 360 never displays fabricated analytics. Run your first URL inspection,
                upload an image in TruthLens, complete a Personal Security Checkup, or load the
                clearly labeled <strong>Sample Demo Dataset</strong> for competition evaluation.
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => navigate('/phishguard')}
                  className="cs-btn-primary"
                >
                  <Link2 className="h-4 w-4" />
                  Launch PhishGuard
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/truthlens')}
                  className="cs-btn-secondary"
                >
                  <ScanEye className="h-4 w-4" />
                  Inspect an Image
                </button>
                <button
                  type="button"
                  onClick={() => void loadSampleDemoData()}
                  className="cs-btn-secondary"
                >
                  <Presentation className="h-4 w-4 text-cyan-500" />
                  Load Sample Demo Data
                </button>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:col-span-2">
              {quickTools.map((tool) => {
                const Icon = tool.icon;
                return (
                  <button
                    key={tool.path}
                    type="button"
                    onClick={() => navigate(tool.path)}
                    className="cs-card-elevated p-4 text-left transition hover:border-blue-500/50"
                  >
                    <Icon className="h-5 w-5 text-blue-500" />
                    <p className="mt-2 text-sm font-semibold text-slate-900 dark:text-white">
                      {tool.title}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                      {tool.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <>
          {reports.some((r) => r.isSample) && !hasAnyRealActivity && (
            <NoticeBanner variant="warning" title="Displaying Sample Demonstration Records">
              Metrics below include illustrative records marked <strong>SAMPLE DEMO DATA</strong>.
              Run any live analyzer or remove sample data from the Demo Guide at any time.
            </NoticeBanner>
          )}

          {/* KPI Grid */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Completed Analyses"
              value={reports.length}
              subtext={`${reports.filter((r) => !r.isSample).length} user • ${reports.filter((r) => r.isSample).length} sample`}
              icon={Activity}
              accent="blue"
            />
            <StatCard
              label="URL Analyses"
              value={urlAnalysesCount}
              subtext="PhishGuard lexical inspections"
              icon={Link2}
              accent="cyan"
            />
            <StatCard
              label="Image Inspections"
              value={imageInspectionsCount}
              subtext="TruthLens local metadata audits"
              icon={ScanEye}
              accent="emerald"
            />
            <StatCard
              label="Training XP & Badges"
              value={`${training.xp} XP`}
              subtext={`${training.badges.length} badge(s) earned`}
              icon={Award}
              accent="amber"
            />
          </div>

          {/* Progress Strip */}
          <div className="grid gap-4 md:grid-cols-3">
            <div className="cs-card p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                  <Swords className="h-4 w-4 text-blue-500" />
                  CyberRange Progress
                </div>
                <span className="font-mono text-xs font-semibold text-blue-600 dark:text-blue-400">
                  {cyberRangePct}%
                </span>
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-cs-surface">
                <div
                  className="h-full rounded-full bg-blue-600 transition-all"
                  style={{ width: `${cyberRangePct}%` }}
                />
              </div>
              <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
                {training.completedScenarioIds.length} of {CYBERRANGE_SCENARIOS.length} scenarios
                completed
              </p>
            </div>

            <div className="cs-card p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                  <CheckSquare className="h-4 w-4 text-emerald-500" />
                  Security Checkup
                </div>
                <span className="font-mono text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                  {checkupPct}%
                </span>
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-cs-surface">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all"
                  style={{ width: `${checkupPct}%` }}
                />
              </div>
              <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
                {checkup.checkedIds.length} of {SECURITY_CHECKUP_ITEMS.length} safeguards verified
              </p>
            </div>

            <div className="cs-card p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                  <BookOpen className="h-4 w-4 text-cyan-500" />
                  Learning Academy
                </div>
                <span className="font-mono text-xs font-semibold text-cyan-600 dark:text-cyan-400">
                  {academyPct}%
                </span>
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-cs-surface">
                <div
                  className="h-full rounded-full bg-cyan-500 transition-all"
                  style={{ width: `${academyPct}%` }}
                />
              </div>
              <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
                {training.completedCourseIds.length} of {ACADEMY_COURSES.length} courses certified
              </p>
            </div>
          </div>

          {/* Charts */}
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="cs-card p-5">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Analyses by Module
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Distribution of saved inspection reports across platform tools
              </p>
              <div className="mt-4 h-64">
                {moduleBreakdown.length === 0 ? (
                  <div className="flex h-full items-center justify-center text-xs text-slate-500">
                    Run any analyzer to populate module metrics.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={moduleBreakdown}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} />
                      <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#94a3b8' }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#94a3b8' }} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#0f172a',
                          borderColor: '#1e2d4a',
                          borderRadius: '8px',
                          color: '#f8fafc',
                          fontSize: '12px',
                        }}
                      />
                      <Bar dataKey="count" fill="#3b82f6" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            <div className="cs-card p-5">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Findings Classification Breakdown
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Risk levels across your saved inspection records
              </p>
              <div className="mt-4 h-64">
                {riskDistribution.length === 0 ? (
                  <div className="flex h-full items-center justify-center text-xs text-slate-500">
                    No classified findings recorded yet.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={riskDistribution}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={52}
                        outerRadius={82}
                        paddingAngle={4}
                      >
                        {riskDistribution.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#0f172a',
                          borderColor: '#1e2d4a',
                          borderRadius: '8px',
                          color: '#f8fafc',
                          fontSize: '12px',
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </div>
              <div className="mt-2 flex flex-wrap justify-center gap-4 text-xs">
                {riskDistribution.map((item) => (
                  <div key={item.name} className="flex items-center gap-1.5">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="text-slate-600 dark:text-slate-300">
                      {item.name} ({item.value})
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}

      {/* Quick Access + Advisor & Recent Activity */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="cs-card p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Recent Activity
            </h3>
            <button
              type="button"
              onClick={() => navigate('/history')}
              className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
            >
              View all history
            </button>
          </div>
          {activities.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
              Completed URL scans, image inspections, and training drills will appear here.
            </p>
          ) : (
            <div className="space-y-2.5">
              {activities.slice(0, 6).map((act) => (
                <div
                  key={act.id}
                  className="flex flex-col justify-between gap-2 rounded-lg border border-slate-200 p-3 dark:border-cs-border sm:flex-row sm:items-center"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-slate-900 dark:text-white">
                        {act.moduleLabel}
                      </span>
                      {act.isSample && <SampleDataBadge />}
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        • {act.action}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate font-mono text-xs text-slate-600 dark:text-slate-300">
                      {act.target}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <RiskBadge level={act.status} />
                    <span className="text-[11px] text-slate-400">
                      {new Date(act.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-4">
          <div className="cs-card p-5">
            <div className="mb-3 flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-cyan-500" />
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Security Advisor Summary
              </h3>
            </div>
            <div className="space-y-2.5">
              {advisorTips.map((tip) => (
                <button
                  key={tip.title}
                  type="button"
                  onClick={() => navigate(tip.route)}
                  className="cs-card-elevated w-full p-3 text-left transition hover:border-blue-500/40"
                >
                  <p className="text-xs font-semibold text-slate-900 dark:text-white">
                    {tip.title}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">{tip.detail}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="cs-card p-5">
            <div className="mb-3 flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-500" />
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Achievements
              </h3>
            </div>
            {training.badges.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Complete CyberRange scenarios, Incident Lab drills, or Academy courses to earn
                badges.
              </p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {training.badges.map((badge) => (
                  <span
                    key={badge}
                    className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-300"
                  >
                    <Award className="h-3 w-3" />
                    {badge}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Quick Access Tool Cards */}
      <div>
        <h3 className="mb-3 text-sm font-semibold text-slate-900 dark:text-white">
          Core Engines & Quick Access
        </h3>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {quickTools.map((tool) => {
            const Icon = tool.icon;
            return (
              <button
                key={tool.path}
                type="button"
                onClick={() => navigate(tool.path)}
                className="cs-card p-4 text-left transition hover:border-blue-500/50"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600/10 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
                  <Icon className="h-5 w-5" />
                </div>
                <p className="mt-3 text-sm font-semibold text-slate-900 dark:text-white">
                  {tool.title}
                </p>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{tool.desc}</p>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
