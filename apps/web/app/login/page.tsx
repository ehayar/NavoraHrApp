'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import {
  ArrowRight,
  BarChart3,
  BellRing,
  ClipboardCheck,
  Loader2,
  Users,
} from 'lucide-react';
import Image from 'next/image';
import { magicLinkRequestSchema, type MagicLinkRequest } from '@repo/contracts';
import { useAuth } from '@/hooks/use-auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ApiError } from '@/lib/api';

const featureCards = [
  {
    icon: ClipboardCheck,
    title: 'Structured onboarding and offboarding',
    body: 'Keep every employee transition aligned with clear ownership, deadlines, and completion states.',
  },
  {
    icon: Users,
    title: 'Customizable task assignment',
    body: 'Route tasks to managers, HR, or new recruits with role-based accountability.',
  },
  {
    icon: BellRing,
    title: 'Timely reminders and follow-through',
    body: 'Trigger updates and keep related stakeholders informed as work gets completed.',
  },
  {
    icon: BarChart3,
    title: 'Operational reporting that is export-ready',
    body: 'Turn lifecycle activity into metrics, templates, and downloadable reports.',
  },
];

export default function LoginPage() {
  const { requestMagicLink } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<MagicLinkRequest>({
    resolver: zodResolver(magicLinkRequestSchema),
  });

  const onSubmit = async (data: MagicLinkRequest) => {
    setIsSubmitting(true);
    try {
      await requestMagicLink(data);
      toast.success('Magic link sent! Check your email to log in.');
      reset();
    } catch (error) {
      if (error instanceof ApiError) {
        toast.error(error.message);
      } else {
        toast.error('Something went wrong. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <div className="relative hidden w-[49%] overflow-hidden border-r border-white/10 lg:flex lg:flex-col lg:justify-between">
        <Image
          src="https://images.unsplash.com/photo-1758873271761-6cfe9b4f000c?auto=format&fit=crop&fm=jpg&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&q=80&w=1600"
          alt="Operations team planning work together"
          fill
          priority
          className="object-cover"
        />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(2,8,23,0.45)_0%,rgba(2,8,23,0.78)_55%,rgba(2,8,23,0.94)_100%)]" />
        <div className="relative z-10 flex items-center gap-3 px-8 pt-8 text-white xl:px-12 xl:pt-10">
          <div className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/10 text-lg font-semibold">
            N
          </div>
          <div>
            <div className="text-lg font-semibold">Navora</div>
            <div className="text-[11px] uppercase tracking-[0.28em] text-slate-300">
              People operations
            </div>
          </div>
        </div>

        <div className="relative z-10 px-8 pb-8 xl:px-12 xl:pb-10">
          <div className="inline-flex rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.24em] text-slate-200 backdrop-blur">
            Workforce lifecycle management
          </div>
          <h1 className="mt-5 max-w-xl text-5xl font-semibold leading-[1.1] tracking-[-0.04em] text-white">
            Coordinate onboarding, offboarding, and reporting from one
            operational workspace.
          </h1>
          <p className="mt-5 max-w-xl text-base leading-7 text-slate-200">
            Navora helps HR and managers assign work, track completion, trigger
            reminders, and surface metrics that stay useful beyond the
            checklist.
          </p>

          <div className="mt-8 grid gap-4 md:grid-cols-2">
            {featureCards.map((card) => (
              <div
                key={card.title}
                className="rounded-3xl border border-white/10 bg-white/10 p-5 text-white backdrop-blur-md"
              >
                <card.icon className="h-5 w-5 text-sky-300" />
                <div className="mt-4 text-sm font-semibold">{card.title}</div>
                <div className="mt-2 text-sm leading-6 text-slate-200">
                  {card.body}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 flex items-center gap-3 rounded-3xl border border-white/10 bg-white/10 px-4 py-3 text-sm text-slate-200 backdrop-blur-md">
            <BarChart3 className="h-5 w-5 text-sky-300" />
            Built for light and dark workspaces with a cleaner navy design
            system aligned to Navora across dashboards, checklists, and reports.
          </div>
        </div>
      </div>

      <div className="relative flex w-full flex-col justify-between overflow-hidden lg:w-[51%]">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(59,130,246,0.22),transparent_35%)]" />
        <div className="relative z-10 flex flex-1 items-center justify-center px-6 py-12 sm:px-8 lg:px-10">
          <div className="w-full max-w-md">
            <div className="mb-10 lg:hidden">
              <div className="text-lg font-semibold text-foreground">
                Navora
              </div>
              <div className="text-[11px] uppercase tracking-[0.28em] text-muted-foreground">
                People operations
              </div>
            </div>

            <div className="mb-8">
              <div className="text-xs font-semibold uppercase tracking-[0.28em] text-primary">
                Welcome back
              </div>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight text-foreground">
                Sign in to your workspace
              </h2>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">
                Access lifecycle operations, reporting, and task ownership with
                a passwordless magic link.
              </p>
            </div>

            <form
              onSubmit={handleSubmit(onSubmit)}
              className="rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-6"
            >
              <div className="space-y-2.5">
                <Label
                  htmlFor="email"
                  className="text-sm font-medium text-card-foreground"
                >
                  Email Address <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="Input your registered email"
                  aria-invalid={!!errors.email}
                  className="border-border bg-background/70 text-foreground placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-primary/20"
                  {...register('email')}
                />
                {errors.email && (
                  <p className="text-sm text-destructive">
                    {errors.email.message}
                  </p>
                )}
              </div>

              <Button
                type="submit"
                className="mt-5 h-12 w-full rounded-2xl text-sm font-semibold"
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Sending...
                  </>
                ) : (
                  <>
                    Send Magic Link <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </Button>
            </form>

            <p className="mt-6 text-center text-sm leading-6 text-muted-foreground">
              We&apos;ll send you a secure magic link to sign in instantly. No
              password required.
            </p>
            <p className="mt-3 text-center text-sm text-muted-foreground">
              Don&apos;t have an organization?{' '}
              <a
                href="/register"
                className="font-medium text-primary hover:underline"
              >
                Create an Org
              </a>
            </p>
          </div>
        </div>

        <footer className="relative z-10 px-6 py-6 text-center text-sm text-muted-foreground sm:px-8 lg:px-10 lg:text-left">
          Â© {new Date().getFullYear()} Navora. All rights reserved.{' '}
          <a href="/terms" className="text-foreground hover:text-primary">
            Terms & Conditions
          </a>{' '}
          <a href="/privacy" className="text-foreground hover:text-primary">
            Privacy Policy
          </a>
        </footer>
      </div>
    </div>
  );
}
