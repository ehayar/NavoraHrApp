import { redirect, notFound } from 'next/navigation';

export default function ChecklistIndexPage() {
  redirect('/checklist/todos');
  notFound();
}
