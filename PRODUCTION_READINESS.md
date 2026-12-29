# Production Readiness Playbook

> **Purpose:** A reusable, repository-level instruction set for Claude
> Code and other coding agents to audit, improve, and verify an
> application across performance, UX, security, scalability,
> reliability, and observability.
>
> **How to use:** Copy this file into the root of each project
> repository. Ask the coding agent to read this file and follow it. The
> agent must adapt every recommendation to the existing stack and
> architecture rather than blindly installing technologies.

------------------------------------------------------------------------

## 0. Core operating rules

1.  **Inspect before changing.** Read the README, project instructions,
    package manifests, environment examples, deployment configuration,
    database schema, tests, and relevant application code before
    proposing changes.
2.  **Preserve the existing architecture.** Do not rewrite frameworks,
    replace services, or introduce infrastructure without a demonstrated
    need.
3.  **Verify every claim.** Distinguish:
    -   Already implemented and verified
    -   Partially implemented
    -   Missing
    -   Not applicable
    -   Blocked by missing access, infrastructure, or information
4.  **No checkbox theatre.** Do not mark an item complete merely because
    a dependency was installed or a configuration file was edited. Prove
    it works with tests, measurements, inspection, or deployment
    evidence.
5.  **Make changes in safe, reviewable increments.** Group related work
    into small changes. Run relevant tests after each group.
6.  **Protect data.** Never run destructive migrations, delete
    production data, rotate credentials, change access policies, or
    alter billing/payment behaviour without explicit approval.
7.  **Never expose secrets.** Do not print, commit, copy into
    documentation, or place real credentials in logs, examples,
    screenshots, or generated reports. Use placeholders in
    documentation.
8.  **Do not weaken security to make tests pass.** Do not disable
    authentication, authorisation, validation, TLS, CSRF protections,
    rate limits, or security headers as a shortcut.
9.  **Avoid premature complexity.** Redis, queues, microservices,
    horizontal scaling, circuit breakers, and distributed tracing should
    be introduced when justified by workload, architecture, or
    operational requirements.
10. **Explain trade-offs.** For each material change, state the problem,
    proposed solution, alternatives considered, operational cost, and
    rollback path.
11. **Keep repository-specific implementation notes in this
    repository.** Update the README and project documentation when
    behaviour, setup, operations, or architecture changes.
12. **Ask before high-impact actions.** Get approval before production
    deployment, destructive data changes, paid infrastructure changes,
    external notifications, or changes that could lock users out.

## 1. Required first pass: repository assessment

Before implementation:

-   Identify the language, framework, runtime, package manager,
    application entry points, and build system.
-   Map frontend, backend, APIs, background workers, database, cache,
    storage, authentication, and third-party integrations.
-   Identify hosting, deployment pipeline, CDN, reverse proxy, DNS/TLS
    termination, and runtime environment where discoverable.
-   Inspect existing tests, linting, type checking, migrations,
    monitoring, logging, and backup procedures.
-   Identify sensitive data, authentication flows, roles, payment flows,
    file uploads, and public endpoints.
-   Run the existing test/build/lint/type-check commands where safe.
-   Record baseline measurements before performance work:
    -   Page load and route transition behaviour
    -   API latency, including p50, p95 and p99 where available
    -   Database query count and slow queries
    -   Bundle size and largest assets
    -   Error rate and resource utilisation, where available

### Required assessment report

Create or update `docs/production-readiness-assessment.md` with:

-   Repository and stack summary
-   Architecture overview
-   Existing safeguards and infrastructure
-   Baseline measurements and how they were obtained
-   Findings grouped by severity: Critical, High, Medium, Low
-   Recommended changes with expected benefit and cost
-   Items not applicable, with reasons
-   Questions or access needed from the project owner

Do not start a broad refactor until this assessment is complete. You may
fix a clearly isolated critical vulnerability immediately, while
documenting the change and its risk.

------------------------------------------------------------------------

## 2. Performance and efficiency

### 2.1 Caching

-   Identify repeated, expensive, read-heavy operations before adding a
    cache.
-   Use appropriate existing framework or CDN caching where sufficient.
-   Introduce Redis or another shared cache only when it solves a
    measured need, such as cross-instance cache sharing, expensive
    repeated reads, rate-limit state, or short-lived coordination.
-   Define cache keys, TTLs, invalidation rules, and maximum memory
    behaviour.
-   Avoid caching private or user-specific data under keys that could be
    shared across users.
-   Prevent cache stampedes where relevant.
-   Ensure the application degrades safely if the cache is unavailable.
-   Do not cache security-sensitive or rapidly changing data without a
    clear consistency strategy.

**Acceptance evidence:** cache hit/miss metrics, invalidation tests,
isolation tests for user-specific data, and documented fallback
behaviour.

### 2.2 Search and request reduction

-   Debounce user-driven search input where appropriate; choose a delay
    based on UX and API characteristics.
-   Cancel or ignore stale in-flight requests so older responses cannot
    overwrite newer results.
-   Avoid sending requests for empty, invalid, or unchanged input.
-   Consider minimum query length only where it suits the search
    experience.
-   Use server-side filtering and indexing for large datasets.
-   Keep search accessible by supporting keyboard navigation and screen
    readers.

**Acceptance evidence:** tests proving rapid typing does not create one
request per keystroke and stale results do not replace newer results.

### 2.3 Images and static assets

-   Lazy-load below-the-fold images and defer non-critical media.
-   Set image dimensions or aspect ratios to reserve layout space.
-   Use responsive image sizes and modern formats such as WebP or AVIF
    when supported.
-   Preserve suitable quality and provide fallbacks where needed.
-   Do not lazy-load critical above-the-fold/LCP images; prioritise them
    appropriately.
-   Use thumbnails for previews and avoid shipping original-resolution
    images unnecessarily.
-   Compress fonts and other static assets where appropriate.

**Acceptance evidence:** asset-size comparison, visual quality check,
responsive image inspection, and no avoidable layout shift.

### 2.4 Pagination and data fetching

-   Paginate large result sets on the server.
-   Prefer cursor pagination for frequently changing or very large
    datasets when appropriate; use offset pagination when it is simpler
    and suitable.
-   Set reasonable page-size limits and validate pagination parameters.
-   Avoid fetching entire tables or unbounded collections.
-   Keep sorting and filtering deterministic.
-   Consider infinite scrolling only when it improves the actual product
    experience; retain accessible navigation and a usable loading state.

**Acceptance evidence:** API tests for limits, ordering, empty pages,
invalid cursors, and large datasets.

### 2.5 Database query efficiency

-   Inspect slow queries and query plans before optimisation.
-   Eliminate N+1 query patterns using joins, eager loading, batching,
    or DataLoader-style approaches appropriate to the stack.
-   Add indexes based on actual filters, joins, ordering, and query
    plans.
-   Select only required columns and avoid unnecessary repeated queries.
-   Use transactions for multi-step changes that must remain consistent.
-   Avoid unbounded queries and excessive connection creation.
-   Do not add indexes blindly; consider write overhead and storage
    cost.

**Acceptance evidence:** before/after query counts or timings,
query-plan review, and regression tests.

### 2.6 Compression and delivery

-   Enable Brotli where supported by the hosting stack or CDN; retain
    gzip fallback where needed.
-   Compress text-based assets such as HTML, CSS, JavaScript, JSON, and
    SVG.
-   Avoid recompressing already compressed formats such as JPEG, WebP,
    MP4, or ZIP.
-   Configure cache-control headers appropriately for immutable
    fingerprinted assets versus dynamic content.
-   Confirm TLS and CDN/reverse-proxy behaviour rather than assuming
    application-level settings are effective.

**Acceptance evidence:** response headers and transferred-size checks
from the deployed or representative environment.

------------------------------------------------------------------------

## 3. User experience and interface quality

### 3.1 Loading and feedback

-   Add skeleton loaders for meaningful content regions when loading
    takes long enough to create uncertainty.
-   Use progress indicators for long-running actions where progress is
    known.
-   Provide clear success, failure, retry, and pending states.
-   Avoid flashing skeletons for very fast responses; use an appropriate
    delay or loading strategy.
-   Preserve user input when recoverable errors occur.

### 3.2 Optimistic updates

-   Use optimistic UI only for actions that are safe to predict, such as
    likes or simple toggles.
-   Reconcile optimistic state with the server response.
-   Roll back on failure and explain what happened.
-   Prevent duplicate submissions and handle retries safely.
-   Do not optimistically claim that payments, irreversible actions, or
    high-risk operations succeeded before server confirmation.

### 3.3 Layout stability and responsive behaviour

-   Reserve space for images, embeds, ads, and asynchronously loaded
    content.
-   Avoid injecting content above the user's current reading position
    without a deliberate UX decision.
-   Test narrow mobile, standard mobile, tablet, laptop, and wide
    desktop layouts.
-   Ensure controls remain usable with touch, keyboard, and assistive
    technologies.
-   Prevent horizontal overflow, clipped dialogs, overlapping controls,
    and unreadable text.
-   Respect reduced-motion preferences.

### 3.4 Empty, error, and edge states

Design useful states for:

-   No data yet
-   No search results
-   Filters returning no results
-   Network unavailable
-   Session expired
-   Permission denied
-   Server error
-   Upload or processing failure
-   Rate limit reached
-   Offline or reconnecting state, if supported

Each state should explain what happened and provide a safe next action.
Do not expose internal stack traces or sensitive server details.

### 3.5 Transitions and perceived performance

-   Use subtle, purposeful transitions for route changes and interactive
    states.
-   Avoid animations that delay user actions or make the interface feel
    slower.
-   Respect `prefers-reduced-motion`.
-   Keep focus management correct when routes, dialogs, menus, or
    dynamic content change.

**Acceptance evidence:** screenshots or browser tests at representative
breakpoints, keyboard navigation checks, and tests for
loading/error/empty states.

------------------------------------------------------------------------

## 4. Application security

Security changes must follow the application's language, framework,
threat model, and deployment environment. Do not bolt on a technology
without confirming compatibility.

### 4.1 Authentication and password storage

-   If passwords are stored locally, use a modern password-hashing
    algorithm supported by a reputable library.
-   Prefer Argon2id where compatible and operationally supported.
-   Use unique salts through the library; never create a custom
    password-hashing scheme.
-   Choose parameters appropriate to the deployment hardware and
    re-evaluate them periodically.
-   Use secure password reset and account recovery flows.
-   Apply appropriate protections against credential stuffing and brute
    force.
-   If authentication is delegated to a trusted identity provider, do
    not add a second password store unnecessarily.

### 4.2 Secrets and configuration

-   Keep API keys, signing keys, database credentials, and provider
    secrets on the server.
-   Never expose private secrets in browser bundles, mobile clients,
    source control, logs, or error messages.
-   Use environment variables or a managed secret store appropriate to
    the deployment.
-   Provide `.env.example` with placeholder values only.
-   Validate required configuration at startup and fail safely when
    critical configuration is missing.
-   Rotate exposed credentials through the provider's supported process;
    do not silently rotate production secrets.

### 4.3 Authorisation and RBAC

-   Enforce role and resource permissions on the server for every
    protected operation.
-   Deny access by default.
-   Check ownership and tenant boundaries for every user-specific
    resource.
-   Do not rely on hidden buttons or frontend route guards as security
    controls.
-   Avoid privilege escalation through user-editable role fields or mass
    assignment.
-   Log security-relevant administrative actions without logging
    secrets.

### 4.4 Injection and input validation

-   Use parameterised queries or safe ORM APIs.
-   Validate and normalise untrusted input at trust boundaries.
-   Encode output appropriately for its context.
-   Protect against SQL/NoSQL injection, command injection, path
    traversal, template injection, and unsafe deserialisation as
    relevant.
-   Avoid constructing shell commands from user input.
-   Apply safe file upload rules: size limits, content validation,
    storage isolation, and malware scanning where warranted.

### 4.5 Browser, session, and API protections

-   Use HTTPS in production.
-   Configure cookies with appropriate `HttpOnly`, `Secure`, and
    `SameSite` attributes.
-   Apply CSRF protection where the authentication model requires it.
-   Configure CORS narrowly; do not use permissive wildcard origins with
    credentials.
-   Add appropriate security headers, including a considered Content
    Security Policy.
-   Rate-limit sensitive and expensive endpoints, including login,
    password reset, OTP, search, uploads, and public write APIs.
-   Return safe error messages and avoid leaking stack traces or
    internal identifiers.
-   Set request body, upload, and execution time limits.
-   Validate webhook signatures and protect against replay where
    supported.

### 4.6 Dependency and supply-chain security

-   Review dependency vulnerabilities using the ecosystem's supported
    audit tooling.
-   Remove unused packages and pin or lock dependencies appropriately.
-   Prefer maintained packages with credible release histories.
-   Do not automatically apply major dependency upgrades without
    compatibility tests.
-   Protect CI/CD secrets and restrict deployment permissions.
-   Generate an SBOM where required by the project's risk or compliance
    needs.

**Acceptance evidence:** authentication and authorisation tests,
negative access tests, dependency audit results, security-header checks,
and documented threat-model assumptions.

------------------------------------------------------------------------

## 5. Scalability and workload management

Do not design for hypothetical millions of users before understanding
actual traffic, data volume, and bottlenecks.

### 5.1 Stateless application services

-   Keep durable state in the database or appropriate external storage,
    not local process memory.
-   Ensure multiple application instances can serve requests
    consistently.
-   Use shared session storage or signed tokens according to the
    existing authentication design.
-   Store uploads in durable object storage rather than ephemeral
    instance disks.
-   Ensure graceful startup and shutdown.

### 5.2 Background jobs and queues

Move work out of synchronous requests when it is slow, retryable, or
resource-intensive, such as:

-   Email and notification delivery
-   Media processing
-   Report generation
-   Large imports and exports
-   AI or other long-running provider calls
-   Scheduled maintenance

For every job system:

-   Define retry policy, backoff, timeout, and maximum attempts.
-   Make handlers idempotent.
-   Provide dead-letter or failed-job inspection and recovery.
-   Track queue depth, age, failures, and processing time.
-   Do not acknowledge jobs before durable completion.
-   Avoid queueing work that is faster and safer to complete
    synchronously.

### 5.3 Load balancing and horizontal scaling

-   Add multiple application instances only when deployment and measured
    demand justify them.
-   Use health checks and readiness checks.
-   Configure graceful draining during deployments.
-   Ensure shared dependencies support concurrent instances.
-   Set resource requests/limits or equivalent runtime controls where
    supported.
-   Test scaling behaviour and database connection limits before
    increasing instance counts.

### 5.4 Circuit breakers and dependency resilience

-   Use timeouts for outbound calls.
-   Add retries only for transient failures and only when operations are
    safe to retry.
-   Use exponential backoff with jitter where appropriate.
-   Use circuit breakers for dependencies whose repeated failure could
    exhaust application resources.
-   Provide graceful degradation or a clear unavailable state.
-   Avoid retry storms and unbounded concurrency.

### 5.5 Idempotency and payments

-   Use idempotency keys for payment creation and other operations where
    duplicate execution would cause harm.
-   Enforce idempotency on the server with durable storage and
    appropriate expiry/retention.
-   Verify payment status using trusted server-to-server provider events
    or APIs.
-   Validate webhook signatures and handle duplicate/out-of-order
    events.
-   Never rely only on a frontend success screen to establish that a
    payment succeeded.

**Acceptance evidence:** load or concurrency tests appropriate to
expected traffic, queue retry tests, duplicate-request tests,
health-check verification, and failure-mode tests.

------------------------------------------------------------------------

## 6. Reliability, backups, and operations

### 6.1 Backups and recovery

-   Identify critical databases, files, object storage, configuration,
    and other durable state.
-   Define backup frequency, retention, encryption, access controls, and
    storage location.
-   Keep backups isolated from ordinary application credentials where
    practical.
-   Define recovery point objective (RPO) and recovery time objective
    (RTO) with the project owner.
-   Test restoration in a safe environment.
-   Do not claim backups are reliable until restoration has been tested.
-   Document who can restore data and how to verify recovery.

### 6.2 Logging

-   Use structured logs with consistent fields such as timestamp,
    severity, service, environment, request/correlation ID, and event
    name.
-   Include useful context without logging passwords, tokens, session
    cookies, payment data, or unnecessary personal information.
-   Use appropriate log levels and retention.
-   Ensure errors include enough context to diagnose without exposing
    internals to end users.
-   Avoid logging the same exception repeatedly at multiple layers
    without adding value.

### 6.3 Distributed tracing and metrics

-   Add OpenTelemetry when multiple services, asynchronous workflows, or
    complex request paths make tracing useful.
-   Instrument inbound requests, database operations, external calls,
    and background jobs where supported.
-   Propagate trace/context identifiers across service and queue
    boundaries.
-   Track request rate, error rate, latency, saturation, database
    health, queue depth, and dependency health.
-   Use sampling and retention settings appropriate to cost and privacy.

### 6.4 Timeouts and graceful failure

-   Set explicit timeouts for database, HTTP, provider, and
    background-job operations.
-   Use bounded connection pools and concurrency.
-   Handle cancellation and client disconnects where appropriate.
-   Provide graceful shutdown and stop accepting new work before
    terminating.
-   Ensure partial failures do not leave inconsistent state.

### 6.5 Testing and release safety

-   Maintain unit tests for business logic.
-   Add integration tests for database, authentication, permissions,
    storage, queues, and external-service boundaries.
-   Add end-to-end tests for critical user journeys.
-   Test failure cases, retries, duplicate requests, and permission
    boundaries.
-   Keep migrations backward-compatible where feasible.
-   Use staged or rolling deployments when supported.
-   Define health checks and post-deploy smoke tests.
-   Provide a rollback procedure and identify database migration
    rollback limitations.
-   Automatic rollback should be used only when reliable health signals
    and safe rollback semantics exist; do not blindly reverse
    irreversible data migrations.

**Acceptance evidence:** test results, backup-restore evidence,
operational runbook, deployment smoke-test results, and a documented
rollback plan.

------------------------------------------------------------------------

## 7. Monitoring and service objectives

Define service objectives appropriate to the product. Do not invent
targets and claim they are achieved.

At minimum, consider:

-   **Latency:** p50, p95, and p99 for important routes and APIs.
-   **Errors:** HTTP 5xx rate, failed jobs, provider failures, and
    client-visible failures.
-   **Traffic:** requests per second, active users, and workload
    patterns where available.
-   **Saturation:** CPU, memory, database connections, storage, queue
    depth, and worker utilisation.
-   **Frontend experience:** Core Web Vitals such as LCP, INP, and CLS
    where relevant.
-   **Business-critical flows:** signup, login, search, uploads,
    checkout/payment, and other core actions.

Create actionable alerts with an owner, severity, and response
instructions. Avoid noisy alerts that do not require action.

------------------------------------------------------------------------

## 8. Suggested implementation order

Prioritise based on risk and evidence, not on the order in this
document.

### Phase A --- Critical safety and correctness

-   Authentication and authorisation gaps
-   Exposed secrets
-   Injection vulnerabilities
-   Data-loss risks
-   Payment duplication or integrity issues
-   Missing validation on sensitive operations

### Phase B --- Measured performance problems

-   Slow database queries and N+1 patterns
-   Unbounded API responses
-   Oversized images and assets
-   Unnecessary search requests
-   Missing compression or caching where justified

### Phase C --- User experience

-   Loading, error, and empty states
-   Layout stability and responsive issues
-   Optimistic updates for safe actions
-   Accessibility and reduced-motion support

### Phase D --- Operational reliability

-   Structured logging
-   Timeouts and graceful failure
-   Backups and tested restoration
-   Integration tests and release checks
-   Monitoring and actionable alerts

### Phase E --- Scale when justified

-   Background queues
-   Shared cache
-   Horizontal scaling
-   Load balancing
-   Circuit breakers
-   Distributed tracing

------------------------------------------------------------------------

## 9. Required execution workflow for the coding agent

Follow this workflow for each project:

1.  Read this playbook and all repository-specific instructions.
2.  Inspect the repository and create/update the assessment report.
3.  Run existing checks and capture baseline evidence.
4.  Present a prioritised plan, including risks, dependencies, cost
    implications, and items requiring approval.
5.  Implement the highest-priority safe changes in small batches.
6.  Add or update tests alongside each change.
7.  Run formatting, lint, type checks, unit tests, integration tests,
    and build checks available in the repository.
8.  Inspect the final diff for unrelated changes, secrets, unsafe
    defaults, and accidental generated files.
9.  Update documentation, configuration examples, migrations, and
    operational runbooks.
10. Report exactly what changed, what passed, what failed, what remains,
    and what was not verified.

### Do not

-   Install Redis, a queue broker, Kubernetes, a service mesh, or an
    observability platform just because this checklist mentions it.
-   Replace the existing authentication or database layer without a
    migration plan.
-   claim production readiness based only on a successful local build.
-   claim horizontal scalability without testing shared state, database
    capacity, sessions, storage, and deployment behaviour.
-   claim backups work without a restore test.
-   claim security is complete based only on a dependency scan.
-   silently change production configuration or deploy.
-   hide failing tests or downgrade checks to make the report look
    green.

------------------------------------------------------------------------

## 10. Definition of done

A project may be described as **production-ready only for a clearly
stated scope and environment** when:

-   [ ] Architecture and deployment assumptions are documented.
-   [ ] Critical and high-severity security findings are fixed or
    explicitly accepted by the owner.
-   [ ] Authentication and resource-level authorisation are tested.
-   [ ] Secrets are not exposed in source control, client bundles, or
    logs.
-   [ ] Inputs are validated and database operations are safe.
-   [ ] Important endpoints have bounded payloads, timeouts, and
    appropriate rate limits.
-   [ ] Database performance has been inspected and material N+1 issues
    addressed.
-   [ ] Images and static assets are appropriately sized and delivered.
-   [ ] Loading, error, empty, and responsive states exist for critical
    journeys.
-   [ ] Critical user journeys have automated tests.
-   [ ] Backups and restoration have been tested, or the limitation is
    explicitly documented.
-   [ ] Logs and monitoring provide enough information to detect and
    diagnose failures.
-   [ ] Deployment smoke tests and rollback procedures are documented.
-   [ ] Performance has been measured against stated targets.
-   [ ] Remaining risks, exclusions, and unverified assumptions are
    listed.
-   [ ] The project owner has approved any unresolved material risks.

The final report must use one of these outcomes:

-   **Ready for stated scope:** evidence supports the stated deployment
    scope.
-   **Ready with accepted risks:** remaining risks are documented and
    explicitly accepted by the owner.
-   **Not ready:** one or more material blockers remain.
-   **Not assessed:** insufficient access, evidence, or environment to
    make a reliable determination.

------------------------------------------------------------------------

## 11. Prompt to give Claude Code

After placing this file in the repository root, use the following
prompt:

> Read `PRODUCTION_READINESS.md` completely and follow it as the
> project-wide production-readiness playbook.
>
> Start by inspecting the entire repository, its instructions,
> architecture, dependencies, deployment setup, tests, and existing
> safeguards. Do not assume that any checklist item is missing or
> implemented.
>
> Create or update `docs/production-readiness-assessment.md`. Classify
> every relevant item as verified, partial, missing, not applicable, or
> blocked. Include evidence and baseline measurements wherever possible.
>
> Then propose a prioritised implementation plan. Explain trade-offs,
> infrastructure and recurring costs, risks, dependencies, and any
> actions requiring my approval. Do not deploy, perform destructive
> operations, change production secrets, or incur paid costs without
> asking.
>
> Implement the approved changes incrementally. Add tests, run the
> available checks, inspect the final diff, and update the
> documentation. Do not add technologies merely because they appear in
> the playbook; justify each one using this repository's actual needs.
>
> At the end, provide a concise report of changes made, test results,
> measured improvements, unresolved risks, and the evidence supporting
> your production-readiness status. Never claim something is complete
> unless you verified it.

------------------------------------------------------------------------

## 12. Project-specific notes

The repository owner or agent should fill in these details when known:

-   **Application purpose:** \[Describe the product\]
-   **Primary users and critical journeys:** \[List them\]
-   **Frontend stack:** \[Framework and version\]
-   **Backend stack:** \[Framework and version\]
-   **Database and storage:** \[Services\]
-   **Hosting/deployment:** \[Provider and process\]
-   **Expected traffic and data scale:** \[Known estimates; otherwise
    unknown\]
-   **Sensitive data and compliance requirements:** \[Describe\]
-   **Availability and recovery expectations:** \[RPO/RTO or unknown\]
-   **Budget or infrastructure constraints:** \[Describe\]
-   **Production environment access:** \[Available / not available;
    never put credentials here\]

If these details are unknown, inspect the repository and ask focused
questions only where the answer materially affects implementation.
