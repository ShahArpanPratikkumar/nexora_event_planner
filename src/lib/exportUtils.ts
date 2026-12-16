import type { BudgetExpenseRecord, ChecklistTaskRecord, EventRecord, ScheduleItem } from '../../lib/types';

function slugifyFilename(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'nexora-event';
}

function triggerFileDownload(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function downloadCsv(
  filename: string,
  headers: string[],
  rows: Array<Array<string | number | boolean | null | undefined>>,
): void {
  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ];
  triggerFileDownload(`\uFEFF${lines.join('\r\n')}`, filename, 'text/csv;charset=utf-8;');
}

export function exportExpensesToCsv(
  eventName: string,
  expenses: BudgetExpenseRecord[],
  currency: string,
): void {
  const headers = ['Date', 'Title', 'Category', 'Vendor', `Amount (${currency})`, 'Notes'];
  const rows = expenses.map((exp) => [
    exp.date,
    exp.title,
    exp.category,
    exp.vendor || '',
    exp.amount,
    exp.notes || '',
  ]);
  downloadCsv(`${slugifyFilename(eventName)}-expenses.csv`, headers, rows);
}

export function exportChecklistToCsv(eventName: string, tasks: ChecklistTaskRecord[]): void {
  const headers = ['Status', 'Title', 'Priority', 'Category', 'Assigned Role', 'Due Date', 'Description'];
  const rows = tasks.map((task) => [
    task.completed ? 'Completed' : 'Pending',
    task.title,
    task.priority,
    task.category,
    task.assignedRole,
    task.dueDate,
    task.description,
  ]);
  downloadCsv(`${slugifyFilename(eventName)}-checklist.csv`, headers, rows);
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

function formatIcsDateTime(dateStr: string, timeStr: string): string {
  const cleanDate = dateStr.replace(/-/g, '');
  const [hh = '09', mm = '00'] = timeStr.split(':');
  return `${cleanDate}T${hh.padStart(2, '0')}${mm.padStart(2, '0')}00`;
}

function formatIcsUtcStamp(date: Date): string {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

export function exportScheduleToIcs(event: EventRecord, schedule: ScheduleItem[]): void {
  const dtStamp = formatIcsUtcStamp(new Date());
  const eventsToExport =
    schedule.length > 0
      ? schedule.map((item, idx) => {
          const dtStart = formatIcsDateTime(event.eventDate, item.startTime);
          const dtEnd = formatIcsDateTime(event.eventDate, item.endTime);
          const uid = `${event.id}-block-${idx}@nexora.app`;
          const descParts = [
            `Event: ${event.eventName}`,
            `Priority: ${item.priority}`,
            `Responsible Role: ${item.responsibleRole}`,
            item.description ? `Details: ${item.description}` : '',
          ].filter(Boolean);

          return [
            'BEGIN:VEVENT',
            `UID:${uid}`,
            `DTSTAMP:${dtStamp}`,
            `DTSTART:${dtStart}`,
            `DTEND:${dtEnd}`,
            `SUMMARY:${escapeIcsText(`${item.taskName} (${event.eventName})`)}`,
            `LOCATION:${escapeIcsText(event.location)}`,
            `DESCRIPTION:${escapeIcsText(descParts.join('\n'))}`,
            'END:VEVENT',
          ].join('\r\n');
        })
      : [
          [
            'BEGIN:VEVENT',
            `UID:${event.id}-main@nexora.app`,
            `DTSTAMP:${dtStamp}`,
            `DTSTART:${formatIcsDateTime(event.eventDate, event.startTime)}`,
            `DTEND:${formatIcsDateTime(event.eventDate, event.endTime)}`,
            `SUMMARY:${escapeIcsText(event.eventName)}`,
            `LOCATION:${escapeIcsText(event.location)}`,
            `DESCRIPTION:${escapeIcsText(`${event.eventType} (${event.eventFormat}) · ${event.guestCount} guests`)}`,
            'END:VEVENT',
          ].join('\r\n'),
        ];

  const icsContent = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//NEXORA Event Planner//Run of Show//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeIcsText(event.eventName)}`,
    ...eventsToExport,
    'END:VCALENDAR',
  ].join('\r\n');

  triggerFileDownload(`${slugifyFilename(event.eventName)}-schedule.ics`, icsContent, 'text/calendar;charset=utf-8;');
}
