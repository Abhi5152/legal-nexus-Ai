import { HttpError } from "../middlewares/error.middleware.js";

// Validate required fields
export const validateRequired = (
    data: Record<string, any>,
    requiredFields: string[]
): void => {
    const missing = requiredFields.filter(
        (field) => data[field] === undefined || data[field] === null || data[field] === ""
    );

    if (missing.length > 0) {
        throw new HttpError(400, `Missing required fields: ${missing.join(", ")}`);
    }
};

// Validate string length
export const validateStringLength = (
    value: string,
    fieldName: string,
    min: number,
    max: number
): void => {
    if (value.length < min || value.length > max) {
        throw new HttpError(
            400,
            `${fieldName} must be between ${min} and ${max} characters`
        );
    }
};

// Validate UUID format
export const validateUUID = (value: string, fieldName: string): void => {
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(value)) {
        throw new HttpError(400, `Invalid ${fieldName} format`);
    }
};

// Validate email format
export const validateEmail = (email: string): void => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        throw new HttpError(400, "Invalid email format");
    }
};

// Validate enum value
export const validateEnum = <T extends string>(
    value: string,
    validValues: T[],
    fieldName: string
): void => {
    if (!validValues.includes(value as T)) {
        throw new HttpError(
            400,
            `Invalid ${fieldName}. Must be one of: ${validValues.join(", ")}`
        );
    }
};

// Case status enum values
export const CASE_STATUS_VALUES = ["active", "pending", "closed", "archived"] as const;
export type CaseStatus = typeof CASE_STATUS_VALUES[number];

// Case type enum values
export const CASE_TYPE_VALUES = [
    "civil", "criminal", "family", "corporate",
    "constitutional", "taxation", "labor", "property", "other"
] as const;
export type CaseType = typeof CASE_TYPE_VALUES[number];

// Sanitize string input (basic XSS prevention)
export const sanitizeString = (value: string): string => {
    return value
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#x27;")
        .trim();
};
