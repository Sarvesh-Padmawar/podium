import { useState } from 'react';
import { Link, Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import { useAuth } from './context/AuthContext.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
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
    <main className="flex min-h-screen items-center justify-center bg-slate-950 p-6 text-white">
      <section className="w-full max-w-lg rounded-2xl border border-slate-700 bg-slate-900 p-8 text-center shadow-xl">
        <p className="text-sm font-semibold uppercase tracking-widest text-indigo-300">
          Podium
        </p>
        <h1 className="mt-3 text-3xl font-bold">You're signed in</h1>
        <p className="mt-3 text-slate-300">
          Your public handle is <strong className="text-white">@{user.handle}</strong>
        </p>
        <p className="mt-2 text-sm text-slate-400">
          Introvert mode: {user.introvertMode ? 'On' : 'Off'}
        </p>
        <Link
          className="mt-8 inline-block rounded-lg bg-indigo-600 px-4 py-2 font-semibold hover:bg-indigo-500"
          to="/prep"
        >
          Open daily prep
        </Link>
        {error && (
          <p className="mt-4 text-sm text-red-300" role="alert">
            {error}
          </p>
        )}
        <button
          className="mt-8 rounded-lg border border-slate-600 px-4 py-2 font-semibold hover:bg-slate-800"
          type="button"
          onClick={handleLogout}
        >
          Log out
        </button>
      </section>
    </main>
  );
}

function App() {
  return (
    <Routes>
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Home />
          </ProtectedRoute>
        }
      />
      <Route
        path="/prep"
        element={
          <ProtectedRoute>
            <Prep />
          </ProtectedRoute>
        }
      />
      <Route
        path="/practice"
        element={
          <ProtectedRoute>
            <Practice />
          </ProtectedRoute>
        }
      />
      <Route
        path="/attempts/:attemptId/scorecard"
        element={
          <ProtectedRoute>
            <Scorecard />
          </ProtectedRoute>
        }
      />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
