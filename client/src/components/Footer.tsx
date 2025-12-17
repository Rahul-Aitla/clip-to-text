import { SiInstagram, SiGithub } from "react-icons/si";
import { Film } from "lucide-react";

export function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="py-12 px-4 border-t">
      <div className="max-w-6xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
                <Film className="h-5 w-5 text-primary-foreground" />
              </div>
              <span className="font-semibold text-lg">ReelScript</span>
            </div>
            <p className="text-muted-foreground text-sm leading-relaxed">
              The fastest way to convert Instagram Reels into accurate text transcripts. 
              Free, simple, and no login required.
            </p>
          </div>

          <div className="space-y-4">
            <h4 className="font-semibold">Quick Links</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <a 
                  href="#" 
                  className="hover-elevate active-elevate-2 rounded px-1 -mx-1"
                  data-testid="link-home"
                >
                  Home
                </a>
              </li>
              <li>
                <a 
                  href="#how-it-works" 
                  className="hover-elevate active-elevate-2 rounded px-1 -mx-1"
                  data-testid="link-how-it-works"
                >
                  How It Works
                </a>
              </li>
              <li>
                <a 
                  href="#features" 
                  className="hover-elevate active-elevate-2 rounded px-1 -mx-1"
                  data-testid="link-features"
                >
                  Features
                </a>
              </li>
            </ul>
          </div>

          <div className="space-y-4">
            <h4 className="font-semibold">Built With</h4>
            <div className="flex flex-wrap gap-2 text-sm text-muted-foreground">
              <span className="px-2 py-1 bg-muted rounded-md">React</span>
              <span className="px-2 py-1 bg-muted rounded-md">TypeScript</span>
              <span className="px-2 py-1 bg-muted rounded-md">Tailwind CSS</span>
              <span className="px-2 py-1 bg-muted rounded-md">AssemblyAI</span>
            </div>
            <div className="flex items-center gap-3 pt-2">
              <a 
                href="https://github.com" 
                target="_blank" 
                rel="noopener noreferrer"
                className="w-9 h-9 rounded-lg bg-muted flex items-center justify-center hover-elevate active-elevate-2"
                data-testid="link-github"
              >
                <SiGithub className="h-5 w-5" />
              </a>
              <a 
                href="https://instagram.com" 
                target="_blank" 
                rel="noopener noreferrer"
                className="w-9 h-9 rounded-lg bg-muted flex items-center justify-center hover-elevate active-elevate-2"
                data-testid="link-instagram"
              >
                <SiInstagram className="h-5 w-5" />
              </a>
            </div>
          </div>
        </div>

        <div className="pt-8 border-t flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-muted-foreground">
          <p>&copy; {currentYear} ReelScript. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <a href="#" className="hover:text-foreground transition-colors" data-testid="link-privacy">
              Privacy Policy
            </a>
            <a href="#" className="hover:text-foreground transition-colors" data-testid="link-terms">
              Terms of Service
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
