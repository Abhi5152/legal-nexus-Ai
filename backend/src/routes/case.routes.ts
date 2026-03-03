import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import {
    getCases,
    getCaseById,
    createCase,
    updateCase,
    deleteCase,
} from "../controllers/case.controller.js";

const router = Router();

// All case routes require authentication
router.use(authMiddleware);

// GET /api/cases - Get all cases for user (with optional search/filter)
router.get("/", getCases);

// GET /api/cases/:id - Get a single case
router.get("/:id", getCaseById);

// POST /api/cases - Create a new case
router.post("/", createCase);

// PUT /api/cases/:id - Update a case
router.put("/:id", updateCase);

// DELETE /api/cases/:id - Delete a case
router.delete("/:id", deleteCase);

export default router;
