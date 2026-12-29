// Valida params, query e body com esquemas Zod.
// Em caso de erro responde 400; caso contrário guarda os dados limpos em req.validated.
export const validate = (schemas) => (req, res, next) => {
  const validated = {};
  const errors = [];

  for (const source of ["params", "query", "body"]) {
    const schema = schemas[source];
    if (!schema) continue;

    // Sem corpo (ou sem Content-Type JSON) o Express deixa req.body como undefined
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
    // "message" mantém o formato que o frontend já lê; "errors" traz o detalhe completo
    return res.status(400).json({ message: errors[0].message, errors });
  }

  req.validated = validated;
  next();
};
