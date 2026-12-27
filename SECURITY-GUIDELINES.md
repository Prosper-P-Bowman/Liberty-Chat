# Liberty Chat Security Guidelines

## Scope and trust model

- The current application is a local-browser demonstration, not an authentication or authorization system.
- Do not present `localStorage` identities, passwords, posts, reports, or counts as server-enforced or shared across users.
- Treat all public/community content as untrusted.
- Client-side checks are usability controls, not security boundaries.

## Required controls before public multi-user use

- Use managed server authentication and server-side authorization.
- Use secure, httpOnly, appropriately scoped session credentials or an equivalent server-issued identity mechanism.
- Never store reusable passwords or secrets in source code or browser storage. Hash passwords server-side and use established authentication libraries or providers.
- Render user text through text nodes or context-aware escaping.
- Build image/media elements with DOM APIs and strict URL allowlists. Permit only approved hosted HTTPS image URLs, or tightly validated `blob:`/`data:image/...` values for local previews.
- Validate media server-side for size, decoded content, dimensions, and allowed formats. Normalize or re-encode images and do not render user media as active documents.
- Apply CSRF/origin protections to every cookie-authenticated state-changing backend request.
- Keep reports and moderation server-backed: record target, reason, reporter identity, timestamps, status, reviewer, and an audit trail.
- Minimize collected PII and disclose browser persistence. Provide appropriate export/delete controls.
- Publish CSP and security headers through HTTPS response headers. Test report-only CSP first and avoid broad script/style wildcards.

## Static-host security headers

Configure at the host/CDN:

- `Content-Security-Policy`
- `frame-ancestors 'none'`
- `base-uri 'self'`
- `object-src 'none'`
- `form-action 'self'`
- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin`
- HTTPS with HSTS

Use a restrictive script policy and initially allow scripts/styles/images only from origins required by the application. Avoid `'unsafe-inline'` unless a specific, reviewed deployment requirement prevents safer alternatives.

## Threat detection

Log only necessary pseudonymous account/session identifiers and operational metadata. Do not log passwords, tokens, full report notes, or raw photos.

Potential security events:

- Authentication failures and account changes
- Privileged/moderator actions
- Bulk posting, deletion, or reporting
- Media/upload failures and malformed media attempts
- Repeated target actions against one account or moderator
- Report spikes and abnormal cross-account identity reuse

Alert and investigate:

- Repeated authentication failures or account takeover indicators
- Bulk posting/deletion or report floods
- Unusual cross-account identity reuse
- Repeated malformed media or upload attempts
- Unexpected moderator/admin actions

Define retention periods, log access controls, incident escalation, abuse response, and periodic access review.

## Public-host and release checks

- Confirm HTTPS, HSTS, CSP, framing/object/form policies, MIME sniffing protection, and referrer policy.
- Review CDN/hosting configuration and ensure source maps or debug panels do not expose internal configuration.
- Pin and review any future third-party scripts or packages.
- Test text rendering, media handling, authentication/authorization boundaries, report abuse, and public privacy exposure.
- Do not advertise local demo accounts or local browser state as production accounts or shared records.

## Review findings

The initial review identified:

1. MEDIUM: Browser-local identity/password and authorization are not server enforced.
2. MEDIUM: Stored avatar/photo URL values may be unsafe if concatenated into HTML or sourced from untrusted shared state.
3. LOW: No CSP or static-host security-header configuration is present.

## Account isolation and URL protection

- Never use a URL parameter, hash, browser-storage value, or request body field as proof of identity.
- Do not expose account-switching or “view as user” behavior in public URLs.
- Public profile routes may identify public profiles, but must not grant profile-edit or account-control capabilities.
- Treat `currentUserId`, localStorage identity, client email lookup, and in-memory “owner” checks as demo presentation only.
- On a server, authenticate the principal from an established session and derive or authorize the target account server-side.
- For every profile edit or account-owned action, verify target ownership and role against the authenticated principal.
- Apply object-level authorization even when the UI hides or omits controls.
- Reject mismatched tenant/account/object IDs and return consistent not-found/forbidden responses.
- If account-switching is intentionally supported, require authenticated privileged switching, explicit confirmation, server authorization, and audit logging; never allow URL-only switching.
- Repeatedly test direct URL/object access, parameter tampering, alternate IDs, deleted/disabled accounts, and cross-account resource access.
- CSP and static-host headers reduce framing, script, media, and injection risk, but cannot authenticate or authorize accounts.

## Web spoofing / deceptive media

- Avoid accepting arbitrary HTTPS media URLs; prefer application-controlled media storage/CDNs with strict allowlists.
- Restrict CSP image hosts instead of allowing every HTTPS origin.
- Do not display remote media or names as proof of identity or authenticity.
- Review public profiles and media for misleading branding, impersonation, tracking, and deceptive links.
