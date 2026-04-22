'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  Eye,
  Pencil,
  Trash2,
  RefreshCcw,
  UserPlus,
  CheckCircle2,
  ClipboardList,
  UserMinus,
  MoreHorizontal,
} from 'lucide-react';

import { useChecklistTemplates } from '../../../../hooks/useChecklistTemplates';
import { checklistSettingsApi } from '../../../../lib/checklist-settings.api';
import { employeeApi } from '../../../../lib/employee.api';

import CreateTemplateModal from './CreateTemplateModal';
import EditTemplateModal from './EditTemplateModal';
import DeleteTemplateModal from './DeleteTemplateModal';

import AddEmployeeForm from '../components/AddEmployeeForm';
import AssignChecklistModal from './AssignChecklistModal';

import type { ListEmployeesResponse } from '@repo/contracts';

type ChecklistTab = 'ONBOARDING' | 'OFFBOARDING' | 'EMPLOYEES';
type ChecklistType = 'ONBOARDING' | 'OFFBOARDING';
type EmployeeRow = ListEmployeesResponse['data'][number];

const LIFECYCLE_BASE_PATH = '/checklist-settings/lifecycle';

function Pill({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center rounded-full border border-border bg-background px-2 py-1 text-xs text-foreground">
      {children}
    </span>
  );
}

function IconBtn({
  title,
  onClick,
  children,
  danger,
  disabled,
}: {
  title: string;
  onClick?: () => void;
  children: React.ReactNode;
  danger?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      disabled={disabled}
      className={[
        'inline-flex h-9 w-9 items-center justify-center rounded-lg border',
        'bg-background hover:bg-accent',
        'disabled:cursor-not-allowed disabled:opacity-50',
        danger
          ? 'border-red-200 text-red-600 hover:bg-red-50 dark:border-red-500/30 dark:text-red-300 dark:hover:bg-red-500/10'
          : 'border-border text-foreground',
      ].join(' ')}
    >
      {children}
    </button>
  );
}

function SegmentedTabs({
  tab,
  setTab,
  onEmployeesTabEnter,
}: {
  tab: ChecklistTab;
  setTab: (t: ChecklistTab) => void;
  onEmployeesTabEnter: () => void;
}) {
  return (
    <div className="w-full overflow-x-auto">
      <div className="inline-flex min-w-max rounded-xl border border-border bg-card p-1">
        <button
          type="button"
          onClick={() => setTab('ONBOARDING')}
          className={[
            'rounded-lg px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap',
            tab === 'ONBOARDING'
              ? 'bg-primary text-primary-foreground shadow-sm'
              : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground',
          ].join(' ')}
        >
          Onboarding Templates
        </button>

        <button
          type="button"
          onClick={() => setTab('OFFBOARDING')}
          className={[
            'rounded-lg px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap',
            tab === 'OFFBOARDING'
              ? 'bg-primary text-primary-foreground shadow-sm'
              : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground',
          ].join(' ')}
        >
          Offboarding Templates
        </button>

        <button
          type="button"
          onClick={() => {
            setTab('EMPLOYEES');
            onEmployeesTabEnter();
          }}
          className={[
            'rounded-lg px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap',
            tab === 'EMPLOYEES'
              ? 'bg-primary text-primary-foreground shadow-sm'
              : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground',
          ].join(' ')}
        >
          Employees
        </button>
      </div>
    </div>
  );
}

function StatusPill({ status }: { status: string | null | undefined }) {
  const s = status ?? '—';

  const cls =
    s === 'ACTIVE'
      ? 'bg-emerald-600 text-white border-emerald-600'
      : s === 'ONBOARDING'
        ? 'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-400/30'
        : s === 'OFFBOARDED'
          ? 'bg-red-100 text-red-700 border-red-200 dark:bg-red-500/15 dark:text-red-300 dark:border-red-400/30'
          : 'bg-muted text-muted-foreground border-border';

  return (
    <span
      className={[
        'inline-flex rounded-full border px-2 py-1 text-xs',
        cls,
      ].join(' ')}
    >
      {s}
    </span>
  );
}

function ChecklistLinkPill({
  label,
  type,
  status,
  lifecycleId,
}: {
  label: string;
  type: ChecklistType;
  status: 'IN_PROGRESS' | 'OVERDUE' | 'COMPLETED';
  lifecycleId: string;
}) {
  const cls =
    status === 'COMPLETED'
      ? 'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-400/30'
      : status === 'OVERDUE'
        ? 'bg-red-100 text-red-700 border-red-200 dark:bg-red-500/15 dark:text-red-300 dark:border-red-400/30'
        : 'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-400/30';

  return (
    <Link
      href={`${LIFECYCLE_BASE_PATH}/${lifecycleId}`}
      className={[
        'inline-flex w-full items-start gap-2 rounded-xl border px-2 py-2 text-xs hover:shadow-sm',
        cls,
      ].join(' ')}
      title={`Open ${label}`}
    >
      <span className="mt-px inline-flex w-9 shrink-0 justify-center rounded-full bg-background/80 px-1 py-0.5 text-[10px] font-semibold dark:bg-white/10">
        {type === 'ONBOARDING' ? 'ONB' : 'OFF'}
      </span>

      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">{label}</span>
        <span className="block text-[10px] opacity-80">
          {status.replace('_', ' ')}
        </span>
      </span>
    </Link>
  );
}

function ChecklistsCell({ e }: { e: EmployeeRow }) {
  const onb = e.assignedChecklists?.onboarding ?? null;
  const off = e.assignedChecklists?.offboarding ?? null;

  if (!onb && !off) {
    return <div className="text-xs text-muted-foreground">—</div>;
  }

  return (
    <div className="flex flex-col gap-2">
      {onb ? (
        <ChecklistLinkPill
          type="ONBOARDING"
          label={onb.templateName}
          status={onb.status}
          lifecycleId={onb.id}
        />
      ) : null}

      {off ? (
        <ChecklistLinkPill
          type="OFFBOARDING"
          label={off.templateName}
          status={off.status}
          lifecycleId={off.id}
        />
      ) : null}
    </div>
  );
}

function useDebouncedValue<T>(value: T, delayMs = 350) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const t = window.setTimeout(() => setDebounced(value), delayMs);
    return () => window.clearTimeout(t);
  }, [value, delayMs]);

  return debounced;
}

function EmployeeActionsMenu({
  employee,
  canOpenOnboarding,
  canOpenOffboarding,
  offboarding,
  canActivate,
  disableAssignOnboarding,
  disableAssignOffboarding,
  canOffboard,
  isOffboarded,
  isActive,
  hasOnboardingChecklist,
  offActive,
  onActivate,
  onAssignOnboarding,
  onAssignOffboarding,
  onOffboard,
}: {
  employee: any;
  canOpenOnboarding: boolean;
  canOpenOffboarding: boolean;
  offboarding: any;
  canActivate: boolean;
  disableAssignOnboarding: boolean;
  disableAssignOffboarding: boolean;
  canOffboard: boolean;
  isOffboarded: boolean;
  isActive: boolean;
  hasOnboardingChecklist: boolean;
  offActive: boolean;
  onActivate: () => void;
  onAssignOnboarding: () => void;
  onAssignOffboarding: () => void;
  onOffboard: () => void;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (!containerRef.current) return;
      if (!containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false);
    }

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  function itemClass(disabled?: boolean, danger?: boolean) {
    return [
      'flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm transition',
      disabled
        ? 'cursor-not-allowed opacity-50'
        : danger
          ? 'text-red-600 hover:bg-red-50 dark:text-red-300 dark:hover:bg-red-500/10'
          : 'text-foreground hover:bg-accent',
    ].join(' ');
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        title="More actions"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-background hover:bg-accent"
      >
        <MoreHorizontal className="h-4 w-4" />
      </button>

      {open ? (
        <div className="absolute right-0 z-30 mt-2 w-56 rounded-xl border border-border bg-background p-2 shadow-xl">
          <div className="space-y-1">
            {canOpenOnboarding ? (
              <Link
                href={`${LIFECYCLE_BASE_PATH}/${employee.assignedChecklists.onboarding.id}`}
                className={itemClass()}
                onClick={() => setOpen(false)}
              >
                <Eye className="h-4 w-4" />
                Open Onboarding
              </Link>
            ) : null}

            {canOpenOffboarding ? (
              <Link
                href={`${LIFECYCLE_BASE_PATH}/${offboarding.id}`}
                className={itemClass()}
                onClick={() => setOpen(false)}
              >
                <Eye className="h-4 w-4" />
                Open Offboarding
              </Link>
            ) : null}

            <button
              type="button"
              disabled={!canActivate || isOffboarded}
              onClick={() => {
                setOpen(false);
                onActivate();
              }}
              className={itemClass(!canActivate || isOffboarded)}
              title={
                isOffboarded
                  ? 'Employee is OFFBOARDED'
                  : canActivate
                    ? 'Activate employee'
                    : !employee.assignedChecklists?.onboarding
                      ? 'Assign an onboarding checklist before activation'
                      : 'Can activate only when all onboarding tasks are completed'
              }
            >
              <CheckCircle2 className="h-4 w-4" />
              Activate
            </button>

            <button
              type="button"
              disabled={disableAssignOnboarding}
              onClick={() => {
                setOpen(false);
                onAssignOnboarding();
              }}
              className={itemClass(disableAssignOnboarding)}
              title={
                isOffboarded
                  ? 'Employee is OFFBOARDED'
                  : isActive
                    ? 'Onboarding cannot be assigned to ACTIVE employee'
                    : hasOnboardingChecklist
                      ? 'Employee already has an onboarding checklist. Open it and add tasks there.'
                      : 'Assign onboarding checklist'
              }
            >
              <ClipboardList className="h-4 w-4" />
              Assign Onboarding
            </button>

            <button
              type="button"
              disabled={disableAssignOffboarding}
              onClick={() => {
                setOpen(false);
                onAssignOffboarding();
              }}
              className={itemClass(disableAssignOffboarding)}
              title={
                !isActive
                  ? 'Only ACTIVE employees'
                  : offActive
                    ? 'Employee already has an active offboarding checklist. Open it and complete it first.'
                    : 'Assign offboarding checklist'
              }
            >
              <ClipboardList className="h-4 w-4" />
              Assign Offboarding
            </button>

            <button
              type="button"
              disabled={!canOffboard}
              onClick={() => {
                setOpen(false);
                onOffboard();
              }}
              className={itemClass(!canOffboard, true)}
              title={
                !isActive
                  ? 'Only ACTIVE employees'
                  : !offboarding
                    ? 'Assign and complete an offboarding checklist first'
                    : offboarding?.status !== 'COMPLETED'
                      ? 'Complete the offboarding checklist first'
                      : 'Offboard employee'
              }
            >
              <UserMinus className="h-4 w-4" />
              Offboard
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default function ChecklistTemplatesPage() {
  const [tab, setTab] = useState<ChecklistTab>('ONBOARDING');

  const [searchText, setSearchText] = useState('');
  const debouncedSearch = useDebouncedValue(searchText, 350);

  const [templatesPage, setTemplatesPage] = useState(1);
  const [employeesPage, setEmployeesPage] = useState(1);

  const [openCreate, setOpenCreate] = useState(false);
  const [editTemplate, setEditTemplate] = useState<any>(null);
  const [deleteTemplateState, setDeleteTemplateState] = useState<any>(null);

  const [openRowId, setOpenRowId] = useState<string | null>(null);
  const [detailsById, setDetailsById] = useState<Record<string, any>>({});
  const [loadingDetailsId, setLoadingDetailsId] = useState<string | null>(null);

  const [showAddEmployee, setShowAddEmployee] = useState(false);
  const [employees, setEmployees] = useState<EmployeeRow[]>([]);
  const [employeesLoading, setEmployeesLoading] = useState(false);
  const [employeesError, setEmployeesError] = useState<string | null>(null);
  const [employeesTotalPages, setEmployeesTotalPages] = useState(1);

  const [assignState, setAssignState] = useState<{
    employeeId: string;
    type: ChecklistType;
  } | null>(null);

  const isTemplatesTab = tab !== 'EMPLOYEES';

  const templatesQuery = useMemo(
    () => ({
      type: tab === 'EMPLOYEES' ? 'ONBOARDING' : tab,
      search: debouncedSearch.trim() || undefined,
      page: templatesPage,
      limit: 10,
    }),
    [tab, debouncedSearch, templatesPage],
  );

  const {
    data,
    error,
    isLoading,
    isMutating,
    reload,
    createTemplate,
    updateTemplate,
    deleteTemplate,
  } = useChecklistTemplates(templatesQuery as any, isTemplatesTab);

  const rows = (data as any)?.data ?? [];
  const templatesTotalPages = (data as any)?.totalPages ?? 1;
  const templatesTotal = (data as any)?.total ?? 0;

  async function toggleRow(id: string) {
    if (openRowId === id) {
      setOpenRowId(null);
      return;
    }

    setOpenRowId(id);

    if (!detailsById[id]) {
      setLoadingDetailsId(id);
      try {
        const details = await checklistSettingsApi.getTemplateDetails(id);
        setDetailsById((prev) => ({ ...prev, [id]: details }));
      } finally {
        setLoadingDetailsId(null);
      }
    }
  }

  async function loadEmployees(nextPage?: number) {
    const p = nextPage ?? employeesPage;
    setEmployeesLoading(true);
    setEmployeesError(null);

    try {
      const res = (await employeeApi.list({
        search: debouncedSearch.trim() || undefined,
        page: p,
        limit: 10,
      })) as ListEmployeesResponse;

      setEmployees(res.data ?? []);
      setEmployeesTotalPages(res.pagination?.totalPages ?? 1);
    } catch (e: any) {
      setEmployeesError(e?.message ?? 'Failed to load employees');
      setEmployees([]);
      setEmployeesTotalPages(1);
    } finally {
      setEmployeesLoading(false);
    }
  }

  async function onEmployeesTabEnter() {
    setEmployeesPage(1);
    setOpenRowId(null);
    await loadEmployees(1);
  }

  useEffect(() => {
    if (tab !== 'EMPLOYEES') return;
    setEmployeesPage(1);
    loadEmployees(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, debouncedSearch]);

  async function activateEmployee(id: string) {
    try {
      await employeeApi.activate(id);
      await loadEmployees();
    } catch (e: any) {
      setEmployeesError(e?.message ?? 'Failed to activate employee');
    }
  }

  async function offboardEmployee(id: string) {
    try {
      await employeeApi.offboard(id);
      await loadEmployees();
    } catch (e: any) {
      setEmployeesError(e?.message ?? 'Failed to offboard employee');
    }
  }

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 p-4 sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="text-xs text-muted-foreground">
            Settings / Checklist
          </div>
          <h1 className="text-2xl font-semibold text-foreground">
            Checklist Settings
          </h1>
          <p className="text-sm text-muted-foreground">
            Manage templates, employees activation, and lifecycle assignment.
          </p>
        </div>

        {tab === 'EMPLOYEES' ? (
          <button
            type="button"
            onClick={() => setShowAddEmployee(true)}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm text-primary-foreground hover:opacity-90 sm:w-auto"
          >
            <UserPlus className="h-4 w-4" />
            Add Employee
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setOpenCreate(true)}
            disabled={isLoading || isMutating}
            className="w-full rounded-lg bg-primary px-4 py-2 text-sm text-primary-foreground hover:opacity-90 disabled:opacity-50 sm:w-auto"
          >
            + New Template
          </button>
        )}
      </div>

      <div className="flex flex-col gap-3">
        <SegmentedTabs
          tab={tab}
          setTab={(t) => {
            setTab(t);
            setOpenRowId(null);

            if (t === 'EMPLOYEES') {
              setEmployeesPage(1);
            } else {
              setTemplatesPage(1);
            }
          }}
          onEmployeesTabEnter={onEmployeesTabEnter}
        />

        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            value={searchText}
            onChange={(e) => {
              setSearchText(e.target.value);
              if (tab !== 'EMPLOYEES') setTemplatesPage(1);
            }}
            placeholder={
              tab === 'EMPLOYEES'
                ? 'Search employees...'
                : 'Search templates...'
            }
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground"
          />

          <button
            type="button"
            onClick={
              tab === 'EMPLOYEES'
                ? async () => {
                    setEmployeesPage(1);
                    await loadEmployees(1);
                  }
                : async () => {
                    setTemplatesPage(1);
                    await reload();
                  }
            }
            disabled={
              (tab === 'EMPLOYEES' ? employeesLoading : isLoading) || isMutating
            }
            className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground hover:bg-accent disabled:opacity-50 sm:w-auto"
          >
            <RefreshCcw className="h-4 w-4" />
            Refresh
          </button>
        </div>
      </div>

      {showAddEmployee ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-4xl overflow-hidden rounded-3xl border border-border bg-background shadow-2xl">
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <div className="min-w-0">
                <div className="text-lg font-semibold text-foreground">
                  Add Employee
                </div>
                <div className="text-xs text-muted-foreground">
                  Create employee + employment + optional profile
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAddEmployee(false)}
                className="rounded-xl border border-border bg-background px-4 py-2 text-sm text-foreground transition hover:bg-accent"
              >
                Close
              </button>
            </div>

            <div className="max-h-[80vh] overflow-y-auto bg-background p-5">
              <AddEmployeeForm
                onDone={() => {
                  setShowAddEmployee(false);
                  if (tab === 'EMPLOYEES') {
                    setEmployeesPage(1);
                    loadEmployees(1);
                  }
                }}
              />
            </div>
          </div>
        </div>
      ) : null}

      {assignState ? (
        <AssignChecklistModal
          employeeId={assignState.employeeId}
          type={assignState.type}
          onClose={() => setAssignState(null)}
          onDone={() => {
            setAssignState(null);
            if (tab === 'EMPLOYEES') loadEmployees();
          }}
        />
      ) : null}

      <div className="rounded-2xl border border-border bg-card p-4 sm:p-5">
        {tab === 'EMPLOYEES' ? (
          <>
            {employeesError ? (
              <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300">
                {employeesError}
              </div>
            ) : null}

            <div className="hidden lg:block">
              <div className="grid grid-cols-12 gap-3 px-3 pb-3 text-xs font-medium text-muted-foreground">
                <div className="col-span-3">Employee</div>
                <div className="col-span-4">Assigned checklists</div>
                <div className="col-span-2">Tasks</div>
                <div className="col-span-1">Status</div>
                <div className="col-span-2 text-right">Actions</div>
              </div>

              {employeesLoading ? (
                <div className="p-4 text-sm text-muted-foreground">
                  Loading...
                </div>
              ) : employees.length === 0 ? (
                <div className="p-4 text-sm text-muted-foreground">
                  No employees found.
                </div>
              ) : (
                <div className="space-y-2">
                  {employees.map((e: any) => {
                    const isActive = e.employmentStatus === 'ACTIVE';
                    const isOffboarded = e.employmentStatus === 'OFFBOARDED';

                    const hasOnboardingChecklist =
                      e.hasOnboardingChecklist ??
                      !!e.assignedChecklists?.onboarding;

                    const hasOffboardingChecklist =
                      e.hasOffboardingChecklist ??
                      !!e.assignedChecklists?.offboarding;

                    const offActive =
                      e.hasActiveOffboardingChecklist ??
                      (hasOffboardingChecklist &&
                        e.assignedChecklists?.offboarding?.status !==
                          'COMPLETED');

                    const disableAssignOnboarding =
                      e.canAssignOnboarding !== undefined
                        ? !e.canAssignOnboarding
                        : isActive || isOffboarded || hasOnboardingChecklist;

                    const disableAssignOffboarding =
                      e.canAssignOffboarding !== undefined
                        ? !e.canAssignOffboarding
                        : !isActive || hasOffboardingChecklist;

                    const canOpenOnboarding =
                      !isActive &&
                      !isOffboarded &&
                      !!e.assignedChecklists?.onboarding;

                    const offboarding =
                      e.assignedChecklists?.offboarding ?? null;
                    const offboardingCompleted =
                      offboarding?.status === 'COMPLETED';

                    const canOpenOffboarding = isActive && !!offboarding;
                    const canOffboard =
                      e.canOffboard !== undefined
                        ? !!e.canOffboard
                        : isActive && !!offboarding && offboardingCompleted;

                    return (
                      <div
                        key={e.id}
                        className="grid grid-cols-12 items-start gap-3 rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm"
                      >
                        <div className="col-span-3 min-w-0">
                          <div className="truncate font-medium text-foreground">
                            {e.name}
                          </div>
                          <div className="truncate text-xs text-slate-600">
                            {e.email}
                          </div>
                          {e.jobTitle ? (
                            <div className="mt-1 truncate text-[11px] text-muted-foreground">
                              {e.jobTitle}
                            </div>
                          ) : null}
                        </div>

                        <div className="col-span-4 min-w-0">
                          <ChecklistsCell e={e} />
                        </div>

                        <div className="col-span-2 flex items-center">
                          <span className="text-xs text-slate-700">
                            {e.tasksCompleted}/{e.tasksTotal} completed
                          </span>
                        </div>

                        <div className="col-span-1 flex items-center">
                          <StatusPill status={e.employmentStatus} />
                        </div>

                        <div className="col-span-2 flex items-center justify-end">
                          <EmployeeActionsMenu
                            employee={e}
                            canOpenOnboarding={canOpenOnboarding}
                            canOpenOffboarding={canOpenOffboarding}
                            offboarding={offboarding}
                            canActivate={!!e.canActivate}
                            disableAssignOnboarding={disableAssignOnboarding}
                            disableAssignOffboarding={disableAssignOffboarding}
                            canOffboard={canOffboard}
                            isOffboarded={isOffboarded}
                            isActive={isActive}
                            hasOnboardingChecklist={hasOnboardingChecklist}
                            offActive={!!offActive}
                            onActivate={() => activateEmployee(e.id)}
                            onAssignOnboarding={() =>
                              setAssignState({
                                employeeId: e.id,
                                type: 'ONBOARDING',
                              })
                            }
                            onAssignOffboarding={() =>
                              setAssignState({
                                employeeId: e.id,
                                type: 'OFFBOARDING',
                              })
                            }
                            onOffboard={() => offboardEmployee(e.id)}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="space-y-3 lg:hidden">
              {employeesLoading ? (
                <div className="rounded-xl border bg-white p-4 text-sm text-muted-foreground">
                  Loading...
                </div>
              ) : employees.length === 0 ? (
                <div className="rounded-xl border bg-white p-4 text-sm text-muted-foreground">
                  No employees found.
                </div>
              ) : (
                employees.map((e: any) => {
                  const isActive = e.employmentStatus === 'ACTIVE';
                  const isOffboarded = e.employmentStatus === 'OFFBOARDED';

                  const hasOnboardingChecklist =
                    e.hasOnboardingChecklist ??
                    !!e.assignedChecklists?.onboarding;

                  const hasOffboardingChecklist =
                    e.hasOffboardingChecklist ??
                    !!e.assignedChecklists?.offboarding;

                  const offActive =
                    e.hasActiveOffboardingChecklist ??
                    (hasOffboardingChecklist &&
                      e.assignedChecklists?.offboarding?.status !==
                        'COMPLETED');

                  const disableAssignOnboarding =
                    e.canAssignOnboarding !== undefined
                      ? !e.canAssignOnboarding
                      : isActive || isOffboarded || hasOnboardingChecklist;

                  const disableAssignOffboarding =
                    e.canAssignOffboarding !== undefined
                      ? !e.canAssignOffboarding
                      : !isActive || !!offActive;

                  const canOpenOnboarding =
                    !isActive &&
                    !isOffboarded &&
                    !!e.assignedChecklists?.onboarding;

                  const offboarding = e.assignedChecklists?.offboarding ?? null;
                  const offboardingCompleted =
                    offboarding?.status === 'COMPLETED';

                  const canOpenOffboarding = isActive && !!offboarding;
                  const canOffboard =
                    e.canOffboard !== undefined
                      ? !!e.canOffboard
                      : isActive && !!offboarding && offboardingCompleted;

                  return (
                    <div
                      key={e.id}
                      className="space-y-3 rounded-2xl border border-border bg-card p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="truncate font-medium text-foreground">
                            {e.name}
                          </div>
                          <div className="truncate text-xs text-slate-600">
                            {e.email}
                          </div>
                          {e.jobTitle ? (
                            <div className="mt-1 truncate text-[11px] text-muted-foreground">
                              {e.jobTitle}
                            </div>
                          ) : null}
                          <div className="mt-2 text-[11px] text-muted-foreground">
                            Tasks: {e.tasksCompleted}/{e.tasksTotal}
                          </div>
                        </div>
                        <StatusPill status={e.employmentStatus} />
                      </div>

                      <div className="rounded-xl border border-border bg-muted/30 p-3">
                        <div className="mb-2 text-xs font-medium text-slate-700">
                          Assigned Checklists
                        </div>
                        <ChecklistsCell e={e} />
                      </div>

                      <div className="flex justify-end">
                        <EmployeeActionsMenu
                          employee={e}
                          canOpenOnboarding={canOpenOnboarding}
                          canOpenOffboarding={canOpenOffboarding}
                          offboarding={offboarding}
                          canActivate={!!e.canActivate}
                          disableAssignOnboarding={disableAssignOnboarding}
                          disableAssignOffboarding={disableAssignOffboarding}
                          canOffboard={canOffboard}
                          isOffboarded={isOffboarded}
                          isActive={isActive}
                          hasOnboardingChecklist={hasOnboardingChecklist}
                          offActive={!!offActive}
                          onActivate={() => activateEmployee(e.id)}
                          onAssignOnboarding={() =>
                            setAssignState({
                              employeeId: e.id,
                              type: 'ONBOARDING',
                            })
                          }
                          onAssignOffboarding={() =>
                            setAssignState({
                              employeeId: e.id,
                              type: 'OFFBOARDING',
                            })
                          }
                          onOffboard={() => offboardEmployee(e.id)}
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="mt-5 flex flex-col gap-3 text-sm sm:flex-row sm:items-center sm:justify-between">
              <div className="text-slate-600">
                Page {employeesPage} / {employeesTotalPages}
              </div>

              <div className="flex flex-col gap-2 sm:flex-row sm:gap-2">
                <button
                  type="button"
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 hover:bg-slate-50 disabled:opacity-50"
                  disabled={employeesPage <= 1 || employeesLoading}
                  onClick={async () => {
                    const next = Math.max(1, employeesPage - 1);
                    setEmployeesPage(next);
                    await loadEmployees(next);
                  }}
                >
                  Prev
                </button>

                <button
                  type="button"
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 hover:bg-slate-50 disabled:opacity-50"
                  disabled={
                    employeesPage >= employeesTotalPages || employeesLoading
                  }
                  onClick={async () => {
                    const next = Math.min(
                      employeesTotalPages,
                      employeesPage + 1,
                    );
                    setEmployeesPage(next);
                    await loadEmployees(next);
                  }}
                >
                  Next
                </button>
              </div>
            </div>
          </>
        ) : (
          <>
            {error ? (
              <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300">
                Failed to load templates.
              </div>
            ) : null}

            <div className="space-y-3">
              {isLoading ? (
                <div className="p-4 text-sm text-muted-foreground">
                  Loading...
                </div>
              ) : rows.length === 0 ? (
                <div className="p-4 text-sm text-muted-foreground">
                  No templates found.
                </div>
              ) : (
                rows.map((r: any) => {
                  const expanded = openRowId === r.id;
                  const details = detailsById[r.id];
                  const tasks = details?.tasks ?? [];

                  return (
                    <div
                      key={r.id}
                      className="overflow-hidden rounded-2xl border border-slate-200 bg-white"
                    >
                      <div className="hidden items-start justify-between gap-4 px-4 py-4 sm:flex">
                        <div className="flex min-w-0 items-start gap-3">
                          <button
                            type="button"
                            onClick={() => toggleRow(r.id)}
                            className="mt-0.5 inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-background hover:bg-accent"
                            title="Toggle tasks"
                          >
                            <ChevronDown
                              className={[
                                'h-4 w-4 transition-transform',
                                expanded ? 'rotate-180' : '',
                              ].join(' ')}
                            />
                          </button>

                          <div className="min-w-0">
                            <Link
                              href={`/checklist-settings/checklist-templates/${r.id}`}
                              className="block truncate text-sm font-semibold text-foreground hover:underline"
                            >
                              {r.name}
                            </Link>

                            <div className="mt-1 flex flex-wrap gap-2">
                              <Pill>{r.type}</Pill>
                              <Pill>{r.isActive ? 'Active' : 'Inactive'}</Pill>
                              <span
                                className={[
                                  'inline-flex rounded-full border px-2 py-1 text-xs',
                                  r.isActive
                                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                    : 'border-slate-200 bg-slate-50 text-slate-600',
                                ].join(' ')}
                              >
                                {r.isActive ? 'Enabled' : 'Disabled'}
                              </span>
                              <span className="inline-flex rounded-full border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700">
                                Tasks: {r.tasksCount ?? r.tasks?.length ?? 0}
                              </span>
                            </div>

                            {r.description ? (
                              <div className="mt-2 line-clamp-2 text-xs text-slate-600">
                                {r.description}
                              </div>
                            ) : null}
                          </div>
                        </div>

                        <div className="shrink-0">
                          <div className="flex items-center gap-2">
                            <Link
                              href={`/checklist-settings/checklist-templates/${r.id}`}
                              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                              title="View"
                            >
                              <Eye className="h-4 w-4" />
                            </Link>

                            <IconBtn
                              title="Edit"
                              onClick={() => setEditTemplate(r)}
                              disabled={isMutating}
                            >
                              <Pencil className="h-4 w-4" />
                            </IconBtn>

                            <IconBtn
                              title="Delete"
                              danger
                              onClick={() => setDeleteTemplateState(r)}
                              disabled={isMutating}
                            >
                              <Trash2 className="h-4 w-4" />
                            </IconBtn>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-3 px-4 py-4 sm:hidden">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <Link
                              href={`/checklist-settings/checklist-templates/${r.id}`}
                              className="block truncate text-sm font-semibold text-foreground hover:underline"
                            >
                              {r.name}
                            </Link>

                            <div className="mt-2 flex flex-wrap gap-2">
                              <Pill>{r.type}</Pill>
                              <Pill>{r.isActive ? 'Active' : 'Inactive'}</Pill>
                              <span
                                className={[
                                  'inline-flex rounded-full border px-2 py-1 text-xs',
                                  r.isActive
                                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                    : 'border-slate-200 bg-slate-50 text-slate-600',
                                ].join(' ')}
                              >
                                {r.isActive ? 'Enabled' : 'Disabled'}
                              </span>
                              <span className="inline-flex rounded-full border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700">
                                Tasks: {r.tasksCount ?? r.tasks?.length ?? 0}
                              </span>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => toggleRow(r.id)}
                            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-background hover:bg-accent"
                            title="Toggle tasks"
                          >
                            <ChevronDown
                              className={[
                                'h-4 w-4 transition-transform',
                                expanded ? 'rotate-180' : '',
                              ].join(' ')}
                            />
                          </button>
                        </div>

                        {r.description ? (
                          <div className="text-xs text-slate-600">
                            {r.description}
                          </div>
                        ) : null}

                        <div className="flex flex-wrap gap-2">
                          <Link
                            href={`/checklist-settings/checklist-templates/${r.id}`}
                            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                          >
                            <Eye className="h-4 w-4" />
                            View
                          </Link>

                          <button
                            type="button"
                            onClick={() => setEditTemplate(r)}
                            disabled={isMutating}
                            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-muted-foreground hover:bg-accent hover:text-accent-foreground disabled:opacity-50"
                          >
                            <Pencil className="h-4 w-4" />
                            Edit
                          </button>

                          <button
                            type="button"
                            onClick={() => setDeleteTemplateState(r)}
                            disabled={isMutating}
                            className="inline-flex items-center justify-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 hover:bg-red-100 disabled:opacity-50"
                          >
                            <Trash2 className="h-4 w-4" />
                            Delete
                          </button>
                        </div>
                      </div>

                      {expanded ? (
                        <div className="px-4 pb-4">
                          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                            {loadingDetailsId === r.id ? (
                              <div className="text-sm text-muted-foreground">
                                Loading tasks...
                              </div>
                            ) : tasks.length === 0 ? (
                              <div className="text-sm text-muted-foreground">
                                No tasks in this template.
                              </div>
                            ) : (
                              <div className="space-y-2">
                                <div className="text-xs font-medium text-slate-600">
                                  Tasks ({tasks.length})
                                </div>

                                <div className="space-y-2">
                                  {tasks.map((t: any) => (
                                    <div
                                      key={t.templateTaskId ?? t.id}
                                      className="rounded-lg border border-slate-200 bg-white px-3 py-3"
                                    >
                                      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                                        <div className="min-w-0">
                                          <div className="truncate text-sm font-medium text-foreground">
                                            {t.name}
                                          </div>
                                          <div className="text-xs text-slate-600">
                                            {t.type} • Due days:{' '}
                                            {t.defaultDueDays ?? '-'}
                                          </div>
                                        </div>

                                        <Link
                                          className="shrink-0 text-xs text-indigo-600 hover:underline"
                                          href={`/checklist-settings/checklist-templates/${r.id}`}
                                        >
                                          Manage tasks →
                                        </Link>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      ) : null}
                    </div>
                  );
                })
              )}
            </div>

            <div className="mt-5 flex flex-col gap-3 text-sm sm:flex-row sm:items-center sm:justify-between">
              <div className="text-slate-600">
                Page {templatesPage} / {templatesTotalPages} • Total{' '}
                {templatesTotal}
              </div>

              <div className="flex flex-col gap-2 sm:flex-row sm:gap-2">
                <button
                  type="button"
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 hover:bg-slate-50 disabled:opacity-50"
                  disabled={templatesPage <= 1 || isLoading}
                  onClick={() => setTemplatesPage((p) => Math.max(1, p - 1))}
                >
                  Prev
                </button>

                <button
                  type="button"
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 hover:bg-slate-50 disabled:opacity-50"
                  disabled={templatesPage >= templatesTotalPages || isLoading}
                  onClick={() =>
                    setTemplatesPage((p) =>
                      Math.min(templatesTotalPages, p + 1),
                    )
                  }
                >
                  Next
                </button>
              </div>
            </div>

            {openCreate ? (
              <CreateTemplateModal
                onClose={() => setOpenCreate(false)}
                onSubmit={async (dto) => {
                  await createTemplate(dto as any);
                }}
              />
            ) : null}

            {editTemplate ? (
              <EditTemplateModal
                initial={{
                  id: editTemplate.id,
                  name: editTemplate.name,
                  description: editTemplate.description,
                  type: editTemplate.type,
                  isActive: editTemplate.isActive,
                }}
                onClose={() => setEditTemplate(null)}
                onSubmit={async (id, dto) => {
                  await updateTemplate(id, dto as any);
                }}
              />
            ) : null}

            {deleteTemplateState ? (
              <DeleteTemplateModal
                templateName={deleteTemplateState.name}
                onClose={() => setDeleteTemplateState(null)}
                onConfirm={async () => {
                  await deleteTemplate(deleteTemplateState.id);
                }}
              />
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}
