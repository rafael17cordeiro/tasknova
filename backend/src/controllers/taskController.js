import pool from "../config/db.js";

// Confirms that the project exists and belongs to the user
const projectBelongsToUser = async (projectId, userId) => {
  const result = await pool.query(
    "SELECT id FROM projects WHERE id = $1 AND user_id = $2",
    [projectId, userId],
  );
  return result.rows.length > 0;
};

export const getTasks = async (req, res) => {
  try {
    // Id and filters already validated by the middleware (types, allowed values and limits)
    const { projectId } = req.validated.params;
    const { status, priority, search } = req.validated.query;

    if (!(await projectBelongsToUser(projectId, req.userId))) {
      return res.status(404).json({ message: "Project not found" });
    }

    // Builds the query dynamically, but always with parameters ($1, $2...)
    let query = `SELECT id, project_id, title, description, status, priority, deadline, created_at
                 FROM tasks WHERE project_id = $1`;
    const params = [projectId];

    if (status) {
      params.push(status);
      query += ` AND status = $${params.length}`;
    }
    if (priority) {
      params.push(priority);
      query += ` AND priority = $${params.length}`;
    }
    if (search) {
      params.push(`%${search}%`);
      query += ` AND title ILIKE $${params.length}`;
    }

    query += " ORDER BY created_at DESC";

    const result = await pool.query(query, params);
    res.status(200).json({ tasks: result.rows });
  } catch (error) {
    console.error("GetTasks error:", error.message);
    res.status(500).json({ message: "Server error" });
  }
};

export const createTask = async (req, res) => {
  try {
    const { projectId } = req.validated.params;
    // status and priority already have default values in the schema ('todo' and 'medium')
    const { title, description, status, priority, deadline } =
      req.validated.body;

    if (!(await projectBelongsToUser(projectId, req.userId))) {
      return res.status(404).json({ message: "Project not found" });
    }

    const result = await pool.query(
      `INSERT INTO tasks (project_id, title, description, status, priority, deadline)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, project_id, title, description, status, priority, deadline, created_at`,
      [
        projectId,
        title,
        description ?? null,
        status,
        priority,
        deadline ?? null,
      ],
    );
    res.status(201).json({ task: result.rows[0] });
  } catch (error) {
    console.error("CreateTask error:", error.message);
    res.status(500).json({ message: "Server error" });
  }
};

export const updateTask = async (req, res) => {
  try {
    const { id: taskId } = req.validated.params;
    const { title, description, status, priority, deadline } =
      req.validated.body;

    // undefined = field not sent (keep the current value)
    // null      = field sent empty (clear the value)
    const descriptionSent = description !== undefined;
    const deadlineSent = deadline !== undefined;

    // COALESCE keeps the current value when the field is not sent.
    // The JOIN with projects ensures that the task belongs to the user.
    const result = await pool.query(
      `UPDATE tasks t
       SET title = COALESCE($1, t.title),
           description = CASE WHEN $2::boolean THEN $3 ELSE t.description END,
           status = COALESCE($4, t.status),
           priority = COALESCE($5, t.priority),
           deadline = CASE WHEN $6::boolean THEN $7::date ELSE t.deadline END
       FROM projects p
       WHERE t.id = $8 AND t.project_id = p.id AND p.user_id = $9
       RETURNING t.id, t.project_id, t.title, t.description, t.status, t.priority, t.deadline, t.created_at`,
      [
        title ?? null,
        descriptionSent,
        description ?? null,
        status ?? null,
        priority ?? null,
        deadlineSent,
        deadline ?? null,
        taskId,
        req.userId,
      ],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Task not found" });
    }
    res.status(200).json({ task: result.rows[0] });
  } catch (error) {
    console.error("UpdateTask error:", error.message);
    res.status(500).json({ message: "Server error" });
  }
};

export const deleteTask = async (req, res) => {
  try {
    const { id: taskId } = req.validated.params;

    const result = await pool.query(
      `DELETE FROM tasks t
       USING projects p
       WHERE t.id = $1 AND t.project_id = p.id AND p.user_id = $2
       RETURNING t.id`,
      [taskId, req.userId],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Task not found" });
    }
    res.status(200).json({ message: "Task deleted" });
  } catch (error) {
    console.error("DeleteTask error:", error.message);
    res.status(500).json({ message: "Server error" });
  }
};
