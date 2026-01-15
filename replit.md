# H J B R L - Bengali Word Game

## Overview

A Bengali Scrabble-style word game where players create valid Bengali words from randomly generated tile characters. Players click tiles to form words, submit them for validation against a Bengali dictionary, and compete for high scores on a leaderboard.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter for lightweight client-side routing
- **State Management**: TanStack React Query for server state and caching
- **Styling**: Tailwind CSS with shadcn/ui component library (New York style)
- **Animations**: Framer Motion for tile interactions and game effects
- **Build Tool**: Vite with HMR support

### Backend Architecture
- **Framework**: Express.js with TypeScript
- **API Design**: RESTful endpoints defined in shared/routes.ts with Zod validation
- **Database ORM**: Drizzle ORM with PostgreSQL
- **Development**: Hot module replacement via Vite middleware in development

### Data Storage
- **Database**: PostgreSQL
- **Schema Tables**:
  - `dictionary`: Stores Bengali words for validation (word as primary key)
  - `scores`: Stores player scores (id, username, score)
- **Seeding**: Dictionary auto-seeds from external Bengali word list on first run

### API Structure
- `GET /api/dictionary/check/:word` - Validates if a Bengali word exists in dictionary
- `GET /api/scores` - Returns top 10 scores for leaderboard
- `POST /api/scores` - Submits a new score with username

### Build System
- Development: `tsx` for TypeScript execution with Vite dev server
- Production: esbuild bundles server code, Vite builds client to dist/public
- Shared code in `shared/` directory accessible to both client and server

## External Dependencies

### Third-Party APIs
- **Bengali Dictionary**: Fetches word list from GitHub repository (MinhasKamal/BengaliDictionary) for seeding the dictionary table

### Key Libraries
- **UI Components**: Radix UI primitives with shadcn/ui wrappers
- **Validation**: Zod for runtime type checking and API validation
- **Database**: pg (node-postgres) for PostgreSQL connection pooling
- **Effects**: canvas-confetti for celebration animations

### Fonts
- Google Fonts: Hind Siliguri (Bengali text), Outfit (UI text)