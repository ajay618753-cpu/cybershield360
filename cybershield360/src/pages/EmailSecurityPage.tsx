import React, { useState } from 'react';
import { Download, MailCheck, ShieldAlert } from 'lucide-react';
import { analyzeEmailHeaders, type EmailHeaderAnalysis } from '../engines/emailSecurity';
import { useApp } from '../context/AppContext';
import { exportReportToPdf } from '../services/pdfExport';
import { NoticeBanner, PageHeader, RiskBadge } from '../components/ui/Primitives';
import type { AnalysisReport } from '../types/cybershield';

const SAMPLE_HEADER = `Return-Path: <bounce@mailer-notify.test>
Received: from unknown-relay.test (198.51.100.77) by mx.example.edu with ESMTPS; Mon, 01 Dec 2026 10:14:22 +0000
Authentication-Results: mx.example.edu; spf=softfail smtp.mailfrom=mailer-notify.test; dkim=fail header.d=example-bank.com; dmarc=fail action=quarantine header.from=example-bank.com
From: "Security Desk" <alerts@example-bank.com>
Reply-To: verify-account@support-desk-external.test
To: student@example.edu
Subject: Urgent: Confirm Your Account Access
Date: Mon, 01 Dec 2026 10:14:20 +0000
Message-ID: <99812.11@mailer-notify.test>`;

export function EmailSecurityPage() {
  const { recordAnalysis, pushToast } = useApp();
  const [rawHeaders, setRawHeaders] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<EmailHeaderAnalysis | null>(null);
  const [savedReport, setSavedReport] = useState<AnalysisReport | null>(null);

  const handleAnalyze = async (e?: React.FormEvent, override?: string) => {
    if (e) e.preventDefault();
    const input = override ?? rawHeaders;
    if (override) setRawHeaders(override);

    const outcome = analyzeEmailHeaders(input);
    if (!outcome.ok) {
      setError(outcome.error);
      setResult(null);
      return;
    }

    setError(null);
    setResult(outcome.result);

    const report = await recordAnalysis({
      module: 'email-security',
      moduleLabel: 'Email Security',
      action: 'Analyzed email headers',
      target: `From: ${outcome.result.fromAddress}`,
      riskLevel: outcome.result.riskLevel,
      riskScore: outcome.result.riskScore,
      title: `Email Header Analysis (${outcome.result.fromDomain})`,
      summary: `Parsed routing and authentication headers. Classification: ${outcome.result.riskLevel}. SPF: ${outcome.result.spfStatus}; DKIM: ${outcome.result.dkimStatus}; DMARC: ${outcome.result.dmarcStatus}.`,
      indicators: outcome.result.indicators,
      findings: outcome.result.findings,
      recommendations: outcome.result.recommendations,
      limitations: outcome.result.limitations,
    });
    setSavedReport(report);
    pushToast({
      title: 'Email Headers Analyzed',
      description: `Classification: ${outcome.result.riskLevel}`,
      variant: outcome.result.riskLevel === 'High Risk' ? 'warning' : 'success',
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Email Security Analyzer"
        subtitle="Inspect raw email headers locally for sender spoofing, Reply-To mismatches, relay hops, and SPF/DKIM/DMARC evidence."
        badge="No Mailbox Access Needed"
      />

      <NoticeBanner variant="info" title="Privacy & Honest Verification">
        CyberShield 360 never requests email account passwords. When SPF, DKIM, or DMARC results
        are absent from pasted headers, the analyzer reports them honestly as unavailable rather than
        guessing pass or fail.
      </NoticeBanner>

      <form onSubmit={(e) => void handleAnalyze(e)} className="cs-card space-y-4 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor="email-headers-input"
            className="text-sm font-medium text-slate-900 dark:text-white"
          >
            Paste raw email headers ("View Original" / "Show Source" in your mail client)
          </label>
          <button
            type="button"
            onClick={() => void handleAnalyze(undefined, SAMPLE_HEADER)}
            className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-blue-500/40 dark:border-cs-border dark:bg-cs-surface dark:text-slate-300"
          >
            Load Example Spoofed Header
          </button>
        </div>

        <textarea
          id="email-headers-input"
          rows={7}
          value={rawHeaders}
          onChange={(e) => setRawHeaders(e.target.value)}
          placeholder="From: ...&#10;Reply-To: ...&#10;Authentication-Results: ..."
          className="cs-input font-mono text-xs"
        />

        {error && (
          <NoticeBanner variant="error" title="Header Input Required">
            {error}
          </NoticeBanner>
        )}

        <button type="submit" className="cs-btn-primary">
          <MailCheck className="h-4 w-4" />
          Analyze Email Headers
        </button>
      </form>

      {result && (
        <div className="space-y-6">
          <div className="cs-card p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4 dark:border-cs-border">
              <div className="flex items-center gap-3">
                <RiskBadge level={result.riskLevel} />
                <span className="font-mono text-xs text-slate-500">
                  Header Risk Score: {result.riskScore}/100
                </span>
              </div>
              {savedReport && (
                <button
                  type="button"
                  onClick={() => exportReportToPdf(savedReport)}
                  className="cs-btn-secondary text-xs"
                >
                  <Download className="h-4 w-4" />
                  Export PDF Report
                </button>
              )}
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <div className="cs-card-elevated p-3">
                <p className="text-[11px] uppercase text-slate-500">From (Visible Sender)</p>
                <p className="mt-1 break-all font-mono text-xs text-slate-900 dark:text-white">
                  {result.fromAddress}
                </p>
              </div>
              <div className="cs-card-elevated p-3">
                <p className="text-[11px] uppercase text-slate-500">Reply-To (Reply Destination)</p>
                <p className="mt-1 break-all font-mono text-xs text-slate-900 dark:text-white">
                  {result.replyToAddress}
                </p>
              </div>
              <div className="cs-card-elevated p-3">
                <p className="text-[11px] uppercase text-slate-500">Return-Path (Bounce Envelope)</p>
                <p className="mt-1 break-all font-mono text-xs text-slate-900 dark:text-white">
                  {result.returnPathAddress}
                </p>
              </div>
              <div className="cs-card-elevated p-3">
                <p className="text-[11px] uppercase text-slate-500">SPF Status</p>
                <p className="mt-1 text-xs font-medium text-slate-900 dark:text-white">
                  {result.spfStatus}
                </p>
              </div>
              <div className="cs-card-elevated p-3">
                <p className="text-[11px] uppercase text-slate-500">DKIM Status</p>
                <p className="mt-1 text-xs font-medium text-slate-900 dark:text-white">
                  {result.dkimStatus}
                </p>
              </div>
              <div className="cs-card-elevated p-3">
                <p className="text-[11px] uppercase text-slate-500">DMARC Status</p>
                <p className="mt-1 text-xs font-medium text-slate-900 dark:text-white">
                  {result.dmarcStatus}
                </p>
              </div>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="cs-card p-5">
              <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                <ShieldAlert className="h-4 w-4 text-amber-500" />
                Header Findings & Indicators
              </h3>
              <div className="space-y-2.5">
                {result.indicators.map((ind) => (
                  <div
                    key={ind.id}
                    className="rounded-lg border border-slate-200 p-3 dark:border-cs-border"
                  >
                    <p className="text-xs font-semibold text-slate-900 dark:text-white">
                      {ind.label}
                    </p>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                      {ind.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="cs-card p-5">
              <h3 className="mb-3 text-sm font-semibold text-slate-900 dark:text-white">
                Received Relay Hops ({result.receivedHops.length})
              </h3>
              {result.receivedHops.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  No Received headers found in the pasted snippet.
                </p>
              ) : (
                <div className="space-y-2">
                  {result.receivedHops.map((hop, idx) => (
                    <div
                      key={`${idx}-${hop.slice(0, 20)}`}
                      className="rounded-lg border border-slate-200 p-2.5 font-mono text-[11px] text-slate-700 dark:border-cs-border dark:text-slate-300"
                    >
                      Hop {idx + 1}: {hop}
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-4 border-t border-slate-200 pt-3 dark:border-cs-border">
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  Protocol Reference
                </p>
                <ul className="mt-1.5 space-y-1 text-xs text-slate-600 dark:text-slate-400">
                  <li>• <strong>SPF</strong> verifies whether the sending server IP is authorized by the domain.</li>
                  <li>• <strong>DKIM</strong> checks cryptographic message integrity via domain signatures.</li>
                  <li>• <strong>DMARC</strong> ensures the visible From domain aligns with SPF or DKIM.</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
