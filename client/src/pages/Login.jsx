import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import Card from '../components/Card.jsx';
import Input from '../components/Input.jsx';
import Button from '../components/Button.jsx';
import Alert from '../components/Alert.jsx';
import GoogleSignInButton from '../components/GoogleSignInButton.jsx';

export default function Login() {
  const { login, signInWithGoogle } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSubmitting(true);

    const formData = new FormData(event.currentTarget);
    try {
      const result = await login({
        email: formData.get('email'),
        password: formData.get('password'),
      });
      navigate(result.needsHandle ? '/choose-handle' : '/', { replace: true });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleGoogleCredential(credential) {
    setError('');
    setSubmitting(true);
    try {
      const result = await signInWithGoogle(credential);
      navigate(result.needsHandle ? '/choose-handle' : '/', { replace: true });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-bg px-4 py-10 text-text">
      <Card className="w-full max-w-md p-6 sm:p-8">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent-hover">Podium</p>
        <h1 className="mt-3 text-3xl font-bold">Welcome back</h1>
        <p className="mt-2 text-text-muted">Sign in to continue.</p>

        <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
          <Input id="email" label="Email" type="email" name="email" autoComplete="email" required />
          <Input id="password" label="Password" type="password" name="password" autoComplete="current-password" minLength={8} required />
          {error && <Alert title="Sign in failed">{error}</Alert>}
          <Button className="w-full" type="submit" loading={submitting}>
            {submitting ? 'Signing in' : 'Sign in'}
          </Button>
        </form>

        <div className="my-6 border-t border-border pt-6">
          <GoogleSignInButton
            onCredential={handleGoogleCredential}
            onError={setError}
            disabled={submitting}
          />
        </div>

        <p className="mt-6 text-sm text-text-muted">
          New to Podium?{' '}
          <Link className="font-semibold text-accent-hover hover:text-accent" to="/register">
            Create an account
          </Link>
        </p>
      </Card>
    </main>
  );
}
