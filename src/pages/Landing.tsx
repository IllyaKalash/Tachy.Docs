import { Link } from "react-router-dom";
import { Header } from "../components/Header";
import { Footer } from "../components/Footer";
import { FileText, Download, Edit3 } from "lucide-react";
import { useLanguage } from "../components/LanguageProvider";

export function Landing() {
  const { t } = useLanguage();

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      
      <main className="flex-1 flex flex-col items-center justify-center px-6 pt-24 pb-12 w-full max-w-7xl mx-auto">
        <div className="relative text-center max-w-3xl mx-auto flex flex-col items-center gap-6">
          {/* Soft aura glow behind hero */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[400px] bg-gradient-to-r from-[var(--azure)] to-[var(--violet)] opacity-20 blur-[100px] rounded-full pointer-events-none" />
          
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--panel)] border border-[var(--border)] text-[10px] uppercase tracking-widest font-bold text-[var(--accent)] mb-4">
            <span className="w-2 h-2 rounded-full bg-[var(--accent)] animate-pulse" />
            {t("landing.tag")}
          </div>
          
          <h1 className="text-5xl md:text-7xl font-brand font-black tracking-tighter leading-none">
            {t("landing.titlePrefix")} <br />
            {t("landing.titlePrefix") === "Need to write?" ? "Try " : "Vyzkoušejte "} <span className="text-transparent bg-clip-text bg-gradient-to-r from-[var(--azure)] to-[var(--violet)]">{t("landing.titleHighlight")}</span>
          </h1>
          
          <p className="text-lg text-[var(--muted)] max-w-xl font-medium mt-4">
            {t("landing.subtitle")}
          </p>
          
          <div className="flex flex-col sm:flex-row items-center gap-4 mt-8">
            <Link 
              to="/dashboard"
              className="bg-gradient-to-r from-[var(--azure)] to-[var(--violet)] text-white px-8 py-3 rounded-full font-bold shadow-[0_4px_15px_rgba(24,182,246,0.3)] hover:brightness-110 transition-all w-full sm:w-auto text-center"
            >
              {t("landing.openWorkspace")}
            </Link>
          </div>
        </div>

        <div className="mt-24 grid grid-cols-1 md:grid-cols-3 gap-8 w-full">
          <div className="bg-[var(--panel-solid)] border border-[var(--border)] p-8 rounded-[22px] shadow-lg">
            <Edit3 className="text-[var(--azure)] mb-4" size={32} />
            <h3 className="font-brand font-extrabold tracking-tight text-xl mb-2">{t("landing.feat1Title")}</h3>
            <p className="text-[var(--muted)] text-sm font-medium">
              {t("landing.feat1Desc")}
            </p>
          </div>
          <div className="bg-[var(--panel-solid)] border border-[var(--border)] p-8 rounded-[22px] shadow-lg">
            <FileText className="text-[var(--violet)] mb-4" size={32} />
            <h3 className="font-brand font-extrabold tracking-tight text-xl mb-2">{t("landing.feat2Title")}</h3>
            <p className="text-[var(--muted)] text-sm font-medium">
              {t("landing.feat2Desc")}
            </p>
          </div>
          <div className="bg-[var(--panel-solid)] border border-[var(--border)] p-8 rounded-[22px] shadow-lg">
            <Download className="text-[var(--azure)] mb-4" size={32} />
            <h3 className="font-brand font-extrabold tracking-tight text-xl mb-2">{t("landing.feat3Title")}</h3>
            <p className="text-[var(--muted)] text-sm font-medium">
              {t("landing.feat3Desc")}
            </p>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}

