#!/usr/bin/env node

/**
 * Owsso OS — MCP Server
 *
 * Provides live project context and tracker updates to agent sessions.
 * Runs as a stdio MCP server.
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js'
import { TOOL_DEFINITIONS, handleTool } from './tools/index.js'

const server = new Server(
  {
    name: 'owsso-os',
    version: '1.0.0',
  },
  {
    capabilities: {
      tools: {},
    },
  }
)

// List available tools
server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: TOOL_DEFINITIONS,
}))

// Handle tool calls
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params
  return handleTool(name, (args || {}) as Record<string, unknown>)
})

// Start the server
async function main() {
  const transport = new StdioServerTransport()
  await server.connect(transport)
  console.error('Owsso OS MCP server running on stdio')
}

main().catch((err) => {
  console.error('Failed to start MCP server:', err)
  process.exit(1)
})
