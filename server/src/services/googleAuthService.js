import { OAuth2Client } from 'google-auth-library';

const googleClient = new OAuth2Client();

function invalidCredentialError(cause) {
  const error = new Error('Google credential is invalid or expired.');
  error.statusCode = 401;
  if (cause) error.cause = cause;
  return error;
}

export function createGoogleCredentialVerifier(verifyIdToken) {
  return async function verifyGoogleCredential(credential, audience) {
    if (!audience) {
      const error = new Error('Google authentication is not configured.');
      error.statusCode = 500;
      throw error;
    }

    let ticket;
    try {
      ticket = await verifyIdToken({ idToken: credential, audience });
    } catch (error) {
      const networkFailure = [
        'ECONNRESET',
        'ETIMEDOUT',
        'ENOTFOUND',
        'EAI_AGAIN',
      ].includes(error?.code);
      if (networkFailure || Number(error?.response?.status) >= 500) {
        const unavailable = new Error(
          'Google token verification is temporarily unavailable.',
        );
        unavailable.statusCode = 503;
        unavailable.cause = error;
        throw unavailable;
      }
      throw invalidCredentialError(error);
    }

    const payload = ticket.getPayload();
    const validIssuer = payload?.iss === 'accounts.google.com'
      || payload?.iss === 'https://accounts.google.com';
    if (
      !validIssuer
      || typeof payload.sub !== 'string'
      || !payload.sub
      || typeof payload.email !== 'string'
      || payload.email_verified !== true
    ) {
      throw invalidCredentialError();
    }

    return {
      googleId: payload.sub,
      email: payload.email.trim().toLowerCase(),
    };
  };
}

const verifyWithGoogle = createGoogleCredentialVerifier(
  ({ idToken, audience }) => googleClient.verifyIdToken({ idToken, audience }),
);

export function verifyGoogleCredential(credential) {
  return verifyWithGoogle(credential, process.env.GOOGLE_CLIENT_ID);
}
