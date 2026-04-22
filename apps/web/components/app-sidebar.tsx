'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { LucideIcon } from 'lucide-react';
import {
  ClipboardList,
  CheckSquare,
  LayoutDashboard,
  Settings,
  TrendingUp,
  UserMinus,
  UserPlus,
} from 'lucide-react';

import { useUser } from '@/hooks/use-auth';
import { cn } from '@/lib/utils';
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/components/ui/sidebar';

interface NavItem {
  title: string;
  url: string;
  icon: LucideIcon;
}

const employeeNavItems: NavItem[] = [
  { title: 'Dashboard', url: '/dashboard', icon: LayoutDashboard },
  { title: 'Checklist', url: '/checklist', icon: CheckSquare },
];

const privilegedNavItems: NavItem[] = [
  { title: 'Dashboard', url: '/dashboard', icon: LayoutDashboard },
  { title: 'Checklist', url: '/checklist', icon: CheckSquare },
  { title: 'Reports', url: '/reports', icon: TrendingUp },
];

const checklistSubItemsAll: NavItem[] = [
  { title: 'To-Dos', url: '/checklist/todos', icon: ClipboardList },
  { title: 'Onboarding', url: '/checklist/onboarding', icon: UserPlus },
  { title: 'Offboarding', url: '/checklist/offboarding', icon: UserMinus },
  {
    title: 'Settings',
    url: '/checklist-settings/checklist-templates',
    icon: Settings,
  },
];

const reportsSubItems: NavItem[] = [
  {
    title: 'Headcount (Point in Time)',
    url: '/reports/headcount',
    icon: TrendingUp,
  },
  { title: 'Onboarding', url: '/reports/onboarding', icon: UserPlus },
  { title: 'Offboarding', url: '/reports/offboarding', icon: UserMinus },
  {
    title: 'Time Off Balance',
    url: '/reports/timeoffbalance',
    icon: ClipboardList,
  },
  {
    title: 'Employee Data',
    url: '/reports/employeedatareport',
    icon: ClipboardList,
  },
  {
    title: 'Time Off Schedule',
    url: '/reports/timeoffschedule',
    icon: ClipboardList,
  },
  { title: 'Turnover Rate', url: '/reports/turnover', icon: TrendingUp },
];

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
  if (typeof user.role === 'string') return [user.role.toUpperCase()];
  return [];
}

export function AppSidebar() {
  const pathname = usePathname();
  const { user } = useUser({ redirectOnUnauthenticated: false });

  const roles = getUserRoles(user);
  const isEmployeeOnly =
    roles.length > 0 && roles.every((r) => r === 'EMPLOYEE');
  const mainNavItems = isEmployeeOnly ? employeeNavItems : privilegedNavItems;
  const checklistSubItems = isEmployeeOnly
    ? checklistSubItemsAll.filter(
        (x) => x.url !== '/checklist-settings/checklist-templates',
      )
    : checklistSubItemsAll;

  const isChecklistSection =
    pathname === '/checklist' ||
    pathname.startsWith('/checklist/') ||
    pathname.startsWith('/checklist-settings');
  const isReportsSection =
    pathname === '/reports' || pathname.startsWith('/reports/');
  const defaultChecklistUrl = isEmployeeOnly
    ? '/checklist/onboarding'
    : '/checklist/todos';
  const defaultReportsUrl = '/reports/headcount';

  const isActive = (url: string) =>
    url === '/dashboard'
      ? pathname === '/dashboard'
      : pathname === url || pathname.startsWith(url + '/');

  return (
    <Sidebar className="border-r border-sidebar-border bg-sidebar text-sidebar-foreground">
      <SidebarHeader className="border-b border-sidebar-border/80 px-4 py-5">
        <Link
          href="/dashboard"
          className="flex items-center gap-3 no-underline"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[linear-gradient(135deg,#60A5FA_0%,#1D4ED8_100%)] text-sm font-semibold text-white shadow-sm">
            N
          </div>
          <div>
            <div className="text-base font-semibold text-sidebar-foreground">
              Navora
            </div>
            <div className="text-[10px] uppercase tracking-[0.28em] text-muted-foreground">
              People operations
            </div>
          </div>
        </Link>
      </SidebarHeader>

      <SidebarContent className="px-3 py-3">
        <SidebarGroup>
          <SidebarGroupLabel className="mb-2 px-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">
            {isEmployeeOnly ? 'Main' : 'Administration'}
          </SidebarGroupLabel>

          <SidebarGroupContent>
            <SidebarMenu>
              {mainNavItems.map((item) => {
                const isChecklist = item.url === '/checklist';
                const isReports = item.url === '/reports';
                const activeTop = isChecklist
                  ? isChecklistSection
                  : isReports
                    ? isReportsSection
                    : isActive(item.url);
                const href = isChecklist
                  ? defaultChecklistUrl
                  : isReports
                    ? defaultReportsUrl
                    : item.url;

                return (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton
                      asChild
                      isActive={activeTop}
                      className={cn(
                        'h-11 gap-3 rounded-xl px-3 text-sm font-medium transition-colors',
                        activeTop
                          ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                          : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground',
                      )}
                    >
                      <Link
                        href={href}
                        className="flex items-center gap-3 no-underline"
                      >
                        <item.icon className="h-4.5 w-4.5" />
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>

                    {isChecklist && (
                      <div className="mx-3 mt-2">
                        <div className="relative pl-5">
                          <div className="absolute bottom-2 left-2 top-2 w-px bg-sidebar-border" />
                          <div className="space-y-1">
                            {checklistSubItems.map((sub) => {
                              const active = isActive(sub.url);
                              return (
                                <Link
                                  key={sub.title}
                                  href={sub.url}
                                  className={cn(
                                    'relative flex h-10 items-center gap-3 rounded-xl px-4 text-sm font-medium no-underline transition-colors',
                                    active
                                      ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                                      : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground',
                                  )}
                                >
                                  <span
                                    className={cn(
                                      'absolute -left-[13px] top-1/2 h-2.5 w-2.5 -translate-y-1/2 rounded-full border border-sidebar-border bg-sidebar',
                                      active && 'border-primary bg-primary',
                                    )}
                                  />
                                  <sub.icon className="h-4 w-4" />
                                  <span>{sub.title}</span>
                                </Link>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    )}

                    {isReports && !isEmployeeOnly && (
                      <div className="mx-3 mt-2">
                        <div className="relative pl-5">
                          <div className="absolute bottom-2 left-2 top-2 w-px bg-sidebar-border" />
                          <div className="space-y-1">
                            {reportsSubItems.map((sub) => {
                              const active = isActive(sub.url);
                              return (
                                <Link
                                  key={sub.title}
                                  href={sub.url}
                                  className={cn(
                                    'relative flex min-h-10 items-center gap-3 rounded-xl px-4 py-2 text-sm font-medium no-underline transition-colors',
                                    active
                                      ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                                      : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground',
                                  )}
                                >
                                  <span
                                    className={cn(
                                      'absolute -left-[13px] top-1/2 h-2.5 w-2.5 -translate-y-1/2 rounded-full border border-sidebar-border bg-sidebar',
                                      active && 'border-primary bg-primary',
                                    )}
                                  />
                                  <sub.icon className="h-4 w-4 shrink-0" />
                                  <span>{sub.title}</span>
                                </Link>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    )}
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}
