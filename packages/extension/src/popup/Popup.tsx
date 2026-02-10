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

interface GenerationState {
  generationId: string;
  status: string;
  fileName: string | null;
}

function saveGenerationState(state: GenerationState | null): void {
  if (state) {
    chrome.storage.local.set({ generationState: state });
  } else {
    chrome.storage.local.remove('generationState');
  }
}

function loadGenerationState(): Promise<GenerationState | null> {
  return new Promise((resolve) => {
    chrome.storage.local.get('generationState', (result) => {
      resolve(result.generationState || null);
    });
  });
}

async function fetchJobData(): Promise<{ data: JobData; source: string } | null> {
  // First try asking the content script on the active tab directly
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab?.id) {
      const response = await chrome.tabs.sendMessage(tab.id, { type: 'REQUEST_JOB_DATA' });
      if (response?.jobData) return response.jobData;
    }
  } catch {
    // Content script not available on this tab
  }
  // Fall back to cached data in service worker
  return new Promise((resolve) => {
    chrome.runtime.sendMessage({ type: 'GET_JOB_DATA' }, (response) => {
      resolve(response?.jobData || null);
    });
  });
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

    // Check for active generation
    const saved = await loadGenerationState();
    if (saved && saved.status !== 'COMPLETED' && saved.status !== 'FAILED') {
      setGenerationId(saved.generationId);
      setView('status');
      return;
    }

    // If completed/failed, keep it so user can see results
    if (saved && saved.status === 'COMPLETED') {
      setGenerationId(saved.generationId);
      setView('status');
      return;
    }

    // Clear failed state and go to generate
    if (saved && saved.status === 'FAILED') {
      saveGenerationState(null);
    }

    // Request fresh job data from the active tab's content script
    fetchJobData().then((data) => {
      if (data) setJobData(data);
      setView('generate');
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
            saveGenerationState({ generationId: id, status: 'QUEUED', fileName: null });
            setView('status');
          }}
          onLogout={() => {
            logout();
            saveGenerationState(null);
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
          onBack={async () => {
            saveGenerationState(null);
            const data = await fetchJobData();
            if (data) setJobData(data);
            setView('generate');
          }}
          onError={(msg) => {
            saveGenerationState(null);
            setError(msg);
            setView('error');
          }}
        />
      )}
      {view === 'error' && <ErrorView message={error} onBack={async () => {
        const data = await fetchJobData();
        if (data) setJobData(data);
        setView('generate');
      }} />}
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
  const [localJobData, setLocalJobData] = useState(jobData);
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    const data = await fetchJobData();
    setLocalJobData(data);
    setRefreshing(false);
  };

  const handleGenerate = async () => {
    if (!localJobData) return;
    setLoading(true);
    try {
      chrome.runtime.sendMessage(
        {
          type: 'GENERATE',
          data: {
            jobTitle: localJobData.data.title,
            company: localJobData.data.company,
            jobDescription: localJobData.data.description,
            jobUrl: localJobData.data.url,
            source: localJobData.source,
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
      {localJobData ? (
        <>
          <div className="job-card" style={{ maxHeight: 300, overflowY: 'auto' }}>
            <div className="job-field">
              <div className="job-label">Title</div>
              <div className="job-value">{localJobData.data.title}</div>
            </div>
            <div className="job-field">
              <div className="job-label">Company</div>
              <div className="job-value">{localJobData.data.company} <span style={{ color: '#9ca3af', fontSize: 11 }}>({localJobData.source})</span></div>
            </div>
            <div className="job-field">
              <div className="job-label">Description</div>
              <div className="job-value" style={{ whiteSpace: 'pre-wrap' }}>{localJobData.data.description}</div>
            </div>
          </div>
          <button onClick={handleGenerate} disabled={loading} className="btn btn-primary">
            {loading ? 'Starting...' : 'Generate Tailored Resume'}
          </button>
          <button onClick={handleRefresh} disabled={refreshing} className="btn btn-secondary" style={{ marginTop: 8 }}>
            {refreshing ? 'Refreshing...' : 'Refresh Job Data'}
          </button>
        </>
      ) : (
        <>
          <div className="info">
            Navigate to a job posting on Indeed or Glassdoor to parse job details automatically.
          </div>
          <button onClick={handleRefresh} disabled={refreshing} className="btn btn-secondary" style={{ marginTop: 8 }}>
            {refreshing ? 'Refreshing...' : 'Try Again'}
          </button>
        </>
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

  // Restore saved state on mount
  useEffect(() => {
    loadGenerationState().then((saved) => {
      if (saved && saved.generationId === generationId) {
        setStatus(saved.status);
        if (saved.fileName) setFileName(saved.fileName);
      }
    });
  }, [generationId]);

  useEffect(() => {
    if (status === 'COMPLETED' || status === 'FAILED') return;

    const poll = setInterval(() => {
      chrome.runtime.sendMessage({ type: 'POLL_STATUS', generationId }, (response) => {
        if (response?.error) {
          onError(response.error);
          clearInterval(poll);
          return;
        }
        setStatus(response.status);
        const newFileName = response.generatedFileName || null;
        if (newFileName) setFileName(newFileName);
        saveGenerationState({ generationId, status: response.status, fileName: newFileName });
        if (response.status === 'COMPLETED' || response.status === 'FAILED') {
          clearInterval(poll);
        }
      });
    }, GENERATION_POLL_INTERVAL);

    return () => clearInterval(poll);
  }, [generationId, status, onError]);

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
        {status === 'COMPLETED' ? 'New Generation' : 'Back'}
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
