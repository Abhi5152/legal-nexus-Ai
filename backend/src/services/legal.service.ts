import { supabase } from "../lib/supabase.js";

// Fetch legal sections with optional filters
interface LegalSectionFilters {
  lawCode?: string;
  query?: string;
  bailable?: boolean;
  page?: number;
  limit?: number;
}

export const fetchLegalSections = async (filters: LegalSectionFilters = {}) => {
  const { lawCode, query, bailable, page = 1, limit = 20 } = filters;
  const offset = (page - 1) * limit;

  let dbQuery = supabase
    .from("legal_sections")
    .select(`
      id,
      law_code,
      section,
      title,
      description,
      punishment,
      bailable_status,
      law_codes (
        code,
        name
      )
    `, { count: "exact" });

  // Filter by law code
  if (lawCode) {
    dbQuery = dbQuery.eq("law_code", lawCode);
  }

  // Search by keyword
  if (query) {
    dbQuery = dbQuery.or(
      `section.ilike.%${query}%,title.ilike.%${query}%,description.ilike.%${query}%`
    );
  }

  // Filter by bailable status
  if (bailable !== undefined) {
    dbQuery = dbQuery.eq("bailable_status", bailable ? "Bailable" : "Non-Bailable");
  }

  // Pagination
  dbQuery = dbQuery
    .order("law_code")
    .order("section")
    .range(offset, offset + limit - 1);

  return dbQuery;
};

// Fetch a single section by ID
export const fetchSectionById = async (sectionId: string) => {
  return await supabase
    .from("legal_sections")
    .select(`
      id,
      law_code,
      section,
      title,
      description,
      punishment,
      bailable_status,
      law_codes (
        code,
        name,
        description
      )
    `)
    .eq("id", sectionId)
    .single();
};

// Fetch all law codes
export const fetchLawCodes = async () => {
  return await supabase
    .from("law_codes")
    .select("*")
    .order("code");
};

// Fetch law code by ID
export const fetchLawCodeById = async (lawCodeId: string) => {
  return await supabase
    .from("law_codes")
    .select("*")
    .eq("id", lawCodeId)
    .single();
};

// Fetch sections by law code
export const fetchSectionsByLawCode = async (lawCode: string) => {
  return await supabase
    .from("legal_sections")
    .select(`
      id,
      section,
      title,
      description,
      punishment,
      bailable_status
    `)
    .eq("law_code", lawCode)
    .order("section");
};
