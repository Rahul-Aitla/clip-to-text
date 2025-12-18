import { HeroSection } from "../HeroSection";

export default function HeroSectionExample() {
  return (
    <HeroSection onScrollToConverter={() => console.log("Scroll to converter")} />
  );
}
