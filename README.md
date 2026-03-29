# ⚡ ContentFlow — AI-Powered Enterprise Content Pipeline

> **ET AI Hackathon 2026 · Problem Statement 1: AI for Enterprise Content Operations**

ContentFlow is a multi-agent AI system that automates the full lifecycle of enterprise content — from raw internal documents to publish-ready, compliance-cleared, localized content across Blog, LinkedIn, and Email — in under 90 seconds.

---

## 🎯 The Problem

Enterprise content teams spend 3–5 days per piece cycling between writers, legal, localization, and channel teams. Content gets stuck in review loops. Compliance is inconsistently enforced. Localization is bottlenecked by human translators. The result: slow output, brand drift, and missed market opportunities.

## 💡 The Solution

A **4-agent sequential pipeline** where each agent hands off to the next — with a human approval gate before publish:

```
Raw Input → [Drafter] → [Compliance] → [Localizer] → [Publisher] → 👤 Human Gate → Published
```

Each agent is a specialized Claude call with a focused prompt. Agents share context through their outputs, creating a coherent content thread from start to finish.

---

## 🏗️ Architecture

### Agent Roles

| Agent | Role | Input | Output |
|-------|------|-------|--------|
| **Content Drafter** | Transforms raw enterprise docs into structured audience-specific drafts | Raw text + audience config | 300-400 word structured draft |
| **Brand & Compliance** | Scores risk, flags legal/tone issues, produces audit trail | Draft | STATUS, RISK_SCORE, issues, revised excerpt |
| **Localizer** | Adapts content culturally and linguistically for target market | Approved draft + market config | Localized content |
| **Publisher** | Formats content for Blog, LinkedIn, and Email | Localized content | 3 channel-ready outputs |

### Tech Stack

- **Frontend**: React (single JSX component)
- **AI**: Anthropic Claude (claude-sonnet-4-20250514) via `/v1/messages`
- **Agent Pattern**: Sequential pipeline with shared state
- **Human-in-the-Loop**: Approval gate before final publish

### How Agents Communicate

Each agent receives the previous agent's output as part of its prompt context. No vector database or message queue needed — the outputs themselves are the shared memory. This keeps the system simple, auditable, and fast.

---

## 🚀 Setup & Running

### Prerequisites
- Node.js 18+
- An Anthropic API key

### Local Development

```bash
git clone https://github.com/YOUR_USERNAME/contentflow-hackathon
cd contentflow-hackathon
npm install
```

Set your API key:
```bash
# .env.local
ANTHROPIC_API_KEY=your_key_here
```

> ⚠️ For the hackathon demo, the API key is passed via the browser (Claude.ai artifact environment handles auth). In production, always use a backend proxy.

Start the dev server:
```bash
npm run dev
```

Open `http://localhost:3000`

### Using the App

1. Paste any raw enterprise document (report, product spec, meeting notes, customer feedback)
2. Select your **Target Audience** (B2B Enterprise, SMB Owners, C-Suite, etc.)
3. Select your **Target Market** (India, UK/Europe, US/Canada, etc.)
4. Click **Run Content Pipeline**
5. Watch all 4 agents process in sequence — each output visible in real time
6. Review outputs at the **Human Approval Gate**
7. Approve to publish across Blog / LinkedIn / Email, or reject to revise

---

## 📁 Project Structure

```
contentflow-hackathon/
├── ContentFlow.jsx          # Main React component (entire app)
├── README.md
├── architecture.md          # Agent roles and system design
├── impact_model.md          # Business impact estimates
└── package.json
```

---

## 🔑 Key Design Decisions

**Why sequential, not parallel agents?**
Compliance must review the draft before localization, and localization must complete before publishing. The pipeline has logical dependencies — sequential is correct here, not a limitation.

**Why one API call per agent?**
Each agent has a single, focused task. Combining them into one prompt creates confusion, hallucinations, and makes debugging impossible. Separate calls = separate concerns.

**Why human-in-the-loop at the end?**
Full automation is dangerous for outbound content. The human gate is intentional — it provides accountability while still eliminating 95% of the manual work.

**Why show all intermediate outputs?**
Auditability is a judging criterion. Every agent's output is visible, logged, and traceable. You can see exactly what each agent did and why.

---

## 📊 Impact Model

See [`impact_model.md`](./impact_model.md) for full business case with numbers.

**TL;DR**: 74% reduction in content cycle time, $180K annual savings for a 10-person content team.

---

## 🎥 Demo

[3-minute pitch video link — add before submission]

The demo shows:
1. Pasting a real Q3 engineering report
2. All 4 agents running sequentially (visible outputs)
3. Compliance agent flagging unverified benchmark claims
4. Localized output for the India market
5. Final Blog/LinkedIn/Email output
6. Human approval flow

---

## 👥 Team

Built at ET AI Hackathon 2026 in under 24 hours.

---

## 📄 License

MIT
