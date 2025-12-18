import { NextApiRequest, NextApiResponse } from 'next';
import { z } from 'zod';
import { transcribeInstagramReel, transcribeVideoFile } from '../../lib/transcription';
import formidable from 'formidable';

const urlSchema = z.object({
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

export const config = {
  api: {
    bodyParser: false,
  },
};

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    // Check if this is a file upload (multipart/form-data) or URL submission (JSON)
    const contentType = req.headers['content-type'] || '';

    if (contentType.includes('multipart/form-data')) {
      // Handle file upload
      const form = formidable({
        maxFileSize: 100 * 1024 * 1024, // 100MB
        filter: (part) => part.mimetype?.startsWith('video/') || false,
      });

      const [fields, files] = await form.parse(req as any);

      const videoFile = files.video?.[0];
      if (!videoFile) {
        return res.status(400).json({ error: 'No video file provided' });
      }

      const result = await transcribeVideoFile(videoFile.filepath);
      return res.json({
        transcript: result.transcript,
        title: result.title
      });
    } else {
      // Handle URL submission (JSON)
      let body: any;
      try {
        const chunks: Buffer[] = [];
        for await (const chunk of req) {
          chunks.push(chunk);
        }
        const rawBody = Buffer.concat(chunks).toString('utf-8');
        body = JSON.parse(rawBody);
      } catch (error) {
        return res.status(400).json({ error: 'Invalid JSON body' });
      }

      const validation = urlSchema.safeParse(body);

      if (!validation.success) {
        return res.status(400).json({ error: validation.error.errors[0]?.message || "Invalid URL" });
      }

      const { url } = validation.data;

      const result = await transcribeInstagramReel(url);

      return res.json({
        transcript: result.transcript,
        title: result.title
      });
    }
  } catch (error) {
    console.error("Transcription error:", error);

    const message = error instanceof Error ? error.message : "Failed to transcribe";

    if (message.includes("ASSEMBLYAI_API_KEY")) {
      return res.status(500).json({
        error: "Transcription service not configured. Please add your AssemblyAI API key."
      });
    }

    if (message.includes("Could not extract video") || message.includes("private") || message.includes("blocked")) {
      return res.status(400).json({
        error: "Could not access this Instagram reel. Instagram is blocking automated access. Please use the 'Upload Video' tab to transcribe the video file directly."
      });
    }

    if (message.includes("Invalid Instagram URL")) {
      return res.status(400).json({
        error: "Invalid Instagram URL. Please make sure you're using a valid Instagram Reel or Post URL."
      });
    }

    res.status(500).json({ error: `Transcription failed: ${message}` });
  }
}