# ReelScript - Instagram Reel to Transcript Converter

## Overview

ReelScript is a single-page web application that converts Instagram Reels to text transcripts. Users paste an Instagram Reel URL, and the application extracts the audio and transcribes it using AI-powered speech-to-text. The app is designed to be free, requiring no user authentication, with a focus on simplicity and fast conversion.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight client-side routing)
- **State Management**: TanStack React Query for server state
- **UI Components**: shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS with CSS variables for theming (light/dark mode support)
- **Build Tool**: Vite with React plugin

The frontend follows a component-based architecture with:
- Page components in `client/src/pages/`
- Reusable UI components in `client/src/components/ui/`
- Feature components in `client/src/components/`
- Custom hooks in `client/src/hooks/`

### Backend Architecture
- **Runtime**: Node.js with Express
- **Language**: TypeScript with ESM modules
- **API Design**: RESTful endpoints under `/api/` prefix
- **Build**: esbuild for production bundling

Key backend files:
- `server/index.ts` - Express app setup and middleware
- `server/routes.ts` - API route definitions
- `server/transcription.ts` - Instagram video extraction and transcription logic

### Core Conversion Flow
1. User submits Instagram Reel URL via POST to `/api/transcribe`
2. Server extracts video URL from Instagram (via embed page scraping)
3. Audio is sent to AssemblyAI for transcription
4. Transcript is returned to the client

### Data Storage
- **ORM**: Drizzle ORM with PostgreSQL dialect
- **Schema**: Defined in `shared/schema.ts`
- **Current Schema**: Basic users table (for potential future auth)
- **In-Memory Storage**: `server/storage.ts` provides a MemStorage class as fallback

Note: The database is configured but the core transcription feature does not require persistent storage - transcripts are processed and returned without being saved.

### Development vs Production
- **Development**: Vite dev server with HMR, integrated with Express
- **Production**: Static files served from `dist/public`, server bundled to `dist/index.cjs`

## External Dependencies

### Third-Party Services
- **AssemblyAI**: Speech-to-text transcription API (requires `ASSEMBLYAI_API_KEY` environment variable)
- **Instagram**: Video content source (accessed via public embed endpoints)

### Database
- **PostgreSQL**: Required for Drizzle ORM (configure via `DATABASE_URL` environment variable)

### Key NPM Packages
- `assemblyai` - Official AssemblyAI SDK for transcription
- `drizzle-orm` / `drizzle-kit` - Database ORM and migrations
- `@tanstack/react-query` - Data fetching and caching
- `@radix-ui/*` - Accessible UI primitives
- `tailwindcss` - Utility-first CSS framework
- `zod` - Schema validation for API inputs
- `wouter` - Client-side routing