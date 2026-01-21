import { execSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import * as readline from "node:readline";
import {
	DEFAULT_BASE_BRANCH,
	DEFAULT_CONFIG_FILENAME,
	DEFAULT_WORKTREES_DIR,
	type EdgeConfig,
} from "cyrus-core";
import { BaseCommand } from "./ICommand.js";

/**
 * Workspace credentials extracted from existing repository configurations
 */
interface WorkspaceCredentials {
	id: string;
	name: string;
}

/**
 * Self-add-repo command - clones a repo and adds it to config.json
 *
 * Usage:
 *   cyrus self-add-repo                      # prompts for everything
 *   cyrus self-add-repo <url>                # prompts for workspace if multiple
 *   cyrus self-add-repo <url> <workspace>    # no prompts
 */
export class SelfAddRepoCommand extends BaseCommand {
	private rl: readline.Interface | null = null;

	private getReadline(): readline.Interface {
		if (!this.rl) {
			this.rl = readline.createInterface({
				input: process.stdin,
				output: process.stdout,
			});
		}
		return this.rl;
	}

	private prompt(question: string): Promise<string> {
		return new Promise((resolve) => {
			this.getReadline().question(question, (answer) => resolve(answer.trim()));
		});
	}

	private cleanup(): void {
		if (this.rl) {
			this.rl.close();
			this.rl = null;
		}
	}

	async execute(args: string[]): Promise<void> {
		let url = args[0];

		try {
			// Load config
			const configPath = resolve(this.app.cyrusHome, DEFAULT_CONFIG_FILENAME);
			let config: EdgeConfig;
			try {
				config = JSON.parse(readFileSync(configPath, "utf-8")) as EdgeConfig;
			} catch {
				this.logError(`Config file not found: ${configPath}`);
				process.exit(1);
			}

			if (!config.repositories) {
				config.repositories = [];
			}

			// Get URL if not provided
			if (!url) {
				url = await this.prompt("Repository URL: ");
				if (!url) {
					this.logError("URL is required");
					process.exit(1);
				}
			}

			// Extract repo name from URL
			const repoName = url
				.split("/")
				.pop()
				?.replace(/\.git$/, "");
			if (!repoName) {
				this.logError("Could not extract repo name from URL");
				process.exit(1);
			}

			// Check for duplicate
			if (config.repositories.some((r) => r.name === repoName)) {
				this.logError(`Repository '${repoName}' already exists in config`);
				process.exit(1);
			}

			const workspaceId = config.linearWorkspaceId;
			const workspaceName = config.linearWorkspaceName || workspaceId;
			if (!workspaceId || !config.linearToken) {
				this.logError(
					"No Linear workspace credentials found. Run 'cyrus self-auth' first.",
				);
				process.exit(1);
			}

			const selectedWorkspace: WorkspaceCredentials = {
				id: workspaceId,
				name: workspaceName || workspaceId,
			};

			// Clone the repo
			const repositoryPath = resolve(this.app.cyrusHome, "repos", repoName);

			if (existsSync(repositoryPath)) {
				console.log(`Repository already exists at ${repositoryPath}`);
			} else {
				console.log(`Cloning ${url}...`);
				try {
					execSync(`git clone ${url} ${repositoryPath}`, { stdio: "inherit" });
				} catch {
					this.logError("Failed to clone repository");
					process.exit(1);
				}
			}

			// Generate UUID and add to config
			const id = randomUUID();

			config.repositories.push({
				id,
				name: repoName,
				repositoryPath,
				baseBranch: DEFAULT_BASE_BRANCH,
				workspaceBaseDir: resolve(this.app.cyrusHome, DEFAULT_WORKTREES_DIR),
				linearWorkspaceId: selectedWorkspace.id,
				linearWorkspaceName: selectedWorkspace.name,
				isActive: true,
			});

			writeFileSync(configPath, JSON.stringify(config, null, "\t"), "utf-8");

			console.log(`\nAdded: ${repoName}`);
			console.log(`  ID: ${id}`);
			console.log(`  Workspace: ${selectedWorkspace.name}`);
			process.exit(0);
		} finally {
			this.cleanup();
		}
	}
}
