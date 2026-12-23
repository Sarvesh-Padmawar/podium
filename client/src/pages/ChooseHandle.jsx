import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import Alert from '../components/Alert.jsx';
import Button from '../components/Button.jsx';
import Card from '../components/Card.jsx';
import Input from '../components/Input.jsx';

export default function ChooseHandle() {
  const { user, setHandle } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (user?.handle) {
    return <Navigate to="/" replace />;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    const formData = new FormData(event.currentTarget);

    try {
      await setHandle(formData.get('handle'));
      navigate('/', { replace: true });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-bg px-4 py-10 text-text">
      <Card className="w-full max-w-md p-6 sm:p-8">
        <h1 className="text-3xl font-bold">Choose your handle</h1>
        <p className="mt-2 text-text-muted">Your handle is public and can only be set once.</p>
        <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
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
          {error && <Alert title="Could not set handle">{error}</Alert>}
          <Button className="w-full" type="submit" loading={submitting}>
            {submitting ? 'Saving handle' : 'Continue'}
          </Button>
        </form>
      </Card>
    </main>
  );
}
