#!/usr/bin/env python3
"""
Icon MCP Server

A Model Context Protocol server that provides icon search and retrieval tools
for AI coding assistants. Integrates with Iconify API to access 275,000+ icons
from 200+ open source icon sets.
"""

import asyncio
import json
from typing import Optional, Dict, Any, List
import httpx
from mcp.server.fastmcp import FastMCP

# Initialize the MCP server
mcp = FastMCP("icon-server")

# Iconify API configuration
ICONIFY_API_BASE = "https://api.iconify.design"
DEFAULT_ICON_SIZE = 24


async def make_iconify_request(path: str) -> Dict[str, Any]:
    """Make an async HTTP request to the Iconify API."""
    async with httpx.AsyncClient() as client:
        url = f"{ICONIFY_API_BASE}{path}"
        response = await client.get(url)
        response.raise_for_status()
        return response.json()


@mcp.tool()
async def search_icons(query: str, limit: int = 20) -> str:
    """
    Search for icons by keyword.
    
    Args:
        query: Search term for icons (e.g., "home", "user", "arrow")
        limit: Maximum number of results to return (default: 20, max: 100)
    
    Returns:
        JSON string with icon data including id, name, collection, and preview URL
    
    Example:
        search_icons("home", 5)
    """
    try:
        # Limit the maximum number of results to prevent overwhelming responses
        limit = min(max(1, limit), 100)
        
        if not query.strip():
            # Return default icons from Lucide collection if no query
            data = await make_iconify_request(f"/collection?prefix=lucide")
            icon_names = data.get("uncategorized", [])[:limit]
            icons = []
            for name in icon_names:
                icons.append({
                    "id": f"lucide:{name}",
                    "name": name.replace("-", " "),
                    "collection": "lucide",
                    "preview_url": f"{ICONIFY_API_BASE}/lucide/{name}.svg?height=32"
                })
        else:
            # Search for icons using Iconify search API
            data = await make_iconify_request(f"/search?query={query}&limit={limit}")
            icons = []
            for icon_name in data.get("icons", []):
                if ":" in icon_name:
                    prefix, name = icon_name.split(":", 1)
                    icons.append({
                        "id": icon_name,
                        "name": name.replace("-", " "),
                        "collection": prefix,
                        "preview_url": f"{ICONIFY_API_BASE}/{prefix}/{name}.svg?height=32"
                    })
        
        result = {
            "success": True,
            "count": len(icons),
            "icons": icons
        }
        
        return json.dumps(result, indent=2)
        
    except Exception as e:
        error_result = {
            "success": False,
            "error": f"Failed to search icons: {str(e)}",
            "icons": []
        }
        return json.dumps(error_result, indent=2)


@mcp.tool()
async def get_icon(icon_id: str, size: int = 24) -> str:
    """
    Get SVG code for a specific icon by ID.
    
    Args:
        icon_id: Icon identifier in format "collection:name" (e.g., "lucide:home")
        size: Icon size in pixels (default: 24)
    
    Returns:
        JSON string with SVG code and metadata
    
    Example:
        get_icon("lucide:home", 32)
    """
    try:
        if ":" not in icon_id:
            raise ValueError("Icon ID must be in format 'collection:name' (e.g., 'lucide:home')")
        
        prefix, name = icon_id.split(":", 1)
        size = max(8, min(512, size))  # Clamp size between 8 and 512 pixels
        
        # Get SVG directly from Iconify
        async with httpx.AsyncClient() as client:
            svg_url = f"{ICONIFY_API_BASE}/{prefix}/{name}.svg?height={size}"
            response = await client.get(svg_url)
            response.raise_for_status()
            svg_code = response.text
        
        result = {
            "success": True,
            "icon_id": icon_id,
            "collection": prefix,
            "name": name.replace("-", " "),
            "size": size,
            "svg_code": svg_code,
            "svg_url": svg_url
        }
        
        return json.dumps(result, indent=2)
        
    except Exception as e:
        error_result = {
            "success": False,
            "error": f"Failed to get icon: {str(e)}",
            "icon_id": icon_id,
            "svg_code": None
        }
        return json.dumps(error_result, indent=2)


@mcp.tool()
async def get_icon_collections() -> str:
    """
    List available icon collections/sets.
    
    Returns:
        JSON string with popular icon collections and their descriptions
    
    Example:
        get_icon_collections()
    """
    try:
        # Get list of collections from Iconify
        data = await make_iconify_request("/collections")
        
        # Filter to show most popular/useful collections
        popular_collections = [
            "lucide", "heroicons", "material-symbols", "mdi", "tabler",
            "phosphor", "carbon", "fluent", "octicon", "feather"
        ]
        
        collections = []
        for collection_id, info in data.items():
            if collection_id in popular_collections:
                collections.append({
                    "id": collection_id,
                    "name": info.get("name", collection_id),
                    "total_icons": info.get("total", 0),
                    "description": info.get("info", {}).get("description", ""),
                    "author": info.get("author", {}).get("name", ""),
                    "license": info.get("license", {}).get("title", "")
                })
        
        # Sort by total icons (most popular first)
        collections.sort(key=lambda x: x["total_icons"], reverse=True)
        
        result = {
            "success": True,
            "count": len(collections),
            "collections": collections
        }
        
        return json.dumps(result, indent=2)
        
    except Exception as e:
        error_result = {
            "success": False,
            "error": f"Failed to get collections: {str(e)}",
            "collections": []
        }
        return json.dumps(error_result, indent=2)


@mcp.tool()
async def generate_icon_code(icon_id: str, framework: str = "html", size: int = 24) -> str:
    """
    Generate ready-to-use code snippet for an icon in different frameworks.
    
    Args:
        icon_id: Icon identifier in format "collection:name" (e.g., "lucide:home")
        framework: Target framework - "html", "react", "vue", or "svg" (default: "html")
        size: Icon size in pixels (default: 24)
    
    Returns:
        JSON string with generated code snippet
    
    Example:
        generate_icon_code("lucide:home", "react", 24)
    """
    try:
        if ":" not in icon_id:
            raise ValueError("Icon ID must be in format 'collection:name' (e.g., 'lucide:home')")
        
        prefix, name = icon_id.split(":", 1)
        size = max(8, min(512, size))
        framework = framework.lower()
        
        if framework not in ["html", "react", "vue", "svg"]:
            framework = "html"
        
        # Get SVG code
        async with httpx.AsyncClient() as client:
            svg_url = f"{ICONIFY_API_BASE}/{prefix}/{name}.svg?height={size}"
            response = await client.get(svg_url)
            response.raise_for_status()
            svg_code = response.text
        
        # Generate framework-specific code
        display_name = name.replace("-", " ").title()
        
        if framework == "html":
            code = f'<!-- {display_name} Icon -->\n{svg_code}'
        elif framework == "react":
            # Convert SVG attributes to React format
            react_svg = svg_code.replace('stroke-width', 'strokeWidth').replace('fill-rule', 'fillRule')
            code = f'// {display_name} Icon\nconst {name.replace("-", "_").title()}Icon = () => (\n  {react_svg}\n);'
        elif framework == "vue":
            code = f'<!-- {display_name} Icon -->\n<template>\n  {svg_code}\n</template>'
        else:  # svg
            code = svg_code
        
        result = {
            "success": True,
            "icon_id": icon_id,
            "framework": framework,
            "size": size,
            "code": code,
            "svg_url": svg_url
        }
        
        return json.dumps(result, indent=2)
        
    except Exception as e:
        error_result = {
            "success": False,
            "error": f"Failed to generate code: {str(e)}",
            "code": None
        }
        return json.dumps(error_result, indent=2)


if __name__ == "__main__":
    # Run the server
    mcp.run()