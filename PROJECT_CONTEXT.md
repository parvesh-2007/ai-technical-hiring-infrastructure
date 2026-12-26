# AI-Powered Technical Hiring & Interview Infrastructure

## 1. Product Overview

An AI-powered technical hiring platform that enables companies to evaluate, interview, and assess software engineering candidates through a unified platform.

The system combines technical assessments, collaborative coding interviews, secure code execution, AI interviewer assistance, video interviews, and interview integrity monitoring.

The goal is to build a scalable, secure, production-style hiring infrastructure.

## 2. Core Objectives

- Help companies evaluate technical candidates.
- Conduct structured coding assessments.
- Enable real-time collaborative coding interviews.
- Execute candidate code securely.
- Provide AI-powered interviewer assistance.
- Support video interviews and screen sharing.
- Provide interview integrity signals for human review.
- Support organization-level multi-tenancy and role-based access control.

## 3. Target Users

- Platform administrators
- Company administrators
- Recruiters
- Technical interviewers
- Candidates

## 4. Technology Stack

### Frontend
- React
- JavaScript initially
- TypeScript in later development
- Monaco Editor

### Backend
- Node.js
- Express.js
- MongoDB
- Socket.IO / WebSockets

### Infrastructure
- Redis
- BullMQ
- Docker
- Kafka (advanced phase)
- Kubernetes (advanced phase)

### Real-Time Communication
- WebRTC
- Socket.IO

### AI
- LLM APIs
- AI interviewer copilot
- Structured AI responses and evidence-grounded assistance

### Development and Deployment
- Git and GitHub
- GitHub Actions
- Cloud deployment
- Logging and monitoring

## 5. Major Product Modules

1. Authentication and authorization
2. Organization management and multi-tenancy
3. Role-based access control
4. Interview scheduling and lifecycle management
5. Assessment and question management
6. Candidate management
7. Monaco-based coding environment
8. Real-time collaborative coding
9. Secure code execution engine
10. Public and hidden test cases
11. Submission history and replay
12. AI interviewer copilot
13. Video and audio interviews
14. Screen sharing
15. Consent-based interview recording
16. Interview integrity and proctoring signals
17. Analytics and reporting
18. Event-driven infrastructure and scalability

## 6. Security Requirements

- Enforce organization-level tenant isolation.
- Validate and authorize every protected operation.
- Never expose hidden test cases to candidates.
- Execute untrusted code inside isolated environments.
- Apply CPU, memory, execution-time, process and output limits.
- Disable network access in code execution environments by default.
- Use non-root execution and clean up execution environments.
- Protect secrets and environment variables.
- Implement rate limiting and input validation.
- Handle retries, duplicate jobs and worker failures safely.
- Obtain consent for webcam, microphone, screen sharing and recording.

Docker alone must not be treated as a complete security boundary.

## 7. AI Requirements

- AI must assist interviewers, not independently make hiring decisions.
- AI responses should be structured and grounded in available evidence.
- Handle API failures, latency, token limits and cost.
- Validate AI-generated outputs before using them.
- Keep human interviewers responsible for final evaluation.

## 8. Interview Integrity Requirements

The platform may capture signals such as:
- Face presence
- Multiple-face detection signals
- Browser tab and focus changes
- Suspicious activity events
- Webcam and microphone permission status

These signals are not proof of cheating. They must be presented for human review and must not automatically determine hiring outcomes.

## 9. Architecture Evolution

Start with a modular monolith.

Introduce:
- Redis and BullMQ for background processing.
- Docker-based isolated execution workers.
- Kafka for event streaming when justified by actual system requirements.
- Microservices progressively when clear service boundaries and scaling needs exist.
- Kubernetes after containerized services and operational requirements justify it.

Do not introduce complex infrastructure merely to list technologies on a resume.

## 10. Performance and Reliability Goals

Long-term engineering targets include:
- Handling large queues of code submissions.
- Supporting concurrent collaborative interview sessions.
- Reliable background job processing.
- Graceful failure recovery.
- Observable services with structured logs and metrics.
- Automated testing and deployment.

A target of 1,000 queued submissions is distinct from 1,000 simultaneous active users. Neither capacity claim should be made without measured load testing.

## 11. Development Principles

- Build incrementally, module by module.
- Understand every important implementation.
- Prefer readable, maintainable code.
- Write tests alongside features.
- Never replace working code without understanding the reason.
- Avoid unnecessary dependencies and premature microservices.
- Review security before deploying sensitive functionality.
- Document architectural decisions.
- Use Git commits after verified milestones.

## 12. Current Development Status

Phase 0 — Foundation

Completed:
- Initial Git repository.
- Backend project structure.
- Node.js and Express setup.
- Environment configuration.
- Health endpoint.
- Centralized error-handling foundation.
- Initial backend Git commit.
- Local health endpoint verified with HTTP 200.

Pending:
- Project documentation.
- Claude coding instructions.
- Final Phase 0 review.

Current backend uses CommonJS modules and Express 5.
