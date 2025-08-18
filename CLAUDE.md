# CLAUDE.md

This file provides guidance to Claude Code when working with the Aicon project.

## Development Commands

- **Build**: `npm run build` - Compiles TypeScript to JavaScript in `dist/`
- **Development**: `npm run dev` - Runs MCP server directly with tsx
- **Start**: `npm start` - Runs compiled JavaScript from dist/
- **Type check**: `npm run typecheck` - Validates TypeScript without emitting files

## Project Structure

This is an **MCP (Model Context Protocol) server** that provides icon search, generation, and download functionality. It connects to a deployed backend API for processing.

### Core Components

- **Entry point**: `src/index.ts` - Initializes MCP server and registers tools
- **Configuration**: `src/lib/config.ts` - Handles environment variables and user config
- **API Client**: `src/lib/client.ts` - HTTP client for backend API communication  
- **Storage**: `src/lib/storage.ts` - File system operations for saving icons
- **Tools**: `src/tools/` - 6 MCP tools for icon operations

### MCP Tools

1. `login` - Web-based authentication with subscription plans
2. `whoami` - Check API subscription/account status
3. `set_output_folder` - Configure icon save location (default: `./Aicon`)
4. `search_icons` - Search icons by query/library/style
5. `generate_icons` - Generate custom icons using AI
6. `fetch_icons` - Download specific icons by ID and type

### Configuration Priority

Configuration loads in this order (later overrides earlier):
1. Default values
2. User config file: `~/.aicon/config.json`  
3. Project config file: `.aiconrc`
4. Environment variables: `AICON_API_KEY`, `AICON_API_BASE`, `AICON_OUTPUT_DIR`

### Backend Integration

The MCP server requires the backend API (deployed to Vercel) to be running. See `.md/DEPLOYMENT_GUIDE.md` for full deployment instructions.

## Important Instructions

- **NEVER create files** unless absolutely necessary for functionality
- **ALWAYS prefer editing** existing files over creating new ones
- **NO proactive documentation creation** - only if explicitly requested
- All detailed documentation is in `.md/` folder - refer users there for comprehensive guides
