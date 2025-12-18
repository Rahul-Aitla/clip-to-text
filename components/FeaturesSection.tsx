import { Card } from "@/components/ui/card";
import { 
  UserX, 
  BadgeDollarSign, 
  Zap, 
  Copy, 
  Target, 
  ShieldCheck 
} from "lucide-react";

const features = [
  {
    icon: UserX,
    title: "No Login Required",
    description: "Start converting instantly without creating an account"
  },
  {
    icon: BadgeDollarSign,
    title: "100% Free",
    description: "Generous free tier with no hidden costs or surprises"
  },
  {
    icon: Zap,
    title: "Fast Processing",
    description: "Get your transcript in seconds, not minutes"
  },
  {
    icon: Copy,
    title: "Copy & Download",
    description: "Export your transcript as text with one click"
  },
  {
    icon: Target,
    title: "High Accuracy",
    description: "Powered by advanced AI for precise transcriptions"
  },
  {
    icon: ShieldCheck,
    title: "Privacy First",
    description: "We never store your videos or transcripts"
  }
];

export function FeaturesSection() {
  return (
    <section className="py-16 md:py-24 px-4 bg-muted/30">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-semibold mb-4">
            Why Choose ReelScript?
          </h2>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            The simplest way to convert Instagram Reels to text
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature) => (
            <Card 
              key={feature.title} 
              className="p-6 text-center"
              data-testid={`card-feature-${feature.title.toLowerCase().replace(/\s+/g, '-')}`}
            >
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-primary/10 mb-4 mx-auto">
                <feature.icon className="h-6 w-6 text-primary" />
              </div>
              <h3 className="font-semibold text-lg mb-2">{feature.title}</h3>
              <p className="text-muted-foreground text-sm leading-relaxed">
                {feature.description}
              </p>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
