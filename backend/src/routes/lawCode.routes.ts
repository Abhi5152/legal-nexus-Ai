import { Router } from "express";
import {
    getLawCodes,
    getLawCodeById,
    getSectionsByLawCode,
} from "../controllers/lawCode.controller.js";

const router = Router();

// GET /api/legal/law-codes - Get all law codes
router.get("/law-codes", getLawCodes);

// GET /api/legal/law-codes/:id - Get a single law code
router.get("/law-codes/:id", getLawCodeById);

// GET /api/legal/law-codes/:code/sections - Get sections for a law code
router.get("/law-codes/:code/sections", getSectionsByLawCode);

export default router;
