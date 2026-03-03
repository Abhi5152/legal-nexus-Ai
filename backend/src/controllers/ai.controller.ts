import { Response, NextFunction } from "express";
import { AuthenticatedRequest } from "../middlewares/auth.middleware.js";
import * as aiService from "../services/ai.service.js";
import { validateRequired } from "../utils/validators.js";

// Explain a legal section
export const explainSection = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
) => {
    try {
        const { sectionId, lawCode, section } = req.body;

        // Either sectionId or (lawCode + section) required
        if (!sectionId && !(lawCode && section)) {
            return res.status(400).json({
                error: "Missing required fields",
                message: "Provide either sectionId or both lawCode and section",
            });
        }

        const result = await aiService.explainSection({
            sectionId,
            lawCode,
            section,
        });

        res.json({ data: result });
    } catch (error) {
        next(error);
    }
};

// Analyze case facts
export const analyzeCaseFacts = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
) => {
    try {
        const { caseFacts, caseType, context } = req.body;

        validateRequired(req.body, ["caseFacts"]);

        const result = await aiService.analyzeCaseFacts({
            caseFacts,
            caseType,
            context,
        });

        res.json({ data: result });
    } catch (error) {
        next(error);
    }
};

// Draft a legal argument
export const draftArgument = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
) => {
    try {
        const { caseFacts, position, relevantSections } = req.body;

        validateRequired(req.body, ["caseFacts", "position"]);

        // Validate position
        const validPositions = ["prosecution", "defense", "petitioner", "respondent"];
        if (!validPositions.includes(position)) {
            return res.status(400).json({
                error: "Invalid position",
                message: `Position must be one of: ${validPositions.join(", ")}`,
            });
        }

        const result = await aiService.draftArgument({
            caseFacts,
            position,
            relevantSections,
        });

        res.json({ data: result });
    } catch (error) {
        next(error);
    }
};
