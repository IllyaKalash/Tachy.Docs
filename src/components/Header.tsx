import { Link } from "react-router-dom";
import { Moon, Sun, LogOut, Globe } from "lucide-react";
import { useTheme } from "./ThemeProvider";
import { useAuth } from "./AuthProvider";
import { useLanguage } from "./LanguageProvider";

export function Header() {
  const { theme, toggleTheme } = useTheme();
  const { user, signInWithGoogle, logout } = useAuth();
  const { language, toggleLanguage, t } = useLanguage();

  return (
    <header className="flex items-center justify-between px-6 sm:px-8 h-16 border-b border-[var(--border)] bg-[var(--panel)] backdrop-blur-md w-full shrink-0 transition-colors">
      <Link to="/" className="flex items-center gap-2">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[var(--azure)] to-[var(--violet)] flex items-center justify-center font-bold text-white shadow-[0_0_15px_rgba(24,182,246,0.3)]">T</div>
        <h1 className="text-2xl font-black tracking-tight font-brand text-[var(--text)]">
          Tachys<span className="text-[var(--azure)]">.</span>Docs
        </h1>
      </Link>

      <div className="flex items-center gap-3 sm:gap-4">
        <button
          onClick={toggleLanguage}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-[var(--border)] bg-[var(--panel-subtle)] text-xs font-bold text-[var(--text)] hover:border-[var(--azure)]/50 transition-colors shadow-sm"
          title="Switch Language / Změnit jazyk"
        >
          <Globe size={13} className="text-[var(--azure)]" />
          <span>{language === "cs" ? "CZ" : language.toUpperCase()}</span>
        </button>
        <button 
          onClick={toggleTheme}
          aria-label="Toggle theme"
          className="w-8 h-8 rounded-full border border-[var(--border)] bg-[var(--panel-subtle)] text-[var(--text)] flex items-center justify-center text-xs hover:border-[var(--azure)]/50 transition-colors shadow-sm"
        >
          {theme === "dark" ? <Sun size={15} className="text-white" /> : <Moon size={15} className="text-[var(--violet)]" />}
        </button>
        {user ? (
          <div className="flex items-center gap-3">
            {user.photoURL ? (
              <img src={user.photoURL} alt="Profile" className="w-8 h-8 rounded-full border border-[var(--border)] object-cover" />
            ) : (
              <div className="w-8 h-8 rounded-full bg-[var(--azure)]/20 text-[var(--azure)] border border-[var(--azure)]/30 flex items-center justify-center font-bold text-xs">
                {user.email?.charAt(0).toUpperCase()}
              </div>
            )}
            <button 
              onClick={logout}
              className="w-8 h-8 rounded-full border border-[var(--border)] bg-[var(--panel-subtle)] flex items-center justify-center text-xs hover:border-red-400/50 transition-colors text-[var(--muted)] hover:text-red-500 shadow-sm"
              title={t("header.signOut")}
            >
              <LogOut size={14} />
            </button>
          </div>
        ) : (
          <button 
            onClick={signInWithGoogle}
            className="bg-gradient-to-r from-[var(--azure)] to-[var(--violet)] text-white px-5 py-2 rounded-full font-bold text-xs shadow-md hover:brightness-110 transition-all"
          >
            {t("header.signIn")}
          </button>
        )}
      </div>
    </header>
  );
}

