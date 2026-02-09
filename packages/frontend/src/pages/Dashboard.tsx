import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { listResumes } from '../api/resume';
import { listGenerations } from '../api/history';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { StatusBadge } from '../components/common/StatusBadge';

export function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState<{
    resumeCount: number;
    activeResume: string | null;
    recentGenerations: any[];
  } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([listResumes(), listGenerations({ limit: 5 })])
      .then(([resumeData, historyData]) => {
        const resumes = resumeData.resumes || [];
        const active = resumes.find((r: any) => r.isActive);
        setStats({
          resumeCount: resumes.length,
          activeResume: active?.originalName || null,
          recentGenerations: historyData.generations || [],
        });
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner />;

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">
        Welcome back, {user?.firstName}!
      </h1>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="card">
          <h3 className="text-sm font-medium text-gray-500">Resumes</h3>
          <p className="text-3xl font-bold text-gray-900 mt-1">{stats?.resumeCount || 0}</p>
          <p className="text-sm text-gray-500 mt-1">
            Active: {stats?.activeResume || 'None'}
          </p>
          <Link to="/resumes" className="text-sm text-primary-600 hover:text-primary-700 mt-2 inline-block">
            Manage resumes &rarr;
          </Link>
        </div>

        <div className="card">
          <h3 className="text-sm font-medium text-gray-500">Recent Generations</h3>
          <p className="text-3xl font-bold text-gray-900 mt-1">
            {stats?.recentGenerations.length || 0}
          </p>
          <Link to="/history" className="text-sm text-primary-600 hover:text-primary-700 mt-2 inline-block">
            View history &rarr;
          </Link>
        </div>

        <div className="card">
          <h3 className="text-sm font-medium text-gray-500">Account Status</h3>
          <div className="mt-2">
            <StatusBadge status={user?.status || 'PENDING'} />
          </div>
          <p className="text-sm text-gray-500 mt-2">Role: {user?.role}</p>
        </div>
      </div>

      {stats?.recentGenerations && stats.recentGenerations.length > 0 && (
        <div className="card">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Recent Activity</h2>
          <div className="space-y-3">
            {stats.recentGenerations.map((gen: any) => (
              <div key={gen.id} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
                <div>
                  <span className="font-medium text-gray-900">{gen.jobPost?.title}</span>
                  <span className="text-gray-500 ml-2">at {gen.jobPost?.company}</span>
                </div>
                <StatusBadge status={gen.status} />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
