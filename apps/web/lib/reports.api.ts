import { fetcher } from './api';
import type {
  HeadcountPointInTimeResponse,
  HeadcountPointInTimeQuery,
  OnboardingReportQuery,
  OnboardingReportResponse,
  OffboardingReportQuery,
  OffboardingReportResponse,
  TimeOffBalanceReportQuery,
  TimeOffBalanceReportResponse,
  TimeOffScheduleReportQuery,
  TimeOffScheduleReportResponse,
  EmployeeDataReportQuery,
  EmployeeDataReportResponse,
  TurnoverReportQuery,
  TurnoverReportResponse,
} from '@repo/contracts';

function toQueryString(query: Record<string, unknown>) {
  const sp = new URLSearchParams();

  Object.entries(query).forEach(([k, v]) => {
    if (v === undefined || v === null || v === '') return;
    sp.set(k, String(v));
  });

  const s = sp.toString();
  return s ? `?${s}` : '';
}

export const reportsApi = {
  headcount(query: HeadcountPointInTimeQuery) {
    return fetcher<HeadcountPointInTimeResponse>(
      `/reports/headcount${toQueryString(query as Record<string, unknown>)}`,
    );
  },

  onboarding(query: OnboardingReportQuery) {
    return fetcher<OnboardingReportResponse>(
      `/reports/onboarding${toQueryString(query as Record<string, unknown>)}`,
    );
  },

  offboarding(query: OffboardingReportQuery) {
    return fetcher<OffboardingReportResponse>(
      `/reports/offboarding${toQueryString(query as Record<string, unknown>)}`,
    );
  },

  timeoffbalance(query: TimeOffBalanceReportQuery) {
    return fetcher<TimeOffBalanceReportResponse>(
      `/reports/timeoffbalance${toQueryString(query as Record<string, unknown>)}`,
    );
  },

  timeoffschedule(query: TimeOffScheduleReportQuery) {
    return fetcher<TimeOffScheduleReportResponse>(
      `/reports/timeoffschedule${toQueryString(query as Record<string, unknown>)}`,
    );
  },

  employeedatareport(query: EmployeeDataReportQuery) {
    return fetcher<EmployeeDataReportResponse>(
      `/reports/employeedatareport${toQueryString(query as Record<string, unknown>)}`,
    );
  },

  turnover(query: TurnoverReportQuery) {
    return fetcher<TurnoverReportResponse>(
      `/reports/turnover${toQueryString(query as Record<string, unknown>)}`,
    );
  },
};
