import { AssemblyAI } from "assemblyai";
import { exec } from "child_process";
import { promisify } from "util";
import * as fs from "fs";
import * as path from "path";
import * as os from "os";

const execAsync = promisify(exec);

const client = new AssemblyAI({
  apiKey: process.env.ASSEMBLYAI_API_KEY || "",
});

interface InstagramVideoInfo {
  videoUrl: string;
  title?: string;
}

async function extractInstagramVideoUrl(reelUrl: string): Promise<InstagramVideoInfo> {
  const methods = [
    () => extractViaEmbed(reelUrl),
    () => extractViaHtmlScraping(reelUrl),
  ];

  let lastError: Error | null = null;

  for (const method of methods) {
    try {
      const result = await method();
      if (result.videoUrl) {
        return result;
      }
    } catch (error) {
      console.error("Extraction method failed:", error);
      lastError = error instanceof Error ? error : new Error(String(error));
    }
  }

  throw lastError || new Error("Could not extract video URL from Instagram. The reel may be private or restricted.");
}

async function extractViaEmbed(reelUrl: string): Promise<InstagramVideoInfo> {
  const cleanUrl = reelUrl.split("?")[0];
  const embedUrl = `${cleanUrl}embed/`;
  
  const response = await fetch(embedUrl, {
    headers: {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    },
  });

  if (!response.ok) {
    throw new Error(`Embed request failed: ${response.status}`);
  }

  const html = await response.text();
  
  const videoUrlMatch = html.match(/"video_url":"([^"]+)"/);
  if (videoUrlMatch) {
    const videoUrl = videoUrlMatch[1]
      .replace(/\\u0026/g, "&")
      .replace(/\\\//g, "/");
    return { videoUrl };
  }

  const srcMatch = html.match(/<video[^>]*src="([^"]+)"/);
  if (srcMatch) {
    return { videoUrl: srcMatch[1].replace(/&amp;/g, "&") };
  }

  throw new Error("Could not find video URL in embed page");
}

async function extractViaHtmlScraping(reelUrl: string): Promise<InstagramVideoInfo> {
  const response = await fetch(reelUrl, {
    headers: {
      "User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.0 Mobile/15E148 Safari/604.1",
      "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      "Accept-Language": "en-US,en;q=0.9",
    },
    redirect: "follow",
  });

  if (!response.ok) {
    throw new Error(`HTML scraping failed: ${response.status}`);
  }

  const html = await response.text();
  
  const patterns = [
    /"video_url":"([^"]+)"/,
    /<meta property="og:video" content="([^"]+)"/,
    /<meta property="og:video:secure_url" content="([^"]+)"/,
    /video_versions.*?"url":"([^"]+)"/,
  ];

  for (const pattern of patterns) {
    const match = html.match(pattern);
    if (match) {
      const videoUrl = match[1]
        .replace(/\\u0026/g, "&")
        .replace(/\\\//g, "/")
        .replace(/&amp;/g, "&");
      return { videoUrl };
    }
  }

  if (html.includes("Login") || html.includes("log in")) {
    throw new Error("Instagram requires login to view this content. Please ensure the reel is public.");
  }

  throw new Error("Could not extract video URL from Instagram page");
}


async function downloadVideo(videoUrl: string): Promise<string> {
  const tempDir = os.tmpdir();
  const videoPath = path.join(tempDir, `reel_${Date.now()}.mp4`);

  const response = await fetch(videoUrl, {
    headers: {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to download video: ${response.status}`);
  }

  const buffer = await response.arrayBuffer();
  fs.writeFileSync(videoPath, Buffer.from(buffer));

  return videoPath;
}

async function extractAudio(videoPath: string): Promise<string> {
  const audioPath = videoPath.replace(".mp4", ".mp3");
  
  await execAsync(`ffmpeg -i "${videoPath}" -vn -acodec libmp3lame -q:a 2 "${audioPath}" -y`);
  
  return audioPath;
}

async function transcribeAudio(audioPath: string): Promise<string> {
  const audioBuffer = fs.readFileSync(audioPath);
  
  const uploadUrl = await client.files.upload(audioBuffer);
  
  const transcript = await client.transcripts.transcribe({
    audio: uploadUrl,
    language_detection: true,
  });

  if (transcript.status === "error") {
    throw new Error(`Transcription failed: ${transcript.error}`);
  }

  return transcript.text || "";
}

function cleanup(...filePaths: string[]) {
  for (const filePath of filePaths) {
    try {
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    } catch (error) {
      console.error(`Failed to cleanup file ${filePath}:`, error);
    }
  }
}

export async function transcribeInstagramReel(reelUrl: string): Promise<{ transcript: string; title?: string }> {
  if (!process.env.ASSEMBLYAI_API_KEY) {
    throw new Error("ASSEMBLYAI_API_KEY is not configured");
  }

  let videoPath = "";
  let audioPath = "";

  try {
    const { videoUrl, title } = await extractInstagramVideoUrl(reelUrl);
    
    videoPath = await downloadVideo(videoUrl);
    
    audioPath = await extractAudio(videoPath);
    
    const transcript = await transcribeAudio(audioPath);

    return { transcript, title };
  } finally {
    cleanup(videoPath, audioPath);
  }
}
