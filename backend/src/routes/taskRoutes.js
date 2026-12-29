import express from "express";
import { updateTask, deleteTask } from "../controllers/taskController.js";
import { protect } from "../middleware/authMiddleware.js";
import { validate } from "../middleware/validate.js";
import { idParams, updateTaskSchema } from "../validation/schemas.js";

const router = express.Router();

router.use(protect);

router.put(
  "/:id",
  validate({ params: idParams, body: updateTaskSchema }),
  updateTask,
);
router.delete("/:id", validate({ params: idParams }), deleteTask);

export default router;
