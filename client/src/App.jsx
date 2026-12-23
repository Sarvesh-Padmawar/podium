import { useState } from 'react';
import { Link, Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Navbar from './components/Navbar.jsx';
import Card from './components/Card.jsx';
import Button from './components/Button.jsx';
import Alert from './components/Alert.jsx';
import LinkGoogleAccount from './components/LinkGoogleAccount.jsx';
import { useAuth } from './context/AuthContext.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import ChooseHandle from './pages/ChooseHandle.jsx';
import Prep from './pages/Prep.jsx';
import Practice from './pages/Practice.jsx';
import Scorecard from './pages/Scorecard.jsx';

function Home() {
  const { user, logout } = useAuth();
  const [error, setError] = useState('');

  async function handleLogout() {
    setError('');
    try {
      await logout();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  return (
    <main className="min-h-[calc(100vh-4rem)] px-4 py-10 sm:px-6">
      <Card className="mx-auto w-full max-w-lg p-6 text-center sm:p-8">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent-hover">Podium</p>
        <h1 className="mt-3 text-3xl font-bold">You're signed in</h1>
        <p className="mt-3 text-text-muted">
          Your public handle is <strong className="text-white">@{user.handle}</strong>
        </p>
        <p className="mt-2 text-sm text-text-subtle">
          Introvert mode: {user.introvertMode ? 'On' : 'Off'}
        </p>
        <Link className="mt-8 inline-flex min-h-11 w-full items-center justify-center rounded-md bg-accent px-4 py-2.5 font-semibold text-white hover:bg-accent-hover" to="/prep">
          Open daily prep
        </Link>
        <LinkGoogleAccount />
        {error && <Alert className="mt-4 text-left" title="Could not log out">{error}</Alert>}
        <Button className="mt-3 w-full" variant="secondary" onClick={handleLogout}>Log out</Button>
      </Card>
    </main>
  );
}

function ProtectedLayout({ children }) {
  return (
    <div className="min-h-screen bg-bg text-text">
      <Navbar />
      {children}
    </div>
  );
}

function App() {
  return (
    <Routes>
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <ProtectedLayout><Home /></ProtectedLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/prep"
        element={
          <ProtectedRoute>
            <ProtectedLayout><Prep /></ProtectedLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/practice"
        element={
          <ProtectedRoute>
            <ProtectedLayout><Practice /></ProtectedLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/attempts/:attemptId/scorecard"
        element={
          <ProtectedRoute>
            <ProtectedLayout><Scorecard /></ProtectedLayout>
          </ProtectedRoute>
        }
      />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route
        path="/choose-handle"
        element={
          <ProtectedRoute allowMissingHandle>
            <ChooseHandle />
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
