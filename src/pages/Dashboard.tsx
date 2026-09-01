import { useEffect, useState, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Header } from "../components/Header";
import { FileText, Plus, Trash2, Clock, Upload, Loader2, AlertTriangle, X } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { useAuth } from "../components/AuthProvider";
import { useLanguage } from "../components/LanguageProvider";
import { collection, query, where, getDocs, doc, setDoc, deleteDoc } from "firebase/firestore";
import { getDb, initFirebase } from "../lib/firebase";

type DocumentMeta = {
  id: string;
  title: string;
  updatedAt: string;
};

export function Dashboard() {
  const [documents, setDocuments] = useState<DocumentMeta[]>([]);
  const [loading, setLoading] = useState(true);
  const [isImporting, setIsImporting] = useState(false);
  const [docToDelete, setDocToDelete] = useState<DocumentMeta | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { user, loading: authLoading, signInWithGoogle } = useAuth();
  const { t } = useLanguage();

  
  useEffect(() => {
    if (!authLoading) {
      if (user) {
        fetchDocuments();
      } else {
        setDocuments([]);
        setLoading(false);
      }
    }
  }, [user, authLoading]);

  const fetchDocuments = async () => {
    if (!user) return;
    try {
      await initFirebase();
      const db = getDb();
      if (!db) return;
      const q = query(collection(db, "documents"), where("userId", "==", user.uid));
      const querySnapshot = await getDocs(q);
      const docs: DocumentMeta[] = [];
      querySnapshot.forEach((docSnap) => {
        const data = docSnap.data();
        docs.push({
          id: docSnap.id,
          title: data.title,
          updatedAt: data.updatedAt
        });
      });
      docs.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
      setDocuments(docs);
    } catch (e) {
      console.error("Failed to fetch documents", e);
    } finally {
      setLoading(false);
    }
  };

  const createNew = async () => {
    if (!user) return signInWithGoogle();
    
    try {
      await initFirebase();
      const db = getDb();
      const newDocRef = doc(collection(db, "documents"));
      const id = newDocRef.id;
      const newDoc = {
        userId: user.uid,
        title: "Untitled Document",
        content: JSON.stringify({ type: "doc", content: [{ type: "paragraph" }] }),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      
      await setDoc(doc(db, "documents", id), newDoc);
      navigate(`/editor/${id}`);
    } catch (e) {
      console.error("Failed to create document", e);
    }
  };

  const handleImportDocx = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!user) return signInWithGoogle();
    
    const file = e.target.files?.[0];
    if (!file) return;

    e.target.value = ""; // Reset input
    setIsImporting(true);

    try {
      // Dynamic import to keep initial bundle light and fast
      const mammothModule = await import("mammoth");
      const mammoth = (mammothModule as any).default || mammothModule;
      const arrayBuffer = await file.arrayBuffer();
      const result = await mammoth.convertToHtml({ arrayBuffer });
      const htmlContent = result.value || "<p></p>";

      await initFirebase();
      const db = getDb();
      const newDocRef = doc(collection(db, "documents"));
      const id = newDocRef.id;
      const newDoc = {
        userId: user.uid,
        title: file.name.replace(/\.docx?$/i, ""),
        content: htmlContent,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      await setDoc(doc(db, "documents", id), newDoc);
      navigate(`/editor/${id}`);
    } catch (err) {
      console.error("Import failed:", err);
      alert("Failed to import DOCX file.");
    } finally {
      setIsImporting(false);
    }
  };

  const handleDeleteClick = (docMeta: DocumentMeta, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDeleteError(null);
    setDocToDelete(docMeta);
  };

  const confirmDelete = async () => {
    if (!docToDelete) return;
    setIsDeleting(true);
    setDeleteError(null);
    try {
      await initFirebase();
      const db = getDb();
      if (!db) throw new Error("Database not initialized");
      await deleteDoc(doc(db, "documents", docToDelete.id));
      setDocuments(prev => prev.filter(d => d.id !== docToDelete.id));
      setDocToDelete(null);
    } catch (e) {
      console.error("Failed to delete document", e);
      setDeleteError(e instanceof Error ? e.message : "Failed to delete document. Please try again.");
    } finally {
      setIsDeleting(false);
    }
  };

  if (authLoading) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  }

  if (!user) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <main className="flex-1 flex flex-col items-center justify-center px-6 py-12 text-center">
          <h1 className="text-4xl font-brand font-black tracking-tighter mb-4 text-[var(--text)]">{t("dashboard.welcome")}</h1>
          <p className="text-[var(--muted)] mb-8 max-w-md">{t("dashboard.authPrompt")}</p>
          <button 
            onClick={signInWithGoogle}
            className="bg-gradient-to-r from-[var(--azure)] to-[var(--violet)] text-white px-8 py-3 rounded-full font-bold text-sm shadow-lg hover:brightness-110 transition-all"
          >
            {t("header.signIn")}
          </button>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      
      <main className="flex-1 px-6 py-12 w-full max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <h1 className="text-4xl font-brand font-black tracking-tighter text-[var(--text)]">{t("dashboard.myDocs")}</h1>
          <div className="flex items-center gap-3">
            <input 
              type="file" 
              accept=".docx" 
              className="hidden" 
              ref={fileInputRef}
              onChange={handleImportDocx}
            />
            <button 
              onClick={() => fileInputRef.current?.click()}
              disabled={isImporting}
              className="flex items-center gap-2 bg-[var(--panel)] border border-[var(--border)] text-[var(--text)] px-6 py-3 rounded-full font-bold hover:bg-[var(--text)]/5 transition-all text-sm shadow-sm disabled:opacity-50"
            >
              {isImporting ? <Loader2 size={18} className="animate-spin" /> : <Upload size={18} />}
              {isImporting ? t("dashboard.importing") : t("dashboard.importDocxBtn")}
            </button>
            <button 
              onClick={createNew}
              className="flex items-center gap-2 bg-gradient-to-r from-[var(--azure)] to-[var(--violet)] text-white px-6 py-3 rounded-full font-bold shadow-[0_4px_15px_rgba(106,63,245,0.3)] hover:brightness-110 transition-all text-sm"
            >
              <Plus size={18} />
              {t("dashboard.newDocBtn")}
            </button>
          </div>
        </div>

        {loading ? (
          <div className="text-[var(--muted)]">{t("dashboard.loading")}</div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {documents.length === 0 && (
              <div className="col-span-full py-12 text-center text-[var(--muted)] border border-dashed border-[var(--border)] rounded-[var(--radius)]">
                {t("dashboard.noDocsDesc")}
              </div>
            )}
            
            {documents.map(docItem => (
              <Link 
                key={docItem.id} 
                to={`/editor/${docItem.id}`}
                className="group flex flex-col bg-[var(--panel-solid)] border border-[var(--border)] p-6 rounded-[22px] hover:border-[var(--azure)]/50 transition-all relative shadow-sm hover:shadow-md cursor-pointer"
              >
                <div className="flex items-start gap-4 mb-4">
                  <div className="w-12 h-12 flex items-center justify-center bg-gradient-to-br from-[var(--azure)]/10 to-[var(--violet)]/10 border border-[var(--azure)]/30 rounded-xl text-[var(--azure)] shrink-0">
                    <FileText size={24} />
                  </div>
                  <div className="flex-1 pt-1 min-w-0">
                    <h3 className="font-bold text-lg leading-tight truncate pr-2 text-[var(--text)]">{docItem.title || t("dashboard.untitled")}</h3>
                    <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-widest font-bold text-[var(--muted)] mt-2">
                      <Clock size={12} />
                      {docItem.updatedAt ? `${formatDistanceToNow(new Date(docItem.updatedAt))}` : ""}
                    </div>
                  </div>
                </div>
                
                <div className="mt-auto flex justify-between items-center pt-4 border-t border-[var(--border)]">
                  <span className="text-xs font-bold text-[var(--azure)] group-hover:underline">
                    {t("dashboard.openDoc")}
                  </span>
                  
                  <button 
                    type="button"
                    title="Delete document"
                    aria-label="Delete document"
                    onClick={(e) => handleDeleteClick(docItem, e)}
                    className="p-2 text-[var(--muted)] hover:text-red-500 hover:bg-red-500/10 rounded-full transition-colors relative z-10 cursor-pointer"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>

      {/* Delete Confirmation Modal */}
      {docToDelete && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-150">
          <div 
            className="bg-[var(--panel-solid)] border border-[var(--border)] rounded-[24px] max-w-md w-full p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-red-500/10 text-red-500 flex items-center justify-center">
                  <AlertTriangle size={20} />
                </div>
                <h3 className="font-bold text-base text-[var(--text)]">Delete Document</h3>
              </div>
              <button 
                onClick={() => setDocToDelete(null)}
                disabled={isDeleting}
                className="text-[var(--muted)] hover:text-[var(--text)] p-1 rounded-lg"
              >
                <X size={18} />
              </button>
            </div>

            <p className="text-sm text-[var(--muted)] leading-relaxed">
              Are you sure you want to delete <strong className="text-[var(--text)] font-semibold">"{docToDelete.title || "Untitled Document"}"</strong>? This will permanently remove the document from your account.
            </p>

            {deleteError && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-xs text-red-500">
                {deleteError}
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDocToDelete(null)}
                disabled={isDeleting}
                className="px-4 py-2 text-xs font-bold rounded-full border border-[var(--border)] text-[var(--text)] hover:bg-[var(--text)]/5 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                disabled={isDeleting}
                className="px-5 py-2 text-xs font-bold rounded-full bg-red-500 hover:bg-red-600 text-white shadow-sm transition-colors flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {isDeleting ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    Deleting...
                  </>
                ) : (
                  <>
                    <Trash2 size={14} />
                    Delete
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
