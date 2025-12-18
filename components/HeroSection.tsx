import { Button } from "@/components/ui/button";
import { ArrowDown, Play } from "lucide-react";

interface HeroSectionProps {
  onScrollToConverter: () => void;
}

export function HeroSection({ onScrollToConverter }: HeroSectionProps) {
  return (
    <section className="relative min-h-[60vh] flex flex-col items-center justify-center px-4 py-16 md:py-24 overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-background to-accent/10 -z-10" />
      <div className="absolute top-20 left-10 w-72 h-72 bg-primary/10 rounded-full blur-3xl -z-10" />
      <div className="absolute bottom-20 right-10 w-96 h-96 bg-accent/20 rounded-full blur-3xl -z-10" />
      
      <div className="max-w-4xl mx-auto text-center space-y-6">
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-sm font-medium mb-4">
          <Play className="h-4 w-4" />
          <span>100% Free, No Login Required</span>
        </div>
        
        <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight leading-tight">
          Convert Instagram Reels{" "}
          <span className="bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
            to Text Instantly
          </span>
        </h1>
        
        <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
          Paste any Instagram Reel link and get an accurate transcript in seconds. 
          Perfect for content creators, students, and researchers.
        </p>
        
        <div className="flex flex-col sm:flex-row gap-4 justify-center items-center pt-4">
          <Button
            size="lg"
            onClick={onScrollToConverter}
            className="px-8 py-6 text-lg rounded-full gap-2"
            data-testid="button-start-converting"
          >
            Start Converting
            <ArrowDown className="h-5 w-5" />
          </Button>
        </div>
      </div>
    </section>
  );
}
