import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Clipboard,
  ClipboardCheck,
  Download,
  RefreshCw,
  Loader2,
  Sparkles,
  AlertCircle,
  X,
  Upload
} from "lucide-react";
import { SiInstagram } from "react-icons/si";
import { apiRequest } from "@/lib/queryClient";

type ProcessingStage = "idle" | "processing" | "complete" | "error";

interface ConverterToolProps {
  converterRef?: React.RefObject<HTMLDivElement>;
}

export default function ConverterTool({ converterRef }: ConverterToolProps) {
  const [url, setUrl] = useState("");
  const [transcript, setTranscript] = useState("");
  const [stage, setStage] = useState<ProcessingStage>("idle");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [inputMode, setInputMode] = useState<"url" | "file">("url");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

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

  const handleFileDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    const file = event.dataTransfer.files?.[0];
    if (file && file.type.startsWith('video/')) {
      setSelectedFile(file);
      setError("");
    } else {
      setError("Please drop a valid video file");
    }
  };

  const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
  };

  const clearFile = () => {
    setSelectedFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && file.type.startsWith('video/')) {
      setSelectedFile(file);
      setError("");
    } else {
      setError("Please select a valid video file");
    }
  };

  const handleClear = () => {
    setUrl("");
    inputRef.current?.focus();
  };

  const handleSubmit = async () => {
    if (inputMode === "url") {
      if (!url.trim()) {
        setError("Please enter an Instagram Reel URL");
        return;
      }

      if (!validateInstagramUrl(url)) {
        setError("Please enter a valid Instagram Reel URL");
        return;
      }
    } else {
      if (!selectedFile) {
        setError("Please select a video file to transcribe");
        return;
      }

      // Validate file type
      if (!selectedFile.type.startsWith('video/')) {
        setError("Please select a valid video file");
        return;
      }

      // Validate file size (max 100MB)
      if (selectedFile.size > 100 * 1024 * 1024) {
        setError("File size must be less than 100MB");
        return;
      }
    }

    setError("");
    setStage("processing");

    try {
      let response: Response;

      if (inputMode === "url") {
        response = await apiRequest("POST", "/api/transcribe", { url: url.trim() });
      } else {
        // For file upload, we'll need to create a FormData
        const formData = new FormData();
        if (selectedFile) {
          formData.append('video', selectedFile);
        }

        response = await fetch('/api/transcribe', {
          method: 'POST',
          body: formData,
        });
      }

      const data = await response.json();

      if (data.error) {
        throw new Error(data.error);
      }

      setTranscript(data.transcript);
      setStage("complete");
    } catch (err) {
      console.error("Transcription error:", err);
      const message = err instanceof Error ? err.message : "Failed to transcribe. Please try again.";
      setError(message);
      setStage("error");
    }
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(transcript);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([transcript], { type: "text/plain" });
    const downloadUrl = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = downloadUrl;
    a.download = "transcript.txt";
    a.click();
    URL.revokeObjectURL(downloadUrl);
  };

  const handleReset = () => {
    setUrl("");
    setTranscript("");
    setStage("idle");
    setError("");
    inputRef.current?.focus();
  };

  const isProcessing = stage === "processing";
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
                  Convert Video to Text
                </h2>
                <p className="text-muted-foreground">
                  Upload a video file or paste an Instagram Reel link
                </p>
              </div>

              <Tabs value={inputMode} onValueChange={(value) => setInputMode(value as "url" | "file")} className="w-full">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="url">Instagram URL</TabsTrigger>
                  <TabsTrigger value="file">Upload Video</TabsTrigger>
                </TabsList>

                <TabsContent value="url" className="space-y-3 mt-4">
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
                          onClick={() => setUrl("")}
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
                  <p className="text-sm text-muted-foreground">
                    Paste a link to any public Instagram Reel
                  </p>
                </TabsContent>

                <TabsContent value="file" className="space-y-3 mt-4">
                  <div
                    className="border-2 border-dashed border-muted-foreground/25 rounded-lg p-8 text-center hover:border-muted-foreground/50 transition-colors cursor-pointer"
                    onDrop={handleFileDrop}
                    onDragOver={handleDragOver}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="video/*"
                      onChange={handleFileSelect}
                      className="hidden"
                    />
                    <Upload className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                    {selectedFile ? (
                      <div className="space-y-2">
                        <p className="font-medium">{selectedFile.name}</p>
                        <p className="text-sm text-muted-foreground">
                          {(selectedFile.size / (1024 * 1024)).toFixed(1)} MB
                        </p>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            clearFile();
                          }}
                        >
                          Remove
                        </Button>
                      </div>
                    ) : (
                      <div>
                        <p className="font-medium mb-1">Drop your video here or click to browse</p>
                        <p className="text-sm text-muted-foreground">
                          Supports MP4, MOV, AVI, and other video formats (max 100MB)
                        </p>
                      </div>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Upload a video file directly for transcription
                  </p>
                </TabsContent>
              </Tabs>

              {error && (
                <div className="flex items-center gap-2 text-destructive text-sm">
                  <AlertCircle className="h-4 w-4" />
                  <span data-testid="text-error">{error}</span>
                </div>
              )}

              <Button
                onClick={handleSubmit}
                disabled={isProcessing || (inputMode === "url" ? !url.trim() : !selectedFile)}
                className="w-full h-14 text-base gap-2"
                data-testid="button-convert"
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" />
                    Processing... This may take a minute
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
                  <Progress value={undefined} className="h-2" />
                  <p className="text-sm text-center text-muted-foreground">
                    Downloading, extracting audio, and transcribing...
                  </p>
                </div>
              )}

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
