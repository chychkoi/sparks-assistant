import { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import * as adminApi from '../../api/admin';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import type { AnalyticsResponse } from '@sparks/shared';

const COLORS = ['#4c6ef5', '#51cf66', '#fcc419'];

export function AdminAnalytics() {
  const [analytics, setAnalytics] = useState<AnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState({ startDate: '', endDate: '' });

  const fetchAnalytics = async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = {};
      if (dateRange.startDate) params.startDate = new Date(dateRange.startDate).toISOString();
      if (dateRange.endDate) params.endDate = new Date(dateRange.endDate).toISOString();
      const data = await adminApi.getAnalytics(params);
      setAnalytics(data.analytics);
    } catch {
      // Ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  if (loading) return <LoadingSpinner />;
  if (!analytics) return <p className="text-gray-500">Failed to load analytics</p>;

  const sourceData = [
    { name: 'Indeed', value: analytics.sourceBreakdown.indeed },
    { name: 'Glassdoor', value: analytics.sourceBreakdown.glassdoor },
    { name: 'Manual', value: analytics.sourceBreakdown.manual },
  ].filter((d) => d.value > 0);

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Analytics</h1>

      {/* Date filter */}
      <div className="flex items-end space-x-4 mb-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Start Date</label>
          <input
            type="date"
            value={dateRange.startDate}
            onChange={(e) => setDateRange((prev) => ({ ...prev, startDate: e.target.value }))}
            className="input"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">End Date</label>
          <input
            type="date"
            value={dateRange.endDate}
            onChange={(e) => setDateRange((prev) => ({ ...prev, endDate: e.target.value }))}
            className="input"
          />
        </div>
        <button onClick={fetchAnalytics} className="btn-primary">
          Filter
        </button>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <StatCard label="Signups" value={analytics.signups} />
        <StatCard label="Approvals" value={analytics.approvals} />
        <StatCard label="Generations" value={analytics.generations} />
        <StatCard label="Completed" value={analytics.completedGenerations} />
        <StatCard label="Downloads" value={analytics.downloads} />
        <StatCard label="Prompt Tokens" value={analytics.tokenUsage.totalPromptTokens.toLocaleString()} />
        <StatCard label="Completion Tokens" value={analytics.tokenUsage.totalCompletionTokens.toLocaleString()} />
        <StatCard label="Total Tokens" value={analytics.tokenUsage.totalTokens.toLocaleString()} />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {sourceData.length > 0 && (
          <div className="card">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Source Breakdown</h2>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie data={sourceData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} label>
                  {sourceData.map((_entry, index) => (
                    <Cell key={index} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}

        {analytics.dailyStats.length > 0 && (
          <div className="card">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Daily Activity</h2>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={analytics.dailyStats}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="signups" fill="#4c6ef5" name="Signups" />
                <Bar dataKey="generations" fill="#51cf66" name="Generations" />
                <Bar dataKey="downloads" fill="#fcc419" name="Downloads" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="card">
      <h3 className="text-sm font-medium text-gray-500">{label}</h3>
      <p className="text-2xl font-bold text-gray-900 mt-1">{value}</p>
    </div>
  );
}
