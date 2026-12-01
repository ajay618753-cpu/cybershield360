import { jsPDF } from 'jspdf';
import type { AnalysisReport } from '../types/cybershield';

export function exportReportToPdf(report: AnalysisReport): void {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 44;
  const maxLineWidth = pageWidth - margin * 2;
  let y = 50;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - 50) {
      doc.addPage();
      y = 50;
    }
  };

  // Header bar
  doc.setFillColor(11, 18, 34);
  doc.rect(0, 0, pageWidth, 84, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.text('CYBERSHIELD 360', margin, 36);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(148, 163, 184);
  doc.text('Unified Cybersecurity Intelligence & Awareness Platform', margin, 54);
  doc.text(`Report ID: ${report.id}`, pageWidth - margin, 36, { align: 'right' });
  doc.text(new Date(report.createdAt).toLocaleString(), pageWidth - margin, 54, { align: 'right' });

  y = 112;
  doc.setTextColor(15, 23, 42);

  if (report.isSample) {
    doc.setFillColor(254, 243, 199);
    doc.roundedRect(margin, y - 14, maxLineWidth, 24, 4, 4, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(146, 64, 14);
    doc.text('SAMPLE DEMONSTRATION DATA — ILLUSTRATIVE EXAMPLE ONLY', margin + 10, y + 2);
    y += 28;
    doc.setTextColor(15, 23, 42);
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  const titleLines = doc.splitTextToSize(report.title, maxLineWidth) as string[];
  doc.text(titleLines, margin, y);
  y += titleLines.length * 18 + 8;

  // Meta grid
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text(`Module: `, margin, y);
  doc.setFont('helvetica', 'normal');
  doc.text(report.moduleLabel, margin + 52, y);

  doc.setFont('helvetica', 'bold');
  doc.text(`Classification: `, margin + 220, y);
  doc.setFont('helvetica', 'normal');
  doc.text(
    report.riskScore !== undefined ? `${report.riskLevel} (Score: ${report.riskScore}/100)` : report.riskLevel,
    margin + 300,
    y
  );
  y += 18;

  doc.setFont('helvetica', 'bold');
  doc.text('Target / Input: ', margin, y);
  doc.setFont('helvetica', 'normal');
  const inputLines = doc.splitTextToSize(report.inputSummary, maxLineWidth - 82) as string[];
  doc.text(inputLines, margin + 82, y);
  y += inputLines.length * 14 + 14;

  // Summary
  ensureSpace(60);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(37, 99, 235);
  doc.text('Executive Summary', margin, y);
  y += 16;
  doc.setTextColor(30, 41, 59);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  const summaryLines = doc.splitTextToSize(report.summary, maxLineWidth) as string[];
  doc.text(summaryLines, margin, y);
  y += summaryLines.length * 14 + 16;

  // Findings table
  if (report.findings.length > 0) {
    ensureSpace(60);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(37, 99, 235);
    doc.text('Technical Findings', margin, y);
    y += 16;
    doc.setFontSize(9.5);
    for (const item of report.findings) {
      const valLines = doc.splitTextToSize(item.value || 'Unavailable', maxLineWidth - 150) as string[];
      ensureSpace(valLines.length * 13 + 8);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(51, 65, 85);
      doc.text(item.label, margin, y);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(15, 23, 42);
      doc.text(valLines, margin + 150, y);
      y += Math.max(15, valLines.length * 13 + 4);
    }
    y += 10;
  }

  // Indicators
  if (report.indicators.length > 0) {
    ensureSpace(60);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(37, 99, 235);
    doc.text('Detected Indicators', margin, y);
    y += 16;
    doc.setFontSize(9.5);
    for (const ind of report.indicators) {
      const descLines = doc.splitTextToSize(ind.description, maxLineWidth - 16) as string[];
      ensureSpace(descLines.length * 13 + 22);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(15, 23, 42);
      doc.text(`[${ind.severity.toUpperCase()}] ${ind.label}`, margin, y);
      y += 13;
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(71, 85, 105);
      doc.text(descLines, margin + 12, y);
      y += descLines.length * 13 + 6;
    }
    y += 8;
  }

  // Recommendations
  if (report.recommendations.length > 0) {
    ensureSpace(60);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(37, 99, 235);
    doc.text('Recommended Actions', margin, y);
    y += 16;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(30, 41, 59);
    for (const rec of report.recommendations) {
      const recLines = doc.splitTextToSize(`• ${rec}`, maxLineWidth) as string[];
      ensureSpace(recLines.length * 13 + 6);
      doc.text(recLines, margin, y);
      y += recLines.length * 13 + 4;
    }
    y += 10;
  }

  // Limitations
  if (report.limitations.length > 0) {
    ensureSpace(60);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(37, 99, 235);
    doc.text('Analysis Scope & Limitations', margin, y);
    y += 16;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(71, 85, 105);
    for (const lim of report.limitations) {
      const limLines = doc.splitTextToSize(`- ${lim}`, maxLineWidth) as string[];
      ensureSpace(limLines.length * 13 + 6);
      doc.text(limLines, margin, y);
      y += limLines.length * 13 + 4;
    }
  }

  const safeSlug = report.module.replace(/[^a-z0-9-]/gi, '-');
  doc.save(`cybershield360-${safeSlug}-${report.id.slice(0, 8)}.pdf`);
}

export function exportCertificatePdf(params: {
  recipientName: string;
  courseTitle: string;
  scorePercent: number;
  completedDate: string;
  certificateId: string;
}): void {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
  const w = doc.internal.pageSize.getWidth();
  const h = doc.internal.pageSize.getHeight();

  // Deep navy frame
  doc.setFillColor(11, 18, 34);
  doc.rect(0, 0, w, h, 'F');
  doc.setDrawColor(59, 130, 246);
  doc.setLineWidth(3);
  doc.rect(28, 28, w - 56, h - 56);
  doc.setDrawColor(6, 182, 212);
  doc.setLineWidth(1);
  doc.rect(38, 38, w - 76, h - 76);

  doc.setTextColor(56, 189, 248);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('CYBERSHIELD 360 LEARNING ACADEMY', w / 2, 92, { align: 'center' });

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(30);
  doc.text('Educational Completion Certificate', w / 2, 145, { align: 'center' });

  doc.setTextColor(148, 163, 184);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(13);
  doc.text('This acknowledges that', w / 2, 200, { align: 'center' });

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(26);
  doc.text(params.recipientName || 'CyberShield 360 Learner', w / 2, 244, { align: 'center' });

  doc.setTextColor(148, 163, 184);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(13);
  doc.text('has successfully completed the interactive educational module', w / 2, 290, {
    align: 'center',
  });

  doc.setTextColor(96, 165, 250);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text(params.courseTitle, w / 2, 332, { align: 'center' });

  doc.setTextColor(203, 213, 225);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(12);
  doc.text(
    `Assessment Score: ${params.scorePercent}%   •   Completed: ${new Date(params.completedDate).toLocaleDateString()}`,
    w / 2,
    375,
    { align: 'center' }
  );

  doc.setFillColor(23, 34, 59);
  doc.roundedRect(90, 425, w - 180, 52, 6, 6, 'F');
  doc.setTextColor(148, 163, 184);
  doc.setFontSize(9.5);
  doc.text(
    'NOTICE: This is a platform-issued educational completion certificate generated by CyberShield 360 for personal learning and academic demonstration purposes. It is not an accredited or official industry certification.',
    w / 2,
    448,
    { align: 'center', maxWidth: w - 220 }
  );

  doc.setFontSize(9);
  doc.text(`Certificate ID: ${params.certificateId}`, w / 2, h - 55, { align: 'center' });

  doc.save(`cybershield360-certificate-${params.certificateId.slice(0, 8)}.pdf`);
}
