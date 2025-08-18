# 🎨 Aicon - AI Icon Search & Generation

> **MCP Server + API** for intelligent icon management with AI-powered generation.

## 🚀 Quick Start

### For Users
```bash
# 1. Install the MCP server
npm install -g aicon-mcp

# 2. Add to Claude Desktop (claude_desktop_config.json)
{
  "mcpServers": {
    "aicon": {
      "command": "aicon",
      "args": []
    }
  }
}

# 3. Authenticate in Claude Desktop
# Use: login({action: "login"}) to start web authentication
```

### For Developers/Admins
See **[DEPLOY.md](DEPLOY.md)** for complete deployment instructions.

---

## 📋 What This Does

- **🔍 Search Icons**: Find from 50,000+ existing icons (Material, Heroicons, Lucide, etc.)
- **🎨 Generate Icons**: Create custom icons using AI (powered by Runware.ai)
- **📥 Download Icons**: Save as SVG or PNG with background removal
- **📊 Usage Tracking**: Monitor API usage and rate limits
- **🔐 Secure**: API key authentication with permission controls

---

## 🏗️ Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   MCP Server    │───▶│   Backend API   │───▶│   External APIs │
│   (Local)       │    │   (Vercel)      │    │ Iconify+Runware │
└─────────────────┘    └─────────────────┘    └─────────────────┘
        │                        │                        │
        ▼                        ▼                        ▼
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│ Claude Desktop  │    │   Supabase DB   │    │  Generated SVGs │
│   (AI Client)   │    │ (Usage & Keys)  │    │   (./Aicon/)    │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

---

## 📦 Components

### 1. **MCP Server** (`/src/`)
- **Tools**: 5 MCP tools for icon operations
- **Config**: Multi-level configuration (env, user, project)
- **Storage**: Local file management for downloaded icons
- **Client**: HTTP client with request tracking

### 2. **Backend API** (`/icon_search_app/`)
- **Endpoints**: REST API for icon search, generation, usage
- **Auth**: Production API key system with permissions
- **Database**: Supabase integration for usage tracking
- **Processing**: Image manipulation (Sharp, Potrace)

---

## 🛠️ Development

### MCP Server
```bash
npm install
npm run dev        # Development mode
npm run build      # Build TypeScript
npm run typecheck  # Type checking
```

### Backend API
```bash
cd icon_search_app
npm install
npm start          # Start server
npm test           # Run API tests
```

---

## 📚 Documentation

All detailed documentation is in the `.md/` folder:

- **[Deployment Guide](.md/DEPLOYMENT_GUIDE.md)** - Complete setup instructions
- **[MCP API Guide](.md/MCP_API_GUIDE.md)** - Full API documentation
- **[Production Tests](.md/PRODUCTION_READINESS_REPORT.md)** - Test coverage report
- **[Admin Setup](.md/ADMIN_SETUP_SOLUTION.md)** - Database & admin configuration

---

## 🔑 Environment Variables

### Required for Backend API
```bash
RUNWARE_API_KEY=your_runware_api_key    # AI generation
SUPABASE_URL=your_supabase_url          # Database
SUPABASE_ANON_KEY=your_supabase_key     # Database auth
```

### Required for MCP Server
```bash
AICON_API_KEY=your_api_key              # Backend API access
AICON_API_BASE=https://your-api.com     # Backend API URL (optional)
```

---

## 🎯 Usage Examples

### Search for Icons
```javascript
// MCP tool usage in Claude
search_icons({
  query: "home",
  library: "heroicons", 
  style: "outline"
})
```

### Generate Custom Icons
```javascript
// MCP tool usage in Claude  
generate_icons({
  subject: "rocket ship",
  context: "space app",
  style: "filled",
  colors: "blue gradient"
})
```

### Download Icons
```javascript
// MCP tool usage in Claude
fetch_icons({
  id: "heroicons:home",
  type: "iconify",
  format: "svg"
})
```

---

## 📊 Features

- ✅ **50,000+ Icons** from major icon libraries
- ✅ **AI Generation** with background removal
- ✅ **Format Support** (SVG, PNG)
- ✅ **Rate Limiting** with usage tracking  
- ✅ **Multi-user** with API key permissions
- ✅ **Production Ready** with comprehensive tests
- ✅ **Claude Integration** via MCP protocol

---

## 📄 License

MIT License - see LICENSE file for details.