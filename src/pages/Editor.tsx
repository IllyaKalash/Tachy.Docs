import { useEffect, useState, useRef, useCallback } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Table } from "@tiptap/extension-table";
import { TableRow } from "@tiptap/extension-table-row";
import { TableCell } from "@tiptap/extension-table-cell";
import { TableHeader } from "@tiptap/extension-table-header";
import { Link as LinkExt } from "@tiptap/extension-link";
import { TextAlign } from "@tiptap/extension-text-align";
import { Underline } from "@tiptap/extension-underline";
import { TextStyle } from "@tiptap/extension-text-style";
import { Color } from "@tiptap/extension-color";
import { Highlight } from "@tiptap/extension-highlight";
import { FontSize } from "../lib/FontSize";
import { CustomImage } from "../lib/CustomImage";
import { useAuth } from "../components/AuthProvider";
import { useTheme } from "../components/ThemeProvider";
import { doc, getDoc, setDoc, deleteDoc } from "firebase/firestore";
import { getDb, initFirebase } from "../lib/firebase";
import { 
  ArrowLeft, Download, Upload, Check, 
  Bold, Italic, Underline as UnderlineIcon,
  Heading1, Heading2, List, ListOrdered,
  AlignLeft, AlignCenter, AlignRight,
  Image as ImageIcon, Type, Loader2,
  Sun, Moon,
  Table as TableIcon,
  Undo, Redo, ChevronDown, Trash2, AlertTriangle, X,
  Baseline, Highlighter, RotateCcw
} from "lucide-react";

import { cn } from "../lib/utils";
import { prepareHtmlForDocx } from "../lib/docxUtils";
import { exportElementToPdf } from "../lib/pdfUtils";

type SaveState = "saved" | "saving" | "error";

// Google Docs standard color matrix
const GOOGLE_DOCS_TEXT_COLORS = [
  ["#000000", "#434343", "#666666", "#999999", "#b7b7b7", "#cccccc", "#d9d9d9", "#efefef", "#f3f3f3", "#ffffff"],
  ["#990000", "#b45f06", "#bf9000", "#274e13", "#0c343d", "#073763", "#1155cc", "#20124d", "#4c1130", "#741b47"],
  ["#cc0000", "#e69138", "#f1c232", "#38761d", "#134f5c", "#0b5394", "#3c78d8", "#351c75", "#741b47", "#a64d79"],
  ["#ea4335", "#f6b26b", "#ffd966", "#6aa84f", "#45818e", "#3d85c6", "#4285f4", "#674ea7", "#a64d79", "#c27ba0"],
  ["#e06666", "#f9cb9c", "#ffe599", "#93c47d", "#76a5af", "#6fa8dc", "#6d9eeb", "#8e7cc3", "#c27ba0", "#ead1dc"],
  ["#f4cccc", "#fce5cd", "#fff2cc", "#d9ead3", "#d0e0e3", "#cfe2f3", "#c9daf8", "#d9d2e9", "#ead1dc", "#d5a6bd"],
];

const GOOGLE_DOCS_HIGHLIGHT_COLORS = [
  ["#fef08a", "#fde047", "#eab308", "#ca8a04"], // Yellow
  ["#bbf7d0", "#86efac", "#22c55e", "#16a34a"], // Green
  ["#a5f3fc", "#67e8f9", "#06b6d4", "#0891b2"], // Cyan
  ["#bfdbfe", "#93c5fd", "#3b82f6", "#1d4ed8"], // Blue
  ["#e9d5ff", "#d8b4fe", "#a855f7", "#7c3aed"], // Purple
  ["#fbcfe8", "#f472b6", "#ec4899", "#db2777"], // Pink
  ["#fecaca", "#f87171", "#ef4444", "#dc2626"], // Red
  ["#fed7aa", "#fb923c", "#f97316", "#ea580c"], // Orange
  ["#f1f5f9", "#e2e8f0", "#cbd5e1", "#94a3b8"], // Slate / Gray
];

export function Editor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [saveState, setSaveState] = useState<SaveState>("saved");
  const [loading, setLoading] = useState(true);
  const [isExportingDocx, setIsExportingDocx] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [isImportingDocx, setIsImportingDocx] = useState(false);
  const docxInputRef = useRef<HTMLInputElement>(null);

  const handleImportDocx = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editor) return;
    e.target.value = "";
    setIsImportingDocx(true);
    try {
      const mammothModule = await import("mammoth");
      const mammoth = (mammothModule as any).default || mammothModule;
      const arrayBuffer = await file.arrayBuffer();
      const result = await mammoth.convertToHtml({ arrayBuffer });
      const htmlContent = result.value || "<p></p>";
      editor.commands.setContent(htmlContent);
      triggerAutosave();
    } catch (err) {
      console.error("Import failed:", err);
      alert("Failed to import DOCX file.");
    } finally {
      setIsImportingDocx(false);
    }
  };
  const [showTableMenu, setShowTableMenu] = useState(false);
  const [showTextColorPicker, setShowTextColorPicker] = useState(false);
  const [showHighlightPicker, setShowHighlightPicker] = useState(false);
  const [customTextColor, setCustomTextColor] = useState("#000000");
  const [customHighlightColor, setCustomHighlightColor] = useState("#fef08a");
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [docStats, setDocStats] = useState({ words: 0, chars: 0, pages: 1 });
  const [pageCutLines, setPageCutLines] = useState<number[]>([]);
  const [pageCount, setPageCount] = useState(1);
  
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const printRef = useRef<HTMLDivElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const tableMenuRef = useRef<HTMLDivElement>(null);
  const textColorMenuRef = useRef<HTMLDivElement>(null);
  const highlightMenuRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef(title);
  titleRef.current = title;

  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        link: false,
        underline: false,
      }),
      Table.configure({ resizable: true }),
      TableRow,
      TableHeader,
      TableCell,
      CustomImage.configure({
        inline: true,
        allowBase64: true,
      }),
      LinkExt.configure({ openOnClick: false }),
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      Underline,
      TextStyle,
      Color,
      Highlight.configure({ multicolor: true }),
      FontSize,
    ] as any[],
    content: "",
    onUpdate: () => {
      triggerAutosave();
    }
  });

  const updateDocStats = useCallback(() => {
    if (!editor || editor.isDestroyed) return;
    const text = editor.getText();
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    const chars = text.length;

    if (!printRef.current) {
      setDocStats({ words, chars, pages: 1 });
      setPageCutLines([]);
      setPageCount(1);
      return;
    }

    const pmEl = printRef.current.querySelector(".ProseMirror") as HTMLElement;
    if (!pmEl) {
      setDocStats({ words, chars, pages: 1 });
      setPageCutLines([]);
      setPageCount(1);
      return;
    }

    // Standard A4 aspect ratio height calculation based on sheet width
    const articleWidth = printRef.current.clientWidth || 800;
    const pxPrintableHeight = Math.max(650, Math.round(articleWidth * 1.3));
    const articleTop = printRef.current.getBoundingClientRect().top;
    const children = Array.from(pmEl.children) as HTMLElement[];

    const elementBoxes = children.map((c) => {
      const rect = c.getBoundingClientRect();
      return {
        top: Math.round(rect.top - articleTop),
        bottom: Math.round(rect.bottom - articleTop),
        height: Math.round(rect.height),
      };
    });

    const totalDocHeight = printRef.current.scrollHeight || pmEl.scrollHeight || 400;
    const cuts: number[] = [];
    let currentY = 56; // start offset

    while (currentY + pxPrintableHeight < totalDocHeight - 30) {
      let targetCut = currentY + pxPrintableHeight;

      // Smart boundary check: avoid cutting in the middle of headers/images/short elements
      const intersecting = elementBoxes.find(
        (b) => b.top < targetCut && b.bottom > targetCut && b.height < pxPrintableHeight * 0.8
      );
      if (intersecting && intersecting.top > currentY + 60) {
        targetCut = intersecting.top - 8;
      }

      if (targetCut <= currentY + 50) {
        targetCut = currentY + pxPrintableHeight;
      }

      cuts.push(targetCut);
      currentY = targetCut;
    }

    const pages = cuts.length + 1;
    setPageCutLines(cuts);
    setPageCount(pages);
    setDocStats({ words, chars, pages });
  }, [editor]);

  // Handle editor updates for stats
  useEffect(() => {
    if (!editor || editor.isDestroyed) return;
    const handleUpdate = () => {
      updateDocStats();
    };
    editor.on("update", handleUpdate);
    return () => {
      editor.off("update", handleUpdate);
    };
  }, [editor, updateDocStats]);

  // Close menus when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (tableMenuRef.current && !tableMenuRef.current.contains(target)) {
        setShowTableMenu(false);
      }
      if (textColorMenuRef.current && !textColorMenuRef.current.contains(target)) {
        setShowTextColorPicker(false);
      }
      if (highlightMenuRef.current && !highlightMenuRef.current.contains(target)) {
        setShowHighlightPicker(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const saveDocument = useCallback(async () => {
    if (!id || !user || !editor || editor.isDestroyed) return;
    setSaveState("saving");
    try {
      await initFirebase();
      const db = getDb();
      if (!db) return;
      const content = editor.getJSON();
      const currentTitle = titleRef.current;
      const docRef = doc(db, "documents", id);
      await setDoc(docRef, {
        userId: user.uid,
        title: currentTitle,
        content: JSON.stringify(content),
        updatedAt: new Date().toISOString()
      }, { merge: true });
      setSaveState("saved");
    } catch (e) {
      console.error("Save failed:", e);
      setSaveState("error");
    }
  }, [id, user, editor]);

  const triggerAutosave = useCallback(() => {
    setSaveState("saving");
    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    
    saveTimeoutRef.current = setTimeout(() => {
      saveDocument();
    }, 1200);
  }, [saveDocument]);

  useEffect(() => {
    let isMounted = true;
    async function load() {
      if (!id || !user) return;
      try {
        await initFirebase();
        const db = getDb();
        if (!db) return;
        const docRef = doc(db, "documents", id);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data();
          if (!isMounted) return;
          setTitle(data.title || "");
          if (editor && !editor.isDestroyed && data.content) {
            try {
              const content = typeof data.content === 'string' && data.content.startsWith('{') 
                ? JSON.parse(data.content) 
                : data.content;
              editor.commands.setContent(content);
            } catch (e) {
              editor.commands.setContent(data.content);
            }
            editor.commands.focus('end');
          }
        }
      } catch (e) {
        console.error(e);
      } finally {
        if (isMounted) {
          setLoading(false);
          if (editor && !editor.isDestroyed) {
            setTimeout(() => {
              editor.commands.focus('end');
              updateDocStats();
            }, 50);
          }
        }
      }
    }
    if (editor && !editor.isDestroyed) load();
    return () => { isMounted = false; };
  }, [id, editor, user]);

  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newTitle = e.target.value;
    setTitle(newTitle);
    titleRef.current = newTitle;
    triggerAutosave();
  };

  const exportDocx = async () => {
    if (!editor || isExportingDocx) return;
    setIsExportingDocx(true);
    try {
      const htmlToDocxModule = await import("@turbodocx/html-to-docx");
      const htmlToDocx = ((htmlToDocxModule as any).default || htmlToDocxModule) as (html: string) => Promise<Blob | ArrayBuffer | any>;
      const rawHtml = editor.getHTML();
      const processedHtml = await prepareHtmlForDocx(rawHtml);
      const output = await htmlToDocx(processedHtml);
      const finalBlob = output instanceof Blob ? output : new Blob([output], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
      const url = URL.createObjectURL(finalBlob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${title || "document"}.docx`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      console.error("Docx export failed", e);
      alert("Failed to export DOCX: " + (e instanceof Error ? e.message : String(e)));
    } finally {
      setIsExportingDocx(false);
    }
  };

  const exportPdf = async () => {
    if (!printRef.current || isExportingPdf) return;
    setIsExportingPdf(true);
    try {
      if (editor) {
        editor.commands.blur();
      }
      await exportElementToPdf(printRef.current, `${title || "document"}.pdf`);
    } catch (e) {
      console.error("PDF export failed", e);
      alert("Failed to export PDF: " + (e instanceof Error ? e.message : String(e)));
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleDeleteCurrentDoc = async () => {
    if (!id || !user) return;
    setIsDeleting(true);
    setDeleteError(null);
    try {
      await initFirebase();
      const db = getDb();
      if (!db) throw new Error("Database not initialized");
      await deleteDoc(doc(db, "documents", id));
      navigate("/dashboard");
    } catch (e) {
      console.error("Failed to delete document", e);
      setDeleteError(e instanceof Error ? e.message : "Failed to delete document.");
      setIsDeleting(false);
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editor) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result;
      if (typeof result === "string") {
        editor.chain().focus().setImage({ src: result }).run();
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg)] text-[var(--muted)]">
        <div className="flex flex-col items-center gap-3">
          <Loader2 size={24} className="animate-spin text-[var(--azure)]" />
          <span className="text-xs font-bold uppercase tracking-widest">Opening Document...</span>
        </div>
      </div>
    );
  }

  const isTableActive = editor?.isActive("table");

  return (
    <div className="h-screen flex flex-col bg-[var(--bg)] overflow-hidden transition-colors">
      {/* Top Header */}
      <header className="h-14 border-b border-[var(--border)] bg-[var(--panel-solid)] flex items-center justify-between px-4 shrink-0 z-20 transition-colors print:hidden">
        <div className="flex items-center gap-3 flex-1 min-w-0 pr-4">
          <Link 
            to="/dashboard" 
            aria-label="Back to dashboard"
            className="w-8 h-8 rounded-full border border-[var(--border)] bg-[var(--panel-subtle)] text-[var(--text)] flex items-center justify-center hover:border-[var(--azure)]/50 transition-colors shrink-0 shadow-xs"
          >
            <ArrowLeft size={16} />
          </Link>
          <div className="flex flex-col min-w-0 flex-1 max-w-md">
            <input 
              type="text" 
              value={title} 
              onChange={handleTitleChange} 
              placeholder="Untitled Document"
              className="font-bold text-sm bg-transparent border-none outline-none text-[var(--text)] placeholder:text-[var(--muted)] focus:ring-0 truncate"
            />
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">


          <div className="flex items-center gap-2 text-[10px] uppercase tracking-widest font-bold text-[var(--muted)] pl-1">
            {saveState === "saved" && <><Check size={14} className="text-emerald-500" /> <span className="hidden md:inline">Saved</span></>}
            {saveState === "saving" && <><span className="w-2 h-2 rounded-full bg-[var(--azure)] animate-pulse" /> <span className="hidden md:inline">Saving...</span></>}
            {saveState === "error" && <span className="text-red-500">Save error</span>}
          </div>

          <button 
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="w-8 h-8 rounded-full border border-[var(--border)] bg-[var(--panel-subtle)] text-[var(--text)] flex items-center justify-center text-xs hover:border-[var(--azure)]/50 transition-colors shadow-sm cursor-pointer"
          >
            {theme === "dark" ? <Sun size={15} className="text-white" /> : <Moon size={15} className="text-[var(--violet)]" />}
          </button>
        </div>
      </header>

      <div className="flex-grow flex overflow-hidden min-h-0">
        <main className="flex-1 flex flex-col bg-[var(--bg)] relative overflow-hidden min-h-0">
          {/* Toolbar */}
          {editor && (
            <div className="flex items-center gap-2 sm:gap-3 px-4 sm:px-8 py-2 bg-[var(--panel)] border-b border-[var(--border)] print:hidden flex-wrap shrink-0 z-30 transition-colors">
              <input 
                type="file" 
                accept="image/*" 
                className="hidden" 
                ref={imageInputRef}
                onChange={handleImageUpload}
              />
              
              {/* History: Undo / Redo */}
              <div className="flex items-center gap-1 border-r border-[var(--border)] pr-2">
                <ToolbarBtn 
                  active={false} 
                  onClick={() => editor.chain().focus().undo().run()} 
                  title="Undo (Ctrl+Z)"
                >
                  <Undo size={15} />
                </ToolbarBtn>
                <ToolbarBtn 
                  active={false} 
                  onClick={() => editor.chain().focus().redo().run()} 
                  title="Redo (Ctrl+Y)"
                >
                  <Redo size={15} />
                </ToolbarBtn>
              </div>

              {/* Text Formatting */}
              <div className="flex items-center gap-1 border-r border-[var(--border)] pr-2">
                <ToolbarBtn active={editor.isActive('bold')} onClick={() => editor.chain().focus().toggleBold().run()} title="Bold (Ctrl+B)">
                  <Bold size={15} />
                </ToolbarBtn>
                <ToolbarBtn active={editor.isActive('italic')} onClick={() => editor.chain().focus().toggleItalic().run()} title="Italic (Ctrl+I)">
                  <Italic size={15} />
                </ToolbarBtn>
                <ToolbarBtn active={editor.isActive('underline')} onClick={() => editor.chain().focus().toggleUnderline().run()} title="Underline (Ctrl+U)">
                  <UnderlineIcon size={15} />
                </ToolbarBtn>

                {/* Text Color Dropdown */}
                <div className="relative flex items-center" ref={textColorMenuRef}>
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      setShowTextColorPicker(!showTextColorPicker);
                      setShowHighlightPicker(false);
                      setShowTableMenu(false);
                    }}
                    title="Text color"
                    className={cn(
                      "p-1.5 sm:p-2 rounded-md transition-colors flex items-center gap-0.5 cursor-pointer",
                      showTextColorPicker ? "bg-[var(--text)]/10 text-[var(--azure)]" : "hover:bg-[var(--text)]/5 text-[var(--muted)] hover:text-[var(--text)]"
                    )}
                  >
                    <div className="flex flex-col items-center justify-center">
                      <Baseline size={15} />
                      <div 
                        className="w-3.5 h-1 rounded-full mt-0.5 shadow-2xs" 
                        style={{ backgroundColor: editor.getAttributes('textStyle').color || '#0f172a' }} 
                      />
                    </div>
                    <ChevronDown size={11} className="opacity-70" />
                  </button>

                  {showTextColorPicker && (
                    <div 
                      className="absolute top-full left-0 mt-1.5 w-64 bg-[var(--panel-solid)] border border-[var(--border)] rounded-2xl shadow-2xl p-3 z-50 animate-in fade-in zoom-in-95 duration-100 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-[var(--muted)] uppercase tracking-wider">Text color</span>
                        <button
                          type="button"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => {
                            editor.chain().focus().unsetColor().run();
                            setShowTextColorPicker(false);
                          }}
                          className="text-[11px] text-[var(--muted)] hover:text-[var(--text)] flex items-center gap-1 px-1.5 py-0.5 rounded hover:bg-[var(--text)]/5 transition-colors cursor-pointer"
                        >
                          <RotateCcw size={11} />
                          <span>Default</span>
                        </button>
                      </div>

                      {/* Standard Google Docs Swatches Matrix */}
                      <div className="space-y-1">
                        {GOOGLE_DOCS_TEXT_COLORS.map((row, rIdx) => (
                          <div key={`color-row-${rIdx}`} className="flex items-center justify-between gap-1">
                            {row.map((color, cIdx) => {
                              const activeColor = editor.getAttributes('textStyle').color;
                              const isSelected = activeColor && activeColor.toLowerCase() === color.toLowerCase();
                              return (
                                <button
                                  key={`txt-col-${rIdx}-${cIdx}-${color}`}
                                  type="button"
                                  onMouseDown={(e) => e.preventDefault()}
                                  onClick={() => {
                                    editor.chain().focus().setColor(color).run();
                                    setShowTextColorPicker(false);
                                  }}
                                  title={color}
                                  className={cn(
                                    "w-5 h-5 rounded-full border border-black/15 dark:border-white/15 transition-transform hover:scale-120 flex items-center justify-center cursor-pointer",
                                    isSelected ? "ring-2 ring-[var(--azure)] ring-offset-1 ring-offset-[var(--panel-solid)]" : ""
                                  )}
                                  style={{ backgroundColor: color }}
                                >
                                  {isSelected && (
                                    <Check size={11} className={['#ffffff', '#efefef', '#f3f3f3', '#d9d9d9', '#f4cccc', '#fce5cd', '#fff2cc', '#d9ead3', '#d0e0e3', '#cfe2f3', '#c9daf8', '#d9d2e9', '#ead1dc', '#d5a6bd'].includes(color) ? 'text-black' : 'text-white'} />
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        ))}
                      </div>

                      {/* Custom Color Input */}
                      <div className="pt-2 border-t border-[var(--border)] flex items-center justify-between gap-2">
                        <span className="text-[11px] text-[var(--muted)]">Custom:</span>
                        <div className="flex items-center gap-2">
                          <input
                            type="color"
                            value={editor.getAttributes('textStyle').color || customTextColor}
                            onChange={(e) => {
                              setCustomTextColor(e.target.value);
                              editor.chain().focus().setColor(e.target.value).run();
                            }}
                            className="w-7 h-7 rounded-lg border border-[var(--border)] p-0.5 cursor-pointer bg-transparent"
                          />
                          <input
                            type="text"
                            value={customTextColor}
                            onChange={(e) => setCustomTextColor(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" && customTextColor) {
                                editor.chain().focus().setColor(customTextColor).run();
                                setShowTextColorPicker(false);
                              }
                            }}
                            placeholder="#000000"
                            className="w-20 px-2 py-1 text-xs font-mono rounded-lg bg-[var(--panel-subtle)] border border-[var(--border)] text-[var(--text)] outline-none focus:border-[var(--azure)]"
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Highlight Color Dropdown */}
                <div className="relative flex items-center" ref={highlightMenuRef}>
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      setShowHighlightPicker(!showHighlightPicker);
                      setShowTextColorPicker(false);
                      setShowTableMenu(false);
                    }}
                    title="Highlight color"
                    className={cn(
                      "p-1.5 sm:p-2 rounded-md transition-colors flex items-center gap-0.5 cursor-pointer",
                      showHighlightPicker || editor.isActive('highlight') ? "bg-[var(--text)]/10 text-[var(--azure)]" : "hover:bg-[var(--text)]/5 text-[var(--muted)] hover:text-[var(--text)]"
                    )}
                  >
                    <div className="flex flex-col items-center justify-center">
                      <Highlighter size={15} />
                      <div 
                        className="w-3.5 h-1 rounded-full mt-0.5 shadow-2xs" 
                        style={{ 
                          backgroundColor: editor.isActive('highlight') ? (editor.getAttributes('highlight').color || '#fef08a') : 'transparent', 
                          border: editor.isActive('highlight') ? 'none' : '1px solid currentColor' 
                        }} 
                      />
                    </div>
                    <ChevronDown size={11} className="opacity-70" />
                  </button>

                  {showHighlightPicker && (
                    <div 
                      className="absolute top-full left-0 mt-1.5 w-60 bg-[var(--panel-solid)] border border-[var(--border)] rounded-2xl shadow-2xl p-3 z-50 animate-in fade-in zoom-in-95 duration-100 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-[var(--muted)] uppercase tracking-wider">Highlight color</span>
                        <button
                          type="button"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => {
                            (editor.chain().focus() as any).unsetHighlight().run();
                            setShowHighlightPicker(false);
                          }}
                          className="text-[11px] text-[var(--muted)] hover:text-[var(--text)] flex items-center gap-1 px-1.5 py-0.5 rounded hover:bg-[var(--text)]/5 transition-colors cursor-pointer"
                        >
                          <RotateCcw size={11} />
                          <span>None</span>
                        </button>
                      </div>

                      {/* Highlight Palette Grid */}
                      <div className="grid grid-cols-4 gap-2">
                        {GOOGLE_DOCS_HIGHLIGHT_COLORS.flat().map((color, idx) => {
                          const isSelected = editor.isActive('highlight', { color }) || (editor.isActive('highlight') && editor.getAttributes('highlight').color?.toLowerCase() === color.toLowerCase());
                          return (
                            <button
                              key={`hl-${color}-${idx}`}
                              type="button"
                              onMouseDown={(e) => e.preventDefault()}
                              onClick={() => {
                                (editor.chain().focus() as any).toggleHighlight({ color }).run();
                                setShowHighlightPicker(false);
                              }}
                              title={color}
                              className={cn(
                                "h-6 rounded-lg border border-black/10 dark:border-white/10 transition-transform hover:scale-105 flex items-center justify-center cursor-pointer shadow-2xs",
                                isSelected ? "ring-2 ring-[var(--azure)] ring-offset-1 ring-offset-[var(--panel-solid)]" : ""
                              )}
                              style={{ backgroundColor: color }}
                            >
                              {isSelected && <Check size={12} className="text-black/80" />}
                            </button>
                          );
                        })}
                      </div>

                      {/* Custom Highlight Color */}
                      <div className="pt-2 border-t border-[var(--border)] flex items-center justify-between gap-2">
                        <span className="text-[11px] text-[var(--muted)]">Custom:</span>
                        <div className="flex items-center gap-2">
                          <input
                            type="color"
                            value={customHighlightColor}
                            onChange={(e) => {
                              setCustomHighlightColor(e.target.value);
                              (editor.chain().focus() as any).toggleHighlight({ color: e.target.value }).run();
                            }}
                            className="w-7 h-7 rounded-lg border border-[var(--border)] p-0.5 cursor-pointer bg-transparent"
                          />
                          <input
                            type="text"
                            value={customHighlightColor}
                            onChange={(e) => setCustomHighlightColor(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" && customHighlightColor) {
                                (editor.chain().focus() as any).toggleHighlight({ color: customHighlightColor }).run();
                                setShowHighlightPicker(false);
                              }
                            }}
                            placeholder="#fef08a"
                            className="w-20 px-2 py-1 text-xs font-mono rounded-lg bg-[var(--panel-subtle)] border border-[var(--border)] text-[var(--text)] outline-none focus:border-[var(--azure)]"
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Font size */}
              <div className="flex items-center gap-1.5 border-r border-[var(--border)] pr-2 px-1">
                <Type size={15} className="text-[var(--muted)]" />
                <input
                  type="number"
                  min="8"
                  max="72"
                  className="w-13 bg-[var(--panel-subtle)] border border-[var(--border)] rounded px-1.5 py-0.5 text-xs text-[var(--text)] outline-none focus:border-[var(--azure)] transition-colors"
                  placeholder="16"
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val) {
                      editor.chain().focus().setFontSize(`${val}px`).run();
                    } else {
                      editor.chain().focus().unsetFontSize().run();
                    }
                  }}
                />
              </div>
              
              {/* Headings */}
              <div className="flex items-center gap-1 border-r border-[var(--border)] pr-2 px-1">
                <ToolbarBtn active={editor.isActive('heading', { level: 1 })} onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()} title="Heading 1">
                  <Heading1 size={15} />
                </ToolbarBtn>
                <ToolbarBtn active={editor.isActive('heading', { level: 2 })} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} title="Heading 2">
                  <Heading2 size={15} />
                </ToolbarBtn>
              </div>
              
              {/* Lists */}
              <div className="flex items-center gap-1 border-r border-[var(--border)] pr-2 px-1">
                <ToolbarBtn active={editor.isActive('bulletList')} onClick={() => editor.chain().focus().toggleBulletList().run()} title="Bullet list">
                  <List size={15} />
                </ToolbarBtn>
                <ToolbarBtn active={editor.isActive('orderedList')} onClick={() => editor.chain().focus().toggleOrderedList().run()} title="Numbered list">
                  <ListOrdered size={15} />
                </ToolbarBtn>
              </div>
              
              {/* Alignments */}
              <div className="flex items-center gap-1 border-r border-[var(--border)] pr-2 px-1">
                <ToolbarBtn active={editor.isActive({ textAlign: 'left' })} onClick={() => editor.chain().focus().setTextAlign('left').run()} title="Align left">
                  <AlignLeft size={15} />
                </ToolbarBtn>
                <ToolbarBtn active={editor.isActive({ textAlign: 'center' })} onClick={() => editor.chain().focus().setTextAlign('center').run()} title="Align center">
                  <AlignCenter size={15} />
                </ToolbarBtn>
                <ToolbarBtn active={editor.isActive({ textAlign: 'right' })} onClick={() => editor.chain().focus().setTextAlign('right').run()} title="Align right">
                  <AlignRight size={15} />
                </ToolbarBtn>
              </div>

              {/* Table Controls */}
              <div className="relative flex items-center gap-1 border-r border-[var(--border)] pr-2 px-1" ref={tableMenuRef}>
                <ToolbarBtn 
                  active={isTableActive || showTableMenu} 
                  onClick={() => {
                    if (!isTableActive) {
                      editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run();
                    } else {
                      setShowTableMenu(!showTableMenu);
                    }
                  }} 
                  title={isTableActive ? "Table operations" : "Insert 3×3 table"}
                >
                  <div className="flex items-center gap-0.5">
                    <TableIcon size={15} />
                    {isTableActive && <ChevronDown size={12} />}
                  </div>
                </ToolbarBtn>

                {showTableMenu && isTableActive && (
                  <div 
                    onMouseDown={(e) => e.preventDefault()}
                    className="absolute top-full left-0 mt-1 w-44 bg-[var(--panel-solid)] border border-[var(--border)] rounded-xl shadow-xl p-1.5 z-50 flex flex-col gap-0.5 text-xs text-[var(--text)]"
                  >
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => { editor.chain().focus().addRowBefore().run(); setShowTableMenu(false); }}
                      className="px-2.5 py-1.5 text-left rounded-lg hover:bg-[var(--text)]/5 flex items-center justify-between cursor-pointer"
                    >
                      <span>Insert row above</span>
                    </button>
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => { editor.chain().focus().addRowAfter().run(); setShowTableMenu(false); }}
                      className="px-2.5 py-1.5 text-left rounded-lg hover:bg-[var(--text)]/5 flex items-center justify-between cursor-pointer"
                    >
                      <span>Insert row below</span>
                    </button>
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => { editor.chain().focus().addColumnBefore().run(); setShowTableMenu(false); }}
                      className="px-2.5 py-1.5 text-left rounded-lg hover:bg-[var(--text)]/5 flex items-center justify-between cursor-pointer"
                    >
                      <span>Insert col left</span>
                    </button>
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => { editor.chain().focus().addColumnAfter().run(); setShowTableMenu(false); }}
                      className="px-2.5 py-1.5 text-left rounded-lg hover:bg-[var(--text)]/5 flex items-center justify-between cursor-pointer"
                    >
                      <span>Insert col right</span>
                    </button>
                    <div className="h-px bg-[var(--border)] my-1" />
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => { editor.chain().focus().deleteRow().run(); setShowTableMenu(false); }}
                      className="px-2.5 py-1.5 text-left rounded-lg hover:bg-red-500/10 text-red-500 cursor-pointer"
                    >
                      Delete row
                    </button>
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => { editor.chain().focus().deleteColumn().run(); setShowTableMenu(false); }}
                      className="px-2.5 py-1.5 text-left rounded-lg hover:bg-red-500/10 text-red-500 cursor-pointer"
                    >
                      Delete column
                    </button>
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => { editor.chain().focus().deleteTable().run(); setShowTableMenu(false); }}
                      className="px-2.5 py-1.5 text-left rounded-lg hover:bg-red-500/10 text-red-500 font-bold cursor-pointer"
                    >
                      Delete table
                    </button>
                  </div>
                )}
              </div>



              {/* Media */}
              <div className="flex items-center gap-1 px-1">
                <ToolbarBtn active={editor.isActive('image')} onClick={() => imageInputRef.current?.click()} title="Insert image">
                  <ImageIcon size={15} />
                </ToolbarBtn>
              </div>
            </div>
          )}

          {/* Editor Content Canvas */}
          <div className="flex-grow overflow-auto min-h-0 bg-[var(--bg)] p-4 sm:p-8 md:p-12 transition-colors print:p-0 print:bg-white">
            <div className="max-w-4xl w-full mx-auto">
              <article 
                ref={printRef}
                className="relative z-10 w-full min-h-[720px] transition-all duration-200 bg-white text-[#0f172a] shadow-[0_1px_3px_rgba(0,0,0,0.1),0_4px_20px_rgba(0,0,0,0.06)] border border-[#e2e8f0] dark:border-zinc-800 rounded-sm p-8 sm:p-14 md:p-16 print:shadow-none print:border-none print:m-0 print:p-0"
              >
                {/* Visual Page Boundary & Cut Markers */}
                {pageCutLines.map((cutY, idx) => (
                  <div
                    key={`page-marker-${idx}`}
                    className="absolute left-0 right-0 pointer-events-none select-none z-20 print:hidden -translate-y-1/2 flex items-center justify-between px-2"
                    style={{ top: `${cutY}px` }}
                  >
                    {/* Left dashed guideline */}
                    <div className="h-0 flex-1 border-t-2 border-dashed border-[var(--azure)]/40" />
                    
                    {/* Centered Page Marker Badge */}
                    <div className="mx-3 px-3 py-0.5 rounded-full bg-white border border-[#cbd5e1] shadow-xs flex items-center gap-1.5 pointer-events-auto">
                      <span className="w-1.5 h-1.5 rounded-full bg-[var(--azure)]" />
                      <span className="text-[10px] font-mono font-bold text-[#64748b] tracking-wider uppercase">
                        Page {idx + 2}
                      </span>
                    </div>

                    {/* Right dashed guideline */}
                    <div className="h-0 flex-1 border-t-2 border-dashed border-[var(--azure)]/40" />
                  </div>
                ))}

                {editor && (
                  <EditorContent 
                    editor={editor} 
                    className="prose prose-sm sm:prose-base max-w-none outline-none focus:outline-none font-ui relative z-10 text-[#0f172a]"
                  />
                )}
              </article>
            </div>
          </div>
        </main>
        
        {/* Sidebar / Aside */}
        <aside className="hidden lg:flex w-[280px] shrink-0 border-l border-[var(--border)] bg-[var(--panel-solid)] flex-col print:hidden transition-colors">
          <div className="p-6 space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-[var(--muted)] uppercase tracking-widest">Document Info</h3>
            </div>

            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-xs text-[var(--muted)]">Format</span>
                <span className="text-xs font-mono font-bold bg-[var(--azure)]/20 px-2 py-0.5 rounded text-[var(--azure)]">T-JSON</span>
              </div>
              <div className="pt-2 border-t border-[var(--border)] space-y-2">
                <div className="flex justify-between items-center text-xs text-[var(--muted)]">
                  <span>Pages</span>
                  <span className="font-mono font-bold text-[var(--text)]">{pageCount}</span>
                </div>
                <div className="flex justify-between items-center text-xs text-[var(--muted)]">
                  <span>Words</span>
                  <span className="font-mono font-bold text-[var(--text)]">{docStats.words}</span>
                </div>
                <div className="flex justify-between items-center text-xs text-[var(--muted)]">
                  <span>Characters</span>
                  <span className="font-mono font-bold text-[var(--text)]">{docStats.chars}</span>
                </div>
              </div>
            </div>
          </div>
          
          <div className="mt-auto p-6 bg-[var(--panel-subtle)] border-t border-[var(--border)] space-y-2.5 transition-colors">
            <h4 className="text-[10px] font-bold text-[var(--muted)] uppercase tracking-wider mb-2">Export Options</h4>
            <div className="grid grid-cols-2 gap-2">
              <button 
                onClick={exportPdf}
                disabled={isExportingPdf}
                className="py-2.5 px-3 bg-[var(--panel-solid)] border border-[var(--border)] rounded-xl text-xs font-bold text-[var(--text)] hover:border-[var(--azure)]/60 hover:text-[var(--azure)] transition-all disabled:opacity-50 flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
              >
                {isExportingPdf ? (
                  <>
                    <Loader2 size={13} className="animate-spin" />
                    <span>PDF...</span>
                  </>
                ) : (
                  <>
                    <Download size={13} />
                    <span>PDF</span>
                  </>
                )}
              </button>

              <button 
                onClick={exportDocx}
                disabled={isExportingDocx}
                className="py-2.5 px-3 bg-[var(--panel-solid)] border border-[var(--border)] rounded-xl text-xs font-bold text-[var(--text)] hover:border-[var(--azure)]/60 hover:text-[var(--azure)] transition-all disabled:opacity-50 flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
              >
                {isExportingDocx ? (
                  <>
                    <Loader2 size={13} className="animate-spin" />
                    <span>Word...</span>
                  </>
                ) : (
                  <>
                    <Download size={13} />
                    <span>DOCX</span>
                  </>
                )}
              </button>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => {
                  setDeleteError(null);
                  setShowDeleteModal(true);
                }}
                className="w-full py-2 rounded-xl text-xs font-bold text-red-500 hover:bg-red-500/10 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Trash2 size={13} />
                Delete document
              </button>
            </div>
          </div>
        </aside>
      </div>

      {/* Delete Document Modal */}
      {showDeleteModal && (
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
                onClick={() => setShowDeleteModal(false)}
                disabled={isDeleting}
                className="text-[var(--muted)] hover:text-[var(--text)] p-1 rounded-lg"
              >
                <X size={18} />
              </button>
            </div>

            <p className="text-sm text-[var(--muted)] leading-relaxed">
              Are you sure you want to delete <strong className="text-[var(--text)] font-semibold">"{title || "Untitled Document"}"</strong>? This will permanently remove the document from your account.
            </p>

            {deleteError && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-xs text-red-500">
                {deleteError}
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowDeleteModal(false)}
                disabled={isDeleting}
                className="px-4 py-2 text-xs font-bold rounded-full border border-[var(--border)] text-[var(--text)] hover:bg-[var(--text)]/5 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteCurrentDoc}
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
      
      <style dangerouslySetInnerHTML={{__html: `
        .ProseMirror { 
          outline: none; 
          color: #0f172a;
        }
        .ProseMirror mark {
          border-radius: 2px;
          padding: 1px 3px;
          color: inherit;
        }
        .ProseMirror img {
          max-width: 100%;
          height: auto;
          border-radius: 8px;
          margin: 1rem 0;
        }
        .ProseMirror table {
          border-collapse: collapse;
          margin: 1.5rem 0;
          overflow: hidden;
          table-layout: fixed;
          width: 100%;
        }
        .ProseMirror td, .ProseMirror th {
          min-width: 1em;
          border: 1px solid #cbd5e1;
          padding: 8px 12px;
          vertical-align: top;
          box-sizing: border-box;
          position: relative;
          color: #0f172a;
        }
        .ProseMirror th {
          font-weight: bold;
          text-align: left;
          background-color: #f8fafc;
          color: #0f172a;
        }
        .ProseMirror .selectedCell:after {
          z-index: 2;
          position: absolute;
          content: "";
          left: 0; right: 0; top: 0; bottom: 0;
          background: rgba(59, 130, 246, 0.15);
          pointer-events: none;
        }
        .ProseMirror p.is-editor-empty:first-child::before {
          content: attr(data-placeholder);
          float: left;
          color: #94a3b8;
          pointer-events: none;
          height: 0;
        }
        @media print {
          @page { margin: 2cm; }
          body { background: white; }
          header, aside, .print\\:hidden { display: none !important; }
        }
      `}} />
    </div>
  );
}

function ToolbarBtn({ active, onClick, children, title }: { active: boolean, onClick: () => void, children: React.ReactNode, title?: string }) {
  return (
    <button
      onClick={onClick}
      title={title}
      className={cn(
        "p-1.5 sm:p-2 rounded-md transition-colors cursor-pointer",
        active ? "bg-[var(--text)]/10 font-bold text-[var(--azure)]" : "hover:bg-[var(--text)]/5 text-[var(--muted)] hover:text-[var(--text)]"
      )}
    >
      {children}
    </button>
  );
}
