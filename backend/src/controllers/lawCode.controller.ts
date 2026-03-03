import { Request, Response, NextFunction } from "express";
import * as legalService from "../services/legal.service.js";
import { HttpError } from "../middlewares/error.middleware.js";

// Get all law codes
export const getLawCodes = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { data, error } = await legalService.fetchLawCodes();

    if (error) {
      console.error("Error fetching law codes:", error);
      throw new HttpError(500, "Failed to fetch law codes");
    }

    res.json({ data: data || [], count: data?.length || 0 });
  } catch (error) {
    next(error);
  }
};

// Get a single law code by ID
export const getLawCodeById = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { id } = req.params;
    const { data, error } = await legalService.fetchLawCodeById(id);

    if (error) {
      if (error.code === "PGRST116") {
        throw new HttpError(404, "Law code not found");
      }
      console.error("Error fetching law code:", error);
      throw new HttpError(500, "Failed to fetch law code");
    }

    res.json({ data });
  } catch (error) {
    next(error);
  }
};

// Get sections for a specific law code
export const getSectionsByLawCode = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { code } = req.params;
    const { data, error } = await legalService.fetchSectionsByLawCode(code);

    if (error) {
      console.error("Error fetching sections:", error);
      throw new HttpError(500, "Failed to fetch sections");
    }

    res.json({ data: data || [], count: data?.length || 0 });
  } catch (error) {
    next(error);
  }
};
