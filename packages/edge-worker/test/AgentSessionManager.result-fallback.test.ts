import type {
	SDKAssistantMessage,
	SDKResultMessage,
} from "cyrus-claude-runner";
import type { IIssueTrackerService } from "cyrus-core";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AgentSessionManager } from "../src/AgentSessionManager";

describe("AgentSessionManager - Result Fallback", () => {
	let manager: AgentSessionManager;
	let mockIssueTracker: IIssueTrackerService;
	let createAgentActivitySpy: any;
	const sessionId = "test-session-123";
	const issueId = "issue-123";
	const claudeSessionId = "claude-session-123";

	beforeEach(() => {
		mockIssueTracker = {
			createAgentActivity: vi.fn().mockResolvedValue({
				success: true,
				agentActivity: Promise.resolve({ id: "activity-123" }),
			}),
			fetchIssue: vi.fn(),
			getIssueLabels: vi.fn().mockResolvedValue([]),
		} as any;

		createAgentActivitySpy = vi.spyOn(mockIssueTracker, "createAgentActivity");

		const procedureAnalyzer = {
			getCurrentSubroutine: () => ({
				name: "question-answer",
				singleTurn: true,
				suppressThoughtPosting: true,
			}),
			getNextSubroutine: () => null,
		};

		manager = new AgentSessionManager(
			mockIssueTracker,
			undefined,
			undefined,
			procedureAnalyzer as any,
		);

		manager.createLinearAgentSession(
			sessionId,
			issueId,
			{
				id: issueId,
				identifier: "TEST-123",
				title: "Test Issue",
				description: "Test description",
				branchName: "test-branch",
			},
			{
				path: "/test/workspace",
				isGitWorktree: false,
			},
		);

		const session = manager.getSession(sessionId);
		if (session) {
			session.claudeSessionId = claudeSessionId;
		}
	});

	it("posts a response when max turns is hit in a single-turn subroutine", async () => {
		const assistantMessage: SDKAssistantMessage = {
			type: "assistant",
			message: {
				role: "assistant",
				content: "Final answer text",
			} as any,
			parent_tool_use_id: null,
			session_id: claudeSessionId,
		} as SDKAssistantMessage;

		await manager.handleClaudeMessage(sessionId, assistantMessage);
		createAgentActivitySpy.mockClear();

		const resultMessage: SDKResultMessage = {
			type: "result",
			subtype: "error_max_turns",
			is_error: false,
			session_id: claudeSessionId,
		} as SDKResultMessage;

		await manager.handleClaudeMessage(sessionId, resultMessage);

		expect(createAgentActivitySpy).toHaveBeenCalledWith({
			agentSessionId: sessionId,
			content: {
				type: "response",
				body: "Final answer text",
			},
		});
	});
});
