import http from "node:http";
import open from "open";
import { BaseCommand } from "./ICommand.js";

/**
 * Helper function to check Linear token status
 */
async function checkLinearToken(
	token: string,
): Promise<{ valid: boolean; error?: string }> {
	try {
		const response = await fetch("https://api.linear.app/graphql", {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				Authorization: token,
			},
			body: JSON.stringify({
				query: "{ viewer { id email name } }",
			}),
		});

		const data = (await response.json()) as any;

		if (data.errors) {
			return {
				valid: false,
				error: data.errors[0]?.message || "Unknown error",
			};
		}

		return { valid: true };
	} catch (error) {
		return { valid: false, error: (error as Error).message };
	}
}

/**
 * Refresh token command - refresh a specific Linear token
 */
export class RefreshTokenCommand extends BaseCommand {
	async execute(_args: string[]): Promise<void> {
		if (!this.app.config.exists()) {
			this.logError("No edge configuration found. Please run setup first.");
			process.exit(1);
		}

		const config = this.app.config.load();
		const workspaceId = config.linearWorkspaceId;
		const workspaceName = config.linearWorkspaceName || workspaceId;
		const currentToken = config.linearToken;

		if (!workspaceId || !currentToken) {
			this.logError(
				"No Linear workspace credentials found. Run 'cyrus self-auth' first.",
			);
			process.exit(1);
		}

		console.log("Checking current token status...\n");
		const status = await checkLinearToken(currentToken);
		console.log(
			`${workspaceName || workspaceId}: ${
				status.valid ? "✅ Valid" : `❌ Invalid - ${status.error}`
			}`,
		);
		console.log(`\nRefreshing token for ${workspaceName || workspaceId}...`);
		console.log("Opening Linear OAuth flow in your browser...");

		// Use the proxy's OAuth flow with a callback to localhost
		const serverPort = process.env.CYRUS_SERVER_PORT
			? parseInt(process.env.CYRUS_SERVER_PORT, 10)
			: 3456;
		const callbackUrl = `http://localhost:${serverPort}/callback`;
		const proxyUrl = this.app.getProxyUrl();
		const oauthUrl = `${proxyUrl}/oauth/authorize?callback=${encodeURIComponent(
			callbackUrl,
		)}`;

		console.log(`\nPlease complete the OAuth flow in your browser.`);
		console.log(
			`If the browser doesn't open automatically, visit:\n${oauthUrl}\n`,
		);

		// Start a temporary server to receive the OAuth callback
		let tokenReceived: string | null = null;

		const server = await new Promise<any>((resolve) => {
			const s = http.createServer((req: any, res: any) => {
				if (req.url?.startsWith("/callback")) {
					const url = new URL(req.url, `http://localhost:${serverPort}`);
					tokenReceived = url.searchParams.get("token");

					res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
					res.end(`
            <html>
              <head>
                <meta charset="UTF-8">
              </head>
              <body style="font-family: system-ui; padding: 40px; text-align: center;">
                <h2>✅ Authorization successful!</h2>
                <p>You can close this window and return to your terminal.</p>
                <script>setTimeout(() => window.close(), 2000);</script>
              </body>
            </html>
          `);
				} else {
					res.writeHead(404);
					res.end("Not found");
				}
			});
			const isExternalHost =
				process.env.CYRUS_HOST_EXTERNAL?.toLowerCase().trim() === "true";
			const host = isExternalHost ? "0.0.0.0" : "localhost";

			s.listen(serverPort, host, () => {
				console.log("Waiting for OAuth callback...");
				resolve(s);
			});
		});

		await open(oauthUrl);

		// Wait for the token with timeout
		const startTime = Date.now();
		while (!tokenReceived && Date.now() - startTime < 120000) {
			await new Promise((resolve) => setTimeout(resolve, 100));
		}

		server.close();

		if (typeof tokenReceived !== "string") {
			this.logError("Invalid token received from OAuth flow");
			return;
		}

		const newToken = tokenReceived as string;
		if (!newToken.startsWith("lin_oauth_")) {
			this.logError("Invalid token received from OAuth flow");
			return;
		}

		// Verify the new token
		const verifyResult = await checkLinearToken(newToken);
		if (!verifyResult.valid) {
			this.logError(`New token is invalid: ${verifyResult.error}`);
			return;
		}

		this.app.config.update((cfg) => {
			cfg.linearToken = newToken;
			return cfg;
		});

		this.logSuccess("Workspace token refreshed and saved");
	}
}
