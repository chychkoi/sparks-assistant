const statusStyles: Record<string, string> = {
  PENDING: 'badge-warning',
  APPROVED: 'badge-success',
  REJECTED: 'badge-danger',
  QUEUED: 'badge-gray',
  PROCESSING: 'badge-info',
  VALIDATING: 'badge-info',
  COMPLETED: 'badge-success',
  FAILED: 'badge-danger',
};

export function StatusBadge({ status }: { status: string }) {
  return <span className={statusStyles[status] || 'badge-gray'}>{status}</span>;
}
