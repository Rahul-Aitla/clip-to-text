import type { Express } from "express";
import { createServer, type Server } from "http";
import { z } from "zod";
import { transcribeInstagramReel } from "./transcription";

const transcribeSchema = z.object({
  url: z.string().url().refine(
    (url) => {
      const patterns = [
        /instagram\.com\/reel\//i,
        /instagram\.com\/reels\//i,
        /instagram\.com\/p\//i,
        /instagr\.am\//i
      ];
      return patterns.some(pattern => pattern.test(url));
    },
    { message: "Please provide a valid Instagram Reel URL" }
  )
});

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  app.post("/api/transcribe", async (req, res) => {
    try {
      const validation = transcribeSchema.safeParse(req.body);
      
      if (!validation.success) {
        return res.status(400).json({ 
          error: validation.error.errors[0]?.message || "Invalid URL" 
        });
      }

      const { url } = validation.data;
      
      const result = await transcribeInstagramReel(url);
      
      res.json({
        transcript: result.transcript,
        title: result.title
      });
    } catch (error) {
      console.error("Transcription error:", error);
      
      const message = error instanceof Error ? error.message : "Failed to transcribe reel";
      
      if (message.includes("ASSEMBLYAI_API_KEY")) {
        return res.status(500).json({ 
          error: "Transcription service not configured. Please add your AssemblyAI API key." 
        });
      }
      
      if (message.includes("Could not extract video")) {
        return res.status(400).json({ 
          error: "Could not access this reel. Please make sure it's a public reel and the URL is correct." 
        });
      }
      
      res.status(500).json({ error: message });
    }
  });

  return httpServer;
}
