# ContentFlow — Architecture Document

## System Overview

ContentFlow is a sequential multi-agent pipeline built on the Anthropic Claude API. It takes raw enterprise input and produces publish-ready, compliance-cleared, localized content across three channels (Blog, LinkedIn, Email) with a mandatory human review gate before publish.

---

## Agent Roles & Responsibilities

### Agent 1 — Content Drafter
**Purpose**: Transform raw, unstructured enterprise content (reports, specs, feedback, meeting notes) into a polished, audience-specific content draft.

**Input**: Raw document + audience configuration (B2B Enterprise / SMB / C-Suite / Technical / General)
**Output**: 300–400 word structured draft with headline, 3–4 paragraphs, CTA
**Model**: claude-sonnet-4-20250514
**Prompt strategy**: Role-prompted as "senior content strategist" with strict output format requirements

---

### Agent 2 — Brand & Compliance
**Purpose**: Review the draft for brand tone violations, legal/regulatory risks, unverified claims, and prohibited terminology. Produce a structured audit record.

**Input**: Draft from Agent 1
**Output**: Structured compliance report (STATUS / RISK_SCORE / ISSUES / REVISED_EXCERPT / COMPLIANCE_NOTE)
**Model**: claude-sonnet-4-20250514
**Prompt strategy**: Role-prompted as "strict brand and legal compliance officer" with mandatory output format. Risk score 1–10 determines whether content proceeds or loops back to Drafter.

---

### Agent 3 — Localizer
**Purpose**: Culturally and linguistically adapt the approved draft for the target market while preserving compliance-required changes.

**Input**: Approved draft + compliance notes + market configuration (India / UK / US / SEA / Middle East)
**Output**: Market-adapted, publish-ready localized content
**Model**: claude-sonnet-4-20250514
**Prompt strategy**: Receives both the original draft AND compliance notes as context, ensuring localization doesn't accidentally reintroduce flagged content.

---

### Agent 4 — Publisher
**Purpose**: Format the localized content into three distinct channel formats simultaneously.

**Input**: Localized content from Agent 3
**Output**: Blog (title + slug + meta + body + tags), LinkedIn (150–200 words + hashtags), Email (subject + preview + body + CTA)
**Model**: claude-sonnet-4-20250514
**Prompt strategy**: Strict sectioned output format (---BLOG--- / ---LINKEDIN--- / ---EMAIL---) enables reliable parsing by the frontend.

---

## Communication Pattern

```
Agent 1 output (plain text)
    ↓
Agent 2 receives Agent 1's output as context in its prompt
    ↓
Agent 3 receives both Agent 1 AND Agent 2 outputs as context
    ↓
Agent 4 receives Agent 3 output as context
```

**No message queue, no vector database, no orchestration framework.** Each agent's output is passed directly into the next agent's prompt as a string. This keeps the system simple, auditable, and fast to build — appropriate for a 24-hour hackathon scope while demonstrating the correct multi-agent pattern.

---

## Human-in-the-Loop Design

The human approval gate sits between Agent 4 and final publish. Humans see:
- All 4 agent outputs (full transparency)
- Compliance status and risk score from Agent 2
- Channel-formatted final content from Agent 4

Humans can: **Approve & Publish** (content goes live across all 3 channels) or **Reject & Revise** (pipeline resets for a new run with modifications).

This gate is intentional. Full automation of outbound enterprise content creates unacceptable brand and legal risk. The value of ContentFlow is eliminating 95%+ of manual effort, not eliminating human judgment.

---

## Error Handling

- API call failures: try/catch wrapping each agent call; error state surfaced in UI
- Compliance rejection: Agent 2 flags high-risk content; humans see the flag at the approval gate
- Malformed publisher output: Frontend parses the sectioned output format with regex fallbacks; missing sections show "Generating..." rather than crashing
- Empty input: Button disabled until input is non-empty; validated client-side

---

## Scalability Path (Beyond Hackathon)

For production deployment, the following additions would be prioritized:

1. **Backend proxy**: Move API calls server-side to protect the API key
2. **Async job queue**: Use a queue (e.g., Redis + BullMQ) for longer-running pipelines
3. **Persistent audit trail**: Log all agent inputs/outputs to a database with timestamps and user IDs
4. **Parallel publishing**: Agent 4 could fan out to actual CMS APIs (WordPress, LinkedIn API, email platforms)
5. **Compliance rules engine**: Replace Agent 2's LLM call with a hybrid (LLM + deterministic rules for regulatory requirements)
6. **Feedback loop**: Track published content performance and feed signals back to Agent 1 to improve drafting strategy

---

## Tools & Integrations

| Component | Technology |
|-----------|-----------|
| Frontend | React (JSX) |
| AI Agents | Anthropic Claude claude-sonnet-4-20250514 |
| API | Anthropic /v1/messages |
| Styling | Inline CSS + CSS-in-JS |
| Fonts | IBM Plex Mono + IBM Plex Sans (Google Fonts) |
| Deployment | Vercel / Netlify (static React build) |
