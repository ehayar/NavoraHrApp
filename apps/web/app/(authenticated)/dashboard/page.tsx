'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import {
  CheckSquare,
  ClipboardList,
  FileBarChart2,
  LayoutDashboard,
  Settings,
  TrendingUp,
  UserMinus,
  UserPlus,
} from 'lucide-react';

import { useUser } from '@/hooks/use-auth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

type QuickItem = {
  title: string;
  description: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
};

const PRIVILEGED_ROLES = new Set([
  'SUPER_ADMIN',
  'ORG_ADMIN',
  'HR_ADMIN',
  'MANAGER',
]);

function getUserRoles(user: any): string[] {
  if (!user) return [];

  if (Array.isArray(user.roles)) {
    return user.roles
      .map((r: any) => String(r?.role ?? r ?? '').trim())
      .filter(Boolean)
      .map((r: string) => r.toUpperCase());
  }

  if (Array.isArray(user.role)) {
    return user.role
      .map((r: any) => String(r ?? '').trim())
      .filter(Boolean)
      .map((r: string) => r.toUpperCase());
  }

  if (typeof user.role === 'string') {
    return [user.role.toUpperCase()];
  }

  return [];
}

function formatRoleLabel(role: string): string {
  return role.toLowerCase().replace(/_/g, ' ');
}

function SectionCard({
  title,
  description,
  items,
}: {
  title: string;
  description: string;
  items: QuickItem[];
}) {
  return (
    <Card className="border-border bg-card shadow-sm">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg font-semibold text-foreground">
          {title}
        </CardTitle>
        <p className="text-sm text-muted-foreground">{description}</p>
      </CardHeader>

      <CardContent className="grid gap-3 sm:grid-cols-2">
        {items.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="group rounded-2xl border border-border bg-muted/60 p-4 no-underline transition hover:border-gray-300 hover:bg-white hover:shadow-sm"
          >
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-100">
                <item.icon className="h-5 w-5 text-gray-700" />
              </div>

              <div className="min-w-0">
                <div className="text-sm font-semibold text-foreground">
                  {item.title}
                </div>
                <div className="mt-1 text-sm text-muted-foreground">
                  {item.description}
                </div>
              </div>
            </div>
          </Link>
        ))}
      </CardContent>
    </Card>
  );
}

function SummaryCard({
  title,
  value,
  subtitle,
  icon: Icon,
}: {
  title: string;
  value: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
}) {
  return (
    <Card className="border-border bg-card shadow-sm">
      <CardContent className="flex items-start justify-between p-5">
        <div>
          <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            {title}
          </div>
          <div className="mt-2 text-2xl font-semibold text-foreground">
            {value}
          </div>
          <div className="mt-1 text-sm text-muted-foreground">{subtitle}</div>
        </div>

        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-100">
          <Icon className="h-5 w-5 text-gray-700" />
        </div>
      </CardContent>
    </Card>
  );
}

export default function DashboardPage() {
  const { user, isLoading } = useUser();

  const roles = useMemo(() => getUserRoles(user), [user]);
  const primaryRole = roles[0] ?? 'EMPLOYEE';
  const isEmployeeOnly =
    roles.length > 0 && roles.every((role) => role === 'EMPLOYEE');
  const isPrivileged = roles.some((role) => PRIVILEGED_ROLES.has(role));

  const displayName =
    user?.profile?.firstName ||
    user?.name ||
    user?.email?.split('@')[0] ||
    'User';

  const employeeChecklistItems: QuickItem[] = [
    {
      title: 'To-Dos',
      description: 'View the tasks assigned to your checklist flow.',
      href: '/checklist/todos',
      icon: ClipboardList,
    },
    {
      title: 'Onboarding',
      description: 'Open onboarding tasks and follow your progress.',
      href: '/checklist/onboarding',
      icon: UserPlus,
    },
    {
      title: 'Offboarding',
      description: 'Review offboarding items when they apply.',
      href: '/checklist/offboarding',
      icon: UserMinus,
    },
  ];

  const adminChecklistItems: QuickItem[] = [
    {
      title: 'To-Dos',
      description: 'Track checklist task execution across employees.',
      href: '/checklist/todos',
      icon: ClipboardList,
    },
    {
      title: 'Onboarding',
      description: 'Review onboarding progress and task completion.',
      href: '/checklist/onboarding',
      icon: UserPlus,
    },
    {
      title: 'Offboarding',
      description: 'Monitor offboarding flows and open actions.',
      href: '/checklist/offboarding',
      icon: UserMinus,
    },
    {
      title: 'Checklist Settings',
      description: 'Manage templates and lifecycle assignment settings.',
      href: '/checklist-settings/checklist-templates',
      icon: Settings,
    },
  ];

  const reportsItems: QuickItem[] = [
    {
      title: 'Headcount',
      description: 'Review point-in-time workforce composition.',
      href: '/reports/headcount',
      icon: TrendingUp,
    },
    {
      title: 'Employee Data',
      description: 'Browse employee records and profile-level reporting.',
      href: '/reports/employeedatareport',
      icon: FileBarChart2,
    },
    {
      title: 'Time Off Balance',
      description: 'Check entitlement and available balance reporting.',
      href: '/reports/timeoffbalance',
      icon: ClipboardList,
    },
    {
      title: 'Time Off Schedule',
      description: 'See leave scheduling, trends, and upcoming absences.',
      href: '/reports/timeoffschedule',
      icon: CalendarSafeIcon,
    },
    {
      title: 'Onboarding Report',
      description: 'Analyze onboarding completion and progress.',
      href: '/reports/onboarding',
      icon: UserPlus,
    },
    {
      title: 'Offboarding Report',
      description: 'Review offboarding completions and recent exits.',
      href: '/reports/offboarding',
      icon: UserMinus,
    },
    {
      title: 'Turnover Rate',
      description: 'Track turnover trend and recent exit breakdowns.',
      href: '/reports/turnover',
      icon: TrendingUp,
    },
  ];

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-5 w-80" />

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[...Array(4)].map((_, index) => (
            <Skeleton key={index} className="h-32 rounded-2xl" />
          ))}
        </div>

        <div className="grid gap-6 xl:grid-cols-2">
          <Skeleton className="h-72 rounded-2xl" />
          <Skeleton className="h-72 rounded-2xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-none space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">
          Welcome back, {displayName}!
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {isEmployeeOnly
            ? 'Here is your checklist-focused overview for the work you can access today.'
            : 'Here is your organization overview across checklist and reporting areas.'}
        </p>
      </div>

      <div
        className={`grid gap-4 sm:grid-cols-2 ${
          isEmployeeOnly ? 'xl:grid-cols-3' : 'xl:grid-cols-4'
        }`}
      >
        <SummaryCard
          title="Dashboard Role"
          value={formatRoleLabel(primaryRole)}
          subtitle="Current access profile"
          icon={LayoutDashboard}
        />

        <SummaryCard
          title="Checklist Area"
          value={isEmployeeOnly ? '3 sections' : '4 sections'}
          subtitle={
            isEmployeeOnly
              ? 'To-dos, onboarding, and offboarding'
              : 'Checklist and settings access'
          }
          icon={CheckSquare}
        />

        {!isEmployeeOnly && (
          <SummaryCard
            title="Reports Area"
            value="7 reports"
            subtitle="Operational and workforce reporting"
            icon={FileBarChart2}
          />
        )}

        <SummaryCard
          title="Overview Scope"
          value={isEmployeeOnly ? 'Personal' : 'Organization'}
          subtitle={
            isEmployeeOnly
              ? 'Focused on your checklist journey'
              : 'Focused on admin, checklist, and reports'
          }
          icon={TrendingUp}
        />
      </div>

      {isEmployeeOnly ? (
        <div className="grid gap-6 xl:grid-cols-2">
          <SectionCard
            title="Checklist Workspace"
            description="Quick access to the checklist pages available for an employee account."
            items={employeeChecklistItems}
          />

          <Card className="border-border bg-card shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg font-semibold text-foreground">
                Your Dashboard Focus
              </CardTitle>
              <p className="text-sm text-muted-foreground">
                This dashboard is intentionally centered on the checklist flow.
              </p>
            </CardHeader>

            <CardContent className="space-y-4">
              <div className="rounded-2xl border border-border bg-muted/60 p-4">
                <div className="text-sm font-semibold text-foreground">
                  Onboarding
                </div>
                <div className="mt-1 text-sm text-muted-foreground">
                  Follow the tasks you need to complete during onboarding.
                </div>
              </div>

              <div className="rounded-2xl border border-border bg-muted/60 p-4">
                <div className="text-sm font-semibold text-foreground">
                  Offboarding
                </div>
                <div className="mt-1 text-sm text-muted-foreground">
                  Review offboarding steps only when they become relevant.
                </div>
              </div>

              <div className="rounded-2xl border border-border bg-muted/60 p-4">
                <div className="text-sm font-semibold text-foreground">
                  To-Dos
                </div>
                <div className="mt-1 text-sm text-muted-foreground">
                  Use the to-do page as your main place to keep track of pending
                  checklist work.
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid gap-6 xl:grid-cols-2">
            <SectionCard
              title="Checklist Overview"
              description="Core checklist areas available from the sidebar."
              items={adminChecklistItems}
            />

            <SectionCard
              title="Reports Overview"
              description="Reporting pages available for management and admin roles."
              items={reportsItems}
            />
          </div>

          <Card className="border-border bg-card shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg font-semibold text-foreground">
                What this dashboard covers
              </CardTitle>
              <p className="text-sm text-muted-foreground">
                A simple role-aware overview of the pages available in your
                sidebar.
              </p>
            </CardHeader>

            <CardContent className="grid gap-4 md:grid-cols-3">
              <div className="rounded-2xl border border-border bg-muted/60 p-4">
                <div className="text-sm font-semibold text-foreground">
                  Checklist Management
                </div>
                <div className="mt-1 text-sm text-muted-foreground">
                  Access task flows, onboarding, offboarding, and checklist
                  settings.
                </div>
              </div>

              <div className="rounded-2xl border border-border bg-muted/60 p-4">
                <div className="text-sm font-semibold text-foreground">
                  Workforce Reporting
                </div>
                <div className="mt-1 text-sm text-muted-foreground">
                  Review headcount, employee data, leave reporting, onboarding,
                  offboarding, and turnover.
                </div>
              </div>

              <div className="rounded-2xl border border-border bg-muted/60 p-4">
                <div className="text-sm font-semibold text-foreground">
                  Fast Navigation
                </div>
                <div className="mt-1 text-sm text-muted-foreground">
                  Use these overview cards as shortcuts into the most important
                  admin pages.
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {user && (
        <Card className="border-border bg-card shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg font-semibold text-foreground">
              Your Profile
            </CardTitle>
          </CardHeader>

          <CardContent>
            <dl className="grid gap-4 sm:grid-cols-3">
              <div>
                <dt className="text-sm font-medium text-muted-foreground">
                  Name
                </dt>
                <dd className="mt-1 text-sm text-foreground">
                  {user.name || displayName}
                </dd>
              </div>

              <div>
                <dt className="text-sm font-medium text-muted-foreground">
                  Email
                </dt>
                <dd className="mt-1 break-all text-sm text-foreground">
                  {user.email}
                </dd>
              </div>

              <div>
                <dt className="text-sm font-medium text-muted-foreground">
                  Role
                </dt>
                <dd className="mt-1 text-sm capitalize text-foreground">
                  {roles.length ? roles.map(formatRoleLabel).join(', ') : 'N/A'}
                </dd>
              </div>
            </dl>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function CalendarSafeIcon({ className }: { className?: string }) {
  return <ClipboardList className={className} />;
}
