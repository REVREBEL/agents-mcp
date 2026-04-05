#!/usr/bin/env python3
"""
REVREBEL Zilliz Cloud MCP Server
A Model Context Protocol server that enables Claude to interact with Zilliz Cloud vector database
for logging discoveries, searching knowledge, and maintaining a semantic memory system.

Author: REVREBEL
Version: 1.0.0
"""

import os
import json
from typing import Any, Optional, Literal
from datetime import datetime

from mcp.server.fastmcp import FastMCP
from pydantic import BaseModel, Field
import httpx

# Initialize MCP server
mcp = FastMCP(
    "revrebel-zilliz",
    dependencies=["httpx", "pydantic"]
)

# Configuration
ZILLIZ_ENDPOINT = os.getenv("ZILLIZ_ENDPOINT", "")
ZILLIZ_TOKEN = os.getenv("ZILLIZ_TOKEN", "")
CHARACTER_LIMIT = 25000

# Collection definitions
COLLECTIONS = Literal[
    "persona_revrebel",
    "prod_asset_embeddings", 
    "prod_doc_search",
    "prod_recommendations"
]


class VectorInsertInput(BaseModel):
    """Input schema for inserting vectors into a collection"""
    collection_name: COLLECTIONS = Field(
        description="Target collection name. Choose based on content type: "
        "prod_doc_search for discoveries/insights, prod_asset_embeddings for visual assets, "
        "persona_revrebel for brand voice, prod_recommendations for suggestions"
    )
    data: list[dict[str, Any]] = Field(
        description="Array of entities to insert. Each entity must include 'primary_key' and 'vector' fields, "
        "plus collection-specific fields. Example for discovery: "
        "{primary_key: 'discovery_2025-10-28_topic', vector: [0.1, 0.2, ...], domain: 'coding', "
        "artifact_type: 'discovery', created_ym: '2025-10', dynamic_field: {...}}",
        min_length=1
    )
    
    model_config = {"extra": "forbid"}


class VectorSearchInput(BaseModel):
    """Input schema for semantic vector search"""
    collection_name: COLLECTIONS = Field(
        description="Collection to search in"
    )
    query_vectors: list[list[float]] = Field(
        description="Query vector(s) for similarity search. Use 1536 dimensions for text collections "
        "(prod_doc_search, persona_revrebel, prod_recommendations) or 512 dimensions for "
        "prod_asset_embeddings"
    )
    limit: int = Field(
        default=5,
        ge=1,
        le=100,
        description="Number of results to return (1-100)"
    )
    filter_expr: Optional[str] = Field(
        default=None,
        description="Boolean filter expression. Examples: "
        "'domain == \"coding\"', 'created_ym >= \"2025-10\"', "
        "'status == \"active\" && module == \"Brand Core\"'"
    )
    output_fields: Optional[list[str]] = Field(
        default=None,
        description="Fields to return. Use ['*'] for all fields or specify specific fields"
    )
    
    model_config = {"extra": "forbid"}


class VectorQueryInput(BaseModel):
    """Input schema for metadata-based query (no vector similarity)"""
    collection_name: COLLECTIONS = Field(
        description="Collection to query"
    )
    filter_expr: str = Field(
        description="Boolean filter expression. Required for query operations. "
        "Examples: 'created_ym == \"2025-10\"', 'primary_key in [\"key1\", \"key2\"]'"
    )
    output_fields: Optional[list[str]] = Field(
        default=None,
        description="Fields to return. Use ['*'] for all fields"
    )
    limit: int = Field(
        default=100,
        ge=1,
        le=1000,
        description="Maximum number of results (1-1000)"
    )
    offset: int = Field(
        default=0,
        ge=0,
        description="Number of results to skip for pagination"
    )
    
    model_config = {"extra": "forbid"}


class VectorDeleteInput(BaseModel):
    """Input schema for deleting vectors"""
    collection_name: COLLECTIONS = Field(
        description="Collection to delete from"
    )
    filter_expr: str = Field(
        description="Boolean expression to match entities to delete. "
        "BE CAREFUL: This is permanent! Use specific filters. "
        "Example: 'primary_key == \"specific_key_to_delete\"'"
    )
    
    model_config = {"extra": "forbid"}


async def make_zilliz_request(
    method: str,
    endpoint: str,
    data: Optional[dict] = None
) -> dict[str, Any]:
    """
    Make authenticated request to Zilliz Cloud API
    
    Args:
        method: HTTP method (GET, POST, etc.)
        endpoint: API endpoint path (e.g., '/v1/vector/insert')
        data: Request body data
        
    Returns:
        API response as dictionary
        
    Raises:
        httpx.HTTPError: On request failure
    """
    if not ZILLIZ_ENDPOINT or not ZILLIZ_TOKEN:
        raise ValueError(
            "Zilliz credentials not configured. Set ZILLIZ_ENDPOINT and ZILLIZ_TOKEN environment variables."
        )
    
    url = f"https://{ZILLIZ_ENDPOINT}{endpoint}"
    headers = {
        "Authorization": f"Bearer {ZILLIZ_TOKEN}",
        "Content-Type": "application/json"
    }
    
    async with httpx.AsyncClient(timeout=30.0) as client:
        if method.upper() == "GET":
            response = await client.get(url, headers=headers, params=data)
        else:
            response = await client.post(url, headers=headers, json=data)
        
        response.raise_for_status()
        return response.json()


def format_response(data: Any, truncate: bool = True) -> str:
    """
    Format API response as readable JSON string
    
    Args:
        data: Response data to format
        truncate: Whether to truncate to CHARACTER_LIMIT
        
    Returns:
        Formatted JSON string
    """
    formatted = json.dumps(data, indent=2, ensure_ascii=False)
    
    if truncate and len(formatted) > CHARACTER_LIMIT:
        truncated_length = CHARACTER_LIMIT - 100
        formatted = formatted[:truncated_length] + "\n\n... [Response truncated due to length]"
    
    return formatted


@mcp.tool()
async def insert_vectors(input: VectorInsertInput) -> str:
    """
    Insert new vectors into a collection to log discoveries, insights, or assets.
    
    Use this to permanently store:
    - Conversation discoveries and insights (prod_doc_search)
    - Brand assets with visual embeddings (prod_asset_embeddings)
    - Brand voice guidelines (persona_revrebel)
    - Recommendations and best practices (prod_recommendations)
    
    Each entity MUST have:
    - primary_key: Unique identifier (e.g., 'discovery_2025-10-28_topic')
    - vector: Embedding array (1536-dim for text, 512-dim for images)
    - Collection-specific required fields (see schema docs)
    
    The dynamic_field JSON object can store flexible metadata.
    
    Returns: Success message with insert count and IDs
    
    Examples:
      - Log conversation insight: collection='prod_doc_search', entity with discovery metadata
      - Store brand logo: collection='prod_asset_embeddings', entity with visual metadata
    """
    try:
        payload = {
            "collectionName": input.collection_name,
            "data": input.data
        }
        
        result = await make_zilliz_request("POST", "/v1/vector/insert", payload)
        
        return format_response({
            "success": True,
            "message": f"Successfully inserted {result.get('data', {}).get('insertCount', 0)} vectors",
            "collection": input.collection_name,
            "insert_ids": result.get('data', {}).get('insertIds', []),
            "timestamp": datetime.utcnow().isoformat()
        })
        
    except Exception as e:
        return format_response({
            "success": False,
            "error": str(e),
            "suggestion": "Check that: 1) Vector dimensions match collection schema, "
            "2) All required fields are present, 3) primary_key is unique"
        })


@mcp.tool()
async def upsert_vectors(input: VectorInsertInput) -> str:
    """
    Insert or update vectors - if primary_key exists, updates it; otherwise inserts new.
    
    Use this to:
    - Refine existing discoveries with new information
    - Update insights as understanding evolves
    - Correct or enhance previous entries
    
    Same input schema as insert_vectors, but allows updating existing entities.
    If primary_key matches an existing entity, that entity is updated.
    If primary_key is new, a new entity is inserted.
    
    Returns: Success message with upsert count
    
    Example:
      - Enhance yesterday's discovery with today's learnings
      - Update confidence scores as patterns are verified
    """
    try:
        payload = {
            "collectionName": input.collection_name,
            "data": input.data
        }
        
        result = await make_zilliz_request("POST", "/v1/vector/upsert", payload)
        
        return format_response({
            "success": True,
            "message": f"Successfully upserted vectors in {input.collection_name}",
            "collection": input.collection_name,
            "timestamp": datetime.utcnow().isoformat()
        })
        
    except Exception as e:
        return format_response({
            "success": False,
            "error": str(e),
            "suggestion": "Verify vector dimensions and required fields match collection schema"
        })


@mcp.tool()
async def search_vectors(input: VectorSearchInput) -> str:
    """
    Semantic search using vector similarity - find related knowledge by meaning.
    
    Use this to:
    - Recall past conversations: "Remember when we discussed authentication?"
    - Find similar content: "Find discoveries related to this topic"
    - Discover patterns: "What have we learned about X?"
    
    Returns entities with highest cosine similarity to query vector.
    Combine with filter_expr to narrow results by metadata.
    
    Response includes similarity scores (0-1, higher = more similar for COSINE).
    
    Returns: List of similar entities with scores and metadata
    
    Examples:
      - Find related discoveries: Embed "OAuth patterns" → search prod_doc_search
      - Find similar assets: Use CLIP embedding → search prod_asset_embeddings
      - With filters: search where status='active' AND created_ym='2025-10'
    """
    try:
        payload = {
            "collectionName": input.collection_name,
            "data": input.query_vectors,
            "annsField": "vector",
            "limit": input.limit,
            "metricType": "COSINE",
            "searchParams": {"ef": 128}
        }
        
        if input.filter_expr:
            payload["filter"] = input.filter_expr
        
        if input.output_fields:
            payload["outputFields"] = input.output_fields
        else:
            # Default output fields
            payload["outputFields"] = ["primary_key", "dynamic_field"]
        
        result = await make_zilliz_request("POST", "/v1/vector/search", payload)
        
        # Format results for readability
        response_data = {
            "success": True,
            "collection": input.collection_name,
            "results": result.get("data", []),
            "result_count": len(result.get("data", [])),
            "note": "distance field: higher = more similar for COSINE metric (0-1 range)"
        }
        
        return format_response(response_data)
        
    except Exception as e:
        return format_response({
            "success": False,
            "error": str(e),
            "suggestion": "Verify: 1) Vector dimensions match collection (1536 or 512), "
            "2) Filter syntax is correct, 3) Collection exists and has data"
        })


@mcp.tool()
async def query_vectors(input: VectorQueryInput) -> str:
    """
    Query vectors by metadata filters (no vector similarity) - browse knowledge by attributes.
    
    Use this to:
    - List all discoveries from a time period: filter='created_ym == "2025-10"'
    - Find specific entities: filter='primary_key in ["key1", "key2"]'
    - Browse by category: filter='domain == "coding" && artifact_type == "solution"'
    
    Unlike search_vectors, this uses only metadata filters, not semantic similarity.
    
    Filter operators: ==, !=, >, <, >=, <=, in, &&, ||, not
    
    Returns: Entities matching the filter expression
    
    Examples:
      - All October discoveries: filter='created_ym == "2025-10"'
      - Active brand guidelines: filter='status == "active"'
      - Approved logos: filter='asset_type == "logo" && approval_status == "approved"'
    """
    try:
        payload = {
            "collectionName": input.collection_name,
            "filter": input.filter_expr,
            "limit": input.limit,
            "offset": input.offset
        }
        
        if input.output_fields:
            payload["outputFields"] = input.output_fields
        else:
            payload["outputFields"] = ["*"]
        
        result = await make_zilliz_request("POST", "/v1/vector/query", payload)
        
        response_data = {
            "success": True,
            "collection": input.collection_name,
            "results": result.get("data", []),
            "result_count": len(result.get("data", [])),
            "limit": input.limit,
            "offset": input.offset
        }
        
        return format_response(response_data)
        
    except Exception as e:
        return format_response({
            "success": False,
            "error": str(e),
            "suggestion": "Check filter expression syntax. Examples: "
            "'field == \"value\"', 'field in [\"val1\", \"val2\"]', "
            "'field1 == \"x\" && field2 > 5'"
        })


@mcp.tool()
async def delete_vectors(input: VectorDeleteInput) -> str:
    """
    Delete vectors matching a filter expression - PERMANENT OPERATION!
    
    ⚠️ WARNING: This operation is irreversible. Use specific filters.
    
    Use this to:
    - Remove deprecated entries: filter='status == "deprecated"'
    - Clean up test data: filter='primary_key == "test_entry"'
    - Delete outdated knowledge: filter='created_ym < "2024-01" && status == "draft"'
    
    Best practice: Query first to verify what will be deleted, then delete.
    
    Returns: Success message with delete count
    
    Examples:
      - Delete specific entry: filter='primary_key == "entry_to_delete"'
      - Clean old drafts: filter='approval_status == "draft" && created_ym < "2024-06"'
    """
    try:
        # Safety check - require specific filter
        if not input.filter_expr or input.filter_expr.strip() == "":
            return format_response({
                "success": False,
                "error": "Empty filter expression not allowed for safety",
                "suggestion": "Provide a specific filter to delete targeted entities"
            })
        
        payload = {
            "collectionName": input.collection_name,
            "filter": input.filter_expr
        }
        
        result = await make_zilliz_request("POST", "/v1/vector/delete", payload)
        
        return format_response({
            "success": True,
            "message": "Successfully deleted vectors",
            "collection": input.collection_name,
            "filter_used": input.filter_expr,
            "timestamp": datetime.utcnow().isoformat(),
            "warning": "This operation is permanent and cannot be undone"
        })
        
    except Exception as e:
        return format_response({
            "success": False,
            "error": str(e)
        })


@mcp.tool()
async def get_collection_stats(collection_name: COLLECTIONS) -> str:
    """
    Get statistics about a collection including entity count and index status.
    
    Use this to:
    - Check how much knowledge has been accumulated
    - Verify collection exists and is accessible
    - Monitor collection health
    
    Returns: Collection statistics including row count
    
    Example:
      - Check prod_doc_search size before querying
    """
    try:
        result = await make_zilliz_request(
            "GET",
            "/v1/vector/collections/stats",
            {"collectionName": collection_name}
        )
        
        return format_response({
            "success": True,
            "collection": collection_name,
            "stats": result.get("data", {}),
            "entity_count": result.get("data", {}).get("rowCount", 0)
        })
        
    except Exception as e:
        return format_response({
            "success": False,
            "error": str(e),
            "suggestion": "Verify collection name is correct: persona_revrebel, "
            "prod_asset_embeddings, prod_doc_search, or prod_recommendations"
        })


@mcp.tool()
async def describe_collection(collection_name: COLLECTIONS) -> str:
    """
    Get detailed schema information for a collection.
    
    Use this to:
    - Understand what fields are available before inserting
    - Verify field types and dimensions
    - Check index configuration
    
    Returns: Complete collection schema including field types and vector dimensions
    
    Example:
      - Before first insert: Check what fields are required
    """
    try:
        result = await make_zilliz_request(
            "GET",
            "/v1/vector/collections/describe",
            {"collectionName": collection_name}
        )
        
        return format_response({
            "success": True,
            "collection": collection_name,
            "schema": result.get("data", {})
        })
        
    except Exception as e:
        return format_response({
            "success": False,
            "error": str(e)
        })


if __name__ == "__main__":
    # Run the MCP server
    mcp.run()
