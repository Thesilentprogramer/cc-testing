import express from "express";
import { createServer as createViteServer } from "vite";
import multer from "multer";
import { spawn } from "child_process";
import fs from "fs";
import path from "path";

const upload = multer({ dest: "uploads/" });

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Add middleware to parse json
  app.use(express.json());

  // API Route for analyzing CSV via Python
  app.post("/api/analyze", upload.single("file"), (req, res) => {
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded" });
    }

    const filePath = req.file.path;

    // Spawn python process
    const pyProcess = spawn("python3", ["analyze.py", filePath]);

    let output = "";
    let errorOutput = "";

    pyProcess.stdout.on("data", (data) => {
      output += data.toString();
    });

    pyProcess.stderr.on("data", (data) => {
      errorOutput += data.toString();
    });

    pyProcess.on("close", (code) => {
      // Clean up the uploaded file
      fs.unlink(filePath, (err) => {
        if (err) console.error("Failed to delete temp file:", err);
      });

      if (code !== 0) {
        console.error("Python script exited with code", code, errorOutput);
        return res.status(500).json({ error: "Data analysis failed", details: errorOutput });
      }

      try {
        const result = JSON.parse(output);
        res.json(result);
      } catch (e) {
        console.error("Failed to parse Python output", e);
        res.status(500).json({ error: "Invalid response from analysis script" });
      }
    });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
