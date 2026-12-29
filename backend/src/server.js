import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import pool from "./config/db.js";
import authRoutes from "./routes/authRoutes.js";
import projectRoutes from "./routes/projectRoutes.js";
import taskRoutes from "./routes/taskRoutes.js";

// Load variables from the .env file
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Global middlewares
app.use(cors());
app.use(express.json());
app.use("/api/auth", authRoutes);
app.use("/api/projects", projectRoutes);
app.use("/api/tasks", taskRoutes);

// Health check route to confirm the server is running
app.get("/api/health", (req, res) => {
  res.status(200).json({ status: "ok", message: "TaskNova API is running" });
});

// Route that also confirms the database connection
app.get("/api/health/db", async (req, res) => {
  try {
    const result = await pool.query("SELECT NOW() AS now");
    res.status(200).json({ status: "ok", dbTime: result.rows[0].now });
  } catch (error) {
    console.error("Database connection error:", error.message);
    res
      .status(500)
      .json({ status: "error", message: "Database connection failed" });
  }
});

// Rota desconhecida: 404 em JSON
app.use((req, res) => {
  res.status(404).json({ message: "Route not found" });
});

// Tratamento central de erros: JSON malformado -> 400; o resto -> 500
app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ message: "Malformed JSON body" });
  }
  if (err.type === "entity.too.large") {
    return res.status(413).json({ message: "Request body too large" });
  }
  console.error("Unhandled error:", err.message);
  res.status(500).json({ message: "Server error" });
});

app.listen(PORT, async () => {
  console.log(`Server running on port ${PORT}`);
  try {
    await pool.query("SELECT 1");
    console.log("Database connection established successfully");
  } catch (error) {
    console.error("Failed to connect to the database:", error.message);
  }
});
