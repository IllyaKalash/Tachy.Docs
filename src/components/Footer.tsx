import { Link } from "react-router-dom";
import { Lock, Zap, Cloud } from "lucide-react";
import { useLanguage } from "./LanguageProvider";

export function Footer() {
  const { t } = useLanguage();

  return (
    <footer className="mt-24 border-t border-[var(--border)] pt-12 pb-8 px-6">
      <div className="max-w-7xl mx-auto flex flex-col gap-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="flex flex-col gap-3">
            <Lock className="text-[var(--azure)]" size={24} />
            <h3 className="font-brand font-bold text-lg text-[var(--text)]">{t("footer.secureTitle")}</h3>
            <p className="text-[var(--muted)] text-sm">{t("footer.secureDesc")}</p>
          </div>
          <div className="flex flex-col gap-3">
            <Zap className="text-[var(--violet)]" size={24} />
            <h3 className="font-brand font-bold text-lg text-[var(--text)]">{t("footer.fastTitle")}</h3>
            <p className="text-[var(--muted)] text-sm">{t("footer.fastDesc")}</p>
          </div>
          <div className="flex flex-col gap-3">
            <Cloud className="text-[var(--azure)]" size={24} />
            <h3 className="font-brand font-bold text-lg text-[var(--text)]">{t("footer.syncedTitle")}</h3>
            <p className="text-[var(--muted)] text-sm">{t("footer.syncedDesc")}</p>
          </div>
        </div>
        
        <div className="flex flex-col md:flex-row items-center justify-between gap-4 border-t border-[var(--border)] pt-8">
          <div className="flex items-center gap-6">
            <span className="font-brand font-bold text-lg tracking-tight text-[var(--text)]">
              Tachys<span className="text-[var(--azure)]">.</span>Docs
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
