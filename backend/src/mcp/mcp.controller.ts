import { All, Controller, Req, Res } from '@nestjs/common';
import type { Request, Response } from 'express';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { baseUrl } from '../oauth/oauth.controller.js';
import { OAuthService } from '../oauth/oauth.service.js';
import { registerTools } from './tools.js';

/**
 * The MCP endpoint Claude connects to (a custom connector). Stateless: each
 * request gets a fresh server. Tools act through the regular API with the
 * caller's access token, so they can do exactly what the owner can.
 */
@Controller('mcp')
export class McpController {
  constructor(private readonly oauth: OAuthService) {}

  @All()
  async handle(@Req() req: Request, @Res() res: Response) {
    const base = baseUrl(req);
    const token = /^Bearer (\S+)$/.exec(req.headers.authorization ?? '')?.[1];
    if (!token || !(await this.oauth.userForAccessToken(token))) {
      res
        .status(401)
        .set('WWW-Authenticate', `Bearer resource_metadata="${base}/.well-known/oauth-protected-resource"`)
        .json({ error: 'invalid_token', error_description: 'Connect The Office in Claude to get access.' });
      return;
    }
    if (req.method !== 'POST') {
      res.status(405).set('Allow', 'POST').json({ jsonrpc: '2.0', error: { code: -32000, message: 'Method not allowed.' }, id: null });
      return;
    }

    const server = new McpServer(
      { name: 'the-office', title: 'The Office', version: '1.0.0' },
      {
        instructions:
          "The Office is Tekenatei Franklyn's private workspace: tasks and calendar, goals, daily log, notes, spaces, learning library, shopping list, expenses, ventures (Franklyn Group) and opportunities (events, scholarships, grants and pitches). Start with get_overview or search. Use the specific tools for common actions, and office_api (with api_guide) for anything else. Dates are in Africa/Lagos time. Confirm before deleting things.",
      },
    );
    registerTools(server, { base, token });
    const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
    res.on('close', () => {
      void transport.close();
      void server.close();
    });
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  }
}
