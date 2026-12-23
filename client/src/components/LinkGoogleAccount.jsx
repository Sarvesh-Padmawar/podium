import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import Alert from './Alert.jsx';
import GoogleSignInButton from './GoogleSignInButton.jsx';
import Input from './Input.jsx';

export default function LinkGoogleAccount() {
  const { user, linkGoogle } = useAuth();
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [linked, setLinked] = useState(false);

  async function handleCredential(credential) {
    setError('');
    if (!password) {
      setError('Enter your password before linking Google.');
      return;
    }

    try {
      await linkGoogle(credential, password);
      setPassword('');
      setLinked(true);
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  if (user.googleLinked || linked) {
    return <p className="mt-5 text-sm text-text-muted">Google is linked to this account.</p>;
  }

  return (
    <section className="mt-6 border-t border-border pt-5 text-left">
      <h2 className="font-semibold">Link Google sign-in</h2>
      <p className="mt-1 text-sm text-text-muted">
        Re-enter your password, then confirm the Google account with the same email.
      </p>
      <Input
        id="google-link-password"
        className="mt-4"
        label="Current password"
        type="password"
        autoComplete="current-password"
        value={password}
        onChange={(event) => setPassword(event.target.value)}
      />
      {error && <Alert className="mt-4" title="Could not link Google">{error}</Alert>}
      <div className="mt-4">
        <GoogleSignInButton onCredential={handleCredential} onError={setError} />
      </div>
    </section>
  );
}
