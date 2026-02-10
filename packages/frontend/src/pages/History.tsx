import { useEffect, useState, useCallback, useRef } from 'react';
import * as historyApi from '../api/history';
import * as generationApi from '../api/generation';
import { StatusBadge } from '../components/common/StatusBadge';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { GENERATION_POLL_INTERVAL } from '@sparks/shared';
import type { GenerationRequest } from '@sparks/shared';

export function History() {
  const [generations, setGenerations] = useState<any[]>([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const debounceRef = useRef<ReturnType<typeof setTimeout>>();

  const fetchGenerations = useCallback(async (page = 1, searchQuery = search, status = statusFilter) => {
    try {
      const params: any = { page, limit: 20 };
      if (searchQuery) params.search = searchQuery;
      if (status) params.status = status;
      const data = await historyApi.listGenerations(params);
      setGenerations(data.generations || []);
      setPagination(data.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch {
      setError('Failed to load history');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    fetchGenerations();
  }, [fetchGenerations]);

  // Debounce search input
  const handleSearchChange = (value: string) => {
    setSearchInput(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setSearch(value);
      fetchGenerations(1, value, statusFilter);
    }, 300);
  };

  const handleStatusChange = (value: string) => {
    setStatusFilter(value);
    fetchGenerations(1, search, value);
  };

  // Poll for active generations
  useEffect(() => {
    const activeIds = generations
      .filter((g) => ['QUEUED', 'PROCESSING', 'VALIDATING'].includes(g.status))
      .map((g) => g.id);

    if (activeIds.length === 0) return;

    const interval = setInterval(() => {
      fetchGenerations(pagination.page);
    }, GENERATION_POLL_INTERVAL);

    return () => clearInterval(interval);
  }, [generations, pagination.page, fetchGenerations]);

  const handleGenerate = async (data: GenerationRequest) => {
    setGenerating(true);
    setError('');
    try {
      await generationApi.createGeneration(data);
      setShowForm(false);
      await fetchGenerations();
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Generation failed');
    } finally {
      setGenerating(false);
    }
  };

  const handleDownload = async (genId: string, format: 'pdf' | 'docx') => {
    try {
      const data = await generationApi.getDownloadLink(genId, format);
      window.open(data.downloadUrl, '_blank');
    } catch {
      setError('Failed to get download link');
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Generation History</h1>
        <button onClick={() => setShowForm(!showForm)} className="btn-primary">
          New Generation
        </button>
      </div>

      {error && (
        <div className="bg-red-50 text-red-700 px-4 py-3 rounded-lg text-sm mb-4">{error}</div>
      )}

      {showForm && <GenerationForm onSubmit={handleGenerate} loading={generating} onCancel={() => setShowForm(false)} />}

      <div className="flex items-center gap-4 mb-4">
        <div className="flex-1">
          <input
            type="text"
            placeholder="Search by job title or company..."
            value={searchInput}
            onChange={(e) => handleSearchChange(e.target.value)}
            className="input w-full"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => handleStatusChange(e.target.value)}
          className="input w-48"
        >
          <option value="">All Statuses</option>
          <option value="COMPLETED">Completed</option>
          <option value="FAILED">Failed</option>
          <option value="PROCESSING">Processing</option>
          <option value="QUEUED">Queued</option>
          <option value="VALIDATING">Validating</option>
        </select>
      </div>

      {generations.length === 0 ? (
        <p className="text-gray-500 text-center py-8">No generations yet. Create one to get started!</p>
      ) : (
        <div className="card overflow-hidden p-0">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Job</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Company</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Source</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {generations.map((gen: any) => (
                <GenerationRow
                  key={gen.id}
                  gen={gen}
                  expanded={expandedId === gen.id}
                  onToggle={() => setExpandedId(expandedId === gen.id ? null : gen.id)}
                  onDownload={handleDownload}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="flex items-center justify-between mt-4">
        <span className="text-sm text-gray-600">
          {pagination.total} result{pagination.total !== 1 ? 's' : ''}
        </span>
        {pagination.totalPages > 1 && (
          <div className="flex items-center space-x-3">
            <button
              onClick={() => fetchGenerations(pagination.page - 1)}
              disabled={pagination.page <= 1}
              className="px-3 py-1 rounded text-sm bg-white text-gray-700 border hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Previous
            </button>
            <span className="text-sm text-gray-600">
              Page {pagination.page} of {pagination.totalPages}
            </span>
            <button
              onClick={() => fetchGenerations(pagination.page + 1)}
              disabled={pagination.page >= pagination.totalPages}
              className="px-3 py-1 rounded text-sm bg-white text-gray-700 border hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Next
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function GenerationRow({
  gen,
  expanded,
  onToggle,
  onDownload,
}: {
  gen: any;
  expanded: boolean;
  onToggle: () => void;
  onDownload: (genId: string, format: 'pdf' | 'docx') => void;
}) {
  return (
    <>
      <tr className="hover:bg-gray-50 cursor-pointer" onClick={onToggle}>
        <td className="px-6 py-4 text-sm text-gray-900">
          <div className="flex items-center">
            <span className={`mr-2 text-gray-400 transition-transform ${expanded ? 'rotate-90' : ''}`}>&#9654;</span>
            {gen.jobPost?.title || 'N/A'}
          </div>
        </td>
        <td className="px-6 py-4 text-sm text-gray-600">{gen.jobPost?.company || 'N/A'}</td>
        <td className="px-6 py-4 text-sm text-gray-600">{gen.jobPost?.source || 'N/A'}</td>
        <td className="px-6 py-4"><StatusBadge status={gen.status} /></td>
        <td className="px-6 py-4 text-sm text-gray-500">{new Date(gen.createdAt).toLocaleDateString()}</td>
        <td className="px-6 py-4" onClick={(e) => e.stopPropagation()}>
          {gen.status === 'COMPLETED' && (
            <div className="flex space-x-2">
              <button onClick={() => onDownload(gen.id, 'pdf')} className="text-sm text-primary-600 hover:text-primary-700">PDF</button>
              <button onClick={() => onDownload(gen.id, 'docx')} className="text-sm text-primary-600 hover:text-primary-700">DOCX</button>
            </div>
          )}
          {gen.status === 'FAILED' && (
            <span className="text-xs text-red-500" title={gen.errorMessage}>Failed</span>
          )}
        </td>
      </tr>
      {expanded && gen.jobPost && (
        <tr>
          <td colSpan={6} className="px-6 py-4 bg-gray-50">
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <h4 className="text-xs font-semibold text-gray-500 uppercase mb-1">Job Title</h4>
                  <p className="text-sm text-gray-900">{gen.jobPost.title}</p>
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-gray-500 uppercase mb-1">Company</h4>
                  <p className="text-sm text-gray-900">{gen.jobPost.company}</p>
                </div>
              </div>
              {gen.jobPost.url && (
                <div>
                  <h4 className="text-xs font-semibold text-gray-500 uppercase mb-1">Job URL</h4>
                  <a href={gen.jobPost.url} target="_blank" rel="noopener noreferrer" className="text-sm text-primary-600 hover:underline break-all">
                    {gen.jobPost.url}
                  </a>
                </div>
              )}
              <div>
                <h4 className="text-xs font-semibold text-gray-500 uppercase mb-1">Job Description</h4>
                <div className="text-sm text-gray-700 whitespace-pre-wrap max-h-64 overflow-y-auto bg-white border border-gray-200 rounded-lg p-3">
                  {gen.jobPost.description}
                </div>
              </div>
              {gen.errorMessage && (
                <div>
                  <h4 className="text-xs font-semibold text-gray-500 uppercase mb-1">Error</h4>
                  <p className="text-sm text-red-600">{gen.errorMessage}</p>
                </div>
              )}
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

function GenerationForm({
  onSubmit,
  loading,
  onCancel,
}: {
  onSubmit: (data: GenerationRequest) => void;
  loading: boolean;
  onCancel: () => void;
}) {
  const [form, setForm] = useState({
    jobTitle: '',
    company: '',
    jobDescription: '',
    jobUrl: '',
    source: 'MANUAL' as const,
  });

  const update = (field: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((prev) => ({ ...prev, [field]: e.target.value }));

  return (
    <div className="card mb-6">
      <h2 className="text-lg font-semibold text-gray-900 mb-4">New Generation</h2>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit(form);
        }}
        className="space-y-4"
      >
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Job Title</label>
            <input value={form.jobTitle} onChange={update('jobTitle')} className="input" required />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Company</label>
            <input value={form.company} onChange={update('company')} className="input" required />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Job Description</label>
          <textarea
            value={form.jobDescription}
            onChange={update('jobDescription')}
            className="input min-h-[200px]"
            required
            minLength={50}
          />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Job URL (optional)</label>
            <input value={form.jobUrl} onChange={update('jobUrl')} className="input" type="url" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Source</label>
            <select value={form.source} onChange={update('source')} className="input">
              <option value="MANUAL">Manual</option>
              <option value="INDEED">Indeed</option>
              <option value="GLASSDOOR">Glassdoor</option>
              <option value="WELLFOUND">Wellfound</option>
            </select>
          </div>
        </div>
        <div className="flex space-x-3">
          <button type="submit" disabled={loading} className="btn-primary">
            {loading ? 'Generating...' : 'Generate Resume'}
          </button>
          <button type="button" onClick={onCancel} className="btn-secondary">
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
