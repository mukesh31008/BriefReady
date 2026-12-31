import { jsPDF } from 'jspdf';
import { BRIEF_SECTIONS } from './formatters.js';

const COLORS = {
  navy: [15, 23, 42],
  indigo: [67, 56, 202],
  slate: [71, 85, 105],
  muted: [100, 116, 139],
  border: [226, 232, 240],
  bgLight: [248, 249, 251],
  greenText: [5, 150, 105],
  greenBg: [236, 253, 245],
  amberText: [180, 83, 9],
  amberBg: [255, 251, 235],
  redText: [194, 65, 12],
  redBg: [255, 247, 237],
};

// Sanitize characters jsPDF's built-in Helvetica cannot render cleanly
function clean(str) {
  return String(str || '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2022/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/[^\x00-\x7F]/g, '');
}

export function exportBriefToPDF(analysis) {
  if (!analysis) return;

  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 44;
  const contentWidth = pageWidth - margin * 2;
  let y = 0;

  const ensureSpace = (needed = 40) => {
    if (y + needed > pageHeight - 52) {
      doc.addPage();
      y = 48;
    }
  };

  const drawSectionHeading = (title, accentColor = COLORS.indigo) => {
    ensureSpace(46);
    y += 12;
    doc.setFillColor(...accentColor);
    doc.rect(margin, y - 9, 4, 14, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11.5);
    doc.setTextColor(...COLORS.navy);
    doc.text(clean(title), margin + 12, y + 2);
    y += 14;
    doc.setDrawColor(...COLORS.border);
    doc.setLineWidth(0.75);
    doc.line(margin, y, margin + contentWidth, y);
    y += 14;
  };

  const writeWrapped = (text, opts = {}) => {
    const {
      fontSize = 9.5,
      color = COLORS.slate,
      style = 'normal',
      indent = 0,
      lineHeight = 13.5,
    } = opts;
    doc.setFont('helvetica', style);
    doc.setFontSize(fontSize);
    doc.setTextColor(...color);
    const lines = doc.splitTextToSize(clean(text), contentWidth - indent);
    for (const line of lines) {
      ensureSpace(lineHeight + 4);
      doc.text(line, margin + indent, y);
      y += lineHeight;
    }
  };

  const drawCard = (lines, bgColor, borderColor, textColor, subText = null) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    const titleLines = doc.splitTextToSize(clean(lines), contentWidth - 20);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    const subLines = subText ? doc.splitTextToSize(clean(subText), contentWidth - 20) : [];
    const height = Math.max(28, 16 + titleLines.length * 12 + subLines.length * 11);

    ensureSpace(height + 8);
    doc.setFillColor(...bgColor);
    doc.setDrawColor(...borderColor);
    doc.setLineWidth(0.75);
    doc.roundedRect(margin, y, contentWidth, height, 4, 4, 'FD');

    let innerY = y + 13;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.2);
    doc.setTextColor(...textColor);
    for (const l of titleLines) {
      doc.text(l, margin + 10, innerY);
      innerY += 12;
    }
    if (subLines.length > 0) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.3);
      doc.setTextColor(...COLORS.slate);
      for (const l of subLines) {
        doc.text(l, margin + 10, innerY);
        innerY += 11;
      }
    }
    y += height + 6;
  };

  // --- Cover Header Band ---
  doc.setFillColor(...COLORS.navy);
  doc.rect(0, 0, pageWidth, 108, 'F');
  doc.setFillColor(...COLORS.indigo);
  doc.rect(0, 104, pageWidth, 4, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(199, 210, 254);
  doc.text('BRIEFREADY  |  PROJECT BRIEF REVIEW', margin, 34);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.setTextColor(255, 255, 255);
  const titleLines = doc.splitTextToSize(clean(analysis.project_title || 'Untitled Project Brief'), contentWidth);
  doc.text(titleLines[0], margin, 64);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(203, 213, 225);
  const metaLine = `Generated ${new Date(analysis.analysed_at || Date.now()).toLocaleDateString()}   |   Engine: ${
    analysis.engine_label || 'Rule-Based Analyser'
  }`;
  doc.text(clean(metaLine), margin, 86);

  y = 132;

  // KPI strip
  const boxW = (contentWidth - 24) / 4;
  const kpis = [
    { label: 'CONFIRMED', value: String((analysis.confirmed || []).length), color: COLORS.greenText, bg: COLORS.greenBg },
    { label: 'UNCLEAR', value: String((analysis.unclear || []).length), color: COLORS.amberText, bg: COLORS.amberBg },
    { label: 'MISSING', value: String((analysis.missing || []).length), color: COLORS.redText, bg: COLORS.redBg },
    {
      label: 'READINESS',
      value: analysis.readiness ? `${analysis.readiness.score}/100` : String((analysis.questions || []).filter((q) => !q.answered).length),
      color: COLORS.indigo,
      bg: [238, 242, 255],
    },
  ];
  kpis.forEach((k, idx) => {
    const x = margin + idx * (boxW + 8);
    doc.setFillColor(...k.bg);
    doc.roundedRect(x, y, boxW, 44, 5, 5, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(...k.color);
    doc.text(k.label, x + 10, y + 16);
    doc.setFontSize(16);
    doc.text(k.value, x + 10, y + 35);
  });
  y += 60;

  // Notice bar
  doc.setFillColor(...COLORS.bgLight);
  doc.setDrawColor(...COLORS.border);
  doc.roundedRect(margin, y, contentWidth, 28, 4, 4, 'FD');
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8);
  doc.setTextColor(...COLORS.muted);
  doc.text(
    clean('Core principle: Only explicitly stated facts are confirmed. Unspecified details remain marked "To be confirmed".'),
    margin + 10,
    y + 17
  );
  y += 38;

  // 1. Project Overview & Brief
  const brief = analysis.edited_brief || analysis.generated_brief || {};
  drawSectionHeading('Project Brief (Assumption-Free)', COLORS.indigo);
  for (const sec of BRIEF_SECTIONS) {
    ensureSpace(34);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(...COLORS.navy);
    doc.text(clean(sec.label), margin, y);
    y += 13;
    writeWrapped(brief[sec.key] || 'To be confirmed', { fontSize: 9, indent: 8, lineHeight: 12.5 });
    y += 8;
  }

  // 2. Confirmed Requirements
  drawSectionHeading(`Confirmed Requirements (${(analysis.confirmed || []).length})`, COLORS.greenText);
  if ((analysis.confirmed || []).length === 0) {
    writeWrapped('No explicit confirmed requirements extracted.');
  } else {
    for (const c of analysis.confirmed) {
      drawCard(
        `[${c.category}] ${c.requirement}`,
        COLORS.greenBg,
        [167, 243, 208],
        COLORS.greenText,
        `Evidence quote: "${c.quote}"`
      );
    }
  }

  // 3. Unclear Requirements
  drawSectionHeading(`Unclear Statements (${(analysis.unclear || []).length})`, COLORS.amberText);
  if ((analysis.unclear || []).length === 0) {
    writeWrapped('No unclear or vague statements detected.');
  } else {
    for (const u of analysis.unclear) {
      drawCard(
        `${u.statement}`,
        COLORS.amberBg,
        [253, 230, 138],
        COLORS.amberText,
        `Evidence: "${u.quote}"  |  Why clarify: ${u.reason}`
      );
    }
  }

  // 4. Missing Information
  drawSectionHeading(`Missing Information (${(analysis.missing || []).length})`, COLORS.redText);
  if ((analysis.missing || []).length === 0) {
    writeWrapped('No obvious missing details detected.');
  } else {
    for (const m of analysis.missing) {
      drawCard(
        `${m.field} (${m.priority || 'Medium'} Priority)`,
        COLORS.redBg,
        [254, 215, 170],
        COLORS.redText,
        m.reason
      );
    }
  }

  // 4b. Conflicts & Needs Review (when present)
  if ((analysis.conflicts || []).length > 0) {
    drawSectionHeading(`Scope Conflicts Detected (${analysis.conflicts.length})`, [185, 28, 28]);
    for (const cf of analysis.conflicts) {
      drawCard(
        cf.title,
        [254, 242, 242],
        [254, 202, 202],
        [153, 27, 27],
        `${cf.description}${cf.quotes?.length ? ` | Quotes: ${cf.quotes.map((q) => `"${q}"`).join(' vs. ')}` : ''}`
      );
    }
  }
  if ((analysis.needs_review || []).length > 0) {
    drawSectionHeading(`Needs Review - EvidenceGuard (${analysis.needs_review.length})`, [190, 18, 60]);
    for (const nr of analysis.needs_review) {
      drawCard(
        `[${nr.source_type}] ${nr.statement}`,
        [255, 241, 242],
        [254, 205, 211],
        [159, 18, 57],
        nr.reason
      );
    }
  }

  // 5. Deliverables Checklist
  drawSectionHeading('Deliverables Checklist', COLORS.indigo);
  const deliverables = analysis.deliverable_items || [];
  if (deliverables.length === 0) {
    writeWrapped('No confirmed deliverables listed yet.');
  } else {
    for (const d of deliverables) {
      ensureSpace(18);
      writeWrapped(`${d.checked ? '[x]' : '[ ]'}  ${d.text}`, {
        fontSize: 9.2,
        color: COLORS.navy,
        indent: 6,
      });
    }
  }
  const pending = analysis.pending_items || [];
  if (pending.length > 0) {
    y += 6;
    ensureSpace(24);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(...COLORS.amberText);
    doc.text('Pending Confirmation (Not Yet Committed):', margin + 6, y);
    y += 13;
    for (const p of pending) {
      writeWrapped(`[?]  ${p.text}`, { fontSize: 8.8, color: COLORS.slate, indent: 10 });
    }
  }

  // 6. Client Clarification Questions
  drawSectionHeading('Prioritised Client Clarification Questions', COLORS.indigo);
  const questions = (analysis.questions || []).filter((q) => !q.answered);
  if (questions.length === 0) {
    writeWrapped('No open clarification questions.');
  } else {
    for (const priority of ['High', 'Medium', 'Low']) {
      const group = questions.filter((q) => q.priority === priority);
      if (group.length === 0) continue;
      ensureSpace(24);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      const pColor = priority === 'High' ? COLORS.redText : priority === 'Medium' ? COLORS.amberText : COLORS.slate;
      doc.setTextColor(...pColor);
      doc.text(`${priority.toUpperCase()} PRIORITY`, margin, y);
      y += 13;
      group.forEach((q, idx) => {
        writeWrapped(`${idx + 1}. ${q.question}`, { fontSize: 9.2, color: COLORS.navy, indent: 10 });
        y += 2;
      });
      y += 6;
    }
  }

  // Footer with page numbers
  const totalPages = doc.internal.getNumberOfPages();
  for (let p = 1; p <= totalPages; p += 1) {
    doc.setPage(p);
    doc.setDrawColor(...COLORS.border);
    doc.setLineWidth(0.5);
    doc.line(margin, pageHeight - 36, pageWidth - margin, pageHeight - 36);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(...COLORS.muted);
    doc.text(
      clean('BriefReady  -  Review all automated findings before sharing with a client.'),
      margin,
      pageHeight - 22
    );
    doc.text(`Page ${p} of ${totalPages}`, pageWidth - margin, pageHeight - 22, { align: 'right' });
  }

  const safeSlug = (analysis.project_title || 'project-brief')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48);
  doc.save(`briefready-${safeSlug || 'brief'}.pdf`);
}
