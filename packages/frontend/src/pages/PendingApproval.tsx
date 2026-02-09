import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';

export function PendingApproval() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const isRejected = user?.status === 'REJECTED';

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#f3f2ef] py-12 px-4">
      <div className="max-w-md w-full text-center">
        <div className="card">
          {isRejected ? (
            <>
              <div className="text-red-500 text-5xl mb-4">&#10007;</div>
              <h2 className="text-xl font-bold text-gray-900 mb-2">Account Rejected</h2>
              <p className="text-gray-600 mb-6">
                Your account has been rejected. Please contact support for more information.
              </p>
            </>
          ) : (
            <>
              <div className="text-yellow-500 text-5xl mb-4">&#9203;</div>
              <h2 className="text-xl font-bold text-gray-900 mb-2">Pending Approval</h2>
              <p className="text-gray-600 mb-6">
                Your account is pending admin approval. You'll be able to use Sparks once approved.
              </p>
            </>
          )}
          <button onClick={handleLogout} className="btn-secondary">
            Sign Out
          </button>
        </div>
      </div>
    </div>
  );
}
