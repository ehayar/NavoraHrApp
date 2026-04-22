'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import type { CreateEmployeeRequest } from '@repo/contracts';
import { useCreateEmployee } from '../../../../../hooks/useCreateEmployee';
import { useBranches } from '../../../../../hooks/useBranches';
import { useDepartments } from '../../../../../hooks/useDepartment';

type UserRole =
  | 'SUPER_ADMIN'
  | 'ORG_ADMIN'
  | 'HR_ADMIN'
  | 'MANAGER'
  | 'EMPLOYEE';
type EmployeeType = 'FULL_TIME' | 'PART_TIME' | 'CONTRACT' | 'INTERN';
type EmploymentStatus = 'ACTIVE' | 'ONBOARDING' | 'OFFBOARDED';

const ROLE_OPTIONS: UserRole[] = [
  'EMPLOYEE',
  'MANAGER',
  'HR_ADMIN',
  'ORG_ADMIN',
  'SUPER_ADMIN',
];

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

export default function AddEmployeePage() {
  const {
    createEmployee,
    isLoading: isCreating,
    error: createError,
  } = useCreateEmployee();

  const { data: branchesData, isLoading: branchesLoading } = useBranches({
    page: 1,
    limit: 100,
  } as any);

  const branches = branchesData?.data ?? [];

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [roles, setRoles] = useState<UserRole[]>(['EMPLOYEE']);

  const [jobTitle, setJobTitle] = useState('');
  const [employeeType, setEmployeeType] = useState<EmployeeType>('FULL_TIME');
  const [joinDate, setJoinDate] = useState<string>('');
  const [status, setStatus] = useState<EmploymentStatus>('ONBOARDING');

  const [branchId, setBranchId] = useState<string>('');
  const [departmentId, setDepartmentId] = useState<string>('');
  const [employmentDepartmentId, setEmploymentDepartmentId] =
    useState<string>('');

  const { data: deptsData, isLoading: deptsLoading } = useDepartments({
    branchId: branchId || undefined,
    page: 1,
    limit: 200,
  } as any);

  const departments = deptsData?.data ?? [];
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

  const deptOptions = useMemo(() => {
    return departments;
  }, [departments]);

  const canSubmit =
    name.trim().length > 0 &&
    email.trim().length > 0 &&
    roles.length >= 1 &&
    jobTitle.trim().length > 0 &&
    joinDate.trim().length > 0 &&
    employeeType != null;

  async function onSubmit() {
    if (!canSubmit) return;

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

    setName('');
    setEmail('');
    setRoles(['EMPLOYEE']);
    setJobTitle('');
    setEmployeeType('FULL_TIME');
    setJoinDate('');
    setStatus('ONBOARDING');
    setBranchId('');
    setDepartmentId('');
    setEmploymentDepartmentId('');
    setCreateProfile(true);

    alert('Employee created ✅');
  }

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 p-4 sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold text-foreground">
            Add Employee
          </h1>
          <p className="text-sm text-muted-foreground">
            Create user + employment
          </p>
        </div>

        <Link
          href="/checklist-settings/checklist-templates"
          className="inline-flex w-full items-center justify-center rounded-lg border border-border bg-card px-3 py-2 text-sm hover:bg-accent/40 sm:w-auto"
        >
          Back to Settings
        </Link>
      </div>

      {createError ? (
        <div className="rounded-lg border border-red-500/25 bg-red-500/15 p-3 text-sm text-red-300">
          {createError}
        </div>
      ) : null}

      <div className="rounded-2xl border border-border bg-card p-4 sm:p-5 space-y-4">
        <div className="text-sm font-semibold text-foreground">Basic Info</div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div className="space-y-2">
            <label className="text-xs font-medium text-muted-foreground">
              Full name *
            </label>
            <input
              className="w-full rounded-lg border border-border bg-card px-3 py-2 text-sm outline-none transition focus:border-primary/30 focus:ring-2 focus:ring-indigo-100"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs font-medium text-muted-foreground">
              Email *
            </label>
            <input
              className="w-full rounded-lg border border-border bg-card px-3 py-2 text-sm outline-none transition focus:border-primary/30 focus:ring-2 focus:ring-indigo-100"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-xs font-medium text-muted-foreground">
            Roles *
          </label>
          <div className="grid grid-cols-1 gap-2 rounded-xl border border-border bg-accent/40 p-3 sm:grid-cols-2 lg:grid-cols-3">
            {ROLE_OPTIONS.map((r) => (
              <label
                key={r}
                className="flex items-center gap-2 text-sm text-foreground/90"
              >
                <input
                  type="checkbox"
                  checked={roles.includes(r)}
                  onChange={() => toggleRole(r)}
                />
                <span className="break-words">{r}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div className="space-y-2">
            <label className="text-xs font-medium text-muted-foreground">
              User Department (optional)
            </label>
            <select
              className="w-full rounded-lg border border-border bg-card px-3 py-2 text-sm outline-none transition focus:border-primary/30 focus:ring-2 focus:ring-indigo-100"
              value={departmentId}
              onChange={(e) => setDepartmentId(e.target.value)}
              disabled={deptsLoading}
            >
              <option value="">— None —</option>
              {deptOptions.map((d: any) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>

            <div className="text-xs text-muted-foreground break-words">
              This maps to <code>departmentId</code> on User.
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card p-4 sm:p-5 space-y-4">
        <div className="text-sm font-semibold text-foreground">Employment</div>

        <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
          <div className="space-y-2 lg:col-span-6">
            <label className="text-xs font-medium text-muted-foreground">
              Job title *
            </label>
            <input
              className="w-full rounded-lg border border-border bg-card px-3 py-2 text-sm outline-none transition focus:border-primary/30 focus:ring-2 focus:ring-indigo-100"
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
            />
          </div>

          <div className="space-y-2 lg:col-span-3">
            <label className="text-xs font-medium text-muted-foreground">
              Employee type *
            </label>
            <select
              className="w-full rounded-lg border border-border bg-card px-3 py-2 text-sm outline-none transition focus:border-primary/30 focus:ring-2 focus:ring-indigo-100"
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

          <div className="space-y-2 lg:col-span-3">
            <label className="text-xs font-medium text-muted-foreground">
              Join date *
            </label>
            <input
              type="date"
              className="w-full rounded-lg border border-border bg-card px-3 py-2 text-sm outline-none transition focus:border-primary/30 focus:ring-2 focus:ring-indigo-100"
              value={joinDate}
              onChange={(e) => setJoinDate(e.target.value)}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
          <div className="space-y-2">
            <label className="text-xs font-medium text-muted-foreground">
              Branch (optional)
            </label>
            <select
              className="w-full rounded-lg border border-border bg-card px-3 py-2 text-sm outline-none transition focus:border-primary/30 focus:ring-2 focus:ring-indigo-100"
              value={branchId}
              onChange={(e) => {
                setBranchId(e.target.value);
                setEmploymentDepartmentId('');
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
          </div>

          <div className="space-y-2">
            <label className="text-xs font-medium text-muted-foreground">
              Employment Department (optional)
            </label>
            <select
              className="w-full rounded-lg border border-border bg-card px-3 py-2 text-sm outline-none transition focus:border-primary/30 focus:ring-2 focus:ring-indigo-100"
              value={employmentDepartmentId}
              onChange={(e) => setEmploymentDepartmentId(e.target.value)}
              disabled={deptsLoading}
            >
              <option value="">— None —</option>
              {deptOptions.map((d: any) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-medium text-muted-foreground">
              Status
            </label>
            <select
              className="w-full rounded-lg border border-border bg-card px-3 py-2 text-sm outline-none transition focus:border-primary/30 focus:ring-2 focus:ring-indigo-100"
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
      </div>

      <div className="rounded-2xl border border-border bg-card p-4 sm:p-5 space-y-3">
        <div className="text-sm font-semibold text-foreground">Profile</div>

        <label className="flex items-start gap-2 text-sm text-foreground/90">
          <input
            type="checkbox"
            checked={createProfile}
            onChange={(e) => setCreateProfile(e.target.checked)}
            className="mt-0.5"
          />
          <span className="min-w-0">Create empty profile row</span>
        </label>

        <div className="text-xs text-muted-foreground break-words">
          Sends <code>createProfile</code> (default true).
        </div>
      </div>

      <div className="flex">
        <button
          type="button"
          onClick={onSubmit}
          disabled={!canSubmit || isCreating}
          className="w-full rounded-lg bg-primary px-5 py-2.5 text-sm text-primary-foreground hover:bg-primary/90 disabled:opacity-50 sm:ml-auto sm:w-auto"
        >
          {isCreating ? 'Creating...' : 'Create Employee'}
        </button>
      </div>
    </div>
  );
}
