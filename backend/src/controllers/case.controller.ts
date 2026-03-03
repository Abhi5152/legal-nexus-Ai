import { Response, NextFunction } from "express";
import { AuthenticatedRequest } from "../middlewares/auth.middleware.js";
import * as caseService from "../services/case.service.js";
import {
    validateRequired,
    validateEnum,
    validateUUID,
    CASE_STATUS_VALUES,
    CASE_TYPE_VALUES,
} from "../utils/validators.js";

// Get all cases for authenticated user
export const getCases = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
) => {
    try {
        const userId = req.user!.id;
        const { q, status, caseType } = req.query;

        let cases;
        if (q || status || caseType) {
            cases = await caseService.searchCases(
                userId,
                q as string,
                status as any,
                caseType as any
            );
        } else {
            cases = await caseService.getCasesForUser(userId);
        }

        res.json({ data: cases, count: cases.length });
    } catch (error) {
        next(error);
    }
};

// Get a single case by ID
export const getCaseById = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
) => {
    try {
        const userId = req.user!.id;
        const { id } = req.params;

        validateUUID(id, "case ID");

        const caseData = await caseService.getCaseById(id, userId);
        res.json({ data: caseData });
    } catch (error) {
        next(error);
    }
};

// Create a new case
export const createCase = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
) => {
    try {
        const userId = req.user!.id;
        const body = req.body;

        // Validate required fields
        validateRequired(body, ["caseNumber", "title", "clientName", "court"]);

        // Validate enums if provided
        if (body.status) {
            validateEnum(body.status, [...CASE_STATUS_VALUES], "status");
        }
        if (body.caseType) {
            validateEnum(body.caseType, [...CASE_TYPE_VALUES], "caseType");
        }

        const caseData = await caseService.createCase({
            userId,
            caseNumber: body.caseNumber,
            title: body.title,
            clientName: body.clientName,
            clientEmail: body.clientEmail,
            clientPhone: body.clientPhone,
            court: body.court,
            judge: body.judge,
            caseType: body.caseType || "civil",
            status: body.status || "pending",
            applicableSections: body.applicableSections,
            description: body.description,
            notes: body.notes,
            filingDate: body.filingDate,
            nextHearingDate: body.nextHearingDate,
        });

        res.status(201).json({ data: caseData, message: "Case created successfully" });
    } catch (error) {
        next(error);
    }
};

// Update an existing case
export const updateCase = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
) => {
    try {
        const userId = req.user!.id;
        const { id } = req.params;
        const body = req.body;

        validateUUID(id, "case ID");

        // Validate enums if provided
        if (body.status) {
            validateEnum(body.status, [...CASE_STATUS_VALUES], "status");
        }
        if (body.caseType) {
            validateEnum(body.caseType, [...CASE_TYPE_VALUES], "caseType");
        }

        const caseData = await caseService.updateCase(id, userId, body);
        res.json({ data: caseData, message: "Case updated successfully" });
    } catch (error) {
        next(error);
    }
};

// Delete a case
export const deleteCase = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
) => {
    try {
        const userId = req.user!.id;
        const { id } = req.params;

        validateUUID(id, "case ID");

        await caseService.deleteCase(id, userId);
        res.json({ message: "Case deleted successfully" });
    } catch (error) {
        next(error);
    }
};
