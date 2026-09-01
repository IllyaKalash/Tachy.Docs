import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";

dotenv.config();

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || "";
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY || "";

let supabase: any = null;
if (SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY) {
  supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
} else {
  console.log("No Supabase config found. Using local in-memory fallback for documents.");
}

// In-memory fallback
const localDocs: any = {};

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: "50mb" }));

  // API Routes
  app.post("/api/document", async (req, res) => {
    const { id, title, content, user_id } = req.body;
    try {
      const doc = { id, title, content, user_id, updated_at: new Date().toISOString() };
      
      if (supabase) {
        const { data, error } = await supabase
          .from("documents")
          .upsert(doc)
          .select()
          .single();
        if (error) throw error;
        res.json(data);
      } else {
        localDocs[id] = doc;
        res.json(doc);
      }
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.get("/api/documents", async (req, res) => {
    const user_id = req.query.user_id;
    try {
      if (supabase) {
        let query = supabase.from("documents").select("id, title, updated_at, user_id").order("updated_at", { ascending: false });
        if (user_id) query = query.eq("user_id", user_id);
        const { data, error } = await query;
        if (error) throw error;
        res.json(data);
      } else {
        let docs = Object.values(localDocs);
        if (user_id) docs = docs.filter((d: any) => d.user_id === user_id);
        docs.sort((a: any, b: any) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime());
        res.json(docs);
      }
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.get("/api/document/:id", async (req, res) => {
    try {
      if (supabase) {
        const { data, error } = await supabase
          .from("documents")
          .select("*")
          .eq("id", req.params.id)
          .single();
        if (error) throw error;
        res.json(data);
      } else {
        const doc = localDocs[req.params.id];
        if (!doc) throw new Error("Not found");
        res.json(doc);
      }
    } catch (e: any) {
      res.status(404).json({ error: "Document not found" });
    }
  });

  app.delete("/api/document/:id", async (req, res) => {
    try {
      if (supabase) {
        const { error } = await supabase.from("documents").delete().eq("id", req.params.id);
        if (error) throw error;
        res.json({ success: true });
      } else {
        delete localDocs[req.params.id];
        res.json({ success: true });
      }
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("/firebase-applet-config.json", (req, res) => {
      res.sendFile(path.join(process.cwd(), "firebase-applet-config.json"));
    });
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
