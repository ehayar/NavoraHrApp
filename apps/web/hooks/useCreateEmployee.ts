'use client';

import { useState } from 'react';
import { employeeApi } from '../lib/employee.api';
import type { CreateEmployeeRequest } from '@repo/contracts';

export function useCreateEmployee() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function createEmployee(dto: CreateEmployeeRequest) {
    setIsLoading(true);
    setError(null);
    try {
      return await employeeApi.create(dto);
    } catch (e: any) {
      setError(e?.message ?? 'Failed to create employee');
      throw e;
    } finally {
      setIsLoading(false);
    }
  }

  return { createEmployee, isLoading, error };
}
