# Architecture Decisions

## 1. Health check development routing

Decision: Use the Vite proxy for `/api` requests in development.

Reason: The browser uses relative API paths such as `/api/v1/health`, while Vite forwards those requests to the Express server on port 5000.

Alternative rejected: Calling `http://localhost:5000` directly from the browser. CORS still remains configured for deployed clients and direct API consumers, but a proxy makes local development simpler.

## 2. JWT transport and client persistence

Decision: Send JWTs in the `Authorization: Bearer` header and persist them in browser localStorage for this phase.

Reason: The Vite proxy makes local API calls same-origin, while Vercel and Render may use separate production origins. An explicit authorization header works across those origins with CORS and is not automatically attached to cross-site requests.

Alternative rejected: An HttpOnly cookie is less accessible to injected JavaScript, but the separate production hosts require cross-site cookie settings and can be affected by third-party-cookie restrictions; cookie authentication also requires CSRF protections. Revisit cookies with a same-site production domain or proxy.

Trade-off: A successful XSS could read a localStorage token. Logout removes the browser's copy but does not revoke already-issued stateless JWTs before expiry.

## 3. Authentication data and public user responses

Decision: Hash passwords with bcryptjs, normalize email and handle to lowercase, and use unique MongoDB indexes for both fields. Auth responses expose only the user id, handle, avatar seed, introvert mode, and creation time; email and password hash are not part of the public-user serializer.

Reason: Lowercase normalization makes uniqueness consistent, bcrypt stores a one-way password hash, and a field allowlist avoids accidentally exposing private account data.

Alternative rejected: Returning the whole Mongoose document and relying on callers to remove private fields, which is easy to get wrong.

## 4. Authentication error privacy

Decision: Return one generic conflict response for duplicate registration details and one generic login error for unknown email or incorrect password.

Reason: The response does not reveal whether a particular email is registered, while unique indexes still prevent duplicate accounts during concurrent registrations.

Alternative rejected: Field-specific duplicate messages, which would expose account existence.

## 5. API origin across deployments

Decision: Keep relative `/api` requests when `VITE_API_BASE_URL` is unset, and use that public Vite setting to point the deployed client at the Render API.

Reason: Vite's development proxy handles the relative path locally; production Vercel does not inherit that proxy, so it needs the Render origin. The bearer header can then be sent cross-origin with the server's configured `CLIENT_ORIGIN` CORS allowlist.

Alternative rejected: Hardcoding the Render URL in client code, which would tie source code to one deployment.
