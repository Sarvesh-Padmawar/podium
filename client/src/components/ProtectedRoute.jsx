import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function ProtectedRoute({ children }) {
  const { user, loading, error } = useAuth();

  if (loading) {
    return <main className="p-8 text-center text-slate-600">Checking session...</main>;
  }

  if (error) {
    return (
      <main className="p-8 text-center text-red-700" role="alert">
        {error}
      </main>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return children;
}
