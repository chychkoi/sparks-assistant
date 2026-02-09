import { useEffect, useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import * as resumeApi from '../api/resume';
import { LoadingSpinner } from '../components/common/LoadingSpinner';

export function Resumes() {
  const [resumes, setResumes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const fetchResumes = useCallback(async () => {
    try {
      const data = await resumeApi.listResumes();
      setResumes(data.resumes || []);
    } catch {
      setError('Failed to load resumes');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchResumes();
  }, [fetchResumes]);

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (!file) return;

    setUploading(true);
    setError('');
    try {
      await resumeApi.uploadResume(file);
      await fetchResumes();
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  }, [fetchResumes]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
    },
    maxSize: 5 * 1024 * 1024,
    multiple: false,
  });

  const handleActivate = async (id: string) => {
    try {
      await resumeApi.activateResume(id);
      await fetchResumes();
    } catch {
      setError('Failed to activate resume');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this resume?')) return;
    try {
      await resumeApi.deleteResume(id);
      await fetchResumes();
    } catch {
      setError('Failed to delete resume');
    }
  };

  const handleDownload = async (id: string, name: string) => {
    try {
      const response = await resumeApi.downloadResume(id);
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = name;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch {
      setError('Failed to download resume');
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">My Resumes</h1>

      {error && (
        <div className="bg-red-50 text-red-700 px-4 py-3 rounded-lg text-sm mb-4">{error}</div>
      )}

      {/* Dropzone */}
      <div
        {...getRootProps()}
        className={`card border-2 border-dashed cursor-pointer mb-6 text-center transition-colors ${
          isDragActive ? 'border-primary-500 bg-primary-50' : 'border-gray-300 hover:border-primary-400'
        }`}
      >
        <input {...getInputProps()} />
        {uploading ? (
          <LoadingSpinner size="sm" />
        ) : isDragActive ? (
          <p className="text-primary-600 font-medium">Drop your resume here...</p>
        ) : (
          <div>
            <p className="text-gray-600">Drag & drop your resume here, or click to browse</p>
            <p className="text-sm text-gray-400 mt-1">PDF or DOCX, max 5MB</p>
          </div>
        )}
      </div>

      {/* Resume cards */}
      {resumes.length === 0 ? (
        <p className="text-gray-500 text-center py-8">No resumes uploaded yet.</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {resumes.map((resume: any) => (
            <div key={resume.id} className={`card ${resume.isActive ? 'ring-2 ring-primary-500' : ''}`}>
              <div className="flex items-start justify-between mb-2">
                <div className="flex-1 min-w-0">
                  <h3 className="font-medium text-gray-900 truncate">{resume.originalName}</h3>
                  <p className="text-sm text-gray-500">
                    {resume.fileFormat} &middot; {(resume.fileSizeBytes / 1024).toFixed(0)} KB
                  </p>
                </div>
                {resume.isActive && (
                  <span className="badge-success ml-2 shrink-0">Active</span>
                )}
              </div>
              <p className="text-xs text-gray-400 mb-3">
                Uploaded {new Date(resume.createdAt).toLocaleDateString()}
              </p>
              <div className="flex space-x-2">
                {!resume.isActive && (
                  <button
                    onClick={() => handleActivate(resume.id)}
                    className="btn-primary text-xs px-3 py-1"
                  >
                    Activate
                  </button>
                )}
                <button
                  onClick={() => handleDownload(resume.id, resume.originalName)}
                  className="btn-secondary text-xs px-3 py-1"
                >
                  Download
                </button>
                <button
                  onClick={() => handleDelete(resume.id)}
                  className="btn-danger text-xs px-3 py-1"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
