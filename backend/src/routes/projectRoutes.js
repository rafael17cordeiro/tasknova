import express from "express";
import {
  getProjects,
  createProject,
  deleteProject,
} from "../controllers/projectController.js";
import { getTasks, createTask } from "../controllers/taskController.js";
import { protect } from "../middleware/authMiddleware.js";
import { validate } from "../middleware/validate.js";
import {
  createProjectSchema,
  idParams,
  projectIdParams,
  taskFiltersSchema,
  createTaskSchema,
} from "../validation/schemas.js";

const router = express.Router();

// All routes in this file require authentication (runs before validation)
router.use(protect);

router.get("/", getProjects);
router.post("/", validate({ body: createProjectSchema }), createProject);
router.delete("/:id", validate({ params: idParams }), deleteProject);

// Tasks of a project
router.get(
  "/:projectId/tasks",
  validate({ params: projectIdParams, query: taskFiltersSchema }),
  getTasks,
);
router.post(
  "/:projectId/tasks",
  validate({ params: projectIdParams, body: createTaskSchema }),
  createTask,
);

export default router;
