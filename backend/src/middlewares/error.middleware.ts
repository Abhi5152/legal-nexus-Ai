import { Request, Response, NextFunction } from "express";

interface ApiError extends Error {
    statusCode?: number;
    details?: string;
}

export const errorMiddleware = (
    err: ApiError,
    req: Request,
    res: Response,
    next: NextFunction
) => {
    console.error("Error:", err.message);
    console.error("Stack:", err.stack);

    const statusCode = err.statusCode || 500;
    const message = err.message || "Internal server error";

    res.status(statusCode).json({
        error: message,
        details: process.env.NODE_ENV === "development" ? err.details : undefined,
        timestamp: new Date().toISOString(),
    });
};

// Create a custom error with status code
export class HttpError extends Error {
    statusCode: number;
    details?: string;

    constructor(statusCode: number, message: string, details?: string) {
        super(message);
        this.statusCode = statusCode;
        this.details = details;
        this.name = "HttpError";
    }
}

// Not found handler
export const notFoundHandler = (req: Request, res: Response) => {
    res.status(404).json({
        error: "Not found",
        message: `Route ${req.method} ${req.path} not found`,
        timestamp: new Date().toISOString(),
    });
};
