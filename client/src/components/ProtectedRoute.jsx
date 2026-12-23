import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import Spinner from './Spinner.jsx';
import Alert from './Alert.jsx';

export default function ProtectedRoute({ children, allowMissingHandle = false }) {
  const { user, loading, error } = useAuth();

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-bg p-6">
        <Spinner label="Checking session" />
      </main>
    );
  }

  if (error) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-bg p-6">
        <Alert title="Session unavailable" className="w-full max-w-md">{error}</Alert>
      </main>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!user.handle && !allowMissingHandle) {
    return <Navigate to="/choose-handle" replace />;
  }

  return children;
}
