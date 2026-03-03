import { Router } from "express";
import { authMiddleware, optionalAuthMiddleware } from "../middlewares/auth.middleware.js";
import {
    explainSection,
    analyzeCaseFacts,
    draftArgument,
} from "../controllers/ai.controller.js";

const router = Router();

// POST /api/ai/explain-section - Explain a legal section
// Optional auth - works without login but benefits from context
router.post("/explain-section", optionalAuthMiddleware, explainSection);

// POST /api/ai/case-analysis - Analyze case facts (requires auth)
router.post("/case-analysis", authMiddleware, analyzeCaseFacts);

// POST /api/ai/draft-argument - Generate argument draft (requires auth)
router.post("/draft-argument", authMiddleware, draftArgument);

export default router;
