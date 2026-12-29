// Tests API responses to invalid data (expected 400) and valid data (2xx/404/401).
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
    /* non-JSON body */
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
// ---- Setup (valid requests)
let r = await check("valid register", 201, "POST", "/auth/register", {
  body: { name: "Test", email, password: "123456" },
  auth: false,
});
token = r.data?.token ?? "";
r = await check("valid login", 200, "POST", "/auth/login", {
  body: { email, password: "123456" },
  auth: false,
});
r = await check("valid create project", 201, "POST", "/projects", {
  body: { name: "P1" },
});
const pid = r.data?.project?.id;
r = await check("valid create task", 201, "POST", `/projects/${pid}/tasks`, {
  body: {
    title: "T1",
    description: "d",
    priority: "high",
    deadline: "2026-12-01",
  },
});
const tid = r.data?.task?.id;

// ---- Auth: invalid types and bodies
await check("register numeric name", 400, "POST", "/auth/register", {
  body: { name: 123, email: "a@b.com", password: "123456" },
  auth: false,
});
await check("register numeric email", 400, "POST", "/auth/register", {
  body: { name: "Ab", email: 5, password: "123456" },
  auth: false,
});
await check("register object password", 400, "POST", "/auth/register", {
  body: { name: "Ab", email: "a@b.com", password: { x: 1 } },
  auth: false,
});
await check("register without body", 400, "POST", "/auth/register", {
  auth: false,
});
await check("register malformed JSON", 400, "POST", "/auth/register", {
  raw: '{"name":',
  headers: json,
  auth: false,
});
await check("register body is an array", 400, "POST", "/auth/register", {
  body: [],
  auth: false,
});
await check("register invalid email", 400, "POST", "/auth/register", {
  body: { name: "Ab", email: "abc", password: "123456" },
  auth: false,
});
await check("register short password", 400, "POST", "/auth/register", {
  body: { name: "Ab", email: "a@b.com", password: "123" },
  auth: false,
});
await check("register name with only spaces", 400, "POST", "/auth/register", {
  body: { name: "   ", email: "a@b.com", password: "123456" },
  auth: false,
});
await check("login numeric email", 400, "POST", "/auth/login", {
  body: { email: 5, password: "x" },
  auth: false,
});
await check("login without body", 400, "POST", "/auth/login", { auth: false });
await check("login array password", 400, "POST", "/auth/login", {
  body: { email: "a@b.com", password: ["x"] },
  auth: false,
});
await check("login wrong credentials", 401, "POST", "/auth/login", {
  body: { email, password: "wrong1" },
  auth: false,
});
await check("protected route without token", 401, "GET", "/projects", {
  auth: false,
});

// ---- Projects
await check("project numeric name", 400, "POST", "/projects", {
  body: { name: 123 },
});
await check("project array name", 400, "POST", "/projects", {
  body: { name: ["a"] },
});
await check("project without body", 400, "POST", "/projects", {});
await check("project empty name", 400, "POST", "/projects", {
  body: { name: "" },
});
await check("project name over 100 characters", 400, "POST", "/projects", {
  body: { name: "x".repeat(101) },
});
for (const id of ["abc", "12abc", "99999999999", "-1", "0", "1.5", "1e3"])
  await check(`DELETE project id=${id}`, 400, "DELETE", `/projects/${id}`);
await check(
  "DELETE non-existent project (valid id)",
  404,
  "DELETE",
  "/projects/987654",
);

// ---- Tasks: identifiers and filters
for (const id of ["abc", "99999999999", "0"])
  await check(`GET tasks projectId=${id}`, 400, "GET", `/projects/${id}/tasks`);
await check(
  "GET tasks of non-existent project",
  404,
  "GET",
  "/projects/987654/tasks",
);
await check(
  "invalid status filter",
  400,
  "GET",
  `/projects/${pid}/tasks?status=banana`,
);
await check(
  "repeated status filter",
  400,
  "GET",
  `/projects/${pid}/tasks?status=todo&status=done`,
);
await check(
  "repeated search filter",
  400,
  "GET",
  `/projects/${pid}/tasks?search=a&search=b`,
);
await check(
  "invalid priority filter",
  400,
  "GET",
  `/projects/${pid}/tasks?priority=x`,
);
await check(
  "valid combined filters",
  200,
  "GET",
  `/projects/${pid}/tasks?status=todo&priority=high&search=t`,
);

// ---- Tasks: request body
const T = `/projects/${pid}/tasks`;
await check("task numeric title", 400, "POST", T, { body: { title: 123 } });
await check("task without body", 400, "POST", T, {});
await check("task without title", 400, "POST", T, {
  body: { description: "x" },
});
await check("task title over 150 characters", 400, "POST", T, {
  body: { title: "x".repeat(151) },
});
await check("task numeric description", 400, "POST", T, {
  body: { title: "a", description: 5 },
});
await check("task numeric status", 400, "POST", T, {
  body: { title: "a", status: 1 },
});
await check("task invalid status", 400, "POST", T, {
  body: { title: "a", status: "banana" },
});
await check("task object priority", 400, "POST", T, {
  body: { title: "a", priority: {} },
});
await check("task numeric deadline", 400, "POST", T, {
  body: { title: "a", deadline: 20261201 },
});
await check("task text deadline", 400, "POST", T, {
  body: { title: "a", deadline: "abc" },
});
await check("task deadline 2026-02-30", 400, "POST", T, {
  body: { title: "a", deadline: "2026-02-30" },
});
await check("task deadline month 13", 400, "POST", T, {
  body: { title: "a", deadline: "2026-13-01" },
});
await check(
  "task in another user's or non-existent project",
  404,
  "POST",
  "/projects/987654/tasks",
  { body: { title: "a" } },
);
await check("valid minimal task", 201, "POST", T, {
  body: { title: "only a title" },
});
await check("task with null deadline", 201, "POST", T, {
  body: { title: "no date", deadline: null, description: "" },
});

// ---- Update / delete tasks
for (const id of ["abc", "99999999999", "0"])
  await check(`PUT task id=${id}`, 400, "PUT", `/tasks/${id}`, {
    body: { status: "done" },
  });
await check("PUT without body", 400, "PUT", `/tasks/${tid}`, {});
await check("PUT empty body {}", 400, "PUT", `/tasks/${tid}`, { body: {} });
await check("PUT numeric title", 400, "PUT", `/tasks/${tid}`, {
  body: { title: 5 },
});
await check("PUT empty title", 400, "PUT", `/tasks/${tid}`, {
  body: { title: "  " },
});
await check("PUT invalid status", 400, "PUT", `/tasks/${tid}`, {
  body: { status: "banana" },
});
await check("PUT invalid deadline", 400, "PUT", `/tasks/${tid}`, {
  body: { deadline: "2026-02-30" },
});
await check("PUT numeric description", 400, "PUT", `/tasks/${tid}`, {
  body: { description: 7 },
});
await check("PUT non-existent task (valid id)", 404, "PUT", "/tasks/987654", {
  body: { status: "done" },
});
await check("PUT status only", 200, "PUT", `/tasks/${tid}`, {
  body: { status: "in_progress" },
});
r = await check("PUT clear description and date", 200, "PUT", `/tasks/${tid}`, {
  body: { description: "", deadline: null },
});
const cleared =
  r.data?.task &&
  r.data.task.description === null &&
  r.data.task.deadline === null;
results.push({
  name: "PUT cleared description and date (NULL)",
  expected: "NULL",
  got: cleared ? "NULL" : "not cleared",
  ok: !!cleared,
});
await check("PUT all fields", 200, "PUT", `/tasks/${tid}`, {
  body: {
    title: "new title",
    description: "new description",
    status: "done",
    priority: "low",
    deadline: "2026-12-24",
  },
});
await check("DELETE task id=abc", 400, "DELETE", "/tasks/abc");
await check("DELETE non-existent task", 404, "DELETE", "/tasks/987654");
await check("DELETE valid task", 200, "DELETE", `/tasks/${tid}`);
await check("unknown route", 404, "GET", "/does-not-exist", { auth: false });

// ---- Summary
const bad = results.filter((x) => !x.ok);
for (const x of results)
  console.log(
    `${x.ok ? "OK  " : "FAIL"} ${String(x.got).padEnd(10)} (expected ${x.expected}) ${x.name}${x.ok ? "" : "  → " + (x.msg ?? "")}`,
  );
console.log(
  `\n${results.length - bad.length}/${results.length} tests passed; 500 errors: ${results.filter((x) => x.got === 500).length}`,
);
process.exit(bad.length ? 1 : 0);
