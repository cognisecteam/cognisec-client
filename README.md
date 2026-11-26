# Cognisec Web Client

The Cognisec web client combines the signed-in dashboard and the public product website.

## Dashboard

The dashboard provides GitHub sign-in, first-run account setup, AI conversations and media tools, model selection, Bunker and asset views, eligible swap and withdrawal requests, developer API settings, and the pseudonymous social feed. Availability depends on live service status and account authorization.

## Website

The website explains Cognisec's AI and digital-asset product, supported workflows, security boundaries, and developer access.

## Structure

- `apps/dashboard/` — authenticated client application.
- `apps/site/` — public product website.
- `packages/api-client-react/` — typed API hooks.
- `packages/api-types/` — request and response schemas.
- `packages/flows/` — shared onboarding and transaction-flow rules.
- `packages/api-spec/openapi.yaml` — source API contract.

## Development

Use Node.js and pnpm. Run `pnpm install`, then `pnpm dev` for the dashboard or `pnpm site:dev` for the website. Set `VITE_API_BASE_URL` when using a non-default API origin.

## Security

The client does not authorize asset movement by itself. Transaction requests require owner approval. Never place secret keys or server credentials in browser bundles.
