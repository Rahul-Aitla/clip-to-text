import { AssemblyAI } from "assemblyai";
import { exec } from "child_process";
import { promisify } from "util";
import * as fs from "fs";
import * as path from "path";
import * as os from "os";
import puppeteer from "puppeteer";
import { instagramGetUrl } from "instagram-url-direct";
import ffmpegInstaller from "@ffmpeg-installer/ffmpeg";
import ffmpeg from "fluent-ffmpeg";

// Set ffmpeg path to use bundled binary
ffmpeg.setFfmpegPath(ffmpegInstaller.path);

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
    () => extractViaInstagramUrlDirect(reelUrl),
    () => extractViaOEmbed(reelUrl),
    () => extractViaEmbed(reelUrl),
    () => extractViaHtmlScraping(reelUrl),
  ];

  let lastError: Error | null = null;

  for (const method of methods) {
    try {
      const result = await method();
      if (result.videoUrl) {
        console.log("Successfully extracted video URL");
        return result;
      }
    } catch (error) {
      console.error("Extraction method failed:", error);
      lastError = error instanceof Error ? error : new Error(String(error));
    }
    // Add delay between methods to avoid rate limiting
    await new Promise(resolve => setTimeout(resolve, 1000));
  }

  throw lastError || new Error("Could not extract video URL from Instagram. The reel may be private, deleted, or Instagram's anti-bot measures are blocking access. Try uploading the video file directly instead.");
}

async function extractViaInstagramUrlDirect(reelUrl: string): Promise<InstagramVideoInfo> {
  try {
    console.log("Attempting extraction via instagram-url-direct...");
    
    // The instagram-url-direct package returns direct URLs for Instagram posts
    const result = await instagramGetUrl(reelUrl);
    
    if (result && result.url_list && result.url_list.length > 0) {
      // Get the highest quality video URL (usually the first one)
      const videoUrl = result.url_list[0];
      console.log("Successfully extracted video URL via instagram-url-direct");
      
      // Extract title from caption if available
      const title = result.post_info?.caption ? 
        result.post_info.caption.substring(0, 100) : 
        `Post by ${result.post_info?.owner_username || 'unknown'}`;
      
      return { 
        videoUrl,
        title
      };
    }
    
    throw new Error("No video URLs found in response");
  } catch (error) {
    console.error('instagram-url-direct extraction failed:', error);
    throw error;
  }
}

async function extractViaOEmbed(reelUrl: string): Promise<InstagramVideoInfo> {
  try {
    // Instagram's official oEmbed endpoint  
    const oembedUrl = `https://graph.instagram.com/oembed?url=${encodeURIComponent(reelUrl)}`;
    
    const response = await fetch(oembedUrl, {
      headers: {
        "User-Agent": "TelegramBot (like TwitterBot)",
        "Accept": "application/json",
      },
    });

    if (response.ok) {
      const data = await response.json();
      if (data.thumbnail_url) {
        // Extract video URL from thumbnail URL pattern
        // Instagram video URLs often follow a similar pattern to thumbnail URLs
        const videoUrl = data.thumbnail_url.replace(/\/t51\.2885-15\//, '/v/');
        return { videoUrl, title: data.title };
      }
    }
  } catch (error) {
    console.error('oEmbed extraction failed:', error);
  }

  // Try direct oEmbed without token
  try {
    const oembedUrl = `https://www.instagram.com/p/oembed/?url=${encodeURIComponent(reelUrl)}`;
    const response = await fetch(oembedUrl, {
      headers: {
        "User-Agent": "TelegramBot (like TwitterBot)",
        "Accept": "application/json",
      },
    });

    if (response.ok) {
      const data = await response.json();
      if (data.thumbnail_url || data.html) {
        // Try to extract video URL from HTML
        const html = data.html || '';
        const videoMatch = html.match(/src="([^"]*\.mp4[^"]*)"/i);
        if (videoMatch) {
          return { videoUrl: videoMatch[1], title: data.title };
        }
      }
    }
  } catch (error) {
    console.error('Direct oEmbed extraction failed:', error);
  }

  throw new Error("oEmbed extraction failed");
}

async function extractViaPuppeteer(reelUrl: string): Promise<InstagramVideoInfo> {
  let browser;
  try {
    browser = await puppeteer.launch({
      headless: true,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-accelerated-2d-canvas',
        '--no-first-run',
        '--no-zygote',
        '--single-process',
        '--disable-gpu',
        '--disable-web-security',
        '--disable-features=VizDisplayCompositor'
      ]
    });

    const page = await browser.newPage();

    // Set user agent to look like TelegramBot (which Instagram allows)
    await page.setUserAgent('Mozilla/5.0 (compatible; TelegramBot/1.0; +https://telegram.org/bot)');

    // Set extra HTTP headers to appear more legitimate
    await page.setExtraHTTPHeaders({
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
      'Accept-Language': 'en-US,en;q=0.9',
      'Accept-Encoding': 'gzip, deflate, br',
      'Cache-Control': 'no-cache',
      'Pragma': 'no-cache',
      'Sec-Fetch-Dest': 'document',
      'Sec-Fetch-Mode': 'navigate',
      'Sec-Fetch-Site': 'none',
      'Upgrade-Insecure-Requests': '1',
    });

    // Set viewport
    await page.setViewport({ width: 1280, height: 720 });

    // Navigate to the reel URL
    await page.goto(reelUrl, { waitUntil: 'domcontentloaded', timeout: 30000 });

    // Wait for dynamic content to load
    await new Promise(resolve => setTimeout(resolve, 3000));

    // Try to find video URL in various ways
    const videoUrl = await page.evaluate(() => {
      // Look for video elements
      const videoElements = document.querySelectorAll('video');
      for (const video of videoElements) {
        if (video.src && video.src.includes('instagram.com')) {
          return video.src;
        }
      }

      // Look for video URLs in script tags or data attributes
      const scripts = document.querySelectorAll('script');
      for (const script of scripts) {
        const content = script.textContent || '';
        const videoMatch = content.match(/"video_url":"([^"]+)"/);
        if (videoMatch) {
          return videoMatch[1].replace(/\\u0026/g, '&').replace(/\\\//g, '/');
        }
      }

      // Look for meta tags
      const metaVideo = document.querySelector('meta[property="og:video"]');
      if (metaVideo) {
        return metaVideo.getAttribute('content');
      }

      return null;
    });

    if (videoUrl) {
      return { videoUrl };
    }

    throw new Error("Could not find video URL using browser automation");

  } catch (error) {
    console.error('Puppeteer extraction failed:', error);
    throw error;
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}

async function extractViaEmbed(reelUrl: string): Promise<InstagramVideoInfo> {
  // Extract the post/reel ID from the URL
  const idMatch = reelUrl.match(/\/(reel|p)\/([^/?]+)/);
  if (!idMatch) {
    throw new Error("Invalid Instagram URL format");
  }
  const postId = idMatch[2];

  // Try different embed URL formats
  const embedUrls = [
    `https://www.instagram.com/reel/${postId}/embed/`,
    `https://www.instagram.com/p/${postId}/embed/`,
    `https://www.instagram.com/reel/${postId}/embed`,
    `https://www.instagram.com/p/${postId}/embed`
  ];

  const userAgents = [
    "Mozilla/5.0 (compatible; TelegramBot/1.0; +https://telegram.org/bot)",
    "TelegramBot (like TwitterBot)",
    "facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)",
    "Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.0 Mobile/15E148 Safari/604.1",
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
  ];

  for (const embedUrl of embedUrls) {
    for (const userAgent of userAgents) {
      try {
        const response = await fetch(embedUrl, {
          headers: {
            "User-Agent": userAgent,
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
            "Accept-Language": "en-US,en;q=0.9",
            "Accept-Encoding": "gzip, deflate, br",
            "DNT": "1",
            "Connection": "keep-alive",
            "Upgrade-Insecure-Requests": "1",
            "Referer": "https://www.instagram.com/",
          },
          redirect: "follow",
        });

        if (!response.ok) {
          if (response.status === 429) {
            await new Promise(resolve => setTimeout(resolve, 2000));
            continue;
          }
          continue; // Try next combination
        }

        const html = await response.text();

        // Look for video URLs in the embed HTML with multiple patterns
        const patterns = [
          /"video_url":"([^"]+)"/,
          /"playback_url":"([^"]+)"/,
          /<video[^>]*src="([^"]+)"/,
          /video_versions.*?"url":"([^"]+)"/,
          /"url":"([^"]*\.mp4[^"]*)"/,
        ];

        for (const pattern of patterns) {
          const match = html.match(pattern);
          if (match && match[1].includes('instagram.com')) {
            const videoUrl = match[1]
              .replace(/\\u0026/g, "&")
              .replace(/\\\//g, "/")
              .replace(/&amp;/g, "&");
            return { videoUrl };
          }
        }

        // Try next combination
        continue;

      } catch (error) {
        console.error(`Embed attempt with ${embedUrl} and user agent failed:`, error);
        continue;
      }
    }
  }

  throw new Error("Could not find video URL in embed page");
}

async function extractViaHtmlScraping(reelUrl: string): Promise<InstagramVideoInfo> {
  // Try multiple user agents to avoid bot detection
  const userAgents = [
    "Mozilla/5.0 (compatible; TelegramBot/1.0; +https://telegram.org/bot)",
    "TelegramBot (like TwitterBot)",
    "facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)",
    "Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.0 Mobile/15E148 Safari/604.1",
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
  ];

  for (const userAgent of userAgents) {
    try {
      const response = await fetch(reelUrl, {
        headers: {
          "User-Agent": userAgent,
          "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
          "Accept-Language": "en-US,en;q=0.9",
          "Accept-Encoding": "gzip, deflate, br",
          "DNT": "1",
          "Connection": "keep-alive",
          "Upgrade-Insecure-Requests": "1",
        },
        redirect: "follow",
      });

      if (!response.ok) {
        if (response.status === 429) {
          // Rate limited, wait and try again
          await new Promise(resolve => setTimeout(resolve, 2000));
          continue;
        }
        throw new Error(`HTML scraping failed: ${response.status}`);
      }

      const html = await response.text();

      // Check for more specific login indicators
      const loginIndicators = [
        "login required",
        "log in to continue",
        "sign in to continue",
        "this content is not available",
        "content not found",
        "account private",
        "sorry, this content isn't available",
        "this reel is private",
        "follow to see their posts",
        "this account is private"
      ];

      const hasLoginIndicator = loginIndicators.some(indicator =>
        html.toLowerCase().includes(indicator)
      );

      if (hasLoginIndicator) {
        // Try next user agent instead of immediately failing
        continue;
      }

      const patterns = [
        /"video_url":"([^"]+)"/,
        /"playback_url":"([^"]+)"/,
        /<meta property="og:video" content="([^"]+)"/,
        /<meta property="og:video:secure_url" content="([^"]+)"/,
        /video_versions.*?"url":"([^"]+)"/,
        /"url":"([^"]*\.mp4[^"]*)"/,
        /"content_url":"([^"]*\.mp4[^"]*)"/,
      ];

      for (const pattern of patterns) {
        const match = html.match(pattern);
        if (match && match[1].includes('instagram.com')) {
          const videoUrl = match[1]
            .replace(/\\u0026/g, "&")
            .replace(/\\\//g, "/")
            .replace(/&amp;/g, "&");
          return { videoUrl };
        }
      }

      // If we get here, try next user agent
      continue;

    } catch (error) {
      console.error(`Attempt with user agent failed:`, error);
      continue;
    }
  }

  throw new Error("Could not extract video URL from Instagram. The reel may be private, deleted, or Instagram's anti-bot measures are blocking access. Try again later or use a different reel.");
}


async function downloadVideo(videoUrl: string): Promise<string> {
  const tempDir = os.tmpdir();
  const filename = `reel_${Date.now()}.mp4`;
  const videoPath = path.join(tempDir, filename);
  
  console.log(`Downloading video to: ${videoPath}`);

  const response = await fetch(videoUrl, {
    headers: {
      "User-Agent": "TelegramBot (like TwitterBot)",
      "Accept": "video/mp4,video/*,*/*;q=0.8",
      "Accept-Language": "en-US,en;q=0.9",
      "Accept-Encoding": "identity",
      "DNT": "1",
      "Connection": "keep-alive",
      "Referer": "https://www.instagram.com/",
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to download video: ${response.status}`);
  }

  const buffer = await response.arrayBuffer();
  fs.writeFileSync(videoPath, Buffer.from(buffer));
  
  // Verify file exists and has content
  if (!fs.existsSync(videoPath)) {
    throw new Error("Failed to save video file");
  }
  
  const stats = fs.statSync(videoPath);
  console.log(`Video downloaded successfully: ${stats.size} bytes`);

  return videoPath;
}

async function extractAudio(videoPath: string): Promise<string> {
  // Verify input file exists
  if (!fs.existsSync(videoPath)) {
    throw new Error(`Video file not found: ${videoPath}`);
  }
  
  // Ensure proper file extension
  const parsedPath = path.parse(videoPath);
  const audioPath = path.join(parsedPath.dir, `${parsedPath.name}.mp3`);
  
  console.log(`Extracting audio from: ${videoPath}`);
  console.log(`Output audio path: ${audioPath}`);
  
  return new Promise((resolve, reject) => {
    ffmpeg(videoPath)
      .noVideo()
      .audioCodec('libmp3lame')
      .audioQuality(2)
      .output(audioPath)
      .on('start', (commandLine) => {
        console.log('FFmpeg command:', commandLine);
      })
      .on('end', () => {
        console.log('Audio extraction complete');
        // Verify output file exists
        if (!fs.existsSync(audioPath)) {
          reject(new Error('Audio file was not created'));
          return;
        }
        resolve(audioPath);
      })
      .on('error', (err, stdout, stderr) => {
        console.error('Audio extraction error:', err);
        console.error('FFmpeg stderr:', stderr);
        reject(new Error(`Failed to extract audio: ${err.message}`));
      })
      .run();
  });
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

export async function transcribeVideoFile(videoPath: string): Promise<{ transcript: string; title?: string }> {
  if (!process.env.ASSEMBLYAI_API_KEY) {
    throw new Error("ASSEMBLYAI_API_KEY is not configured");
  }

  // Verify the video file exists
  if (!fs.existsSync(videoPath)) {
    throw new Error(`Video file not found: ${videoPath}`);
  }

  console.log(`Starting transcription for video file: ${videoPath}`);
  
  let audioPath = "";

  try {
    audioPath = await extractAudio(videoPath);

    const transcript = await transcribeAudio(audioPath);

    return { transcript };
  } finally {
    cleanup(audioPath);
  }
}

export async function transcribeInstagramReel(reelUrl: string): Promise<{ transcript: string; title?: string }> {
  if (!process.env.ASSEMBLYAI_API_KEY) {
    throw new Error("ASSEMBLYAI_API_KEY is not configured");
  }

  console.log(`Starting transcription for Instagram reel: ${reelUrl}`);
  
  let videoPath = "";
  let audioPath = "";

  try {
    console.log('Extracting video URL from Instagram...');
    const videoInfo = await extractInstagramVideoUrl(reelUrl);
    videoPath = await downloadVideo(videoInfo.videoUrl);
    audioPath = await extractAudio(videoPath);

    const transcript = await transcribeAudio(audioPath);

    return { transcript, title: videoInfo.title };
  } finally {
    cleanup(audioPath);
    if (videoPath) {
      try {
        fs.unlinkSync(videoPath);
      } catch (error) {
        console.error("Failed to cleanup video file:", error);
      }
    }
  }
}
