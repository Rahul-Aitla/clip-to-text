import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { 
  Clipboard, 
  ClipboardCheck, 
  Download, 
  RefreshCw, 
  Loader2, 
  Sparkles,
  AlertCircle,
  X
} from "lucide-react";
import { SiInstagram } from "react-icons/si";

type ProcessingStage = "idle" | "downloading" | "extracting" | "transcribing" | "complete" | "error";

interface ConverterToolProps {
  converterRef?: React.RefObject<HTMLDivElement>;
}

export function ConverterTool({ converterRef }: ConverterToolProps) {
  const [url, setUrl] = useState("");
  const [transcript, setTranscript] = useState("");
  const [stage, setStage] = useState<ProcessingStage>("idle");
  const [progress, setProgress] = useState(0);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const stageMessages: Record<ProcessingStage, string> = {
    idle: "",
    downloading: "Downloading reel...",
    extracting: "Extracting audio...",
    transcribing: "Transcribing audio...",
    complete: "Transcription complete!",
    error: "Something went wrong"
  };

  const validateInstagramUrl = (input: string): boolean => {
    const patterns = [
      /instagram\.com\/reel\//i,
      /instagram\.com\/reels\//i,
      /instagram\.com\/p\//i,
      /instagr\.am\//i
    ];
    return patterns.some(pattern => pattern.test(input));
  };

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      setUrl(text);
      inputRef.current?.focus();
    } catch (err) {
      console.log("Paste failed:", err);
    }
  };

  const handleClear = () => {
    setUrl("");
    inputRef.current?.focus();
  };

  const handleSubmit = async () => {
    if (!url.trim()) {
      setError("Please enter an Instagram Reel URL");
      return;
    }

    if (!validateInstagramUrl(url)) {
      setError("Please enter a valid Instagram Reel URL");
      return;
    }

    setError("");
    setStage("downloading");
    setProgress(0);

    // todo: remove mock functionality - simulated processing
    const stages: ProcessingStage[] = ["downloading", "extracting", "transcribing"];
    for (let i = 0; i < stages.length; i++) {
      setStage(stages[i]);
      for (let p = 0; p <= 100; p += 10) {
        await new Promise(r => setTimeout(r, 100));
        setProgress(Math.round((i * 100 + p) / 3));
      }
    }

    // todo: remove mock functionality - sample transcript
    setTranscript(`Hey everyone! Welcome back to my channel. Today I'm going to share with you five productivity tips that have completely changed my life.

First tip: Start your morning with intention. Don't just scroll through your phone the moment you wake up. Instead, take a few minutes to set your goals for the day.

Second tip: Use the two-minute rule. If something takes less than two minutes, do it right now. Don't add it to your to-do list.

Third tip: Time blocking is your best friend. Schedule specific blocks of time for different tasks throughout your day.

Fourth tip: Learn to say no. Your time is valuable, and you can't do everything.

Fifth and final tip: Review your day before bed. What went well? What could be improved? This reflection helps you grow.

That's it for today! If you found this helpful, make sure to like, follow, and share with someone who needs to hear this. See you in the next one!`);

    setStage("complete");
    setProgress(100);
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(transcript);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([transcript], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "transcript.txt";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleReset = () => {
    setUrl("");
    setTranscript("");
    setStage("idle");
    setProgress(0);
    setError("");
    inputRef.current?.focus();
  };

  const isProcessing = ["downloading", "extracting", "transcribing"].includes(stage);
  const showOutput = stage === "complete" && transcript;

  return (
    <section ref={converterRef} className="py-16 md:py-24 px-4">
      <div className="max-w-3xl mx-auto">
        <Card className="p-6 md:p-10">
          {!showOutput ? (
            <div className="space-y-6">
              <div className="text-center space-y-2">
                <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-gradient-to-br from-primary/20 to-accent/20 mb-2">
                  <SiInstagram className="h-7 w-7" />
                </div>
                <h2 className="text-2xl md:text-3xl font-semibold">
                  Paste Your Reel Link
                </h2>
                <p className="text-muted-foreground">
                  Works with any public Instagram Reel
                </p>
              </div>

              <div className="space-y-3">
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Input
                      ref={inputRef}
                      type="url"
                      placeholder="https://www.instagram.com/reel/..."
                      value={url}
                      onChange={(e) => setUrl(e.target.value)}
                      disabled={isProcessing}
                      className="h-14 text-base pr-10"
                      data-testid="input-reel-url"
                    />
                    {url && !isProcessing && (
                      <button
                        onClick={handleClear}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                        data-testid="button-clear-input"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                  <Button
                    variant="outline"
                    onClick={handlePaste}
                    disabled={isProcessing}
                    className="h-14 px-4"
                    data-testid="button-paste"
                  >
                    <Clipboard className="h-5 w-5" />
                  </Button>
                </div>

                {error && (
                  <div className="flex items-center gap-2 text-destructive text-sm">
                    <AlertCircle className="h-4 w-4" />
                    <span data-testid="text-error">{error}</span>
                  </div>
                )}

                <Button
                  onClick={handleSubmit}
                  disabled={isProcessing || !url.trim()}
                  className="w-full h-14 text-base gap-2"
                  data-testid="button-convert"
                >
                  {isProcessing ? (
                    <>
                      <Loader2 className="h-5 w-5 animate-spin" />
                      {stageMessages[stage]}
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-5 w-5" />
                      Convert to Text
                    </>
                  )}
                </Button>

                {isProcessing && (
                  <div className="space-y-2">
                    <Progress value={progress} className="h-2" />
                    <p className="text-sm text-center text-muted-foreground">
                      {stageMessages[stage]} ({progress}%)
                    </p>
                  </div>
                )}
              </div>

              <p className="text-xs text-center text-muted-foreground">
                Supported formats: Instagram Reels, IGTV, Posts with video
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <h2 className="text-xl md:text-2xl font-semibold">
                  Your Transcript
                </h2>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleCopy}
                    className="gap-2"
                    data-testid="button-copy"
                  >
                    {copied ? (
                      <>
                        <ClipboardCheck className="h-4 w-4" />
                        Copied!
                      </>
                    ) : (
                      <>
                        <Clipboard className="h-4 w-4" />
                        Copy
                      </>
                    )}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleDownload}
                    className="gap-2"
                    data-testid="button-download"
                  >
                    <Download className="h-4 w-4" />
                    Download
                  </Button>
                </div>
              </div>

              <div className="bg-muted/50 rounded-lg p-4 md:p-6 min-h-[300px] max-h-[500px] overflow-y-auto">
                <pre className="font-mono text-sm leading-loose whitespace-pre-wrap" data-testid="text-transcript">
                  {transcript}
                </pre>
              </div>

              <Button
                onClick={handleReset}
                variant="outline"
                className="w-full gap-2"
                data-testid="button-new-conversion"
              >
                <RefreshCw className="h-4 w-4" />
                Convert Another Reel
              </Button>
            </div>
          )}
        </Card>
      </div>
    </section>
  );
}
