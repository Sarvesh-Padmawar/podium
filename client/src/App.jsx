import { AnimatePresence, motion } from 'motion/react';
import { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Navbar from './components/Navbar.jsx';
import AuthLayout from './components/AuthLayout.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import ChooseHandle from './pages/ChooseHandle.jsx';
import Home from './pages/Home.jsx';
import Scorecard from './pages/Scorecard.jsx';

function ProtectedLayout({ children, wide = false }) {
  return (
    <div className={`${wide ? 'dashboard-shell' : 'min-h-screen'} bg-bg text-text`}>
      <Navbar />
      <div className={wide ? 'dashboard-content' : 'px-5 py-6 sm:px-6 lg:px-10 lg:py-8'}>
        <div className={`app-frame${wide ? ' app-frame-wide dashboard-frame' : ''}`}>{children}</div>
      </div>
    </div>
  );
}

function App() {
  const location = useLocation();
  const isAuthRoute = location.pathname === '/login' || location.pathname === '/register';
  const routeKey = isAuthRoute ? 'auth' : location.pathname;

  useEffect(() => {
    const pageTitles = {
      '/': 'Oratrum',
      '/login': 'Sign in | Oratrum',
      '/register': 'Create account | Oratrum',
      '/choose-handle': 'Choose a handle | Oratrum',
    };
    const attemptMatch = location.pathname.match(/^\/attempts\/[^/]+\/scorecard$/);
    document.title = attemptMatch ? 'Scorecard | Oratrum' : (pageTitles[location.pathname] || 'Oratrum');
  }, [location.pathname]);

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={routeKey}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2, ease: 'easeOut' }}
      >
        <Routes location={location}>
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <ProtectedLayout wide><Home /></ProtectedLayout>
              </ProtectedRoute>
            }
          />
          <Route path="/prep" element={<Navigate to="/" replace />} />
          <Route path="/practice" element={<Navigate to="/" replace />} />
          <Route
            path="/attempts/:attemptId/scorecard"
            element={
              <ProtectedRoute>
                <ProtectedLayout><Scorecard /></ProtectedLayout>
              </ProtectedRoute>
            }
          />
          <Route path="/streak" element={<Navigate to="/" replace />} />
          <Route element={<AuthLayout />}>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
          </Route>
          <Route
            path="/choose-handle"
            element={
              <ProtectedRoute allowMissingHandle>
                <ProtectedLayout><ChooseHandle /></ProtectedLayout>
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </motion.div>
    </AnimatePresence>
  );
}

export default App;
