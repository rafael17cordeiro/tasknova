import pool from "../config/db.js";

export const getProjects = async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT id, name, created_at FROM projects WHERE user_id = $1 ORDER BY created_at ASC",
      [req.userId],
    );
    res.status(200).json({ projects: result.rows });
  } catch (error) {
    console.error("GetProjects error:", error.message);
    res.status(500).json({ message: "Server error" });
  }
};

export const createProject = async (req, res) => {
  try {
    // O nome já foi validado (texto, 1 a 100 caracteres) e limpo de espaços
    const { name } = req.validated.body;

    const result = await pool.query(
      "INSERT INTO projects (user_id, name) VALUES ($1, $2) RETURNING id, name, created_at",
      [req.userId, name],
    );
    res.status(201).json({ project: result.rows[0] });
  } catch (error) {
    console.error("CreateProject error:", error.message);
    res.status(500).json({ message: "Server error" });
  }
};

export const deleteProject = async (req, res) => {
  try {
    // O id já foi validado e convertido para número inteiro positivo
    const { id: projectId } = req.validated.params;

    // O filtro por user_id garante que só se apaga um projeto próprio
    const result = await pool.query(
      "DELETE FROM projects WHERE id = $1 AND user_id = $2 RETURNING id",
      [projectId, req.userId],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Project not found" });
    }
    res.status(200).json({ message: "Project deleted" });
  } catch (error) {
    console.error("DeleteProject error:", error.message);
    res.status(500).json({ message: "Server error" });
  }
};
