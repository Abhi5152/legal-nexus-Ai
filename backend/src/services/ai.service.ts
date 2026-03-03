import { HttpError } from "../middlewares/error.middleware.js";
import * as legalService from "./legal.service.js";

// AI Section Explanation
export interface ExplainSectionInput {
    sectionId?: string;
    lawCode?: string;
    section?: string;
}

export interface CaseAnalysisInput {
    caseFacts: string;
    caseType?: string;
    context?: string;
}

export interface DraftArgumentInput {
    caseFacts: string;
    position: "prosecution" | "defense" | "petitioner" | "respondent";
    relevantSections?: string[];
}

// Generate explanation for a legal section
export const explainSection = async (input: ExplainSectionInput) => {
    let sectionData: any = null;

    // Fetch section data from database
    if (input.sectionId) {
        const { data, error } = await legalService.fetchSectionById(input.sectionId);
        if (error || !data) {
            throw new HttpError(404, "Section not found");
        }
        sectionData = data;
    } else if (input.lawCode && input.section) {
        // Search by law code and section number
        const result = await legalService.fetchLegalSections({
            lawCode: input.lawCode,
            query: input.section,
        });

        if (!result.data || result.data.length === 0) {
            throw new HttpError(404, "Section not found");
        }
        sectionData = result.data[0];
    } else {
        throw new HttpError(400, "Either sectionId or (lawCode and section) is required");
    }

    // Generate explanation based on section data
    const explanation = generateSectionExplanation(sectionData);

    return {
        section: sectionData,
        explanation,
        relatedSections: [], // Could be enhanced to find related sections
        disclaimer: "This is for informational purposes only and does not constitute legal advice.",
    };
};

// Generate simplified explanation for a section
const generateSectionExplanation = (section: any) => {
    const lawCodeName = section.law_codes?.name || section.law_code;

    let explanation = `**${lawCodeName} - Section ${section.section}: ${section.title}**\n\n`;

    explanation += `**What it means:**\n${section.description}\n\n`;

    if (section.punishment) {
        explanation += `**Punishment:**\n${section.punishment}\n\n`;
    }

    if (section.bailable_status) {
        explanation += `**Bail Status:** ${section.bailable_status}\n\n`;
    }

    explanation += `**Key Points:**\n`;
    explanation += `- This section falls under ${lawCodeName}\n`;

    if (section.bailable_status === "Bailable") {
        explanation += `- The accused is entitled to bail as a matter of right\n`;
    } else if (section.bailable_status === "Non-Bailable") {
        explanation += `- Bail is at the discretion of the court\n`;
    }

    return explanation;
};

// Analyze case facts and suggest relevant sections
export const analyzeCaseFacts = async (input: CaseAnalysisInput) => {
    const { caseFacts, caseType, context } = input;

    if (!caseFacts || caseFacts.length < 20) {
        throw new HttpError(400, "Please provide detailed case facts (minimum 20 characters)");
    }

    // Extract keywords from case facts for section search
    const keywords = extractKeywords(caseFacts);

    // Search for relevant sections based on keywords
    const relevantSections: any[] = [];

    for (const keyword of keywords.slice(0, 5)) {
        const result = await legalService.fetchLegalSections({ query: keyword, limit: 3 });
        if (result.data) {
            relevantSections.push(...result.data);
        }
    }

    // Remove duplicates by ID
    const uniqueSections = Array.from(
        new Map(relevantSections.map(s => [s.id, s])).values()
    ).slice(0, 10);

    // Generate analysis
    const analysis = generateCaseAnalysis(caseFacts, uniqueSections, caseType);

    return {
        caseFacts,
        caseType,
        relevantSections: uniqueSections,
        analysis,
        riskNotes: generateRiskNotes(uniqueSections),
        disclaimer: "This analysis is for informational purposes only. Consult a qualified legal professional.",
    };
};

// Extract keywords from text
const extractKeywords = (text: string): string[] => {
    // Common legal terms to search for
    const legalTerms = [
        "theft", "murder", "assault", "fraud", "cheating", "defamation",
        "bail", "property", "contract", "marriage", "divorce", "custody",
        "employment", "termination", "compensation", "negligence", "breach",
        "criminal", "civil", "damages", "injunction", "writ", "appeal"
    ];

    const lowerText = text.toLowerCase();
    const foundTerms = legalTerms.filter(term => lowerText.includes(term));

    // Also extract capitalized words that might be important
    const words = text.match(/\b[A-Z][a-z]+\b/g) || [];

    return [...new Set([...foundTerms, ...words.slice(0, 5)])];
};

// Generate case analysis text
const generateCaseAnalysis = (facts: string, sections: any[], caseType?: string) => {
    let analysis = `**Case Analysis**\n\n`;

    analysis += `**Facts Summary:**\n${facts.substring(0, 500)}${facts.length > 500 ? '...' : ''}\n\n`;

    if (caseType) {
        analysis += `**Case Type:** ${caseType}\n\n`;
    }

    if (sections.length > 0) {
        analysis += `**Potentially Applicable Sections:**\n`;
        sections.forEach((s, i) => {
            analysis += `${i + 1}. Section ${s.section} - ${s.title} (${s.law_code})\n`;
        });
        analysis += `\n`;
    } else {
        analysis += `**Note:** No specific sections matched. Please provide more details or consult a legal professional.\n\n`;
    }

    return analysis;
};

// Generate risk notes
const generateRiskNotes = (sections: any[]): string[] => {
    const notes: string[] = [];

    const nonBailable = sections.filter(s => s.bailable_status === "Non-Bailable");
    if (nonBailable.length > 0) {
        notes.push(`⚠️ ${nonBailable.length} section(s) are non-bailable offenses`);
    }

    const seriousPunishments = sections.filter(s =>
        s.punishment?.toLowerCase().includes("imprisonment") ||
        s.punishment?.toLowerCase().includes("life")
    );
    if (seriousPunishments.length > 0) {
        notes.push(`⚠️ Some sections carry imprisonment penalties`);
    }

    return notes;
};

// Draft legal argument
export const draftArgument = async (input: DraftArgumentInput) => {
    const { caseFacts, position, relevantSections } = input;

    if (!caseFacts || caseFacts.length < 50) {
        throw new HttpError(400, "Please provide detailed case facts (minimum 50 characters)");
    }

    // Fetch section details if provided
    let sectionDetails: any[] = [];
    if (relevantSections && relevantSections.length > 0) {
        for (const sectionId of relevantSections.slice(0, 5)) {
            const { data } = await legalService.fetchSectionById(sectionId);
            if (data) {
                sectionDetails.push(data);
            }
        }
    }

    // Generate argument draft
    const argument = generateArgumentDraft(caseFacts, position, sectionDetails);

    return {
        position,
        caseFacts,
        relevantSections: sectionDetails,
        argumentDraft: argument,
        structuredArgument: {
            introduction: generateArgumentIntro(position),
            factsStatement: `The facts of the case are as follows: ${caseFacts.substring(0, 300)}...`,
            legalArguments: sectionDetails.map(s => ({
                section: `${s.law_code} Section ${s.section}`,
                argument: `Under ${s.title}, ${position === 'defense' || position === 'respondent' ? 'the elements are not satisfied because...' : 'all elements are clearly established...'}`
            })),
            prayer: generatePrayer(position),
        },
        disclaimer: "This is a draft template. Review and modify according to specific case requirements.",
    };
};

const generateArgumentIntro = (position: string): string => {
    const intros: Record<string, string> = {
        prosecution: "May it please the Hon'ble Court, the prosecution submits that...",
        defense: "May it please the Hon'ble Court, the defense humbly submits that...",
        petitioner: "The Hon'ble Court is approached with the present petition wherein...",
        respondent: "The respondent respectfully submits in response to the petition that...",
    };
    return intros[position] || intros.petitioner;
};

const generatePrayer = (position: string): string => {
    const prayers: Record<string, string> = {
        prosecution: "In light of the above, the prosecution prays for conviction of the accused.",
        defense: "In light of the above, the defense prays for acquittal of the accused.",
        petitioner: "The petitioner prays that this Hon'ble Court may be pleased to grant the relief sought.",
        respondent: "The respondent prays that the petition be dismissed with costs.",
    };
    return prayers[position] || prayers.petitioner;
};

const generateArgumentDraft = (facts: string, position: string, sections: any[]): string => {
    let draft = `**ARGUMENT ON BEHALF OF ${position.toUpperCase()}**\n\n`;

    draft += `**I. INTRODUCTION**\n`;
    draft += generateArgumentIntro(position) + `\n\n`;

    draft += `**II. STATEMENT OF FACTS**\n`;
    draft += `${facts}\n\n`;

    draft += `**III. ISSUES FOR CONSIDERATION**\n`;
    draft += `1. Whether the facts establish the elements of the alleged offense?\n`;
    draft += `2. Whether the applicable legal provisions support the ${position}'s position?\n\n`;

    draft += `**IV. LEGAL ARGUMENTS**\n`;
    if (sections.length > 0) {
        sections.forEach((s, i) => {
            draft += `\n**Argument ${i + 1}: ${s.law_code} Section ${s.section}**\n`;
            draft += `${s.title}\n`;
            draft += `[Argument to be elaborated based on case specifics]\n`;
        });
    } else {
        draft += `[Legal arguments to be developed based on applicable sections]\n`;
    }

    draft += `\n**V. PRAYER**\n`;
    draft += generatePrayer(position) + `\n`;

    return draft;
};
