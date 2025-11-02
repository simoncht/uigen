# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

UIGen is an AI-powered React component generator that allows users to describe components via chat and see them rendered in real-time. The application uses Claude AI (via Anthropic API) with Vercel AI SDK for component generation, featuring a virtual file system that doesn't write to disk, live preview with hot reload, and project persistence for registered users.

## Tech Stack

- **Framework**: Next.js 15 (App Router)
- **UI**: React 19, TypeScript, Tailwind CSS v4
- **Database**: Prisma with SQLite
- **AI**: Anthropic Claude AI via Vercel AI SDK
- **Testing**: Vitest with React Testing Library
- **Code Transformation**: Babel Standalone (client-side JSX/TSX transformation)

## Development Commands

### Setup
```bash
npm run setup              # Install dependencies + generate Prisma client + run migrations
npm install                # Install dependencies only
npx prisma generate        # Generate Prisma client (outputs to src/generated/prisma)
npx prisma migrate dev     # Run database migrations
```

### Development
```bash
npm run dev               # Start dev server with Turbopack
npm run dev:daemon        # Start dev server in background (logs to logs.txt)
npm run build             # Production build
npm run start             # Start production server
```

### Testing & Linting
```bash
npm test                  # Run tests with Vitest
npm run lint              # Run ESLint
```

### Database
```bash
npx prisma migrate dev --name <name>  # Create new migration
npx prisma studio                      # Open Prisma Studio
npm run db:reset                       # Reset database (drops all data)
```

## Architecture

### Virtual File System

The core of UIGen is the `VirtualFileSystem` class (`src/lib/file-system.ts`), which maintains an in-memory representation of files and directories. This virtual FS is:
- **Serializable**: Can be converted to/from JSON for database persistence
- **Path-normalized**: Handles path edge cases consistently
- **Hierarchical**: Uses Map data structures for parent-child relationships
- **Never persisted to disk**: All file operations are in-memory only

The VFS is exposed to the AI through two tools:
1. **str_replace_editor** (`src/lib/tools/str-replace.ts`): Create files, replace strings, insert at line numbers, view files
2. **file_manager** (`src/lib/tools/file-manager.ts`): Rename/move and delete files/directories

### AI Integration Flow

1. **Chat API Route** (`src/app/api/chat/route.ts`):
   - Receives messages and current file system state from client
   - Deserializes VFS from JSON
   - Uses Vercel AI SDK's `streamText` with Claude model
   - Injects system prompt from `src/lib/prompts/generation.tsx`
   - Provides VFS tools to the AI
   - On completion, serializes VFS and saves to database (for authenticated users)

2. **AI Tool Calls**:
   - AI calls tools to manipulate files
   - Tool results are streamed back to client
   - Client-side context (`FileSystemContext`) processes tool calls and updates local VFS
   - Changes trigger UI refresh (file tree + preview)

3. **Model Selection** (`src/lib/provider.ts`):
   - Uses Claude from Anthropic API if `ANTHROPIC_API_KEY` is set
   - Falls back to mock provider (returns static code) if no API key

### Preview System

The preview system transforms user-generated React components into executable code:

1. **JSX Transformation** (`src/lib/transform/jsx-transformer.ts`):
   - Uses Babel Standalone to transform JSX/TSX to JavaScript (client-side)
   - Creates import maps mapping local paths to blob URLs
   - Handles `@/` import alias (maps to root `/`)
   - Processes CSS imports and injects them into preview
   - Generates placeholder modules for missing imports
   - Maps third-party packages to esm.sh CDN

2. **Preview Frame** (`src/components/preview/PreviewFrame.tsx`):
   - Watches for file system changes via `refreshTrigger`
   - Detects entry point (looks for `/App.jsx`, `/App.tsx`, etc.)
   - Generates self-contained HTML with import map and inline styles
   - Renders in sandboxed iframe with `allow-scripts allow-same-origin`
   - Includes error boundary for runtime errors
   - Shows syntax errors prominently when transformation fails

3. **Entry Point**: Must export a default React component from `/App.jsx` or similar

### Authentication & Projects

- **JWT-based auth** (`src/lib/auth.ts`): Uses jose library for signing/verification
- **Cookie-based sessions**: 7-day expiration, httpOnly cookies
- **Anonymous users**: Can work without authentication but cannot persist projects
- **Project persistence**: Authenticated users can save/load projects with full chat history and file state
- **Schema** (`prisma/schema.prisma`):
  - `User`: email, password (bcrypt hashed)
  - `Project`: name, userId (nullable), messages (JSON), data (JSON VFS serialization)

### State Management

- **FileSystemContext** (`src/lib/contexts/file-system-context.tsx`):
  - Wraps VFS instance
  - Provides hooks for file operations
  - Handles AI tool call side effects
  - Maintains selected file state
  - Triggers UI refreshes via `refreshTrigger` counter

- **ChatContext** (`src/lib/contexts/chat-context.tsx`):
  - Manages chat messages and streaming state
  - Integrates with Vercel AI SDK's `useChat` hook
  - Passes file system state to API on each message

### Project Structure

- `src/app/` - Next.js app router pages and API routes
- `src/components/` - React components (UI, editor, chat, preview, auth)
- `src/lib/` - Core libraries (VFS, auth, tools, transformations, contexts)
- `src/actions/` - Server actions for project CRUD
- `src/hooks/` - Custom React hooks
- `prisma/` - Database schema and migrations
- `src/generated/prisma/` - Generated Prisma client (customized output location)

## Important Conventions

1. **Import Alias**: Use `@/` for all imports within the codebase (maps to `src/`)

2. **Generated Components**:
   - Must have `/App.jsx` as root entry point
   - Should use Tailwind CSS for styling (not inline styles)
   - Can import from `@/components/`, `@/lib/`, etc.
   - External libraries are loaded from esm.sh CDN

3. **File System Paths**: Always start with `/` (root of virtual FS), never use relative paths when interacting with VFS directly

4. **Prisma Client**: Generated to `src/generated/prisma/` (not default `node_modules/.prisma`)

5. **Tests**: Place test files in `__tests__/` subdirectories next to the code they test

6. **AI System Prompt**: The AI is instructed to:
   - Keep responses brief
   - Always create `/App.jsx` as entry point
   - Use `@/` alias for local imports
   - Style with Tailwind CSS
   - Never create HTML files

## Running Tests

```bash
npm test                    # Run all tests
npm test -- --watch        # Run in watch mode
npm test -- file-system    # Run specific test file
```

Tests use Vitest with jsdom environment and React Testing Library.

## Environment Variables

Optional `.env` file:
```
ANTHROPIC_API_KEY=your-api-key-here  # Required for AI features, otherwise uses mock
JWT_SECRET=your-jwt-secret            # For production (defaults to dev key)
```

## Database Schema Updates

When modifying the Prisma schema:
1. Edit `prisma/schema.prisma`
2. Run `npx prisma migrate dev --name descriptive_name`
3. Run `npx prisma generate` to update client types
4. Restart dev server to pick up new types
- the database schema is defined in the @prisma\ file. reference it anytime you need to understand the structure of data stored in the database.