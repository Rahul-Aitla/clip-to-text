# Design Guidelines: Instagram Reel to Transcript Converter

## Design Approach
**Selected Framework:** Design System Approach (Material Design inspired with Linear's minimalism)

**Rationale:** This is a utility-focused tool where efficiency and clarity are paramount. Users need immediate understanding of functionality and seamless conversion flow. Modern, clean aesthetic inspired by productivity tools like Linear and Notion with Material Design's structure.

## Typography System

**Font Family:**
- Primary: 'Inter' (Google Fonts) for UI elements and body text
- Monospace: 'JetBrains Mono' for transcript output

**Hierarchy:**
- Hero Heading: text-5xl md:text-6xl font-bold tracking-tight
- Section Headings: text-3xl md:text-4xl font-semibold
- Subheadings: text-xl md:text-2xl font-medium
- Body Text: text-base md:text-lg leading-relaxed
- Small Text: text-sm
- Transcript Output: font-mono text-sm md:text-base leading-loose

## Layout System

**Spacing Primitives:** Use Tailwind units of 2, 4, 6, 8, 12, 16, 24
- Component padding: p-6, p-8
- Section spacing: py-16 md:py-24
- Element gaps: gap-4, gap-6, gap-8
- Container margins: mx-auto with max-width constraints

**Container Widths:**
- Main container: max-w-6xl mx-auto px-4 md:px-6
- Content sections: max-w-4xl mx-auto
- Input section: max-w-2xl mx-auto

## Page Structure (Single Page Application)

### 1. Hero Section (60vh minimum)
- Centered layout with clear value proposition
- Bold headline: "Convert Instagram Reels to Text Instantly"
- Subheadline explaining free, no-login benefit
- Primary CTA button directing to input section
- Background: Subtle gradient mesh or abstract pattern (no photography needed here - abstract visual only)

### 2. Main Conversion Tool Section
**Central Focus - Full Width Card Component:**
- Large, prominent card: bg-surface with elevated shadow
- Rounded corners: rounded-2xl
- Generous padding: p-8 md:p-12
- Two-state design:

**Input State:**
- Large text input field with paste button integrated
- Placeholder: "Paste Instagram Reel URL here..."
- Input styling: h-14, rounded-lg, prominent border
- Submit button: Large, rounded-full, px-8 py-4
- Helper text below input explaining supported formats

**Output State:**
- Transcript display area: min-h-[400px]
- Monospace font for readability
- Copy-to-clipboard button (top-right, floating)
- Download as TXT option
- "New Conversion" button to reset

### 3. Features Grid Section
**3-Column Layout (responsive to 1-column mobile):**
- Grid: grid-cols-1 md:grid-cols-3 gap-8
- Each feature card: text-center, p-6
- Icon placeholder at top: w-12 h-12 mx-auto mb-4
- Feature title: font-semibold text-lg mb-2
- Description: text-sm leading-relaxed

**Features to highlight:**
1. "No Login Required" - Instant access
2. "100% Free" - Generous free tier
3. "Fast Processing" - Quick transcription
4. "Copy & Download" - Export options
5. "High Accuracy" - Quality transcription
6. "Privacy First" - No data storage

### 4. How It Works Section
**Centered, step-by-step layout:**
- 3 steps in horizontal timeline (vertical on mobile)
- Each step: Large number badge, title, brief description
- Connecting lines between steps (hidden on mobile)
- Steps: "Paste URL" → "Process" → "Get Transcript"

### 5. Footer
**Multi-column (responsive):**
- Grid: grid-cols-1 md:grid-cols-3 gap-8
- Column 1: Brief about, tagline
- Column 2: Quick links (Home, How It Works, FAQ)
- Column 3: Built with [tech stack], GitHub link
- Bottom bar: Copyright, minimal legal links
- Padding: py-12

## Component Library

### Buttons
**Primary CTA:**
- Large: px-8 py-4 rounded-full font-semibold text-lg
- Medium: px-6 py-3 rounded-lg font-medium
- With icon spacing: gap-2 items-center

**Secondary/Ghost:**
- Border style: border-2 rounded-lg px-4 py-2
- Transparent background with border

### Input Fields
**Text Input:**
- Height: h-14
- Padding: px-4
- Border: border-2 rounded-lg
- Focus state: Ring effect with ring-2
- Font size: text-base

### Cards
**Elevated Card Pattern:**
- Background: Surface color
- Border radius: rounded-xl or rounded-2xl
- Shadow: shadow-lg hover:shadow-xl transition
- Padding: p-6 md:p-8

### Loading States
**Progress Indicators:**
- Spinner: Circular animation (w-8 h-8)
- Progress bar: Linear with animated gradient
- Skeleton loaders for transcript area
- Loading text: "Processing your reel..." with animation

### Status Messages
**Success/Error Alerts:**
- Rounded containers: rounded-lg p-4
- Icon + message layout: flex items-start gap-3
- Dismissible with X button
- Position: Fixed top or inline depending on context

## Responsive Behavior

**Breakpoints:**
- Mobile: < 768px - Single column, stacked layout
- Tablet: 768px - 1024px - 2-column grids where applicable
- Desktop: > 1024px - Full multi-column layouts

**Mobile Optimizations:**
- Hero section: Reduce to 50vh
- Text sizes: Scale down by one step
- Feature grid: Single column
- Padding: Reduce to p-4 from p-8
- Input: Full width with comfortable tap targets (min-h-12)

## Interaction Patterns

**Paste Functionality:**
- Dedicated "Paste" button next to input field
- Auto-focus input on page load
- Clear button appears when input has value

**Copy to Clipboard:**
- Button with icon (clipboard/check toggle)
- Success feedback: Brief color change + checkmark
- Tooltip: "Copied!" message

**Processing Flow:**
- Disable input during processing
- Show animated progress indicator
- Display processing stage: "Downloading... → Extracting audio... → Transcribing..."

## Accessibility

**Focus States:** Visible focus rings (ring-2) on all interactive elements
**ARIA Labels:** Proper labeling for input, buttons, status messages
**Keyboard Navigation:** Tab order follows logical flow
**Color Contrast:** Ensure text meets WCAG AA standards
**Screen Readers:** Status announcements for processing states

## Images
**Hero Section:** Abstract gradient mesh background or geometric pattern (not photography) - subtle, non-distracting
**No other images required** - This is a utility tool focused on functionality