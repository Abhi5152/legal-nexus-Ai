import { Request, Response, NextFunction } from "express";
import * as legalService from "../services/legal.service.js";
import { HttpError } from "../middlewares/error.middleware.js";
import { validateUUID } from "../utils/validators.js";

// Get legal sections with search and filters
export const getLegalSections = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { lawCode, q, bailable, page = "1", limit = "20" } = req.query;

    const filters = {
      lawCode: lawCode as string | undefined,
      query: q as string | undefined,
      bailable: bailable === "true" ? true : bailable === "false" ? false : undefined,
      page: parseInt(page as string, 10) || 1,
      limit: Math.min(parseInt(limit as string, 10) || 20, 100), // Max 100 per page
    };

    const { data, error, count } = await legalService.fetchLegalSections(filters);

    if (error) {
      console.error("Error fetching legal sections:", error);
      throw new HttpError(500, "Failed to fetch legal sections");
    }

    res.json({
      data: data || [],
      count: count || 0,
      page: filters.page,
      limit: filters.limit,
      totalPages: count ? Math.ceil(count / filters.limit) : 0,
    });
  } catch (error) {
    next(error);
  }
};

// Get a single section by ID
export const getSectionById = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { id } = req.params;

    validateUUID(id, "section ID");

    const { data, error } = await legalService.fetchSectionById(id);

    if (error) {
      if (error.code === "PGRST116") {
        throw new HttpError(404, "Section not found");
      }
      console.error("Error fetching section:", error);
      throw new HttpError(500, "Failed to fetch section");
    }

    res.json({ data });
  } catch (error) {
    next(error);
  }
};
