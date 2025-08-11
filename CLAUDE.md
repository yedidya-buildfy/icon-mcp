# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a simple icon search web application that serves a searchable library of icons. The application consists of:

- A Node.js HTTP server (`server.js`) that serves static files and provides a REST API
- A static web frontend (`public/`) with HTML, CSS, and JavaScript
- Integration with Iconify API providing access to 275,000+ icons from 200+ open source icon sets

## Architecture

### Backend (`server.js`)
- **HTTP Server**: Pure Node.js HTTP server (no frameworks like Express)
- **Static File Serving**: Serves files from the `public/` directory with proper MIME types
- **API Endpoints**: 
  - `GET /api/icons?q={query}&limit={limit}` - Search icons via Iconify API or get default Lucide icons
  - `GET /api/icons/{prefix:name}` - Get specific icon by prefix and name (e.g., "lucide:home")
- **Iconify Integration**: Makes HTTPS requests to Iconify API for real-time icon data
- **CORS**: Includes basic CORS headers (`Access-Control-Allow-Origin: *`)

### Frontend (`public/`)
- **HTML**: Simple single-page layout with search input and results grid
- **CSS**: Grid-based responsive layout for icon cards
- **JavaScript**: Vanilla JS with debounced search, fetch API calls to backend
- **Icons**: SVG images served directly from Iconify API

### Icon Data Structure
Each icon entry returned by the API has:
- `id`: Unique identifier in format `{prefix}:{name}` (e.g., "lucide:home")
- `name`: Human-readable name with dashes converted to spaces
- `url`: Direct SVG URL from Iconify API with 64px height

## Development Commands

### Running the Application
```bash
node server.js
```
The server starts on port 3000 by default (configurable via `PORT` environment variable).

### Testing the API
```bash
# Search icons
curl "http://localhost:3000/api/icons?q=home&limit=5"

# Get default icons (no search query)
curl "http://localhost:3000/api/icons?limit=10"

# Get specific icon
curl "http://localhost:3000/api/icons/lucide:home"
```

## Key Implementation Details

- **No Package Dependencies**: Pure Node.js with only built-in modules (`http`, `https`, `fs`, `path`)
- **Iconify API Integration**: Real-time fetching from `https://api.iconify.design`
- **Default Collection**: Shows Lucide icons when no search query provided
- **Search**: Uses Iconify's `/search` endpoint with query parameter
- **Query Parsing**: Custom URL query parameter parsing (no external libraries)
- **Debounced Search**: 300ms debounce on frontend search input
- **Error Handling**: Basic error responses for 404s, 500s, and method not allowed
- **Icon Limit**: API supports limiting results (default 64, max 999, configurable per request)
- **SVG URLs**: Direct links to Iconify's SVG generation API with 64px height