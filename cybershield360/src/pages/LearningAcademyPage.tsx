import { useState } from 'react';
import { Award, BookOpen, CheckCircle2, Clock, Download } from 'lucide-react';
import { ACADEMY_COURSES, type AcademyCourse } from '../data/academyData';
import { useApp } from '../context/AppContext';
import { exportCertificatePdf } from '../services/pdfExport';
import { NoticeBanner, PageHeader } from '../components/ui/Primitives';

export function LearningAcademyPage() {
  const { profile, training, completeAcademyCourse, pushToast } = useApp();
  const [activeCourse, setActiveCourse] = useState<AcademyCourse | null>(null);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [submitted, setSubmitted] = useState(false);

  const openCourse = (course: AcademyCourse) => {
    setActiveCourse(course);
    setAnswers({});
    setSubmitted(false);
  };

  const handleSubmitQuiz = () => {
    if (!activeCourse) return;
    const correct = activeCourse.quiz.filter((q, idx) => answers[idx] === q.correctIndex).length;
    const pct = Math.round((correct / activeCourse.quiz.length) * 100);
    setSubmitted(true);
    if (pct >= 50) {
      completeAcademyCourse(activeCourse.id, pct, activeCourse.xpReward);
      pushToast({
        title: 'Course Assessment Passed',
        description: `${activeCourse.title} (${pct}%) • Certificate unlocked`,
        variant: 'success',
      });
    } else {
      pushToast({
        title: 'Review & Retry Quiz',
        description: `Score was ${pct}%. Score at least 50% to earn the completion certificate.`,
        variant: 'warning',
      });
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="CyberShield 360 Learning Academy"
        subtitle="Structured cybersecurity education across 8 core courses with interactive knowledge checks and educational certificates."
        badge={`${training.completedCourseIds.length}/${ACADEMY_COURSES.length} Completed`}
      />

      <NoticeBanner variant="info" title="Certificate Disclosure">
        Completion certificates generated here are{' '}
        <strong>platform-issued educational completion certificates</strong> for personal learning
        and academic demonstration. They are not accredited or official industry certifications.
      </NoticeBanner>

      {activeCourse ? (
        <div className="space-y-6">
          <div className="cs-card p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4 dark:border-cs-border">
              <div>
                <span className="rounded bg-cyan-500/15 px-2.5 py-0.5 text-xs font-semibold text-cyan-700 dark:text-cyan-300">
                  {activeCourse.level} • {activeCourse.durationMinutes} min
                </span>
                <h2 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
                  {activeCourse.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveCourse(null)}
                className="cs-btn-secondary text-xs"
              >
                Back to Catalog
              </button>
            </div>

            <div className="mt-5 space-y-5">
              {activeCourse.lessons.map((lesson, idx) => (
                <div key={lesson.title} className="cs-card-elevated space-y-2.5 p-4">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    Lesson {idx + 1}: {lesson.title}
                  </h3>
                  {lesson.content.map((para) => (
                    <p key={para} className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      {para}
                    </p>
                  ))}
                  <p className="rounded bg-blue-500/10 px-3 py-2 text-xs text-blue-700 dark:text-blue-300">
                    <strong>Key Takeaway:</strong> {lesson.keyTakeaway}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Quiz */}
          <div className="cs-card space-y-5 p-6">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Knowledge Check Quiz
            </h3>
            {activeCourse.quiz.map((q, qIdx) => (
              <div key={q.question} className="space-y-2.5">
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  {qIdx + 1}. {q.question}
                </p>
                <div className="space-y-2">
                  {q.options.map((opt, optIdx) => {
                    const selected = answers[qIdx] === optIdx;
                    const isCorrect = optIdx === q.correctIndex;
                    let cls =
                      'border-slate-200 dark:border-cs-border dark:bg-cs-surface hover:border-blue-500/40';
                    if (submitted) {
                      if (isCorrect) cls = 'border-emerald-500 bg-emerald-500/10';
                      else if (selected) cls = 'border-rose-500 bg-rose-500/10';
                    } else if (selected) {
                      cls = 'border-blue-500 bg-blue-500/10';
                    }
                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={submitted}
                        onClick={() => setAnswers((prev) => ({ ...prev, [qIdx]: optIdx }))}
                        className={`flex w-full items-center justify-between rounded-lg border p-3 text-left text-xs transition ${cls}`}
                      >
                        <span className="text-slate-800 dark:text-slate-100">{opt}</span>
                        {submitted && isCorrect && (
                          <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                        )}
                      </button>
                    );
                  })}
                </div>
                {submitted && (
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    <strong>Explanation:</strong> {q.explanation}
                  </p>
                )}
              </div>
            ))}

            <div className="flex flex-wrap items-center gap-3">
              {!submitted ? (
                <button
                  type="button"
                  disabled={Object.keys(answers).length < activeCourse.quiz.length}
                  onClick={handleSubmitQuiz}
                  className="cs-btn-primary text-xs"
                >
                  Submit Knowledge Check
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => openCourse(activeCourse)}
                    className="cs-btn-secondary text-xs"
                  >
                    Retake Quiz
                  </button>
                  {training.completedCourseIds.includes(activeCourse.id) && (
                    <button
                      type="button"
                      onClick={() =>
                        exportCertificatePdf({
                          recipientName: profile.displayName,
                          courseTitle: activeCourse.title,
                          scorePercent: training.quizScores[activeCourse.id] ?? 100,
                          completedDate: new Date().toISOString(),
                          certificateId: `CS360-${activeCourse.id.toUpperCase()}`,
                        })
                      }
                      className="cs-btn-primary text-xs"
                    >
                      <Download className="h-4 w-4" />
                      Download Educational Certificate (PDF)
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {ACADEMY_COURSES.map((course) => {
            const done = training.completedCourseIds.includes(course.id);
            const score = training.quizScores[course.id];
            return (
              <div key={course.id} className="cs-card flex flex-col justify-between p-5">
                <div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="rounded-full bg-blue-500/10 px-2.5 py-0.5 font-semibold text-blue-600 dark:text-blue-400">
                      {course.level}
                    </span>
                    <span className="flex items-center gap-1 text-slate-500">
                      <Clock className="h-3.5 w-3.5" />
                      {course.durationMinutes}m • +{course.xpReward} XP
                    </span>
                  </div>
                  <h3 className="mt-3 text-base font-semibold text-slate-900 dark:text-white">
                    {course.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {course.summary}
                  </p>
                </div>

                <div className="mt-4 space-y-2 border-t border-slate-200 pt-3 dark:border-cs-border">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-500">
                      {done ? `Certified (${score ?? 100}%)` : `${course.lessons.length} lessons + quiz`}
                    </span>
                    <button
                      type="button"
                      onClick={() => openCourse(course)}
                      className="cs-btn-primary px-3 py-1.5 text-xs"
                    >
                      <BookOpen className="h-3.5 w-3.5" />
                      {done ? 'Review' : 'Start Course'}
                    </button>
                  </div>
                  {done && (
                    <button
                      type="button"
                      onClick={() =>
                        exportCertificatePdf({
                          recipientName: profile.displayName,
                          courseTitle: course.title,
                          scorePercent: score ?? 100,
                          completedDate: new Date().toISOString(),
                          certificateId: `CS360-${course.id.toUpperCase()}`,
                        })
                      }
                      className="cs-btn-secondary w-full py-1.5 text-xs"
                    >
                      <Award className="h-3.5 w-3.5 text-amber-500" />
                      Download Educational Certificate
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
