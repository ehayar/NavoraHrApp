import { fetcher, apiPatch } from './api';
import {
  GetChecklistTodosQueryDto,
  GetChecklistTodosResponseDto,
  UpdateChecklistTodoResponseDto,
  GetTaskDetailsResponseDto,
} from '@repo/contracts';

export type ChecklistTodosQuery = GetChecklistTodosQueryDto;

export async function getChecklistTodos(
  query: ChecklistTodosQuery,
): Promise<GetChecklistTodosResponseDto> {
  const params = new URLSearchParams();

  if (query.search) params.set('search', query.search);
  if (query.status) params.set('status', query.status);
  if (query.type) params.set('type', query.type);
  if (query.page != null) params.set('page', String(query.page));
  if (query.limit != null) params.set('limit', String(query.limit));

  const qs = params.toString() ? `?${params.toString()}` : '';
  return fetcher<GetChecklistTodosResponseDto>(`/checklist-todos${qs}`);
}

export async function updateTaskStatus(
  id: string,
  status: 'PENDING' | 'COMPLETED',
): Promise<UpdateChecklistTodoResponseDto> {
  return apiPatch<UpdateChecklistTodoResponseDto>(
    `/checklist-todos/${id}/status`,
    { status },
  );
}

export async function getTodoDetails(
  id: string,
): Promise<GetTaskDetailsResponseDto> {
  return fetcher<GetTaskDetailsResponseDto>(`/checklist-todos/${id}`);
}
