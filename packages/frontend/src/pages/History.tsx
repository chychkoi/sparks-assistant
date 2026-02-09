import { useEffect, useState, useCallback } from 'react';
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
  const [pollingIds, setPollingIds] = useState<Set<string>>(new Set());

  const fetchGenerations = useCallback(async (page = 1) => {
    try {
      const data = await historyApi.listGenerations({ page, limit: 20 });
      setGenerations(data.generations || []);
      setPagination(data.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch {
      setError('Failed to load history');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchGenerations();
  }, [fetchGenerations]);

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
                <tr key={gen.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 text-sm text-gray-900">{gen.jobPost?.title || 'N/A'}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">{gen.jobPost?.company || 'N/A'}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">{gen.jobPost?.source || 'N/A'}</td>
                  <td className="px-6 py-4"><StatusBadge status={gen.status} /></td>
                  <td className="px-6 py-4 text-sm text-gray-500">{new Date(gen.createdAt).toLocaleDateString()}</td>
                  <td className="px-6 py-4">
                    {gen.status === 'COMPLETED' && (
                      <div className="flex space-x-2">
                        <button onClick={() => handleDownload(gen.id, 'pdf')} className="text-sm text-primary-600 hover:text-primary-700">PDF</button>
                        <button onClick={() => handleDownload(gen.id, 'docx')} className="text-sm text-primary-600 hover:text-primary-700">DOCX</button>
                      </div>
                    )}
                    {gen.status === 'FAILED' && (
                      <span className="text-xs text-red-500" title={gen.errorMessage}>Failed</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pagination.totalPages > 1 && (
        <div className="flex justify-center mt-4 space-x-2">
          {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map((page) => (
            <button
              key={page}
              onClick={() => fetchGenerations(page)}
              className={`px-3 py-1 rounded text-sm ${
                page === pagination.page ? 'bg-primary-600 text-white' : 'bg-white text-gray-700 border hover:bg-gray-50'
              }`}
            >
              {page}
            </button>
          ))}
        </div>
      )}
    </div>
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
