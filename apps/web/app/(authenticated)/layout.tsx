'use client';

import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';
import { AppSidebar } from '@/components/app-sidebar';
import { TopNavbar } from '@/components/top-navbar';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset className="bg-transparent">
        <TopNavbar />
        <main className="min-h-[calc(100vh-4rem)] flex-1 bg-transparent p-4 sm:p-6 xl:p-8">
          {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
