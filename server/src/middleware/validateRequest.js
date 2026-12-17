export function validateRequest(schema) {
  return function validateBody(request, response, next) {
    const result = schema.safeParse(request.body ?? {});

    if (!result.success) {
      return response.status(400).json({
        message: 'Validation failed',
        errors: result.error.issues.map((issue) => ({
          field: issue.path.join('.'),
          message: issue.message,
        })),
      });
    }

    request.body = result.data;
    next();
  };
}
