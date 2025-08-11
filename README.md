# Icon MCP Server

A Model Context Protocol (MCP) server that provides icon search and retrieval tools for AI coding assistants like Claude Code, Cursor, and Windsurf. Access 275,000+ icons from 200+ open source icon sets through the Iconify API.

## Features

- **🔍 Search Icons**: Find icons by keyword across all collections
- **📦 Browse Collections**: Discover popular icon sets like Lucide, Heroicons, Material Symbols
- **🎨 Generate Code**: Get ready-to-use code for HTML, React, Vue, or plain SVG
- **⚡ Fast Access**: Direct integration with Iconify API for up-to-date icons
- **🤖 AI-Optimized**: Designed specifically for AI assistant consumption

## Available Tools

### 1. `search_icons(query, limit=20)`
Search for icons by keyword.

**Parameters:**
- `query` (str): Search term (e.g., "home", "user", "arrow")
- `limit` (int): Maximum results (1-100, default: 20)

**Example Usage:**
```python
# AI searches for home icons
search_icons("home", 5)
```

### 2. `get_icon(icon_id, size=24)`
Get SVG code for a specific icon.

**Parameters:**
- `icon_id` (str): Icon ID in format "collection:name" (e.g., "lucide:home")
- `size` (int): Icon size in pixels (8-512, default: 24)

**Example Usage:**
```python
# AI gets specific icon
get_icon("lucide:home", 32)
```

### 3. `get_icon_collections()`
List popular icon collections with metadata.

**Example Usage:**
```python
# AI discovers available collections
get_icon_collections()
```

### 4. `generate_icon_code(icon_id, framework="html", size=24)`
Generate ready-to-use code snippets.

**Parameters:**
- `icon_id` (str): Icon ID in format "collection:name"
- `framework` (str): Target framework - "html", "react", "vue", or "svg"
- `size` (int): Icon size in pixels

**Example Usage:**
```python
# AI generates React component
generate_icon_code("lucide:home", "react", 24)
```

## Installation & Setup

### Prerequisites
- Python 3.10 or higher
- MCP-compatible editor (Cursor, Claude Code, Windsurf)

### Option 1: Direct Installation
```bash
# Clone or download the server files
cd icon_app

# Install dependencies
pip install mcp[cli] httpx

# Test the server
python icon_server.py
```

### Option 2: Package Installation
```bash
# Install as package (if published)
pip install icon-mcp-server
```

## Configuration

### For Cursor IDE
Create or edit `~/.cursor/mcp.json` (global) or `.cursor/mcp.json` (project-specific):

```json
{
  "mcpServers": {
    "icon-server": {
      "command": "python",
      "args": ["/path/to/icon_app/icon_server.py"]
    }
  }
}
```

### For Claude Code
Add to your MCP settings:

```json
{
  "mcpServers": {
    "icon-server": {
      "command": "python",
      "args": ["/path/to/icon_app/icon_server.py"]
    }
  }
}
```

### For Windsurf
Follow similar MCP configuration patterns for your IDE.

## How AI Assistants Use This Server

### Typical Workflow
1. **User Request**: "Add a home icon to my navigation component"
2. **AI Search**: `search_icons("home", 5)` to find suitable options
3. **AI Selection**: Choose appropriate icon (e.g., "lucide:home")
4. **AI Code Generation**: `generate_icon_code("lucide:home", "react", 24)`
5. **AI Implementation**: Insert generated code into user's project

### Smart Usage Patterns
- Search by semantic meaning: "home", "settings", "user"
- Browse collections for consistency: use same icon set throughout project
- Generate framework-specific code for immediate use
- Adjust sizes based on context (16px for inline, 24px for buttons, 32px for headers)

## Best Practices for AI Integration

### Icon Selection Guidelines
- **Consistency**: Use icons from the same collection for visual harmony
- **Context**: Choose icons that match the application's style and purpose
- **Size**: Standard sizes are 16px (small), 24px (medium), 32px (large)
- **Accessibility**: Always include meaningful alt text or aria-labels

### Recommended Collections
- **Lucide**: Clean, modern outline icons (great for web apps)
- **Heroicons**: Simple, beautiful icons by Tailwind team
- **Material Symbols**: Google's comprehensive icon system
- **Phosphor**: Flexible icon family with multiple weights
- **Tabler**: Free SVG icons designed for web interfaces

### Framework Integration
- **HTML**: Use with proper ARIA attributes for accessibility
- **React**: Components are ready to use, consider memoization for performance
- **Vue**: Template-ready SVG code with proper binding support

### Performance Tips
- Use consistent sizes to enable browser caching
- Consider icon fonts or sprite sheets for large numbers of icons
- Optimize SVG code for production builds
- Implement lazy loading for icon-heavy interfaces

## Response Format

All tools return structured JSON responses:

```json
{
  "success": true,
  "data": "...",
  "error": null
}
```

Error responses include helpful messages:

```json
{
  "success": false,
  "error": "Icon ID must be in format 'collection:name'",
  "data": null
}
```

## Popular Icon Collections

| Collection | Icons | Style | Best For |
|------------|-------|-------|----------|
| Lucide | 1,000+ | Outline | Web apps, clean UI |
| Heroicons | 500+ | Solid/Outline | Tailwind projects |
| Material Symbols | 2,500+ | Multiple styles | Google-style apps |
| Phosphor | 9,000+ | Multiple weights | Flexible designs |
| Tabler | 4,000+ | Outline | Admin interfaces |

## Development

### Running Locally
```bash
# Install development dependencies
pip install -e ".[dev]"

# Run with MCP inspector
mcp dev icon_server.py

# Test individual tools
python -c "
import asyncio
from icon_server import search_icons
print(asyncio.run(search_icons('home', 3)))
"
```

### Testing
```bash
# Run tests
pytest

# Test with MCP CLI
mcp run icon_server.py
```

## Troubleshooting

### Common Issues

**"Icon ID must be in format 'collection:name'"**
- Ensure icon IDs include the collection prefix (e.g., "lucide:home", not "home")

**"Failed to connect to Iconify API"**
- Check internet connection
- Verify Iconify API is accessible (https://api.iconify.design)

**"MCP server not found in IDE"**
- Verify the path to `icon_server.py` in your MCP configuration
- Ensure Python and dependencies are installed
- Check MCP server logs in your IDE

### Debug Mode
Run with environment variable for verbose logging:
```bash
DEBUG=1 python icon_server.py
```

## Contributing

Contributions welcome! Please ensure:
- Code follows Python best practices
- All tools return properly structured JSON
- Error handling is comprehensive
- Documentation is updated

## License

MIT License - feel free to use in your projects!

## Acknowledgments

- Built on the [Model Context Protocol](https://modelcontextprotocol.io/) by Anthropic
- Icons provided by [Iconify](https://iconify.design/) and their amazing open source icon collections
- Uses [FastMCP](https://github.com/jlowin/fastmcp) for easy MCP server development