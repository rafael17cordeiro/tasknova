import { z } from "zod";

export const STATUSES = ["backlog", "todo", "in_progress", "done"];
export const PRIORITIES = ["low", "medium", "high"];

// Maior valor que uma coluna INTEGER do PostgreSQL aceita
const PG_INT_MAX = 2147483647;

// Mensagem de erro de tipo: "em falta" se o campo não veio, "tem de ser ..." se veio com outro tipo
const typeError =
  (label, expected = "text") =>
  (issue) =>
    issue.input === undefined
      ? `${label} is required`
      : `${label} must be ${expected}`;

// Texto obrigatório, sem espaços nas pontas, com limites de tamanho
const requiredText = (label, max, min = 1) =>
  z
    .string({ error: typeError(label) })
    .trim()
    .min(
      min,
      min === 1
        ? `${label} is required`
        : `${label} must have at least ${min} characters`,
    )
    .max(max, `${label} must have at most ${max} characters`);

// Identificador numérico vindo do URL: só dígitos, entre 1 e o máximo do INTEGER
const id = (label) =>
  z
    .string({ error: typeError(label, "a number") })
    .regex(/^\d+$/, `${label} must be a positive integer`)
    .transform(Number)
    .pipe(
      z
        .number()
        .int()
        .min(1, `${label} must be a positive integer`)
        .max(PG_INT_MAX, `${label} is out of range`),
    );

// Data no formato AAAA-MM-DD; "" e null significam "sem data"
const dateOrNull = z
  .union([
    z.literal("").transform(() => null),
    z.iso.date("Invalid deadline date (use YYYY-MM-DD)"),
  ])
  .nullable();

// Descrição opcional; "" e null significam "sem descrição"
const textOrNull = (label, max) =>
  z
    .string({ error: typeError(label) })
    .trim()
    .max(max, `${label} must have at most ${max} characters`)
    .transform((v) => (v === "" ? null : v))
    .nullable();

// Filtro opcional da query string: "" conta como "sem filtro"
const optionalFilter = (schema) =>
  z.preprocess((v) => (v === "" ? undefined : v), schema.optional());

// ---------- Autenticação ----------
export const registerSchema = z.object({
  name: requiredText("Name", 100, 2),
  email: z
    .string({ error: typeError("Email") })
    .trim()
    .toLowerCase()
    .max(255, "Email must have at most 255 characters")
    .pipe(z.email("Invalid email format")),
  // bcrypt só usa os primeiros 72 bytes, por isso limitamos o tamanho
  password: z
    .string({ error: typeError("Password") })
    .min(6, "Password must have at least 6 characters")
    .max(72, "Password must have at most 72 characters"),
});

export const loginSchema = z.object({
  email: z
    .string({ error: typeError("Email") })
    .trim()
    .toLowerCase()
    .min(1, "Email is required")
    .max(255),
  password: z
    .string({ error: typeError("Password") })
    .min(1, "Password is required")
    .max(72),
});

// ---------- Identificadores no URL ----------
export const idParams = z.object({ id: id("Id") });
export const projectIdParams = z.object({ projectId: id("Project id") });

// ---------- Projetos ----------
export const createProjectSchema = z.object({
  name: requiredText("Project name", 100),
});

// ---------- Tarefas ----------
export const taskFiltersSchema = z.object({
  status: optionalFilter(z.enum(STATUSES, { error: "Invalid status filter" })),
  priority: optionalFilter(
    z.enum(PRIORITIES, { error: "Invalid priority filter" }),
  ),
  search: optionalFilter(
    z
      .string({ error: typeError("Search") })
      .trim()
      .max(100, "Search must have at most 100 characters"),
  ),
});

export const createTaskSchema = z.object({
  title: requiredText("Task title", 150),
  description: textOrNull("Description", 5000).optional(),
  status: z.enum(STATUSES, { error: "Invalid status" }).default("todo"),
  priority: z.enum(PRIORITIES, { error: "Invalid priority" }).default("medium"),
  deadline: dateOrNull.optional(),
});

export const updateTaskSchema = z
  .object({
    title: requiredText("Task title", 150).optional(),
    description: textOrNull("Description", 5000).optional(),
    status: z.enum(STATUSES, { error: "Invalid status" }).optional(),
    priority: z.enum(PRIORITIES, { error: "Invalid priority" }).optional(),
    deadline: dateOrNull.optional(),
  })
  .refine((data) => Object.values(data).some((v) => v !== undefined), {
    message: "At least one field must be provided",
  });
