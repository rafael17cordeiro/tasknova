// Testa respostas da API a dados inválidos (esperado 400) e válidos (2xx/404/401).
const BASE = process.env.BASE_URL || "http://localhost:3000/api";
const json = { "Content-Type": "application/json" };
let token = "";
const results = [];

async function call(
  method,
  path,
  { body, raw, headers = {}, auth = true } = {},
) {
  const h = { ...headers };
  if (auth && token) h.Authorization = `Bearer ${token}`;
  let payload;
  if (raw !== undefined) payload = raw;
  else if (body !== undefined) {
    payload = JSON.stringify(body);
    h["Content-Type"] = "application/json";
  }
  const res = await fetch(BASE + path, { method, headers: h, body: payload });
  let data = null;
  try {
    data = await res.json();
  } catch {
    /* corpo não-JSON */
  }
  return { status: res.status, data };
}
async function check(name, expected, method, path, opts) {
  const r = await call(method, path, opts);
  const ok = r.status === expected;
  results.push({ name, expected, got: r.status, ok, msg: r.data?.message });
  return r;
}

const email = `t${Date.now()}@test.com`;
// ---- Preparação (válidos)
let r = await check("register válido", 201, "POST", "/auth/register", {
  body: { name: "Teste", email, password: "123456" },
  auth: false,
});
token = r.data?.token ?? "";
r = await check("login válido", 200, "POST", "/auth/login", {
  body: { email, password: "123456" },
  auth: false,
});
r = await check("criar projeto válido", 201, "POST", "/projects", {
  body: { name: "P1" },
});
const pid = r.data?.project?.id;
r = await check("criar tarefa válida", 201, "POST", `/projects/${pid}/tasks`, {
  body: {
    title: "T1",
    description: "d",
    priority: "high",
    deadline: "2026-12-01",
  },
});
const tid = r.data?.task?.id;

// ---- Auth: tipos e corpo inválidos
await check("register name numérico", 400, "POST", "/auth/register", {
  body: { name: 123, email: "a@b.com", password: "123456" },
  auth: false,
});
await check("register email numérico", 400, "POST", "/auth/register", {
  body: { name: "Ab", email: 5, password: "123456" },
  auth: false,
});
await check("register password objeto", 400, "POST", "/auth/register", {
  body: { name: "Ab", email: "a@b.com", password: { x: 1 } },
  auth: false,
});
await check("register sem corpo", 400, "POST", "/auth/register", {
  auth: false,
});
await check("register JSON malformado", 400, "POST", "/auth/register", {
  raw: '{"name":',
  headers: json,
  auth: false,
});
await check("register corpo é array", 400, "POST", "/auth/register", {
  body: [],
  auth: false,
});
await check("register email inválido", 400, "POST", "/auth/register", {
  body: { name: "Ab", email: "abc", password: "123456" },
  auth: false,
});
await check("register palavra-passe curta", 400, "POST", "/auth/register", {
  body: { name: "Ab", email: "a@b.com", password: "123" },
  auth: false,
});
await check("register nome só espaços", 400, "POST", "/auth/register", {
  body: { name: "   ", email: "a@b.com", password: "123456" },
  auth: false,
});
await check("login email numérico", 400, "POST", "/auth/login", {
  body: { email: 5, password: "x" },
  auth: false,
});
await check("login sem corpo", 400, "POST", "/auth/login", { auth: false });
await check("login password array", 400, "POST", "/auth/login", {
  body: { email: "a@b.com", password: ["x"] },
  auth: false,
});
await check("login credenciais erradas", 401, "POST", "/auth/login", {
  body: { email, password: "errada1" },
  auth: false,
});
await check("rota protegida sem token", 401, "GET", "/projects", {
  auth: false,
});

// ---- Projetos
await check("projeto name numérico", 400, "POST", "/projects", {
  body: { name: 123 },
});
await check("projeto name array", 400, "POST", "/projects", {
  body: { name: ["a"] },
});
await check("projeto sem corpo", 400, "POST", "/projects", {});
await check("projeto name vazio", 400, "POST", "/projects", {
  body: { name: "" },
});
await check("projeto name >100", 400, "POST", "/projects", {
  body: { name: "x".repeat(101) },
});
for (const id of ["abc", "12abc", "99999999999", "-1", "0", "1.5", "1e3"])
  await check(`DELETE projeto id=${id}`, 400, "DELETE", `/projects/${id}`);
await check(
  "DELETE projeto inexistente (id válido)",
  404,
  "DELETE",
  "/projects/987654",
);

// ---- Tarefas: identificadores e filtros
for (const id of ["abc", "99999999999", "0"])
  await check(
    `GET tarefas projectId=${id}`,
    400,
    "GET",
    `/projects/${id}/tasks`,
  );
await check(
  "GET tarefas projeto inexistente",
  404,
  "GET",
  "/projects/987654/tasks",
);
await check(
  "filtro status inválido",
  400,
  "GET",
  `/projects/${pid}/tasks?status=banana`,
);
await check(
  "filtro status repetido",
  400,
  "GET",
  `/projects/${pid}/tasks?status=todo&status=done`,
);
await check(
  "filtro search repetido",
  400,
  "GET",
  `/projects/${pid}/tasks?search=a&search=b`,
);
await check(
  "filtro priority inválido",
  400,
  "GET",
  `/projects/${pid}/tasks?priority=x`,
);
await check(
  "filtros válidos combinados",
  200,
  "GET",
  `/projects/${pid}/tasks?status=todo&priority=high&search=t`,
);

// ---- Tarefas: corpo
const T = `/projects/${pid}/tasks`;
await check("tarefa title numérico", 400, "POST", T, { body: { title: 123 } });
await check("tarefa sem corpo", 400, "POST", T, {});
await check("tarefa sem title", 400, "POST", T, { body: { description: "x" } });
await check("tarefa title >150", 400, "POST", T, {
  body: { title: "x".repeat(151) },
});
await check("tarefa description numérica", 400, "POST", T, {
  body: { title: "a", description: 5 },
});
await check("tarefa status numérico", 400, "POST", T, {
  body: { title: "a", status: 1 },
});
await check("tarefa status inválido", 400, "POST", T, {
  body: { title: "a", status: "banana" },
});
await check("tarefa priority objeto", 400, "POST", T, {
  body: { title: "a", priority: {} },
});
await check("tarefa deadline numérico", 400, "POST", T, {
  body: { title: "a", deadline: 20261201 },
});
await check("tarefa deadline texto", 400, "POST", T, {
  body: { title: "a", deadline: "abc" },
});
await check("tarefa deadline 2026-02-30", 400, "POST", T, {
  body: { title: "a", deadline: "2026-02-30" },
});
await check("tarefa deadline mês 13", 400, "POST", T, {
  body: { title: "a", deadline: "2026-13-01" },
});
await check(
  "tarefa projeto de outro/inexistente",
  404,
  "POST",
  "/projects/987654/tasks",
  { body: { title: "a" } },
);
await check("tarefa mínima válida", 201, "POST", T, {
  body: { title: "só título" },
});
await check("tarefa com deadline null", 201, "POST", T, {
  body: { title: "sem data", deadline: null, description: "" },
});

// ---- Atualizar / apagar tarefas
for (const id of ["abc", "99999999999", "0"])
  await check(`PUT tarefa id=${id}`, 400, "PUT", `/tasks/${id}`, {
    body: { status: "done" },
  });
await check("PUT sem corpo", 400, "PUT", `/tasks/${tid}`, {});
await check("PUT corpo vazio {}", 400, "PUT", `/tasks/${tid}`, { body: {} });
await check("PUT title numérico", 400, "PUT", `/tasks/${tid}`, {
  body: { title: 5 },
});
await check("PUT title vazio", 400, "PUT", `/tasks/${tid}`, {
  body: { title: "  " },
});
await check("PUT status inválido", 400, "PUT", `/tasks/${tid}`, {
  body: { status: "banana" },
});
await check("PUT deadline inválido", 400, "PUT", `/tasks/${tid}`, {
  body: { deadline: "2026-02-30" },
});
await check("PUT description numérica", 400, "PUT", `/tasks/${tid}`, {
  body: { description: 7 },
});
await check("PUT tarefa inexistente (id válido)", 404, "PUT", "/tasks/987654", {
  body: { status: "done" },
});
await check("PUT só estado", 200, "PUT", `/tasks/${tid}`, {
  body: { status: "in_progress" },
});
r = await check("PUT limpar descrição e data", 200, "PUT", `/tasks/${tid}`, {
  body: { description: "", deadline: null },
});
const cleared =
  r.data?.task &&
  r.data.task.description === null &&
  r.data.task.deadline === null;
results.push({
  name: "PUT limpou descrição e data (NULL)",
  expected: "NULL",
  got: cleared ? "NULL" : "não limpou",
  ok: !!cleared,
});
await check("PUT todos os campos", 200, "PUT", `/tasks/${tid}`, {
  body: {
    title: "novo",
    description: "nova",
    status: "done",
    priority: "low",
    deadline: "2026-12-24",
  },
});
await check("DELETE tarefa id=abc", 400, "DELETE", "/tasks/abc");
await check("DELETE tarefa inexistente", 404, "DELETE", "/tasks/987654");
await check("DELETE tarefa válida", 200, "DELETE", `/tasks/${tid}`);
await check("rota desconhecida", 404, "GET", "/nao-existe", { auth: false });

// ---- Resumo
const bad = results.filter((x) => !x.ok);
for (const x of results)
  console.log(
    `${x.ok ? "OK  " : "FAIL"} ${String(x.got).padEnd(10)} (esperado ${x.expected}) ${x.name}${x.ok ? "" : "  → " + (x.msg ?? "")}`,
  );
console.log(
  `\n${results.length - bad.length}/${results.length} testes passaram; erros 500: ${results.filter((x) => x.got === 500).length}`,
);
process.exit(bad.length ? 1 : 0);
