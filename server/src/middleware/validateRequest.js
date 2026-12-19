export function validateRequest(schema, source = 'body') {
  return function validateRequestData(request, response, next) {
    const result = schema.safeParse(request[source] ?? {});

    if (!result.success) {
      return response.status(400).json({
        message: 'Validation failed',
        errors: result.error.issues.map((issue) => ({
          field: issue.path.join('.'),
          message: issue.message,
        })),
      });
    }

    request.validated = { ...request.validated, [source]: result.data };
    if (source === 'body') {
      request.body = result.data;
    }
    next();
  };
}
