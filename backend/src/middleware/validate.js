// Validates params, query and body with Zod schemas.
// On error it responds with 400; otherwise it stores the cleaned data in req.validated.
export const validate = (schemas) => (req, res, next) => {
  const validated = {};
  const errors = [];

  for (const source of ["params", "query", "body"]) {
    const schema = schemas[source];
    if (!schema) continue;

    // Without a body (or without a JSON Content-Type) Express leaves req.body as undefined
    const input = source === "body" ? (req.body ?? {}) : req[source];
    const result = schema.safeParse(input);

    if (result.success) {
      validated[source] = result.data;
    } else {
      for (const issue of result.error.issues) {
        errors.push({
          field: issue.path.join(".") || source,
          message: issue.message,
        });
      }
    }
  }

  if (errors.length > 0) {
    // "message" keeps the format the frontend already reads; "errors" has the full detail
    return res.status(400).json({ message: errors[0].message, errors });
  }

  req.validated = validated;
  next();
};
