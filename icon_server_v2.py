#!/usr/bin/env python3
"""
Enhanced Multi-Provider Icon MCP Server

A Model Context Protocol server that provides icon search and retrieval tools
from multiple MIT-licensed icon libraries. Integrates with Iconify, Phosphor, 
Simple Icons, and Tabler to provide access to 290,000+ icons.
"""

import asyncio
import json
import re
from abc import ABC, abstractmethod
from typing import Optional, Dict, Any, List, Tuple
from dataclasses import dataclass
import httpx
from mcp.server.fastmcp import FastMCP

# Initialize the MCP server
mcp = FastMCP("multi-icon-server")

# Default configuration
DEFAULT_ICON_SIZE = 24
MAX_ICONS_PER_SEARCH = 50


@dataclass
class IconInfo:
    """Standardized icon information across all providers."""
    id: str  # Full namespaced ID: provider:collection:name
    name: str  # Human-readable name
    provider: str  # Provider name (iconify, phosphor, simple, tabler)
    collection: str  # Collection/category name
    preview_url: str  # URL to preview the icon
    tags: List[str] = None  # Associated tags
    variants: List[str] = None  # Available style variants
    license: str = "MIT"  # License type
    relevance_score: float = 1.0  # Search relevance (0.0-1.0)


class IconProvider(ABC):
    """Abstract base class for icon providers."""
    
    def __init__(self, name: str, base_url: str):
        self.name = name
        self.base_url = base_url
    
    @abstractmethod
    async def search_icons(self, query: str, limit: int = 20) -> List[IconInfo]:
        """Search for icons matching the query."""
        pass
    
    @abstractmethod
    async def get_icon_svg(self, icon_id: str, size: int = 24) -> str:
        """Get SVG code for a specific icon."""
        pass
    
    @abstractmethod
    async def get_collections(self) -> List[Dict[str, Any]]:
        """Get available collections/categories."""
        pass
    
    def _make_icon_id(self, collection: str, name: str) -> str:
        """Create standardized icon ID."""
        return f"{self.name}:{collection}:{name}"
    
    def _parse_icon_id(self, icon_id: str) -> Tuple[str, str, str]:
        """Parse icon ID into provider, collection, name."""
        parts = icon_id.split(":", 2)
        if len(parts) == 3:
            return parts[0], parts[1], parts[2]
        elif len(parts) == 2:
            return parts[0], "", parts[1]
        else:
            return self.name, "", parts[0]


class IconifyProvider(IconProvider):
    """Iconify API provider - 275,000+ icons from 200+ collections."""
    
    def __init__(self):
        super().__init__("iconify", "https://api.iconify.design")
    
    async def search_icons(self, query: str, limit: int = 20) -> List[IconInfo]:
        """Search Iconify API for icons."""
        try:
            async with httpx.AsyncClient() as client:
                if not query.strip():
                    # Get default icons from Lucide collection
                    response = await client.get(f"{self.base_url}/collection?prefix=lucide")
                    data = response.json()
                    icon_names = data.get("uncategorized", [])[:limit]
                    
                    return [
                        IconInfo(
                            id=self._make_icon_id("lucide", name),
                            name=name.replace("-", " "),
                            provider=self.name,
                            collection="lucide",
                            preview_url=f"{self.base_url}/lucide/{name}.svg?height=32",
                            tags=["outline", "minimal"],
                            license="MIT"
                        )
                        for name in icon_names
                    ]
                else:
                    # Search for icons
                    response = await client.get(f"{self.base_url}/search?query={query}&limit={limit}")
                    data = response.json()
                    
                    icons = []
                    for icon_name in data.get("icons", []):
                        if ":" in icon_name:
                            prefix, name = icon_name.split(":", 1)
                            icons.append(
                                IconInfo(
                                    id=self._make_icon_id(prefix, name),
                                    name=name.replace("-", " "),
                                    provider=self.name,
                                    collection=prefix,
                                    preview_url=f"{self.base_url}/{prefix}/{name}.svg?height=32",
                                    tags=["iconify"],
                                    license="MIT"
                                )
                            )
                    return icons
        except Exception as e:
            print(f"Iconify provider error: {e}")
            return []
    
    async def get_icon_svg(self, icon_id: str, size: int = 24) -> str:
        """Get SVG from Iconify API."""
        try:
            _, collection, name = self._parse_icon_id(icon_id)
            if not collection:
                return ""
            
            async with httpx.AsyncClient() as client:
                response = await client.get(f"{self.base_url}/{collection}/{name}.svg?height={size}")
                response.raise_for_status()
                return response.text
        except Exception as e:
            print(f"Iconify get_icon_svg error: {e}")
            return ""
    
    async def get_collections(self) -> List[Dict[str, Any]]:
        """Get Iconify collections."""
        try:
            async with httpx.AsyncClient() as client:
                response = await client.get(f"{self.base_url}/collections")
                data = response.json()
                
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
                            "provider": self.name,
                            "license": "MIT"
                        })
                
                return sorted(collections, key=lambda x: x["total_icons"], reverse=True)
        except Exception as e:
            print(f"Iconify get_collections error: {e}")
            return []


class PhosphorProvider(IconProvider):
    """Phosphor Icons API provider - 9,000+ icons with multiple weights."""
    
    def __init__(self):
        super().__init__("phosphor", "https://api.phosphoricons.com/v1")
    
    async def search_icons(self, query: str, limit: int = 20) -> List[IconInfo]:
        """Search Phosphor API for icons."""
        try:
            async with httpx.AsyncClient() as client:
                if not query.strip():
                    # Get some default popular icons
                    response = await client.get(f"{self.base_url}/icons?limit={limit}")
                else:
                    # Use fuzzy search
                    response = await client.get(f"{self.base_url}/search?q={query}&limit={limit}")
                
                data = response.json()
                icons = []
                
                for icon_data in data.get("icons", []):
                    name = icon_data.get("name", "")
                    category = icon_data.get("category", "regular")
                    tags = icon_data.get("tags", [])
                    
                    # Phosphor has multiple weights: thin, light, regular, bold, fill, duotone
                    variants = ["thin", "light", "regular", "bold", "fill", "duotone"]
                    
                    icons.append(
                        IconInfo(
                            id=self._make_icon_id(category, name),
                            name=name.replace("-", " "),
                            provider=self.name,
                            collection=category,
                            preview_url=f"https://phosphoricons.com/assets/regular/{name}.svg",
                            tags=tags,
                            variants=variants,
                            license="MIT"
                        )
                    )
                
                return icons[:limit]
        except Exception as e:
            print(f"Phosphor provider error: {e}")
            return []
    
    async def get_icon_svg(self, icon_id: str, size: int = 24) -> str:
        """Get SVG from Phosphor API."""
        try:
            _, weight, name = self._parse_icon_id(icon_id)
            if not weight:
                weight = "regular"
            
            async with httpx.AsyncClient() as client:
                response = await client.get(f"{self.base_url}/icon/{name}?weight={weight}")
                data = response.json()
                
                # Get SVG content and adjust size
                svg_content = data.get("svg", "")
                if svg_content and size != 24:
                    # Replace width/height attributes
                    svg_content = re.sub(r'width="[^"]*"', f'width="{size}"', svg_content)
                    svg_content = re.sub(r'height="[^"]*"', f'height="{size}"', svg_content)
                
                return svg_content
        except Exception as e:
            print(f"Phosphor get_icon_svg error: {e}")
            return ""
    
    async def get_collections(self) -> List[Dict[str, Any]]:
        """Get Phosphor collections (weights)."""
        return [
            {"id": "thin", "name": "Phosphor Thin", "total_icons": 9000, "provider": self.name, "license": "MIT"},
            {"id": "light", "name": "Phosphor Light", "total_icons": 9000, "provider": self.name, "license": "MIT"},
            {"id": "regular", "name": "Phosphor Regular", "total_icons": 9000, "provider": self.name, "license": "MIT"},
            {"id": "bold", "name": "Phosphor Bold", "total_icons": 9000, "provider": self.name, "license": "MIT"},
            {"id": "fill", "name": "Phosphor Fill", "total_icons": 9000, "provider": self.name, "license": "MIT"},
            {"id": "duotone", "name": "Phosphor Duotone", "total_icons": 9000, "provider": self.name, "license": "MIT"},
        ]


class SimpleIconsProvider(IconProvider):
    """Simple Icons provider - 3,300+ brand icons."""
    
    def __init__(self):
        super().__init__("simple", "https://cdn.jsdelivr.net/npm/simple-icons")
    
    async def search_icons(self, query: str, limit: int = 20) -> List[IconInfo]:
        """Search Simple Icons (brand icons)."""
        try:
            # Simple Icons doesn't have a search API, so we'll use a predefined list
            # of popular brands and filter by query
            popular_brands = [
                "github", "twitter", "facebook", "instagram", "linkedin", "youtube",
                "google", "microsoft", "apple", "amazon", "netflix", "spotify",
                "discord", "slack", "zoom", "figma", "adobe", "react", "vue", "angular"
            ]
            
            if query.strip():
                # Filter brands by query
                matching_brands = [brand for brand in popular_brands 
                                 if query.lower() in brand.lower()]
            else:
                matching_brands = popular_brands
            
            icons = []
            for brand in matching_brands[:limit]:
                icons.append(
                    IconInfo(
                        id=self._make_icon_id("brand", brand),
                        name=brand.title(),
                        provider=self.name,
                        collection="brand",
                        preview_url=f"{self.base_url}/icons/{brand}.svg",
                        tags=["brand", "logo", "company"],
                        license="CC0"
                    )
                )
            
            return icons
        except Exception as e:
            print(f"Simple Icons provider error: {e}")
            return []
    
    async def get_icon_svg(self, icon_id: str, size: int = 24) -> str:
        """Get SVG from Simple Icons CDN."""
        try:
            _, _, name = self._parse_icon_id(icon_id)
            
            async with httpx.AsyncClient() as client:
                response = await client.get(f"{self.base_url}/icons/{name}.svg")
                response.raise_for_status()
                svg_content = response.text
                
                # Adjust size if needed
                if size != 24:
                    svg_content = re.sub(r'width="[^"]*"', f'width="{size}"', svg_content)
                    svg_content = re.sub(r'height="[^"]*"', f'height="{size}"', svg_content)
                
                return svg_content
        except Exception as e:
            print(f"Simple Icons get_icon_svg error: {e}")
            return ""
    
    async def get_collections(self) -> List[Dict[str, Any]]:
        """Get Simple Icons collections."""
        return [
            {"id": "brand", "name": "Brand Icons", "total_icons": 3300, "provider": self.name, "license": "CC0"}
        ]


class TablerProvider(IconProvider):
    """Tabler Icons provider - 5,800+ outline icons."""
    
    def __init__(self):
        super().__init__("tabler", "https://cdn.jsdelivr.net/npm/@tabler/icons")
    
    async def search_icons(self, query: str, limit: int = 20) -> List[IconInfo]:
        """Search Tabler Icons."""
        try:
            # Tabler doesn't have a search API, so we'll use common icon names
            common_icons = [
                "home", "user", "settings", "search", "heart", "star", "plus", "minus",
                "edit", "delete", "download", "upload", "mail", "phone", "calendar",
                "clock", "map", "camera", "image", "file", "folder", "lock", "key"
            ]
            
            if query.strip():
                matching_icons = [icon for icon in common_icons 
                                if query.lower() in icon.lower()]
            else:
                matching_icons = common_icons
            
            icons = []
            for icon_name in matching_icons[:limit]:
                icons.append(
                    IconInfo(
                        id=self._make_icon_id("outline", icon_name),
                        name=icon_name.replace("-", " "),
                        provider=self.name,
                        collection="outline",
                        preview_url=f"{self.base_url}/icons/{icon_name}.svg",
                        tags=["outline", "stroke", "minimal"],
                        license="MIT"
                    )
                )
            
            return icons
        except Exception as e:
            print(f"Tabler provider error: {e}")
            return []
    
    async def get_icon_svg(self, icon_id: str, size: int = 24) -> str:
        """Get SVG from Tabler CDN."""
        try:
            _, _, name = self._parse_icon_id(icon_id)
            
            async with httpx.AsyncClient() as client:
                response = await client.get(f"{self.base_url}/icons/{name}.svg")
                response.raise_for_status()
                svg_content = response.text
                
                # Adjust size if needed
                if size != 24:
                    svg_content = re.sub(r'width="[^"]*"', f'width="{size}"', svg_content)
                    svg_content = re.sub(r'height="[^"]*"', f'height="{size}"', svg_content)
                
                return svg_content
        except Exception as e:
            print(f"Tabler get_icon_svg error: {e}")
            return ""
    
    async def get_collections(self) -> List[Dict[str, Any]]:
        """Get Tabler collections."""
        return [
            {"id": "outline", "name": "Tabler Outline", "total_icons": 5800, "provider": self.name, "license": "MIT"}
        ]


# Initialize providers
providers = {
    "iconify": IconifyProvider(),
    "phosphor": PhosphorProvider(), 
    "simple": SimpleIconsProvider(),
    "tabler": TablerProvider()
}


class ProviderManager:
    """Manages multiple icon providers and coordinates searches."""
    
    def __init__(self, providers: Dict[str, IconProvider]):
        self.providers = providers
    
    async def search_all_providers(self, query: str, limit: int = 50) -> List[IconInfo]:
        """Search across all providers and merge results."""
        all_icons = []
        tasks = []
        
        # Create async tasks for each provider
        per_provider_limit = max(1, limit // len(self.providers))
        for provider in self.providers.values():
            task = provider.search_icons(query, per_provider_limit)
            tasks.append(task)
        
        # Execute all searches concurrently
        results = await asyncio.gather(*tasks, return_exceptions=True)
        
        # Collect valid results
        for result in results:
            if isinstance(result, list):
                all_icons.extend(result)
        
        # Sort by relevance and deduplicate similar icons
        all_icons = self._rank_and_deduplicate(all_icons, query)
        
        return all_icons[:limit]
    
    async def search_by_provider(self, provider_name: str, query: str, limit: int = 20) -> List[IconInfo]:
        """Search a specific provider."""
        if provider_name not in self.providers:
            return []
        
        return await self.providers[provider_name].search_icons(query, limit)
    
    async def get_icon_from_any_provider(self, icon_id: str, size: int = 24) -> Tuple[str, IconInfo]:
        """Get icon SVG from the appropriate provider."""
        provider_name = icon_id.split(":")[0] if ":" in icon_id else "iconify"
        
        if provider_name not in self.providers:
            return "", None
        
        svg_content = await self.providers[provider_name].get_icon_svg(icon_id, size)
        
        # Create basic icon info
        parts = icon_id.split(":", 2)
        if len(parts) >= 3:
            _, collection, name = parts
        elif len(parts) == 2:
            collection, name = "", parts[1]
        else:
            collection, name = "", parts[0]
        
        icon_info = IconInfo(
            id=icon_id,
            name=name.replace("-", " "),
            provider=provider_name,
            collection=collection,
            preview_url="",
        )
        
        return svg_content, icon_info
    
    async def get_all_collections(self) -> List[Dict[str, Any]]:
        """Get collections from all providers."""
        all_collections = []
        
        for provider in self.providers.values():
            try:
                collections = await provider.get_collections()
                all_collections.extend(collections)
            except Exception as e:
                print(f"Error getting collections from {provider.name}: {e}")
        
        return all_collections
    
    def _rank_and_deduplicate(self, icons: List[IconInfo], query: str) -> List[IconInfo]:
        """Rank icons by relevance and remove near-duplicates."""
        if not query.strip():
            return icons
        
        query_lower = query.lower()
        
        # Calculate relevance scores
        for icon in icons:
            score = 0.0
            name_lower = icon.name.lower()
            
            # Exact match gets highest score
            if name_lower == query_lower:
                score = 1.0
            # Name starts with query
            elif name_lower.startswith(query_lower):
                score = 0.9
            # Name contains query
            elif query_lower in name_lower:
                score = 0.8
            # Tags contain query
            elif icon.tags and any(query_lower in tag.lower() for tag in icon.tags):
                score = 0.7
            else:
                score = 0.5
            
            # Boost score for popular providers
            if icon.provider == "iconify":
                score *= 1.1
            elif icon.provider == "phosphor":
                score *= 1.05
            
            icon.relevance_score = score
        
        # Sort by relevance score
        icons.sort(key=lambda x: x.relevance_score, reverse=True)
        
        # Basic deduplication - remove icons with very similar names
        seen_names = set()
        unique_icons = []
        
        for icon in icons:
            normalized_name = re.sub(r'[^a-z]', '', icon.name.lower())
            if normalized_name not in seen_names:
                seen_names.add(normalized_name)
                unique_icons.append(icon)
        
        return unique_icons


# Initialize provider manager
provider_manager = ProviderManager(providers)


# MCP Tools

@mcp.tool()
async def search_icons(query: str, limit: int = 20) -> str:
    """
    Search for icons across all providers (Iconify, Phosphor, Simple Icons, Tabler).
    
    Args:
        query: Search term for icons (e.g., "home", "user", "arrow")
        limit: Maximum number of results to return (default: 20, max: 50)
    
    Returns:
        JSON string with merged icon results from all providers
    
    Example:
        search_icons("home", 10)
    """
    try:
        limit = min(max(1, limit), MAX_ICONS_PER_SEARCH)
        
        icons = await provider_manager.search_all_providers(query, limit)
        
        result = {
            "success": True,
            "query": query,
            "total_results": len(icons),
            "providers": list(set(icon.provider for icon in icons)),
            "icons": [
                {
                    "id": icon.id,
                    "name": icon.name,
                    "provider": icon.provider,
                    "collection": icon.collection,
                    "preview_url": icon.preview_url,
                    "tags": icon.tags or [],
                    "variants": icon.variants or [],
                    "license": icon.license,
                    "relevance_score": round(icon.relevance_score, 2)
                }
                for icon in icons
            ]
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
        icon_id: Icon identifier in format "provider:collection:name" (e.g., "phosphor:regular:home")
        size: Icon size in pixels (default: 24)
    
    Returns:
        JSON string with SVG code and metadata
    
    Example:
        get_icon("phosphor:bold:home", 32)
    """
    try:
        size = max(8, min(512, size))
        
        svg_content, icon_info = await provider_manager.get_icon_from_any_provider(icon_id, size)
        
        if not svg_content:
            raise ValueError(f"Icon not found or provider not available: {icon_id}")
        
        result = {
            "success": True,
            "icon_id": icon_id,
            "provider": icon_info.provider,
            "collection": icon_info.collection,
            "name": icon_info.name,
            "size": size,
            "svg_code": svg_content,
            "license": icon_info.license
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
    List available icon collections from all providers.
    
    Returns:
        JSON string with collections from all providers
    
    Example:
        get_icon_collections()
    """
    try:
        collections = await provider_manager.get_all_collections()
        
        # Group by provider
        by_provider = {}
        for collection in collections:
            provider = collection["provider"]
            if provider not in by_provider:
                by_provider[provider] = []
            by_provider[provider].append(collection)
        
        result = {
            "success": True,
            "total_providers": len(by_provider),
            "total_collections": len(collections),
            "providers": by_provider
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
        icon_id: Icon identifier in format "provider:collection:name"
        framework: Target framework - "html", "react", "vue", or "svg" (default: "html")
        size: Icon size in pixels (default: 24)
    
    Returns:
        JSON string with generated code snippet
    
    Example:
        generate_icon_code("phosphor:bold:home", "react", 24)
    """
    try:
        size = max(8, min(512, size))
        framework = framework.lower()
        
        if framework not in ["html", "react", "vue", "svg"]:
            framework = "html"
        
        svg_content, icon_info = await provider_manager.get_icon_from_any_provider(icon_id, size)
        
        if not svg_content:
            raise ValueError(f"Icon not found: {icon_id}")
        
        # Generate framework-specific code
        display_name = icon_info.name.replace("-", " ").title()
        
        if framework == "html":
            code = f'<!-- {display_name} Icon from {icon_info.provider.title()} -->\n{svg_content}'
        elif framework == "react":
            # Convert SVG attributes to React format
            react_svg = svg_content.replace('stroke-width', 'strokeWidth')
            react_svg = react_svg.replace('fill-rule', 'fillRule')
            react_svg = react_svg.replace('clip-rule', 'clipRule')
            component_name = display_name.replace(" ", "") + "Icon"
            code = f'// {display_name} Icon from {icon_info.provider.title()}\nconst {component_name} = () => (\n  {react_svg}\n);'
        elif framework == "vue":
            code = f'<!-- {display_name} Icon from {icon_info.provider.title()} -->\n<template>\n  {svg_content}\n</template>'
        else:  # svg
            code = svg_content
        
        result = {
            "success": True,
            "icon_id": icon_id,
            "provider": icon_info.provider,
            "framework": framework,
            "size": size,
            "code": code,
            "license": icon_info.license
        }
        
        return json.dumps(result, indent=2)
        
    except Exception as e:
        error_result = {
            "success": False,
            "error": f"Failed to generate code: {str(e)}",
            "code": None
        }
        return json.dumps(error_result, indent=2)


@mcp.tool()
async def search_by_provider(provider: str, query: str, limit: int = 20) -> str:
    """
    Search for icons in a specific provider.
    
    Args:
        provider: Provider name ("iconify", "phosphor", "simple", "tabler")
        query: Search term for icons
        limit: Maximum number of results (default: 20)
    
    Returns:
        JSON string with icons from the specified provider
    
    Example:
        search_by_provider("phosphor", "home", 10)
    """
    try:
        if provider not in providers:
            available = list(providers.keys())
            raise ValueError(f"Provider '{provider}' not found. Available: {available}")
        
        icons = await provider_manager.search_by_provider(provider, query, limit)
        
        result = {
            "success": True,
            "provider": provider,
            "query": query,
            "count": len(icons),
            "icons": [
                {
                    "id": icon.id,
                    "name": icon.name,
                    "collection": icon.collection,
                    "preview_url": icon.preview_url,
                    "tags": icon.tags or [],
                    "variants": icon.variants or [],
                    "license": icon.license
                }
                for icon in icons
            ]
        }
        
        return json.dumps(result, indent=2)
        
    except Exception as e:
        error_result = {
            "success": False,
            "error": f"Failed to search provider '{provider}': {str(e)}",
            "icons": []
        }
        return json.dumps(error_result, indent=2)


@mcp.tool()
async def get_provider_info() -> str:
    """
    Get information about available icon providers.
    
    Returns:
        JSON string with provider information and capabilities
    
    Example:
        get_provider_info()
    """
    try:
        provider_info = {
            "iconify": {
                "name": "Iconify",
                "description": "275,000+ icons from 200+ open source collections",
                "total_icons": 275000,
                "collections": ["lucide", "heroicons", "material-symbols", "mdi", "tabler", "etc"],
                "license": "MIT",
                "strengths": ["Huge variety", "High quality", "Well maintained"]
            },
            "phosphor": {
                "name": "Phosphor Icons",
                "description": "9,000+ icons with multiple weights and styles",
                "total_icons": 9000,
                "collections": ["thin", "light", "regular", "bold", "fill", "duotone"],
                "license": "MIT", 
                "strengths": ["Multiple weights", "Consistent design", "Modern style"]
            },
            "simple": {
                "name": "Simple Icons",
                "description": "3,300+ brand and company logos",
                "total_icons": 3300,
                "collections": ["brand"],
                "license": "CC0",
                "strengths": ["Brand icons", "Company logos", "Social media"]
            },
            "tabler": {
                "name": "Tabler Icons", 
                "description": "5,800+ outline-style icons",
                "total_icons": 5800,
                "collections": ["outline"],
                "license": "MIT",
                "strengths": ["Clean design", "Outline style", "UI focused"]
            }
        }
        
        result = {
            "success": True,
            "total_providers": len(provider_info),
            "estimated_total_icons": sum(p["total_icons"] for p in provider_info.values()),
            "providers": provider_info
        }
        
        return json.dumps(result, indent=2)
        
    except Exception as e:
        error_result = {
            "success": False,
            "error": f"Failed to get provider info: {str(e)}"
        }
        return json.dumps(error_result, indent=2)


if __name__ == "__main__":
    # Run the server
    mcp.run()