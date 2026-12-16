import React, { useMemo, useState } from 'react';
import { Check, Download, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { PRIORITIES, type ChecklistTaskRecord, type PriorityLevel } from '../../lib/types';
import { cn, formatDate } from '../lib/utils';
import { Button, Input, Modal, ProgressBar, Select, Textarea } from './ui/Primitives';

interface ChecklistProps {
  tasks: ChecklistTaskRecord[];
  defaultDueDate: string;
  onToggle: (task: ChecklistTaskRecord) => Promise<void>;
  onAdd: (payload: {
    title: string;
    description: string;
    priority: PriorityLevel;
    dueDate: string;
    assignedRole: string;
    category: string;
  }) => Promise<void>;
  onEdit: (
    taskId: string,
    payload: {
      title: string;
      description: string;
      priority: PriorityLevel;
      dueDate: string;
      assignedRole: string;
      category: string;
    },
  ) => Promise<void>;
  onDelete: (taskId: string) => Promise<void>;
  onExportCsv?: () => void;
}

export function Checklist({
  tasks,
  defaultDueDate,
  onToggle,
  onAdd,
  onEdit,
  onDelete,
  onExportCsv,
}: ChecklistProps) {
  const [filter, setFilter] = useState<'all' | 'pending' | 'completed'>('all');
  const [priorityFilter, setPriorityFilter] = useState<'All' | PriorityLevel>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<ChecklistTaskRecord | null>(null);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<PriorityLevel>('Medium');
  const [dueDate, setDueDate] = useState(defaultDueDate);
  const [assignedRole, setAssignedRole] = useState('Operations Manager');
  const [category, setCategory] = useState('Operations');
  const [formError, setFormError] = useState<string | null>(null);

  const completedCount = useMemo(() => tasks.filter((t) => t.completed).length, [tasks]);

  const visibleTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tasks.filter((t) => {
      if (filter === 'completed' && !t.completed) return false;
      if (filter === 'pending' && t.completed) return false;
      if (priorityFilter !== 'All' && t.priority !== priorityFilter) return false;
      if (q) {
        const matches =
          t.title.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q) ||
          t.assignedRole.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    });
  }, [tasks, filter, priorityFilter, searchQuery]);

  const openAddModal = () => {
    setEditingTask(null);
    setTitle('');
    setDescription('');
    setPriority('Medium');
    setDueDate(defaultDueDate);
    setAssignedRole('Operations Manager');
    setCategory('Operations');
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (task: ChecklistTaskRecord) => {
    setEditingTask(task);
    setTitle(task.title);
    setDescription(task.description);
    setPriority(task.priority);
    setDueDate(task.dueDate);
    setAssignedRole(task.assignedRole);
    setCategory(task.category || 'Operations');
    setFormError(null);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 2) {
      setFormError('Task title must be at least 2 characters.');
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      const payload = {
        title: title.trim(),
        description: description.trim(),
        priority,
        dueDate: dueDate || defaultDueDate,
        assignedRole: assignedRole.trim() || 'Operations Manager',
        category: category.trim() || 'Operations',
      };
      if (editingTask) {
        await onEdit(editingTask.id, payload);
      } else {
        await onAdd(payload);
      }
      setModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save task.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Top Progress + Controls */}
      <div className="rounded-2xl bg-[#11111B] border border-white/[0.08] p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold text-white">Execution Checklist</h3>
            <p className="mt-0.5 text-xs text-slate-400 font-mono tabular-nums">
              {completedCount} of {tasks.length} tasks completed
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0D0D16] border border-white/[0.08]">
              {(
                [
                  { key: 'all', label: `All (${tasks.length})` },
                  { key: 'pending', label: `Pending (${tasks.length - completedCount})` },
                  { key: 'completed', label: `Completed (${completedCount})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setFilter(tab.key)}
                  className={cn(
                    'px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer',
                    filter === tab.key
                      ? 'bg-[#8B5CF6] text-white'
                      : 'text-slate-400 hover:text-white',
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            {onExportCsv && tasks.length > 0 && (
              <Button size="sm" variant="secondary" onClick={onExportCsv}>
                <Download className="w-4 h-4" />
                <span>Export CSV</span>
              </Button>
            )}
            <Button size="sm" onClick={openAddModal}>
              <Plus className="w-4 h-4" />
              <span>Add Task</span>
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search tasks, role, or category..."
              aria-label="Search checklist tasks"
              className="w-full h-9 rounded-lg bg-[#0D0D16] border border-white/[0.08] pl-9 pr-3 text-xs text-white placeholder:text-slate-500 focus:border-[#8B5CF6] focus:outline-none"
            />
          </div>
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0D0D16] border border-white/[0.08]">
            {(['All', ...PRIORITIES] as const).map((level) => (
              <button
                key={level}
                type="button"
                onClick={() => setPriorityFilter(level)}
                className={cn(
                  'px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer',
                  priorityFilter === level
                    ? 'bg-[#22D3EE]/15 text-[#22D3EE] border border-[#22D3EE]/30'
                    : 'text-slate-400 hover:text-white border border-transparent',
                )}
              >
                {level}
              </button>
            ))}
          </div>
        </div>

        <ProgressBar
          value={completedCount}
          max={Math.max(tasks.length, 1)}
          color={completedCount === tasks.length && tasks.length > 0 ? 'green' : 'violet'}
          showValue
          label="Overall readiness"
        />
      </div>

      {/* Checklist Items */}
      {visibleTasks.length === 0 ? (
        <div className="rounded-2xl bg-[#11111B] border border-white/[0.08] p-10 text-center space-y-3">
          <p className="text-sm text-slate-400">
            {tasks.length === 0
              ? 'No checklist items yet. Add your first operational task.'
              : 'No tasks match your current filters.'}
          </p>
          {tasks.length > 0 && (filter !== 'all' || priorityFilter !== 'All' || searchQuery.trim()) && (
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setFilter('all');
                setPriorityFilter('All');
                setSearchQuery('');
              }}
            >
              Reset Filters
            </Button>
          )}
        </div>
      ) : (
        <div className="rounded-2xl bg-[#11111B] border border-white/[0.08] divide-y divide-white/[0.07]">
          {visibleTasks.map((task) => {
            const priorityColor =
              task.priority === 'Critical'
                ? 'text-[#FCA5A5]'
                : task.priority === 'High'
                  ? 'text-[#F59E0B]'
                  : task.priority === 'Medium'
                    ? 'text-[#A78BFA]'
                    : 'text-slate-400';

            return (
              <div
                key={task.id}
                className="p-5 flex items-start justify-between gap-4 hover:bg-white/[0.02] transition-colors"
              >
                <div className="flex items-start gap-3.5 min-w-0 flex-1">
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={task.completed}
                    aria-label={`Mark "${task.title}" as ${task.completed ? 'pending' : 'completed'}`}
                    onClick={() => void onToggle(task)}
                    className={cn(
                      'mt-0.5 h-5 w-5 rounded-md border flex items-center justify-center shrink-0 transition-colors cursor-pointer',
                      task.completed
                        ? 'bg-[#22C55E] border-[#22C55E] text-[#09090F]'
                        : 'bg-[#0D0D16] border-white/25 hover:border-[#8B5CF6]',
                    )}
                  >
                    {task.completed && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                  </button>

                  <div className="min-w-0 flex-1">
                    <p
                      className={cn(
                        'text-sm font-medium',
                        task.completed ? 'text-slate-500 line-through' : 'text-white',
                      )}
                    >
                      {task.title}
                    </p>
                    {task.description && (
                      <p className="mt-1 text-xs text-slate-400 leading-relaxed">
                        {task.description}
                      </p>
                    )}
                    <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-400">
                      <span className={cn('font-medium', priorityColor)}>{task.priority}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">Due {formatDate(task.dueDate)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{task.assignedRole}</span>
                      <span aria-hidden="true">·</span>
                      <span>{task.completed ? 'Completed' : 'Pending'}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEditModal(task)}
                    aria-label={`Edit ${task.title}`}
                    className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void onDelete(task.id)}
                    aria-label={`Delete ${task.title}`}
                    className="p-2 rounded-lg text-slate-400 hover:text-[#FCA5A5] hover:bg-[#EF4444]/10 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Task Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingTask ? 'Edit Checklist Task' : 'Add Custom Task'}
        description="Changes are saved directly to your event checklist."
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <p className="rounded-lg bg-[#EF4444]/10 border border-[#EF4444]/35 px-3.5 py-2.5 text-xs text-[#FCA5A5]">
              {formError}
            </p>
          )}
          <Input
            label="Task Title"
            placeholder="Confirm backup audio engineer"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
          <Textarea
            label="Description"
            placeholder="Operational notes or vendor confirmation details..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label="Priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value as PriorityLevel)}
            >
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </Select>
            <Input
              label="Due Date"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              required
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Assigned Role"
              placeholder="Operations Manager"
              value={assignedRole}
              onChange={(e) => setAssignedRole(e.target.value)}
              required
            />
            <Input
              label="Category"
              placeholder="Venue, Equipment, Catering..."
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            />
          </div>
          <div className="flex items-center justify-end gap-3 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editingTask ? 'Save Changes' : 'Add Task'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
