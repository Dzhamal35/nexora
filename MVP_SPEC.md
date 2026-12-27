# NEXORA Business — MVP Specification

Status: implementation plan. This document describes the intended first production release; these capabilities are not live yet.

## Product outcome

Help a small appointment-based business capture enquiries, manage a simple service list, and confirm appointments without losing requests in chats or calls.

## First customer segment

Independent barbershops and beauty salons with a small team. The first pilot should focus on one business type and one owner-operated workflow.

## MVP user roles

- **Owner:** manages one business workspace, services, team access and all enquiries/appointments in that workspace.
- **Staff:** sees and updates only the workspace they have been invited to.

No public customer accounts in the first release.

## Must-have scope

1. Sign up, sign in, sign out and password recovery.
2. Create a business workspace with name, timezone and contact details.
3. Add, edit and deactivate services with duration and price.
4. Create and review customer enquiries.
5. Convert an enquiry into an appointment after checking availability.
6. Appointment statuses: requested, confirmed, completed, cancelled.
7. Daily and upcoming appointment views.
8. Basic activity history and clear empty/error states.
9. Responsive desktop and mobile layouts.

## Explicitly out of scope for v1

- Automated AI replies to customers.
- Automatic appointment confirmation or calendar synchronization.
- Online payments, subscriptions and invoicing.
- WhatsApp/SMS/email sending.
- Public customer booking pages.
- Multi-location franchises, complex staff shifts and payroll.

These can be evaluated after the pilot validates the core workflow. External messages, bookings and charges must require explicit business approval until safe automation and audit controls exist.

## Recommended technical architecture

The existing GitHub Pages site is a static website and cannot securely host a production database, authentication service or private API keys. Keep it as the public brand site while the app is built and deployed separately.

Recommended MVP stack:

- **Frontend:** Next.js + TypeScript.
- **Authentication and database:** Supabase Auth + PostgreSQL with Row Level Security (RLS).
- **Hosting:** Vercel for the application; GitHub remains the source repository.
- **Validation:** server-side input validation, database constraints and automated tests.
- **Region:** choose an EU data region for the production database and hosting where available, and document the data-processing arrangements before onboarding real customers.

This is a proposed stack, not a connected or provisioned service. No production credentials or external services have been created.

## Core data model

- `businesses`: workspace name, timezone, owner and timestamps.
- `business_members`: user-to-workspace membership and role.
- `services`: business, title, duration, price and active flag.
- `customers`: business-scoped customer contact details.
- `enquiries`: business, customer, requested service/time, notes and status.
- `appointments`: business, customer, service, start/end time and status.
- `activity_events`: business, actor, action, entity and timestamp.

Every business-owned record must carry a `business_id`. Enforce tenant isolation in PostgreSQL RLS policies; never rely only on hiding records in the browser. The server must verify membership and role for every write. Public intake endpoints require abuse protection and server-side validation before they are enabled.

## Security and privacy requirements

- Never commit secrets, service-role keys, access tokens or real customer data to Git.
- Keep privileged database keys server-side only.
- Enable RLS on every business-scoped table and test cross-tenant access denial.
- Collect only the contact and booking information needed for the service.
- Define retention, deletion, backup and incident-response procedures before production use.
- Provide privacy information and appropriate terms before accepting real customer data.
- Use explicit confirmation for sending customer messages, confirming bookings or charging money.
- Use synthetic data in demos and automated tests.

## Delivery sequence

### Milestone 1 — App foundation

- Create the Next.js application structure.
- Add environment-variable validation and a safe example env file.
- Connect Supabase Auth and a development database after project provisioning.
- Add workspace membership and RLS tests.

### Milestone 2 — Core workflow

- Business setup and service management.
- Customer/enquiry capture for authenticated staff.
- Appointment creation and status changes.
- Daily and upcoming views.

### Milestone 3 — Pilot readiness

- Mobile QA, accessibility, error handling and audit history.
- Backup and data deletion checks.
- Privacy/terms/support pages.
- Test with synthetic data, then onboard one pilot business with consent.

### Milestone 4 — Validate commercial value

Measure weekly active businesses, enquiries captured, time to respond, appointments confirmed, repeat usage and willingness to pay. Add payments only after a pilot demonstrates repeatable value.

## Definition of done for v1

- Two separate test businesses cannot read or modify each other's records.
- Owner and staff permissions are enforced server-side and by RLS.
- An owner can create a service, record an enquiry and confirm an appointment.
- The workflow works on a phone and desktop.
- No production secrets or real customer records are present in the repository.
- A pilot owner can complete onboarding without developer intervention.

## Current reality

The repository currently has a static landing page and a front-end concept demo. This specification is a plan. The production app, database, authentication, integrations and payment system have not been built or connected.