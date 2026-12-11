import { jsPDF } from 'jspdf';
import type { EvidenceRow, IncidentRow, IdentifierRow } from './types';
import type { IncidentMatch } from './types';
import { buildTimeline } from './incidents';

interface ReportInput {
  incident: IncidentRow;
  evidence: EvidenceRow[];
  identifiers: { identifier: IdentifierRow; source: string }[];
  relatedIncidents: IncidentRow[];
  matches: IncidentMatch[];
}

function sectionTitle(doc: jsPDF, y: number, title: string): number {
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(8, 18, 38);
  doc.text(title, 14, y);
  doc.setDrawColor(34, 180, 220);
  doc.setLineWidth(0.6);
  doc.line(14, y + 1.5, 196, y + 1.5);
  return y + 8;
}

function bodyText(doc: jsPDF, y: number, text: string, maxWidth = 182): number {
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(40, 40, 40);
  const lines = doc.splitTextToSize(text || '-', maxWidth);
  doc.text(lines, 14, y);
  return y + lines.length * 4.8;
}

function fieldRows(doc: jsPDF, y: number, rows: [string, string][]): number {
  doc.setFontSize(9.5);
  for (const [label, value] of rows) {
    if (!value) continue;
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(60, 60, 60);
    doc.text(`${label}:`, 14, y);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(40, 40, 40);
    const lines = doc.splitTextToSize(value, 130);
    doc.text(lines, 62, y);
    y += Math.max(5.5, lines.length * 4.8);
  }
  return y;
}

export function generateComplaintReport(input: ReportInput): jsPDF {
  const { incident, evidence, identifiers, relatedIncidents, matches } = input;
  const doc = new jsPDF();
  const generatedAt = new Date().toLocaleString();
  let page = 1;
  let y = 0;

  const header = () => {
    doc.setFillColor(5, 11, 24);
    doc.rect(0, 0, 210, 26, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(15);
    doc.setTextColor(103, 232, 249);
    doc.text('TRUSTNET AI', 14, 12);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(200, 210, 225);
    doc.text('Complaint Assistance Report - For User Review', 14, 18);
    doc.setFontSize(8);
    doc.text(`Generated: ${generatedAt}`, 196, 12, { align: 'right' });
    doc.text(`Page ${page}`, 196, 18, { align: 'right' });
    y = 36;
  };

  const ensureSpace = (needed: number) => {
    if (y + needed > 282) {
      doc.addPage();
      page += 1;
      header();
    }
  };

  header();

  // 1. Incident summary
  y = sectionTitle(doc, y, '1. Incident Summary');
  ensureSpace(30);
  y = fieldRows(doc, y, [
    ['Incident ID', incident.id],
    ['Title', incident.title],
    ['Category', incident.category],
    ['Status', incident.status],
    ['Registered on', new Date(incident.created_at).toLocaleString()],
  ]);
  y += 4;

  // 2. User description
  ensureSpace(20);
  y = sectionTitle(doc, y, '2. User-Provided Description');
  ensureSpace(14);
  y = bodyText(doc, y, incident.description);
  y += 4;

  // 3. Transaction details
  ensureSpace(30);
  y = sectionTitle(doc, y, '3. Transaction Details');
  ensureSpace(20);
  y = fieldRows(doc, y, [
    ['Incident date', incident.incident_date ?? '-'],
    ['Approx. time', incident.incident_time ?? '-'],
    ['Transaction date', incident.transaction_date ?? '-'],
    ['Amount', incident.amount != null ? `INR ${incident.amount}` : '-'],
    ['Payment method', incident.payment_method ?? '-'],
    ['Bank / provider', incident.bank_provider ?? '-'],
    ['Reference no.', incident.reference_number ?? '-'],
    ['Additional details', incident.additional_details ?? ''],
  ]);
  y += 4;

  // 4. Extracted identifiers
  ensureSpace(25);
  y = sectionTitle(doc, y, '4. Extracted & Entered Identifiers');
  if (identifiers.length === 0) {
    ensureSpace(10);
    y = bodyText(doc, y, 'No identifiers were recorded for this incident.');
  } else {
    ensureSpace(identifiers.length * 7 + 6);
    doc.setFontSize(9.5);
    for (const { identifier, source } of identifiers) {
      doc.setFont('helvetica', 'bold');
      doc.text(`${identifier.type.toUpperCase()}`, 14, y);
      doc.setFont('helvetica', 'normal');
      doc.text(identifier.display, 34, y);
      doc.setTextColor(110, 110, 110);
      doc.text(`(${source.replace('_', ' ')}, ${identifier.verification_status.replace('_', ' ')})`, 120, y);
      doc.setTextColor(40, 40, 40);
      y += 6;
    }
  }
  y += 4;

  // 5. Evidence index
  ensureSpace(25);
  y = sectionTitle(doc, y, '5. Evidence Index');
  if (evidence.length === 0) {
    ensureSpace(10);
    y = bodyText(doc, y, 'No evidence files were uploaded for this incident.');
  } else {
    ensureSpace(evidence.length * 8 + 6);
    for (const ev of evidence) {
      doc.setFontSize(9);
      doc.setFont('helvetica', 'bold');
      doc.text(`- ${ev.filename}`, 16, y);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(110, 110, 110);
      doc.text(
        `${ev.file_type.toUpperCase()} | ${(ev.file_size / 1024).toFixed(0)} KB | ${ev.status} | uploaded ${new Date(ev.created_at).toLocaleString()}`,
        20,
        y + 4,
      );
      doc.setTextColor(40, 40, 40);
      y += 10;
    }
  }
  y += 2;

  // 6. OCR / extraction information
  ensureSpace(25);
  y = sectionTitle(doc, y, '6. Extraction (OCR) Information');
  const withText = evidence.filter((e) => e.extracted_text);
  if (withText.length === 0) {
    ensureSpace(10);
    y = bodyText(doc, y, 'No text was extracted from evidence files (or no files support extraction).');
  } else {
    for (const ev of withText) {
      ensureSpace(20);
      y = bodyText(doc, y, `From ${ev.filename}:`, 182);
      const snippet = ev.extracted_text!.slice(0, 1200);
      y = bodyText(doc, y, snippet);
      y += 3;
    }
  }
  y += 2;

  // 7. Timeline
  ensureSpace(25);
  y = sectionTitle(doc, y, '7. Incident Timeline');
  const timeline = buildTimeline(incident, evidence);
  if (timeline.length === 0) {
    ensureSpace(10);
    y = bodyText(doc, y, 'No timestamped events are available for this incident.');
  } else {
    for (const ev of timeline) {
      ensureSpace(12);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.text(new Date(ev.at).toLocaleString(), 16, y);
      doc.setFont('helvetica', 'normal');
      const lines = doc.splitTextToSize(`${ev.label} [${ev.source}]`, 150);
      doc.text(lines, 66, y);
      y += Math.max(6, lines.length * 4.8);
    }
  }
  y += 2;

  // 8. Historical matching results
  ensureSpace(25);
  y = sectionTitle(doc, y, '8. Historical Matching Results');
  if (matches.length === 0) {
    ensureSpace(12);
    y = bodyText(doc, y, 'No matching reports were found in the shared intelligence database for this incident\u2019s identifiers.');
  } else {
    for (const m of matches) {
      ensureSpace(12);
      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      const lines = doc.splitTextToSize(
        `- "${m.title}" (${m.category}) registered ${new Date(m.created_at).toLocaleDateString()} \u2014 shared identifier (${m.link_source.replace('_', ' ')}).`,
        182,
      );
      doc.text(lines, 16, y);
      y += Math.max(6, lines.length * 4.8);
    }
  }
  y += 2;

  // 9. Possible shared indicators
  ensureSpace(20);
  y = sectionTitle(doc, y, '9. Possible Shared Indicators');
  if (relatedIncidents.length === 0) {
    ensureSpace(10);
    y = bodyText(doc, y, 'This incident does not currently share identifiers with other registered incidents.');
  } else {
    for (const rel of relatedIncidents) {
      ensureSpace(12);
      const lines = doc.splitTextToSize(
        `- "${rel.title}" (${rel.category}) \u2014 connected through a shared identifier. This only indicates a match in available records; it does not establish identity, coordination or guilt.`,
        182,
      );
      doc.text(lines, 16, y);
      y += Math.max(6, lines.length * 4.8);
    }
  }
  y += 2;

  // 10. Missing / pending evidence
  ensureSpace(20);
  y = sectionTitle(doc, y, '10. Missing or Pending Evidence');
  const missing: string[] = [];
  if (!incident.reference_number) missing.push('Transaction reference number was not provided.');
  if (!incident.bank_provider) missing.push('Bank / payment provider name was not provided.');
  if (evidence.length === 0) missing.push('No evidence files were uploaded.');
  for (const ev of evidence) {
    if (ev.status !== 'processed') missing.push(`Evidence "${ev.filename}" finished with status: ${ev.status}.`);
  }
  y = bodyText(doc, y, missing.length > 0 ? missing.map((m) => `- ${m}`).join('\n') : 'No missing evidence items were detected.');
  y += 4;

  // 11. Limitations and disclaimers
  ensureSpace(40);
  y = sectionTitle(doc, y, '11. Limitations and Disclaimers');
  const disclaimers = [
    'This document is a complaint-assistance aid generated from user-provided information and automated extraction. It is NOT an official police complaint, FIR, or government acknowledgement.',
    'Extracted information comes from automated OCR/pattern recognition and may contain errors. It is not verified information.',
    'Historical matches only indicate that an identifier appears in previously registered reports available to this platform. They do not establish identity, coordination, or guilt of any person.',
    'Risk assessments are prototype rule-based indicators, not statistically validated probabilities.',
    'Submit official complaints through your bank and your country\u2019s authorised cybercrime reporting channels.',
  ];
  for (const d of disclaimers) {
    ensureSpace(16);
    y = bodyText(doc, y, `\u2022 ${d}`);
    y += 2;
  }

  return doc;
}
