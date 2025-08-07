# Overview

This is a full-stack AI chat application built with React and Express. The application provides a ChatGPT-like interface where users can create multiple chat sessions, send messages, and receive AI-generated responses. It features a modern UI with dark/light theme support, responsive design, and comprehensive chat management capabilities.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
The client-side is built using React with TypeScript and follows a component-based architecture:

- **UI Framework**: React with TypeScript for type safety
- **Styling**: Tailwind CSS with shadcn/ui components for consistent design
- **State Management**: TanStack Query for server state management and React hooks for local state
- **Routing**: Wouter for lightweight client-side routing
- **Build Tool**: Vite for fast development and optimized production builds
- **Theme System**: Custom theme provider supporting light/dark modes with CSS variables

The frontend follows a modular structure with components organized by feature (chat-specific components) and shared UI components. The application uses a responsive design pattern with mobile-first considerations.

## Backend Architecture
The server-side uses Express.js with TypeScript:

- **Framework**: Express.js with TypeScript for API development
- **Architecture Pattern**: RESTful API design with route-based organization
- **Data Layer**: Abstract storage interface (IStorage) with in-memory implementation (MemStorage)
- **Error Handling**: Centralized error handling middleware
- **Development**: Hot reload support with Vite integration in development mode

The backend implements a clean separation between routes, storage, and business logic, making it easy to swap storage implementations.

## Database Design
The application uses a PostgreSQL database with Drizzle ORM:

- **ORM**: Drizzle ORM for type-safe database operations
- **Schema**: Two main entities - chat sessions and messages with proper foreign key relationships
- **Migrations**: Drizzle Kit for database schema management
- **Connection**: Neon Database serverless connection for PostgreSQL

The schema includes proper indexing and cascading deletes for data integrity.

## Authentication & Security
Currently implements a basic session-based approach:

- **Session Storage**: PostgreSQL-backed sessions using connect-pg-simple
- **CORS**: Configured for development and production environments
- **Input Validation**: Zod schemas for request validation
- **Environment Variables**: Secure configuration management

## External Dependencies

### AI Integration
- **OpenAI API**: GPT-4o model integration for chat responses and title generation
- **Configuration**: Environment-based API key management
- **Error Handling**: Graceful fallbacks for API failures

### Database Services
- **Neon Database**: Serverless PostgreSQL hosting
- **Drizzle ORM**: Type-safe database operations and schema management
- **Connection Pooling**: Built-in connection management

### UI/UX Libraries
- **Radix UI**: Accessible component primitives for complex UI elements
- **Tailwind CSS**: Utility-first CSS framework for styling
- **shadcn/ui**: Pre-built component library based on Radix UI
- **Lucide React**: Icon library for consistent iconography

### Development Tools
- **Replit Integration**: Development environment support with cartographer and error overlay
- **TypeScript**: Full-stack type safety
- **ESLint/Prettier**: Code quality and formatting (implied by modern setup)

The application is designed to be easily deployable on Replit with built-in development tools and can scale to production environments with minimal configuration changes.