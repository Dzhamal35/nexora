# NEXORA — Product Roadmap

NEXORA is an early-stage project. The public website is currently a static brand landing page; the product capabilities below are plans, not shipped features.

## Product strategy

Build a connected AI ecosystem gradually, starting with one narrow product that can deliver measurable value and generate early revenue. Expand only after the first workflow is useful, tested with real customers, and supportable.

## Phase 1 — Validate one useful workflow

**Initial direction: NEXORA Business**

Explore a lightweight AI operations assistant for appointment-based local businesses, beginning with barbershops and beauty salons.

Candidate first workflow:
1. Capture a customer enquiry from a simple web form or messaging channel.
2. Collect the service, preferred time and contact details.
3. Prepare a booking request for staff confirmation.
4. Send a clear confirmation and reminder using an approved channel.
5. Track the enquiry and its status in a simple owner dashboard.

Success criteria:
- A real business owner agrees to test the workflow.
- The workflow saves measurable staff time or recovers missed enquiries.
- The owner understands the value and is willing to pay for it.

## Phase 2 — Build the MVP

- Responsive web application and a simple owner workspace.
- Secure authentication before storing customer information.
- One clearly defined workflow; no unnecessary feature sprawl.
- Human confirmation for bookings and other customer-facing actions.
- Basic activity history, error handling and privacy-conscious data retention.
- Analytics for enquiries received, response time and confirmed bookings.

## Phase 3 — Pilot and monetize

- Run a small pilot with a handful of businesses.
- Measure activation, weekly usage, time saved and conversion to paid plans.
- Test transparent monthly pricing only after the workflow demonstrates value.
- Document onboarding, support and cancellation processes.

## Phase 4 — Expand the ecosystem

Potential future directions, subject to customer validation:
- NEXORA AI — general-purpose task and content assistance.
- NEXORA Business — business-specific workflows and automation.
- NEXORA Connect — integrations between tools and services.

## Engineering principles

- Ship small, testable increments.
- Keep secrets and API keys out of the repository and browser code.
- Do not collect sensitive customer data unless strictly necessary.
- Use established authentication, payment and messaging providers rather than building those systems from scratch.
- Require explicit user confirmation before sending messages, charging customers or changing business records.
- Publish clear terms, privacy information and support contacts before accepting real customer data or payments.

## Current status

- [x] Public GitHub repository created.
- [x] Static brand landing page added.
- [x] GitHub Pages configured for `main` / root.
- [x] Initial product roadmap documented.
- [ ] Validate the first workflow with real business owners.
- [ ] Select the MVP architecture and providers.
- [ ] Build and test the MVP.
- [ ] Run a paid pilot.

## Decision gate

Do not build a broad multi-product platform before validating one repeatable customer problem. The next major product decision is choosing the first pilot workflow and confirming it with real users.