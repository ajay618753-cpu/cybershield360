import { useState } from 'react';
import { Award, CheckCircle2, RotateCcw, ShieldAlert } from 'lucide-react';
import { INCIDENT_SCENARIOS, type IncidentScenario } from '../data/incidentLabData';
import { useApp } from '../context/AppContext';
import { NoticeBanner, PageHeader } from '../components/ui/Primitives';

export function IncidentLabPage() {
  const { training, completeIncidentLab, pushToast } = useApp();
  const [difficulty, setDifficulty] = useState<'All' | 'Beginner' | 'Advanced'>('All');
  const [active, setActive] = useState<IncidentScenario | null>(null);
  const [stepIdx, setStepIdx] = useState(0);
  const [chosenOptionId, setChosenOptionId] = useState<string | null>(null);
  const [totalPoints, setTotalPoints] = useState(0);
  const [finished, setFinished] = useState(false);

  const visible = INCIDENT_SCENARIOS.filter(
    (s) => difficulty === 'All' || s.difficulty === difficulty
  );

  const startLab = (scenario: IncidentScenario) => {
    setActive(scenario);
    setStepIdx(0);
    setChosenOptionId(null);
    setTotalPoints(0);
    setFinished(false);
  };

  const currentStep = active ? active.steps[stepIdx] : null;
  const selectedOpt = currentStep?.options.find((o) => o.id === chosenOptionId) || null;

  const chooseOption = (optId: string, points: number) => {
    if (chosenOptionId) return;
    setChosenOptionId(optId);
    setTotalPoints((p) => p + points);
  };

  const advanceStep = () => {
    if (!active) return;
    if (stepIdx < active.steps.length - 1) {
      setStepIdx((i) => i + 1);
      setChosenOptionId(null);
      return;
    }

    const maxPts = active.steps.length * (active.steps.length === 1 ? 100 : 50);
    const pct = Math.min(100, Math.round((totalPoints / maxPts) * 100));
    const earnedXp = Math.round((pct / 100) * active.xpReward);
    completeIncidentLab(active.id, pct, earnedXp, pct >= 60 ? active.badge : undefined);
    setFinished(true);
    pushToast({
      title: 'Incident Drill Complete',
      description: `Score: ${pct}% • +${earnedXp} XP`,
      variant: 'success',
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Incident Lab — Fictional Response Simulator"
        subtitle="Practice structured containment, evidence preservation, and defensive recovery across realistic incident scenarios."
        badge="Defensive Playbooks"
      />

      <NoticeBanner variant="info" title="Educational Simulation Environment">
        All scenarios, mailboxes, logs, and hosts in Incident Lab are fictional training drills.
      </NoticeBanner>

      {active && currentStep ? (
        <div className="cs-card space-y-5 p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-4 dark:border-cs-border">
            <div>
              <span className="rounded bg-blue-500/15 px-2 py-0.5 text-xs font-semibold text-blue-600 dark:text-blue-400">
                {active.difficulty} • {active.category}
              </span>
              <h2 className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
                {active.title}
              </h2>
            </div>
            <button type="button" onClick={() => setActive(null)} className="cs-btn-secondary text-xs">
              Exit Simulation
            </button>
          </div>

          <p className="text-sm text-slate-600 dark:text-slate-300">{active.overview}</p>

          {finished ? (
            <div className="cs-card-elevated space-y-4 p-5">
              <div className="flex items-center gap-2">
                <Award className="h-6 w-6 text-emerald-500" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Incident Playbook Debrief
                </h3>
              </div>
              <p className="text-sm text-slate-700 dark:text-slate-200">
                Recorded Score:{' '}
                <strong className="font-mono">{training.incidentScores[active.id] ?? 0}%</strong>
              </p>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Recommended Incident Response Takeaways
                </p>
                <ul className="mt-2 space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                  {active.playbookTakeaways.map((t) => (
                    <li key={t}>• {t}</li>
                  ))}
                </ul>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => startLab(active)}
                  className="cs-btn-secondary text-xs"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Replay Drill
                </button>
                <button
                  type="button"
                  onClick={() => setActive(null)}
                  className="cs-btn-primary text-xs"
                >
                  All Incident Scenarios
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Stage {stepIdx + 1} of {active.steps.length}
              </p>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                {currentStep.situation}
              </p>

              <div className="rounded-xl border border-slate-200 bg-slate-950 p-4 dark:border-cs-border">
                <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  {currentStep.evidenceTitle}
                </p>
                <pre className="overflow-x-auto font-mono text-xs text-cyan-300">
                  {currentStep.evidenceContent}
                </pre>
              </div>

              <div className="space-y-2.5">
                {currentStep.options.map((opt) => {
                  const isChosen = chosenOptionId === opt.id;
                  let style =
                    'border-slate-200 hover:border-blue-500/40 dark:border-cs-border dark:bg-cs-surface';
                  if (chosenOptionId) {
                    if (opt.isOptimal) style = 'border-emerald-500 bg-emerald-500/10';
                    else if (isChosen) style = 'border-rose-500 bg-rose-500/10';
                  }
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={Boolean(chosenOptionId)}
                      onClick={() => chooseOption(opt.id, opt.points)}
                      className={`flex w-full items-center justify-between rounded-lg border p-3.5 text-left text-sm transition ${style}`}
                    >
                      <span className="text-slate-800 dark:text-slate-100">{opt.label}</span>
                      {chosenOptionId && opt.isOptimal && (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                      )}
                    </button>
                  );
                })}
              </div>

              {selectedOpt && (
                <div className="cs-card-elevated space-y-2 p-4">
                  <p className="text-xs font-semibold text-slate-900 dark:text-white">
                    Consequence: {selectedOpt.consequence}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    <strong>Best-Practice Guidance:</strong> {selectedOpt.guidance}
                  </p>
                  <button type="button" onClick={advanceStep} className="cs-btn-primary mt-2 text-xs">
                    {stepIdx < active.steps.length - 1 ? 'Next Stage' : 'View Playbook Debrief'}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        <>
          <div className="flex gap-2">
            {(['All', 'Beginner', 'Advanced'] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setDifficulty(lvl)}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition ${
                  difficulty === lvl
                    ? 'bg-blue-600 text-white'
                    : 'cs-card text-slate-700 dark:text-slate-300'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {visible.map((sc) => {
              const done = training.completedIncidentIds.includes(sc.id);
              return (
                <div key={sc.id} className="cs-card flex flex-col justify-between p-5">
                  <div>
                    <div className="flex items-center justify-between">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          sc.difficulty === 'Beginner'
                            ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                            : 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {sc.difficulty}
                      </span>
                      <span className="font-mono text-xs text-cyan-600 dark:text-cyan-400">
                        +{sc.xpReward} XP
                      </span>
                    </div>
                    <h3 className="mt-3 text-base font-semibold text-slate-900 dark:text-white">
                      {sc.title}
                    </h3>
                    <p className="mt-1 text-xs font-medium text-blue-600 dark:text-blue-400">
                      {sc.category}
                    </p>
                    <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">{sc.overview}</p>
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-slate-200 pt-3 dark:border-cs-border">
                    <span className="text-xs text-slate-500">
                      {done ? `Completed (${training.incidentScores[sc.id] ?? 100}%)` : 'Ready'}
                    </span>
                    <button
                      type="button"
                      onClick={() => startLab(sc)}
                      className="cs-btn-primary px-3 py-1.5 text-xs"
                    >
                      <ShieldAlert className="h-3.5 w-3.5" />
                      {done ? 'Replay' : 'Launch Drill'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
