import { supabase } from "../lib/supabase.js";
import { HttpError } from "../middlewares/error.middleware.js";
import { CaseStatus, CaseType } from "../utils/validators.js";

export interface CaseData {
    id?: string;
    userId: string;
    caseNumber: string;
    title: string;
    clientName: string;
    clientEmail?: string;
    clientPhone?: string;
    court: string;
    judge?: string;
    caseType: CaseType;
    status: CaseStatus;
    applicableSections?: string[];
    description?: string;
    notes?: string;
    filingDate?: string;
    nextHearingDate?: string;
}

// Transform DB row to CaseData
const transformCase = (row: any): CaseData => ({
    id: row.id,
    userId: row.user_id,
    caseNumber: row.case_number,
    title: row.title,
    clientName: row.client_name,
    clientEmail: row.client_email,
    clientPhone: row.client_phone,
    court: row.court,
    judge: row.judge,
    caseType: row.case_type,
    status: row.status,
    applicableSections: row.applicable_sections,
    description: row.description,
    notes: row.notes,
    filingDate: row.filing_date,
    nextHearingDate: row.next_hearing_date,
});

// Get all cases for a user
export const getCasesForUser = async (userId: string): Promise<CaseData[]> => {
    const { data, error } = await supabase
        .from("cases")
        .select("*")
        .eq("user_id", userId)
        .order("updated_at", { ascending: false });

    if (error) {
        console.error("Error fetching cases:", error);
        throw new HttpError(500, "Failed to fetch cases");
    }

    return (data || []).map(transformCase);
};

// Get a single case by ID
export const getCaseById = async (caseId: string, userId: string): Promise<CaseData> => {
    const { data, error } = await supabase
        .from("cases")
        .select("*")
        .eq("id", caseId)
        .eq("user_id", userId)
        .single();

    if (error) {
        if (error.code === "PGRST116") {
            throw new HttpError(404, "Case not found");
        }
        console.error("Error fetching case:", error);
        throw new HttpError(500, "Failed to fetch case");
    }

    return transformCase(data);
};

// Create a new case
export const createCase = async (caseData: CaseData): Promise<CaseData> => {
    const insertData = {
        user_id: caseData.userId,
        case_number: caseData.caseNumber,
        title: caseData.title,
        client_name: caseData.clientName,
        client_email: caseData.clientEmail || null,
        client_phone: caseData.clientPhone || null,
        court: caseData.court,
        judge: caseData.judge || null,
        case_type: caseData.caseType || "civil",
        status: caseData.status || "pending",
        applicable_sections: caseData.applicableSections || null,
        description: caseData.description || null,
        notes: caseData.notes || null,
        filing_date: caseData.filingDate || null,
        next_hearing_date: caseData.nextHearingDate || null,
    };

    const { data, error } = await supabase
        .from("cases")
        .insert(insertData)
        .select()
        .single();

    if (error) {
        console.error("Error creating case:", error);
        throw new HttpError(500, "Failed to create case");
    }

    return transformCase(data);
};

// Update an existing case
export const updateCase = async (
    caseId: string,
    userId: string,
    updates: Partial<CaseData>
): Promise<CaseData> => {
    // First verify the case belongs to the user
    await getCaseById(caseId, userId);

    const updateData: any = {};

    if (updates.caseNumber !== undefined) updateData.case_number = updates.caseNumber;
    if (updates.title !== undefined) updateData.title = updates.title;
    if (updates.clientName !== undefined) updateData.client_name = updates.clientName;
    if (updates.clientEmail !== undefined) updateData.client_email = updates.clientEmail;
    if (updates.clientPhone !== undefined) updateData.client_phone = updates.clientPhone;
    if (updates.court !== undefined) updateData.court = updates.court;
    if (updates.judge !== undefined) updateData.judge = updates.judge;
    if (updates.caseType !== undefined) updateData.case_type = updates.caseType;
    if (updates.status !== undefined) updateData.status = updates.status;
    if (updates.applicableSections !== undefined) updateData.applicable_sections = updates.applicableSections;
    if (updates.description !== undefined) updateData.description = updates.description;
    if (updates.notes !== undefined) updateData.notes = updates.notes;
    if (updates.filingDate !== undefined) updateData.filing_date = updates.filingDate;
    if (updates.nextHearingDate !== undefined) updateData.next_hearing_date = updates.nextHearingDate;

    const { data, error } = await supabase
        .from("cases")
        .update(updateData)
        .eq("id", caseId)
        .eq("user_id", userId)
        .select()
        .single();

    if (error) {
        console.error("Error updating case:", error);
        throw new HttpError(500, "Failed to update case");
    }

    return transformCase(data);
};

// Delete a case
export const deleteCase = async (caseId: string, userId: string): Promise<void> => {
    // First verify the case belongs to the user
    await getCaseById(caseId, userId);

    const { error } = await supabase
        .from("cases")
        .delete()
        .eq("id", caseId)
        .eq("user_id", userId);

    if (error) {
        console.error("Error deleting case:", error);
        throw new HttpError(500, "Failed to delete case");
    }
};

// Search cases
export const searchCases = async (
    userId: string,
    query?: string,
    status?: CaseStatus,
    caseType?: CaseType
): Promise<CaseData[]> => {
    let dbQuery = supabase
        .from("cases")
        .select("*")
        .eq("user_id", userId);

    if (status) {
        dbQuery = dbQuery.eq("status", status);
    }

    if (caseType) {
        dbQuery = dbQuery.eq("case_type", caseType);
    }

    if (query) {
        dbQuery = dbQuery.or(
            `case_number.ilike.%${query}%,title.ilike.%${query}%,client_name.ilike.%${query}%`
        );
    }

    const { data, error } = await dbQuery.order("updated_at", { ascending: false });

    if (error) {
        console.error("Error searching cases:", error);
        throw new HttpError(500, "Failed to search cases");
    }

    return (data || []).map(transformCase);
};
