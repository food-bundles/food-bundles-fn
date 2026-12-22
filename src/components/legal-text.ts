// Words on the legal pages that are not part of a document's own text.
// Kept out of the client file so server and client components can both read it.
export type LegalLanguage = "en" | "rw";

export const LEGAL_TEXT: Record<LegalLanguage, Record<string, string>> = {
  en: {
    home: "Home",
    legal: "Legal",
    lastUpdated: "Last updated",
    onThisPage: "On this page",
    print: "Print",
    questions: "Questions about this document?",
    answer: "Our team will answer within one working day.",
    linkToSection: "Link to this section",
    language: "Language",
  },
  rw: {
    home: "Ahabanza",
    legal: "Amategeko",
    lastUpdated: "Byavuguruwe ku wa",
    onThisPage: "Kuri uru rupapuro",
    print: "Andika",
    questions: "Ufite ikibazo kuri iyi nyandiko?",
    answer: "Itsinda ryacu rizagusubiza mu munsi umwe w'akazi.",
    linkToSection: "Ihuza ry'iki gice",
    language: "Ururimi",
  },
};

