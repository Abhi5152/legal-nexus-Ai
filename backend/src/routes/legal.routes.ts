import { Router } from "express";
import { getLegalSections, getSectionById } from "../controllers/legal.controller.js";

const router = Router();

// GET /api/legal/sections - Get all sections with search/filter/pagination
router.get("/sections", getLegalSections);

// GET /api/legal/sections/:id - Get a single section by ID
router.get("/sections/:id", getSectionById);

export default router;
