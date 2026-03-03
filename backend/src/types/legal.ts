export interface LegalSection {
  id: string;
  law_code: string;
  section_number: string;
  title: string;
  description: string;
  punishment?: string;
  bailable_status?: string;
  keywords?: string[];
}
