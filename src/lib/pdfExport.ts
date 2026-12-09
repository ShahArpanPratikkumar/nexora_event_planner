import { jsPDF } from 'jspdf';
import type {
  BudgetExpenseRecord,
  ChecklistTaskRecord,
  EventPlanRecord,
  EventRecord,
} from '../../lib/types';
import { formatCurrency, formatDate } from './utils';

export function exportEventPlanToPdf(data: {
  event: EventRecord;
  plan: EventPlanRecord | null;
  checklist: ChecklistTaskRecord[];
  expenses: BudgetExpenseRecord[];
}): void {
  const { event, plan, checklist, expenses } = data;
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 42;
  const contentWidth = pageWidth - margin * 2;
  let y = margin;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - margin) {
      doc.addPage();
      y = margin;
    }
  };

  const addSectionTitle = (title: string) => {
    ensureSpace(34);
    y += 10;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(91, 33, 182);
    doc.text(title, margin, y);
    y += 6;
    doc.setDrawColor(220, 220, 232);
    doc.setLineWidth(0.75);
    doc.line(margin, y, pageWidth - margin, y);
    y += 14;
    doc.setTextColor(24, 24, 34);
  };

  const addWrappedText = (text: string, fontSize = 9.5, isBold = false, color: [number, number, number] = [36, 36, 48]) => {
    doc.setFont('helvetica', isBold ? 'bold' : 'normal');
    doc.setFontSize(fontSize);
    doc.setTextColor(...color);
    const lines = doc.splitTextToSize(text, contentWidth);
    for (const line of lines) {
      ensureSpace(fontSize + 5);
      doc.text(line, margin, y);
      y += fontSize + 4;
    }
  };

  // Header Banner
  doc.setFillColor(15, 15, 26);
  doc.rect(0, 0, pageWidth, 92, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(167, 139, 250);
  doc.text('THE AGENT TRIO  |  AUTONOMOUS EVENT BLUEPRINT', margin, 32);

  doc.setFontSize(20);
  doc.setTextColor(255, 255, 255);
  doc.text(event.eventName, margin, 58);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(200, 200, 218);
  doc.text(
    `${event.eventType}  •  ${formatDate(event.eventDate)} (${event.startTime}–${event.endTime})  •  ${event.guestCount} Guests  •  ${event.location}`,
    margin,
    76,
  );

  y = 114;

  // Section 1: Event Overview
  addSectionTitle('1. Event Details & Validation Summary');
  const currency = event.preferences.currency;
  const actualSpent = expenses.reduce((sum, e) => sum + e.amount, 0);
  addWrappedText(
    `Format: ${event.eventFormat}  |  Total Budget: ${formatCurrency(event.totalBudget, currency)} (${event.preferences.budgetFlexibility})  |  Actual Recorded Spend: ${formatCurrency(actualSpent, currency)}`,
    9.5,
    true,
  );
  if (plan) {
    addWrappedText(
      `Validation Status: ${plan.validationStatus} (Review Rounds: ${plan.reviewCount}, Version ${plan.version}${plan.isDemoData ? ' — Demo Sample Blueprint' : ''})`,
      9.5,
      true,
      [91, 33, 182],
    );
    y += 4;
    addWrappedText(plan.mastermindOutput.eventStrategy, 9.5);
  }

  // Section 2: Chronological Schedule
  if (plan && plan.schedule.length > 0) {
    addSectionTitle('2. Chronological Schedule (Mastermind)');
    for (const item of plan.schedule) {
      ensureSpace(34);
      addWrappedText(
        `${item.startTime}–${item.endTime}  |  ${item.taskName}  [${item.priority}] — ${item.responsibleRole}`,
        9.5,
        true,
      );
      addWrappedText(item.description, 8.8, false, [80, 80, 96]);
      if (item.hasConflict && item.conflictReason) {
        addWrappedText(`Conflict Warning: ${item.conflictReason}`, 8.5, true, [185, 28, 28]);
      }
      y += 3;
    }
  }

  // Section 3: Budget Breakdown
  if (plan && plan.budgetBreakdown.length > 0) {
    addSectionTitle('3. Budget Breakdown (Workhorse — Programmatically Verified)');
    const w = plan.workhorseOutput;
    addWrappedText(
      `Total Budget: ${formatCurrency(w.totalBudget, currency)}  |  Allocated: ${formatCurrency(w.totalAllocated, currency)}  |  Estimated: ${formatCurrency(w.totalEstimated, currency)}  |  Remaining: ${formatCurrency(w.remainingBudget, currency)}  |  Est./Guest: ${formatCurrency(w.estimatedCostPerGuest, currency)}`,
      9.2,
      true,
    );
    y += 4;
    for (const cat of plan.budgetBreakdown) {
      ensureSpace(22);
      const catActual = expenses
        .filter((e) => e.category === cat.category)
        .reduce((s, e) => s + e.amount, 0);
      addWrappedText(
        `${cat.category}: Allocated ${formatCurrency(cat.allocatedAmount, currency)} (${cat.percentage.toFixed(1)}%) | Est. ${formatCurrency(cat.estimatedAmount, currency)} | Actual ${formatCurrency(catActual, currency)}`,
        9,
        true,
      );
      addWrappedText(cat.notes, 8.5, false, [80, 80, 96]);
    }
  }

  // Section 4: Execution Checklist
  addSectionTitle(`4. Execution Checklist (${checklist.filter((c) => c.completed).length}/${checklist.length} Completed)`);
  if (checklist.length === 0) {
    addWrappedText('No checklist tasks recorded yet.', 9);
  } else {
    for (const task of checklist) {
      ensureSpace(24);
      const marker = task.completed ? '[DONE]' : '[OPEN]';
      addWrappedText(
        `${marker} ${task.title}  —  Due ${formatDate(task.dueDate)}  |  ${task.priority}  |  ${task.assignedRole}`,
        9,
        true,
      );
      if (task.description) {
        addWrappedText(task.description, 8.5, false, [80, 80, 96]);
      }
    }
  }

  // Section 5: Risk Report
  if (plan) {
    addSectionTitle("5. Risk Audit & Recommendations (Devil's Advocate)");
    addWrappedText(plan.riskAnalysis.summary, 9.2);
    y += 4;
    for (const risk of plan.riskAnalysis.risks) {
      ensureSpace(40);
      addWrappedText(
        `[${risk.severity.toUpperCase()}] ${risk.title}${risk.resolved ? ' (Resolved)' : ''}`,
        9.5,
        true,
        risk.severity === 'Critical' || risk.severity === 'High' ? [185, 28, 28] : [36, 36, 48],
      );
      addWrappedText(`Impact: ${risk.potentialImpact}`, 8.8, false, [70, 70, 86]);
      addWrappedText(`Mitigation: ${risk.recommendedSolution}`, 8.8, false, [22, 101, 52]);
      y += 3;
    }
  }

  // Footer page numbers
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p += 1) {
    doc.setPage(p);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(130, 130, 145);
    doc.text(
      `Generated by THE AGENT TRIO  •  Page ${p} of ${totalPages}`,
      margin,
      pageHeight - 20,
    );
  }

  const safeSlug = event.eventName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'event-plan';
  doc.save(`${safeSlug}-blueprint.pdf`);
}
