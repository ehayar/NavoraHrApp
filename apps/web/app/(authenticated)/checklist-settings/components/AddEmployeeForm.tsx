'use client';

import { useMemo, useState } from 'react';
import type { CreateEmployeeRequest } from '@repo/contracts';
import { useCreateEmployee } from '../../../../hooks/useCreateEmployee';
import { useBranches } from '../../../../hooks/useBranches';
import { useDepartments } from '../../../../hooks/useDepartment';

type UserRole = 'EMPLOYEE';
type EmployeeType = 'FULL_TIME' | 'PART_TIME' | 'CONTRACT' | 'INTERN';
type EmploymentStatus = 'ACTIVE' | 'ONBOARDING' | 'OFFBOARDED';

const ROLE_OPTIONS: UserRole[] = ['EMPLOYEE'];

const EMPLOYEE_TYPES: EmployeeType[] = [
  'FULL_TIME',
  'PART_TIME',
  'CONTRACT',
  'INTERN',
];

const EMPLOYMENT_STATUSES: EmploymentStatus[] = [
  'ONBOARDING',
  'ACTIVE',
  'OFFBOARDED',
];

function Banner({
  kind,
  children,
}: {
  kind: 'success' | 'error' | 'info';
  children: React.ReactNode;
}) {
  const cls =
    kind === 'success'
      ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200'
      : kind === 'error'
        ? 'border-red-200 bg-red-50 text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-200'
        : 'border-border bg-muted/30 text-foreground';

  return (
    <div className={`rounded-md border p-3 text-sm ${cls}`}>{children}</div>
  );
}

function RolePill({
  role,
  active,
  onToggle,
}: {
  role: UserRole;
  active: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className={[
        'rounded-full border px-3 py-1.5 text-xs font-medium',
        active
          ? 'border-primary bg-primary text-primary-foreground'
          : 'border-border bg-background text-foreground hover:bg-accent',
      ].join(' ')}
    >
      {role}
    </button>
  );
}

export default function AddEmployeeForm({ onDone }: { onDone?: () => void }) {
  const {
    createEmployee,
    isLoading: isCreating,
    error: createError,
  } = useCreateEmployee();

  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const branchesQuery = useMemo(() => ({ page: 1, limit: 100 }), []);
  const [branchId, setBranchId] = useState<string>('');

  const departmentsQuery = useMemo(
    () => ({
      branchId: branchId || undefined,
      page: 1,
      limit: 50,
    }),
    [branchId],
  );

  const {
    data: branchesData,
    isLoading: branchesLoading,
    error: branchesError,
  } = useBranches(branchesQuery as any);

  const branches = branchesData?.data ?? [];

  const {
    data: deptsData,
    isLoading: deptsLoading,
    error: deptsError,
  } = useDepartments(departmentsQuery as any);

  const departments = deptsData?.data ?? [];

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [roles, setRoles] = useState<UserRole[]>(['EMPLOYEE']);

  const [departmentId, setDepartmentId] = useState<string>('');
  const [employmentDepartmentId, setEmploymentDepartmentId] =
    useState<string>('');

  const [jobTitle, setJobTitle] = useState('');
  const [employeeType, setEmployeeType] = useState<EmployeeType>('FULL_TIME');
  const [joinDate, setJoinDate] = useState<string>('');
  const [status, setStatus] = useState<EmploymentStatus>('ONBOARDING');

  const [createProfile, setCreateProfile] = useState(true);

  function toggleRole(role: UserRole) {
    setRoles((prev) => {
      if (prev.includes(role)) {
        const next = prev.filter((r) => r !== role);
        return next.length ? next : prev;
      }
      return [...prev, role];
    });
  }

  const deptOptions = useMemo(() => departments, [departments]);

  const canSubmit =
    name.trim().length > 0 &&
    email.trim().length > 0 &&
    roles.length >= 1 &&
    jobTitle.trim().length > 0 &&
    joinDate.trim().length > 0;

  async function onSubmit() {
    if (!canSubmit) return;

    setSuccessMsg(null);

    const dto: CreateEmployeeRequest = {
      name: name.trim(),
      email: email.trim(),
      roles,
      departmentId: departmentId || undefined,
      employment: {
        jobTitle: jobTitle.trim(),
        employeeType,
        joinDate: new Date(joinDate),
        branchId: branchId || undefined,
        departmentId: employmentDepartmentId || undefined,
        status,
      },
      createProfile,
    };

    await createEmployee(dto);

    setSuccessMsg('Employee created successfully.');

    setName('');
    setEmail('');
    setRoles(['EMPLOYEE']);
    setDepartmentId('');
    setEmploymentDepartmentId('');
    setJobTitle('');
    setEmployeeType('FULL_TIME');
    setJoinDate('');
    setStatus('ONBOARDING');
    setBranchId('');
    setCreateProfile(true);

    onDone?.();
  }

  return (
    <div className="space-y-5">
      <div>
        <div className="text-lg font-semibold text-foreground">
          Add Employee
        </div>
        <div className="text-sm text-muted-foreground">
          Create user + employment (and optional profile)
        </div>
      </div>

      {successMsg ? <Banner kind="success">{successMsg}</Banner> : null}
      {createError ? <Banner kind="error">{createError}</Banner> : null}

      {branchesError || deptsError ? (
        <Banner kind="error">
          Failed to load dropdown data.
          {branchesError ? (
            <div className="mt-1 text-xs">Branches: {branchesError}</div>
          ) : null}
          {deptsError ? (
            <div className="mt-1 text-xs">Departments: {deptsError}</div>
          ) : null}
        </Banner>
      ) : null}

      <div className="space-y-4 rounded-2xl border border-border bg-card p-5 shadow-sm">
        <div className="text-sm font-semibold text-foreground">Basic Info</div>

        <div className="grid grid-cols-12 gap-3">
          <div className="col-span-6 space-y-2">
            <label className="text-xs font-medium text-foreground">
              Full name *
            </label>
            <input
              className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/20"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className="col-span-6 space-y-2">
            <label className="text-xs font-medium text-foreground">
              Email *
            </label>
            <input
              className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/20"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-xs font-medium text-foreground">Roles *</label>
          <div className="flex flex-wrap gap-2">
            {ROLE_OPTIONS.map((r) => (
              <RolePill
                key={r}
                role={r}
                active={roles.includes(r)}
                onToggle={() => toggleRole(r)}
              />
            ))}
          </div>
          <div className="text-xs text-muted-foreground">
            At least 1 role is required.
          </div>
        </div>
      </div>

      <div className="space-y-4 rounded-2xl border border-border bg-card p-5 shadow-sm">
        <div className="text-sm font-semibold text-foreground">Employment</div>

        <div className="grid grid-cols-12 gap-3">
          <div className="col-span-6 space-y-2">
            <label className="text-xs font-medium text-foreground">
              Job title *
            </label>
            <input
              className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/20"
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
            />
          </div>

          <div className="col-span-3 space-y-2">
            <label className="text-xs font-medium text-foreground">
              Employee type *
            </label>
            <select
              className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/20"
              value={employeeType}
              onChange={(e) => setEmployeeType(e.target.value as EmployeeType)}
            >
              {EMPLOYEE_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div className="col-span-3 space-y-2">
            <label className="text-xs font-medium text-foreground">
              Join date *
            </label>
            <input
              type="date"
              className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/20"
              value={joinDate}
              onChange={(e) => setJoinDate(e.target.value)}
            />
          </div>
        </div>

        <div className="grid grid-cols-12 gap-3">
          <div className="col-span-4 space-y-2">
            <label className="text-xs font-medium text-foreground">
              Branch (optional)
            </label>
            <select
              className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/20"
              value={branchId}
              onChange={(e) => {
                setBranchId(e.target.value);
                setEmploymentDepartmentId('');
                setDepartmentId('');
              }}
              disabled={branchesLoading}
            >
              <option value="">— None —</option>
              {branches.map((b: any) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
            {branchesLoading ? (
              <div className="text-xs text-muted-foreground">
                Loading branches…
              </div>
            ) : null}
          </div>

          <div className="col-span-4 space-y-2">
            <label className="text-xs font-medium text-foreground">
              Employment Department (optional)
            </label>
            <select
              className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/20"
              value={employmentDepartmentId}
              onChange={(e) => setEmploymentDepartmentId(e.target.value)}
              disabled={deptsLoading || !branchId}
            >
              {!branchId ? (
                <option value="">Select branch first</option>
              ) : (
                <option value="">— None —</option>
              )}

              {deptOptions.map((d: any) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>

            {deptsLoading ? (
              <div className="text-xs text-muted-foreground">
                Loading departments…
              </div>
            ) : !branchId ? (
              <div className="text-xs text-muted-foreground">
                Choose a branch to load departments.
              </div>
            ) : null}
          </div>

          <div className="col-span-4 space-y-2">
            <label className="text-xs font-medium text-foreground">
              Status
            </label>
            <select
              className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/20"
              value={status}
              onChange={(e) => setStatus(e.target.value as EmploymentStatus)}
            >
              {EMPLOYMENT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-12 gap-3">
          <div className="col-span-6 space-y-2">
            <label className="text-xs font-medium text-foreground">
              User Department (optional)
            </label>
            <select
              className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/20"
              value={departmentId}
              onChange={(e) => setDepartmentId(e.target.value)}
              disabled={deptsLoading || !branchId}
            >
              {!branchId ? (
                <option value="">Select branch first</option>
              ) : (
                <option value="">— None —</option>
              )}

              {deptOptions.map((d: any) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="space-y-2 rounded-2xl border border-border bg-card p-5 shadow-sm">
        <div className="text-sm font-semibold text-foreground">Profile</div>
        <label className="flex items-center gap-2 text-sm text-foreground">
          <input
            type="checkbox"
            checked={createProfile}
            onChange={(e) => setCreateProfile(e.target.checked)}
            className="h-4 w-4 accent-primary"
          />
          Create empty profile row
        </label>
        <div className="text-xs text-muted-foreground">
          This sends <code>createProfile</code> (default true).
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={onSubmit}
          disabled={!canSubmit || isCreating}
          className="rounded-xl bg-sky-500 px-5 py-2 text-sm font-medium text-slate-950 transition hover:bg-sky-400 disabled:opacity-50"
        >
          {isCreating ? 'Creating...' : 'Create Employee'}
        </button>
      </div>
    </div>
  );
}
