import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import Input from '../components/Input.jsx';
import Button from '../components/Button.jsx';
import Alert from '../components/Alert.jsx';
import GoogleSignInButton from '../components/GoogleSignInButton.jsx';

export default function Register() {
  const { register, signInWithGoogle } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSubmitting(true);

    const formData = new FormData(event.currentTarget);
    try {
      const result = await register({
        email: formData.get('email'),
        password: formData.get('password'),
        handle: formData.get('handle'),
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
    <>
      <header>
        <h1>Find your voice.</h1>
        <p className="auth-form-subtitle">Build your confidence, one question at a time.</p>
      </header>

      <div className="auth-google">
        <GoogleSignInButton
          onCredential={handleGoogleCredential}
          onError={setError}
          disabled={submitting}
        />
      </div>
      <div className="auth-divider">or continue with email</div>

      <form className="auth-fields" onSubmit={handleSubmit}>
        <Input
          id="handle"
          label="Public handle"
          hint="3-20 letters, numbers, or underscores."
          type="text"
          name="handle"
          autoComplete="username"
          minLength={3}
          maxLength={20}
          pattern="[A-Za-z0-9_]{3,20}"
          placeholder="your_handle"
          required
        />
        <Input id="email" label="Email" type="email" name="email" autoComplete="email" required />
        <div className="auth-password-wrap">
          <Input
            id="password"
            label="Password"
            hint="At least 8 characters."
            type={showPassword ? 'text' : 'password'}
            name="password"
            autoComplete="new-password"
            minLength={8}
            required
          />
          <button
            type="button"
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            aria-pressed={showPassword}
            onClick={() => setShowPassword((visible) => !visible)}
          >
            <PasswordEyeIcon visible={showPassword} />
          </button>
        </div>
        {error && <Alert title="Registration failed">{error}</Alert>}
        <Button className="auth-submit" type="submit" loading={submitting}>
          {submitting ? 'Creating account' : 'Create account'}
          {!submitting && (
            <span className="auth-submit-arrow" aria-hidden="true">
              <ArrowIcon />
            </span>
          )}
        </Button>
      </form>

      <p className="auth-account-link">
        Already have an account?{' '}
        <Link to="/login">Sign in</Link>
      </p>
    </>
  );
}

function PasswordEyeIcon({ visible }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M2.5 12s3.3-6 9.5-6 9.5 6 9.5 6-3.3 6-9.5 6-9.5-6-9.5-6Z" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="12" cy="12" r="2.5" stroke="currentColor" strokeWidth="1.6" />
      {visible && <path d="m4 4 16 16" stroke="currentColor" strokeWidth="1.6" />}
    </svg>
  );
}

function ArrowIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M4.5 12h14m-6-6 6 6-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
