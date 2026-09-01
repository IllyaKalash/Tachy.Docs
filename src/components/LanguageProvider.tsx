import React, { createContext, useContext, useState, useEffect } from "react";

type Language = "en" | "cs";

type Translations = {
  [key: string]: {
    en: string;
    cs: string;
  };
};

const translations: Translations = {
  // Header
  "header.signIn": { en: "Sign in", cs: "Přihlásit se" },
  "header.signOut": { en: "Sign out", cs: "Odhlásit se" },
  "header.profile": { en: "Profile", cs: "Profil" },

  // Landing
  "landing.tag": { en: "100% IN YOUR BROWSER", cs: "100% VE VAŠEM PROHLÍŽEČI" },
  "landing.titlePrefix": { en: "Need to write?", cs: "Potřebujete psát?" },
  "landing.titleHighlight": { en: "Tachys.Docs", cs: "Tachys.Docs" },
  "landing.subtitle": { 
    en: "A beautiful, full-stack document editor built for the Tachys suite. Write, format, and export without ever leaving your browser. Everything is safely synced to your workspace.", 
    cs: "Krásný, full-stack textový editor vytvořený pro sadu Tachys. Pište, formátujte a exportujte bez opuštění prohlížeče. Vše je bezpečně synchronizováno s vaším pracovním prostorem." 
  },
  "landing.openWorkspace": { en: "Open Workspace", cs: "Otevřít pracovní prostor" },
  
  "landing.feat1Title": { en: "Rich Text Editing", cs: "Bohaté formátování textu" },
  "landing.feat1Desc": { 
    en: "Powered by TipTap. Headings, lists, tables, and links. All the formatting you need without the bloat.", 
    cs: "Poháněno editorem TipTap. Nadpisy, seznamy, tabulky a odkazy. Všechny potřebné formáty bez zbytečností." 
  },
  "landing.feat2Title": { en: "JSON Native", cs: "Nativní JSON" },
  "landing.feat2Desc": { 
    en: "Documents are stored as pure JSON, making them future-proof and easy to parse or migrate.", 
    cs: "Dokumenty jsou ukládány jako čistý JSON, což zajišťuje dlouhodobou udržitelnost a snadnou migrovatelnost." 
  },
  "landing.feat3Title": { en: "Export Anywhere", cs: "Export kamkoliv" },
  "landing.feat3Desc": { 
    en: "Export your finished work to standard .docx or pixel-perfect PDF formats instantly.", 
    cs: "Exportujte svou hotovou práci do standardního formátu .docx nebo pixelově přesného PDF okamžitě." 
  },

  // Dashboard
  "dashboard.welcome": { en: "Welcome to Tachys.Docs", cs: "Vítejte v Tachys.Docs" },
  "dashboard.myDocs": { en: "My documents", cs: "Moje dokumenty" },
  "dashboard.subtitle": { en: "Create and manage your documents securely in the cloud.", cs: "Vytvářejte a spravujte své dokumenty bezpečně v cloudu." },
  "dashboard.newDoc": { en: "New Document", cs: "Nový dokument" },
  "dashboard.newDocBtn": { en: "New document", cs: "Nový dokument" },
  "dashboard.importDocx": { en: "Import Word (.docx)", cs: "Importovat Word (.docx)" },
  "dashboard.importDocxBtn": { en: "Import .docx", cs: "Importovat .docx" },
  "dashboard.importing": { en: "Importing...", cs: "Importuje se..." },
  "dashboard.openDoc": { en: "OPEN DOCUMENT", cs: "OTEVŘÍT DOKUMENT" },
  "dashboard.authPrompt": { en: "Please sign in to view and manage your documents.", cs: "Pro zobrazení a správu dokumentů se prosím přihlaste." },
  "dashboard.loading": { en: "Loading documents...", cs: "Načítání dokumentů..." },
  "dashboard.noDocs": { en: "No documents yet", cs: "Zatím žádné dokumenty" },
  "dashboard.noDocsDesc": { en: "Create your first document or import a Word file to begin writing.", cs: "Vytvořte svůj první dokument nebo importujte soubor Word." },
  "dashboard.deleteModalTitle": { en: "Delete Document", cs: "Smazat dokument" },
  "dashboard.deleteModalText": { en: "Are you sure you want to delete this document? This action cannot be undone.", cs: "Opravdu chcete smazat tento dokument? Tuto akci nelze vrátit zpět." },
  "dashboard.cancel": { en: "Cancel", cs: "Zrušit" },
  "dashboard.delete": { en: "Delete", cs: "Smazat" },
  "dashboard.untitled": { en: "Untitled Document", cs: "Bez názvu" },
  "dashboard.updatedAt": { en: "Updated", cs: "Aktualizováno" },

  // Editor
  "editor.back": { en: "Back to Dashboard", cs: "Zpět na přehled" },
  "editor.saving": { en: "Saving...", cs: "Ukládá se..." },
  "editor.saved": { en: "All changes saved", cs: "Všechny změny uloženy" },
  "editor.export": { en: "Export", cs: "Exportovat" },
  "editor.aiAssistant": { en: "AI Assistant", cs: "AI Asistent" },
  "editor.wordCount": { en: "words", cs: "slov" },
  "editor.charCount": { en: "characters", cs: "znaků" },
  "editor.untitled": { en: "Untitled Document", cs: "Bez názvu" },

  // Footer features
  "footer.secureTitle": { en: "Secure by design", cs: "Bezpečné od základu" },
  "footer.secureDesc": { en: "Row-level security ensures only you can read your documents.", cs: "Zabezpečení na úrovni řádků zajišťuje, že své dokumenty můžete číst pouze vy." },
  "footer.fastTitle": { en: "Lightning fast", cs: "Bleskurychlé" },
  "footer.fastDesc": { en: "Native performance in the browser, powered by TipTap and Vite.", cs: "Nativní výkon v prohlížeči poháněný technologiemi TipTap a Vite." },
  "footer.syncedTitle": { en: "Always synced", cs: "Vždy synchronizováno" },
  "footer.syncedDesc": { en: "Debounced autosave means you never lose a keystroke.", cs: "Automatické ukládání zajišťuje, že nepřijdete o jediný úhoz." },
};

type LanguageContextType = {
  language: Language;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
  t: (key: string, params?: Record<string, string>) => string;
};

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>(() => {
    const saved = localStorage.getItem("tachys_lang");
    return (saved === "cs" || saved === "en") ? saved : "en";
  });

  useEffect(() => {
    localStorage.setItem("tachys_lang", language);
  }, [language]);

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
  };

  const toggleLanguage = () => {
    setLanguageState((prev) => (prev === "en" ? "cs" : "en"));
  };

  const t = (key: string, params?: Record<string, string>): string => {
    const item = translations[key];
    if (!item) return key;
    let text = item[language] || item.en || key;
    if (params) {
      Object.entries(params).forEach(([k, v]) => {
        text = text.replace(new RegExp(`{${k}}`, "g"), v);
      });
    }
    return text;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, toggleLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return context;
}
