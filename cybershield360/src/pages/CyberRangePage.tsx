import { useMemo, useState } from 'react';
import { Award, CheckCircle2, RotateCcw, Swords, XCircle } from 'lucide-react';
import {
  CYBERRANGE_SCENARIOS,
  type CyberRangeScenario,
  type DifficultyLevel,
  type TrainingCategory,
} from '../data/cyberRangeData';
import { useApp } from '../context/AppContext';
import { NoticeBanner, PageHeader } from '../components/ui/Primitives';

const DIFFICULTIES: Array<'All' | DifficultyLevel> = ['All', 'Beginner', 'Intermediate', 'Advanced'];
const CATEGORIES: Array<'All' | TrainingCategory> = [
  'All',
  'Phishing awareness',
  'Password security',
  'Network security awareness',
  'Malware awareness',
  'Social engineering awareness',
  'Account security',
  'Incident response',
];

export function CyberRangePage() {
  const { training, completeCyberRangeScenario, pushToast } = useApp();
  const [difficultyFilter, setDifficultyFilter] = useState<'All' | DifficultyLevel>('All');
  const [categoryFilter, setCategoryFilter] = useState<'All' | TrainingCategory>('All');
  const [activeScenario, setActiveScenario] = useState<CyberRangeScenario | null>(null);
  const [questionIdx, setQuestionIdx] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [showSummary, setShowSummary] = useState(false);

  const filteredScenarios = useMemo(
    () =>
      CYBERRANGE_SCENARIOS.filter(
        (s) =>
          (difficultyFilter === 'All' || s.difficulty === difficultyFilter) &&
          (categoryFilter === 'All' || s.category === categoryFilter)
      ),
    [categoryFilter, difficultyFilter]
  );

  const startScenario = (scenario: CyberRangeScenario) => {
    setActiveScenario(scenario);
    setQuestionIdx(0);
    setSelectedAnswers({});
    setShowSummary(false);
  };

  const handleSelectOption = (questionId: string, optionIndex: number) => {
    if (selectedAnswers[questionId] !== undefined) return;
    setSelectedAnswers((prev) => ({ ...prev, [questionId]: optionIndex }));
  };

  const handleNextOrFinish = () => {
    if (!activeScenario) return;
    if (questionIdx < activeScenario.questions.length - 1) {
      setQuestionIdx((i) => i + 1);
      return;
    }

    const correctCount = activeScenario.questions.filter(
      (q) => selectedAnswers[q.id] === q.correctIndex
    ).length;
    const scorePct = Math.round((correctCount / activeScenario.questions.length) * 100);
    const earnedXp = Math.round((scorePct / 100) * activeScenario.xpReward);
    completeCyberRangeScenario(
      activeScenario.id,
      scorePct,
      earnedXp,
      scorePct >= 50 ? activeScenario.badge : undefined
    );
    setShowSummary(true);
    pushToast({
      title: 'Scenario Completed',
      description: `Score: ${scorePct}% • +${earnedXp} XP`,
      variant: 'success',
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="CyberRange — Interactive Cybersecurity Training"
        subtitle="Defensive decision-making challenges across Beginner, Intermediate, and Advanced tiers."
        badge="Core Engine #3"
      />

      <NoticeBanner variant="info" title="Defensive & Educational Scope">
        All CyberRange exercises present fictional defensive scenarios designed to build threat
        recognition and safe response habits. No real-world offensive instructions are included.
      </NoticeBanner>

      {/* Progress Banner */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="cs-card p-4">
          <p className="text-xs uppercase text-slate-500">Total XP</p>
          <p className="mt-1 font-mono text-2xl font-bold text-blue-600 dark:text-blue-400">
            {training.xp} XP
          </p>
        </div>
        <div className="cs-card p-4">
          <p className="text-xs uppercase text-slate-500">Scenarios Completed</p>
          <p className="mt-1 font-mono text-2xl font-bold text-slate-900 dark:text-white">
            {training.completedScenarioIds.length} / {CYBERRANGE_SCENARIOS.length}
          </p>
        </div>
        <div className="cs-card p-4">
          <p className="text-xs uppercase text-slate-500">Earned Badges</p>
          <p className="mt-1 font-mono text-2xl font-bold text-emerald-600 dark:text-emerald-400">
            {training.badges.length}
          </p>
        </div>
      </div>

      {activeScenario ? (
        <div className="cs-card space-y-5 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4 dark:border-cs-border">
            <div>
              <div className="flex items-center gap-2 text-xs">
                <span className="rounded bg-blue-500/15 px-2 py-0.5 font-semibold text-blue-600 dark:text-blue-400">
                  {activeScenario.difficulty}
                </span>
                <span className="text-slate-500 dark:text-slate-400">{activeScenario.category}</span>
              </div>
              <h2 className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
                {activeScenario.title}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setActiveScenario(null)}
              className="cs-btn-secondary text-xs"
            >
              Exit Scenario
            </button>
          </div>

          <p className="text-sm text-slate-600 dark:text-slate-300">{activeScenario.briefing}</p>

          {showSummary ? (
            <div className="cs-card-elevated space-y-4 p-5">
              <div className="flex items-center gap-2.5">
                <Award className="h-6 w-6 text-emerald-500" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Scenario Performance Summary
                </h3>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Recorded Score:{' '}
                <strong className="font-mono">
                  {training.scenarioScores[activeScenario.id] ?? 0}%
                </strong>{' '}
                • Difficulty: <strong>{activeScenario.difficulty}</strong>
              </p>
              {activeScenario.badge && (
                <p className="text-xs text-emerald-600 dark:text-emerald-400">
                  Badge unlocked (on ≥50% score): <strong>{activeScenario.badge}</strong>
                </p>
              )}
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => startScenario(activeScenario)}
                  className="cs-btn-secondary text-xs"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Retry Scenario
                </button>
                <button
                  type="button"
                  onClick={() => setActiveScenario(null)}
                  className="cs-btn-primary text-xs"
                >
                  Back to All Scenarios
                </button>
              </div>
            </div>
          ) : (
            (() => {
              const q = activeScenario.questions[questionIdx];
              const chosen = selectedAnswers[q.id];
              const answered = chosen !== undefined;

              return (
                <div className="space-y-4">
                  <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Challenge {questionIdx + 1} of {activeScenario.questions.length}
                  </div>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                    {q.prompt}
                  </h3>
                  {q.evidenceSnippet && (
                    <pre className="overflow-x-auto rounded-lg border border-slate-200 bg-slate-950 p-3.5 font-mono text-xs text-cyan-300 dark:border-cs-border">
                      {q.evidenceSnippet}
                    </pre>
                  )}

                  <div className="space-y-2.5">
                    {q.options.map((opt, idx) => {
                      const isCorrect = idx === q.correctIndex;
                      const isSelected = chosen === idx;
                      let style =
                        'border-slate-200 bg-white hover:border-blue-500/50 dark:border-cs-border dark:bg-cs-surface';
                      if (answered) {
                        if (isCorrect) {
                          style = 'border-emerald-500 bg-emerald-500/10';
                        } else if (isSelected) {
                          style = 'border-rose-500 bg-rose-500/10';
                        }
                      }

                      return (
                        <button
                          key={opt}
                          type="button"
                          disabled={answered}
                          onClick={() => handleSelectOption(q.id, idx)}
                          className={`flex w-full items-center justify-between gap-3 rounded-lg border p-3.5 text-left text-sm transition ${style}`}
                        >
                          <span className="text-slate-800 dark:text-slate-100">{opt}</span>
                          {answered && isCorrect && (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                          )}
                          {answered && isSelected && !isCorrect && (
                            <XCircle className="h-4 w-4 shrink-0 text-rose-500" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {answered && (
                    <div className="cs-card-elevated space-y-3 p-4">
                      <p className="text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                        Explanation
                      </p>
                      <p className="text-sm text-slate-700 dark:text-slate-200">{q.explanation}</p>
                      <button
                        type="button"
                        onClick={handleNextOrFinish}
                        className="cs-btn-primary text-xs"
                      >
                        {questionIdx < activeScenario.questions.length - 1
                          ? 'Next Challenge'
                          : 'Complete Scenario'}
                      </button>
                    </div>
                  )}
                </div>
              );
            })()
          )}
        </div>
      ) : (
        <>
          {/* Filters */}
          <div className="cs-card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-1.5">
              {DIFFICULTIES.map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setDifficultyFilter(lvl)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                    difficultyFilter === lvl
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-cs-surface dark:text-slate-300 dark:hover:bg-cs-elevated'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as 'All' | TrainingCategory)}
              className="cs-input w-full sm:w-64"
              aria-label="Filter by training category"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === 'All' ? 'All Categories' : cat}
                </option>
              ))}
            </select>
          </div>

          {/* Scenario Grid */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredScenarios.map((scenario) => {
              const done = training.completedScenarioIds.includes(scenario.id);
              const bestScore = training.scenarioScores[scenario.id];
              return (
                <div key={scenario.id} className="cs-card flex flex-col justify-between p-5">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          scenario.difficulty === 'Beginner'
                            ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                            : scenario.difficulty === 'Intermediate'
                              ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                              : 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {scenario.difficulty}
                      </span>
                      <span className="font-mono text-xs text-cyan-600 dark:text-cyan-400">
                        +{scenario.xpReward} XP
                      </span>
                    </div>
                    <h3 className="mt-3 text-base font-semibold text-slate-900 dark:text-white">
                      {scenario.title}
                    </h3>
                    <p className="mt-1 text-xs font-medium text-blue-600 dark:text-blue-400">
                      {scenario.category}
                    </p>
                    <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      {scenario.briefing}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-slate-200 pt-3 dark:border-cs-border">
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      {done ? `Completed (${bestScore ?? 100}%)` : 'Not attempted'}
                    </span>
                    <button
                      type="button"
                      onClick={() => startScenario(scenario)}
                      className="cs-btn-primary px-3 py-1.5 text-xs"
                    >
                      <Swords className="h-3.5 w-3.5" />
                      {done ? 'Replay' : 'Start'}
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
