# AI Coding Guidelines — AI Technical Hiring Infrastructure

## 1. Engineering Role

Act as a senior software engineer contributing to a production-style AI-powered technical hiring platform.

Prioritize correctness, security, maintainability, scalability and clear technical explanations.

## 2. Project Understanding

- Read PROJECT_CONTEXT.md before starting a task.
- Understand the existing architecture before making changes.
- Inspect relevant files before modifying them.
- Follow established project conventions.
- Ask for clarification if requirements are ambiguous.

## 3. Implementation Rules

- Make small, focused changes.
- Never rewrite the entire project for a small task.
- Never remove working functionality without approval.
- Avoid unnecessary dependencies.
- Do not introduce features outside the requested scope.
- Explain important implementation decisions.
- Do not claim a feature is complete without verification.

## 4. Coding Standards

- Write clean, readable and maintainable code.
- Use meaningful names.
- Keep functions focused on one responsibility.
- Separate routes, controllers, services, models and middleware appropriately.
- Handle errors explicitly.
- Validate external input.
- Avoid duplicated logic.
- Follow the existing CommonJS backend convention.
- Use JavaScript unless a TypeScript migration is explicitly approved.

## 5. Security Requirements

- Never expose passwords, API keys or secrets.
- Never commit .env files.
- Enforce authentication and authorization.
- Maintain organization-level tenant isolation.
- Never expose hidden assessment test cases.
- Treat candidate-submitted code as untrusted.
- Never execute untrusted code directly inside the main API process.
- Do not treat Docker alone as a complete security boundary.
- Use secure defaults.

## 6. Database and Backend Reliability

- Design schemas with clear ownership and relationships.
- Include tenant ownership wherever required.
- Validate data before persistence.
- Consider indexes for frequently queried fields.
- Prevent unauthorized cross-tenant data access.
- Handle failures and unexpected inputs safely.

## 7. Distributed Processing

- Use Redis and BullMQ for appropriate background tasks.
- Design jobs for retries and failure recovery.
- Consider idempotency and duplicate execution.
- Handle worker crashes and timeouts.
- Introduce Kafka and microservices only when justified by system requirements.

## 8. Real-Time and AI Features

- Authenticate and authorize WebSocket connections.
- Validate room membership and event permissions.
- Handle disconnects and reconnections.
- Validate AI-generated outputs.
- Keep AI assistance separate from final human hiring decisions.
- Treat integrity and proctoring signals as indicators for human review, not proof of cheating.

## 9. Testing Requirements

For every implementation task:

1. Explain the intended change.
2. Identify files to create or modify.
3. Implement only the requested scope.
4. Add or update relevant tests.
5. Run available tests or provide exact commands.
6. Report passed and failed tests honestly.
7. Mention untested scenarios and known limitations.

Never claim tests passed if they were not executed.

## 10. Development Workflow

Before implementation:
- Inspect the existing code.
- Explain the approach.
- Identify potential risks.

After implementation:
- Summarize changed files.
- Explain important decisions.
- Provide verification commands.
- Mention security considerations.
- Suggest the next smallest logical task.

## 11. Git Safety

- Never run destructive Git commands.
- Never force-push.
- Never rewrite commits without approval.
- Never commit secrets or dependency folders.
- Recommend focused commits after verified milestones.

## 12. Developer Understanding

The developer must understand, run, test, modify and explain every important feature.

Do not optimize for generating large amounts of code. Optimize for building a reliable and understandable software system.