import { useState, useEffect } from 'react';
import { login, logout, isAuthenticated } from '../api/client';
import { GENERATION_POLL_INTERVAL } from '@sparks/shared';

type View = 'loading' | 'login' | 'generate' | 'status' | 'error';

interface JobData {
  title: string;
  company: string;
  description: string;
  url: string;
}

export function Popup() {
  const [view, setView] = useState<View>('loading');
  const [jobData, setJobData] = useState<{ data: JobData; source: string } | null>(null);
  const [generationId, setGenerationId] = useState<string | null>(null);
  const [generationStatus, setGenerationStatus] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    init();
  }, []);

  async function init() {
    const authed = await isAuthenticated();
    if (!authed) {
      setView('login');
      return;
    }

    // Check for cached job data from content script
    chrome.runtime.sendMessage({ type: 'GET_JOB_DATA' }, (response) => {
      if (response?.jobData) {
        setJobData(response.jobData);
        setView('generate');
      } else {
        setView('generate');
      }
    });
  }

  return (
    <div className="container">
      <h1>Sparks</h1>
      {view === 'loading' && <LoadingView />}
      {view === 'login' && <LoginView onSuccess={init} onError={setError} />}
      {view === 'generate' && (
        <GenerateView
          jobData={jobData}
          onGenerate={(id) => {
            setGenerationId(id);
            setView('status');
          }}
          onLogout={() => {
            logout();
            setView('login');
          }}
          onError={(msg) => {
            setError(msg);
            setView('error');
          }}
        />
      )}
      {view === 'status' && generationId && (
        <StatusView
          generationId={generationId}
          onBack={() => setView('generate')}
          onError={(msg) => {
            setError(msg);
            setView('error');
          }}
        />
      )}
      {view === 'error' && <ErrorView message={error} onBack={() => setView('generate')} />}
    </div>
  );
}

function LoadingView() {
  return (
    <div className="status">
      <div className="spinner" />
      <p>Loading...</p>
    </div>
  );
}

function LoginView({ onSuccess, onError }: { onSuccess: () => void; onError: (msg: string) => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    setLoading(true);
    try {
      await login(email, password);
      onSuccess();
    } catch (err: any) {
      onError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h2>Sign In</h2>
      <input
        type="email"
        placeholder="Email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        className="input"
      />
      <input
        type="password"
        placeholder="Password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        className="input"
      />
      <button onClick={handleLogin} disabled={loading || !email || !password} className="btn btn-primary">
        {loading ? 'Signing in...' : 'Sign In'}
      </button>
    </div>
  );
}

function GenerateView({
  jobData,
  onGenerate,
  onLogout,
  onError,
}: {
  jobData: { data: JobData; source: string } | null;
  onGenerate: (id: string) => void;
  onLogout: () => void;
  onError: (msg: string) => void;
}) {
  const [loading, setLoading] = useState(false);

  const handleGenerate = async () => {
    if (!jobData) return;
    setLoading(true);
    try {
      chrome.runtime.sendMessage(
        {
          type: 'GENERATE',
          data: {
            jobTitle: jobData.data.title,
            company: jobData.data.company,
            jobDescription: jobData.data.description,
            jobUrl: jobData.data.url,
            source: jobData.source,
          },
        },
        (response) => {
          if (response?.error) {
            onError(response.error);
          } else {
            onGenerate(response.generation.id);
          }
          setLoading(false);
        },
      );
    } catch (err: any) {
      onError(err.message);
      setLoading(false);
    }
  };

  return (
    <div>
      {jobData ? (
        <>
          <div className="job-card">
            <div className="job-title">{jobData.data.title}</div>
            <div className="job-company">{jobData.data.company} ({jobData.source})</div>
            <div className="job-desc">{jobData.data.description.substring(0, 200)}...</div>
          </div>
          <button onClick={handleGenerate} disabled={loading} className="btn btn-primary">
            {loading ? 'Starting...' : 'Generate Tailored Resume'}
          </button>
        </>
      ) : (
        <div className="info">
          Navigate to a job posting on Indeed or Glassdoor to parse job details automatically.
        </div>
      )}
      <button onClick={onLogout} className="btn btn-secondary" style={{ marginTop: 8 }}>
        Sign Out
      </button>
    </div>
  );
}

function StatusView({
  generationId,
  onBack,
  onError,
}: {
  generationId: string;
  onBack: () => void;
  onError: (msg: string) => void;
}) {
  const [status, setStatus] = useState('QUEUED');
  const [fileName, setFileName] = useState<string | null>(null);

  useEffect(() => {
    const poll = setInterval(() => {
      chrome.runtime.sendMessage({ type: 'POLL_STATUS', generationId }, (response) => {
        if (response?.error) {
          onError(response.error);
          clearInterval(poll);
          return;
        }
        setStatus(response.status);
        if (response.generatedFileName) setFileName(response.generatedFileName);
        if (response.status === 'COMPLETED' || response.status === 'FAILED') {
          clearInterval(poll);
        }
      });
    }, GENERATION_POLL_INTERVAL);

    return () => clearInterval(poll);
  }, [generationId, onError]);

  const handleDownload = (format: 'pdf' | 'docx') => {
    chrome.runtime.sendMessage({ type: 'GET_DOWNLOAD_LINK', generationId, format }, (response) => {
      if (response?.error) {
        onError(response.error);
        return;
      }
      chrome.runtime.sendMessage({
        type: 'DOWNLOAD_FILE',
        url: response.downloadUrl,
        filename: response.fileName,
      });
    });
  };

  return (
    <div className="status">
      {['QUEUED', 'PROCESSING', 'VALIDATING'].includes(status) && (
        <>
          <div className="spinner" />
          <p>
            {status === 'QUEUED' && 'Waiting in queue...'}
            {status === 'PROCESSING' && 'Generating your resume...'}
            {status === 'VALIDATING' && 'Validating output...'}
          </p>
        </>
      )}
      {status === 'COMPLETED' && (
        <>
          <div className="success">Resume generated successfully!</div>
          {fileName && <p style={{ fontSize: 13, marginBottom: 8 }}>{fileName}</p>}
          <div className="downloads">
            <button onClick={() => handleDownload('pdf')} className="btn btn-download">PDF</button>
            <button onClick={() => handleDownload('docx')} className="btn btn-download">DOCX</button>
          </div>
        </>
      )}
      {status === 'FAILED' && (
        <div className="error">Generation failed. Please try again.</div>
      )}
      <button onClick={onBack} className="btn btn-secondary" style={{ marginTop: 12 }}>
        Back
      </button>
    </div>
  );
}

function ErrorView({ message, onBack }: { message: string; onBack: () => void }) {
  return (
    <div>
      <div className="error">{message}</div>
      <button onClick={onBack} className="btn btn-secondary">
        Back
      </button>
    </div>
  );
}
