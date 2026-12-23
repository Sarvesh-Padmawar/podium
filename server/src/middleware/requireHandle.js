export function requireHandle(request, response, next) {
  if (!request.user.handle) {
    return response.status(403).json({
      message: 'Choose a handle before using practice features.',
    });
  }

  return next();
}
