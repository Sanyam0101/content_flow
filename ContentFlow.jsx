import { useState, useRef } from "react";

const AGENTS = [
  {
    id: "drafter",
    name: "Content Drafter",
    icon: "✦",
    color: "#6C8EF5",
    role: "Transforms raw input into a structured, audience-ready content draft.",
    prompt: (input, audience) =>
      `You are a senior content strategist. Transform this raw enterprise input into a polished, audience-specific draft.

Raw Input:
${input}

Target Audience: ${audience}

Write a clear, engaging content draft (300-400 words) structured with:
- A compelling headline
- 3-4 well-organized paragraphs
- A clear call-to-action

Output ONLY the draft content, no preamble.`,
  },
  {
    id: "compliance",
    name: "Brand & Compliance",
    icon: "⊕",
    color: "#F5A623",
    role: "Reviews for brand tone, legal risks, and policy violations.",
    prompt: (draft) =>
      `You are a strict brand and legal compliance officer. Review this content draft for:
1. Brand tone issues (too casual/formal, off-message)
2. Legal/regulatory risks (unverifiable claims, liability language, GDPR-sensitive data)
3. Terminology violations (competitor mentions, prohibited phrases)
4. Factual overreach (unsubstantiated statistics or guarantees)

Draft:
${draft}

Respond in this exact format:
STATUS: [APPROVED / APPROVED WITH CHANGES / FLAGGED]
RISK_SCORE: [1-10, where 1=no risk, 10=do not publish]
ISSUES:
- [list each issue found, or "None" if clean]
REVISED_EXCERPT:
[If changes needed, rewrite only the problematic sentences. Otherwise write "No changes required."]
COMPLIANCE_NOTE:
[One sentence summary for the audit trail]`,
  },
  {
    id: "localizer",
    name: "Localizer",
    icon: "◈",
    color: "#5DCAA5",
    role: "Adapts content for target market — language, tone, and cultural context.",
    prompt: (draft, complianceResult, market) =>
      `You are a localization expert. Adapt this brand-approved content for the ${market} market.

Original Draft:
${draft}

Compliance Notes: ${complianceResult}

Localization requirements:
- Adapt idioms and cultural references for ${market}
- Adjust formality level to match ${market} business norms
- Localize any currency, date formats, or measurement units
- Preserve all compliance-required changes
- Keep the core message identical

Output ONLY the localized content, ready to publish. No preamble.`,
  },
  {
    id: "publisher",
    name: "Publisher",
    icon: "◎",
    color: "#E05C8A",
    role: "Formats content into Blog, LinkedIn, and Email channel formats.",
    prompt: (localizedContent) =>
      `You are a multi-channel content publisher. Format this approved content for 3 channels.

Approved Content:
${localizedContent}

Output in this EXACT format:

---BLOG---
Title: [SEO-optimized title]
Slug: [url-friendly-slug]
Meta Description: [150-160 chars]
Body:
[Full blog post with H2 subheadings, ~400 words]
Tags: [comma-separated tags]

---LINKEDIN---
[LinkedIn post, 150-200 words, starts with a hook, uses 3-5 relevant hashtags, ends with engagement question]

---EMAIL---
Subject: [Email subject line, under 60 chars]
Preview: [Preview text, under 90 chars]
Body:
[Email body, 150-200 words, professional tone, clear CTA with button text in [brackets]]`,
  },
];

const AUDIENCES = ["B2B Enterprise", "SMB Owners", "Technical Teams", "C-Suite Executives", "General Public"];
const MARKETS = ["India (English)", "UK/Europe", "US/Canada", "Southeast Asia", "Middle East"];

const SAMPLE_INPUT = `Q3 Product Update — Internal Engineering Report
Our new AI-powered analytics module has reduced query processing time by 67% in internal benchmarks. The feature, codenamed "Raptor", uses a novel indexing approach that eliminates cold-start latency. Beta customers saw an average of 3.2x faster dashboard load times. The module is scheduled for GA release in November 2024. Known limitations: does not support legacy SQL dialects. Team size: 8 engineers over 6 months. Infrastructure cost: $45,000/month at scale.`;

function AgentCard({ agent, status, output, isActive }) {
  const statusColor = {
    idle: "#444",
    running: agent.color,
    done: "#5DCAA5",
    error: "#E05C8A",
  }[status];

  const statusLabel = { idle: "Waiting", running: "Processing...", done: "Complete", error: "Error" }[status];

  return (
    <div style={{
      border: `1px solid ${status === "running" ? agent.color : status === "done" ? "#2a3a2a" : "#1e1e1e"}`,
      borderRadius: 12,
      padding: "16px 20px",
      background: status === "running" ? `${agent.color}08` : "#0f0f0f",
      transition: "all 0.4s ease",
      position: "relative",
      overflow: "hidden",
    }}>
      {status === "running" && (
        <div style={{
          position: "absolute", top: 0, left: 0, right: 0, height: 2,
          background: `linear-gradient(90deg, transparent, ${agent.color}, transparent)`,
          animation: "scan 1.5s linear infinite",
        }} />
      )}
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: output ? 12 : 0 }}>
        <span style={{ fontSize: 20, color: agent.color }}>{agent.icon}</span>
        <div style={{ flex: 1 }}>
          <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 13, color: "#fff", fontWeight: 600 }}>
            {agent.name}
          </div>
          <div style={{ fontSize: 11, color: "#666", marginTop: 2 }}>{agent.role}</div>
        </div>
        <div style={{
          padding: "3px 10px", borderRadius: 20, fontSize: 10,
          fontFamily: "'IBM Plex Mono', monospace", letterSpacing: 1,
          background: `${statusColor}22`, color: statusColor,
          border: `1px solid ${statusColor}44`,
        }}>
          {statusLabel}
        </div>
      </div>
      {output && (
        <div style={{
          background: "#080808", borderRadius: 8, padding: "12px 14px",
          fontFamily: "'IBM Plex Mono', monospace", fontSize: 11.5,
          color: "#aaa", lineHeight: 1.7, maxHeight: 240, overflowY: "auto",
          whiteSpace: "pre-wrap", border: "1px solid #1a1a1a",
        }}>
          {output}
        </div>
      )}
    </div>
  );
}

function ChannelOutput({ content }) {
  const [active, setActive] = useState("blog");
  const sections = {};
  const blogMatch = content.match(/---BLOG---([\s\S]*?)(?=---LINKEDIN---|$)/);
  const linkedinMatch = content.match(/---LINKEDIN---([\s\S]*?)(?=---EMAIL---|$)/);
  const emailMatch = content.match(/---EMAIL---([\s\S]*?)$/);
  if (blogMatch) sections.blog = blogMatch[1].trim();
  if (linkedinMatch) sections.linkedin = linkedinMatch[1].trim();
  if (emailMatch) sections.email = emailMatch[1].trim();

  const tabs = [
    { id: "blog", label: "Blog Post", icon: "◉" },
    { id: "linkedin", label: "LinkedIn", icon: "◈" },
    { id: "email", label: "Email", icon: "◎" },
  ];

  return (
    <div style={{ background: "#0a0a0a", border: "1px solid #222", borderRadius: 12, overflow: "hidden" }}>
      <div style={{ display: "flex", borderBottom: "1px solid #1a1a1a" }}>
        {tabs.map(t => (
          <button key={t.id} onClick={() => setActive(t.id)} style={{
            flex: 1, padding: "10px 0", background: active === t.id ? "#141414" : "transparent",
            border: "none", borderBottom: active === t.id ? "2px solid #6C8EF5" : "2px solid transparent",
            color: active === t.id ? "#fff" : "#666", fontSize: 12, cursor: "pointer",
            fontFamily: "'IBM Plex Mono', monospace", gap: 6, display: "flex",
            alignItems: "center", justifyContent: "center",
          }}>
            <span>{t.icon}</span> {t.label}
          </button>
        ))}
      </div>
      <div style={{
        padding: "16px 18px", fontFamily: "'IBM Plex Mono', monospace", fontSize: 11.5,
        color: "#bbb", lineHeight: 1.8, whiteSpace: "pre-wrap", maxHeight: 320, overflowY: "auto",
      }}>
        {sections[active] || "Generating..."}
      </div>
    </div>
  );
}

export default function ContentFlow() {
  const [input, setInput] = useState(SAMPLE_INPUT);
  const [audience, setAudience] = useState("B2B Enterprise");
  const [market, setMarket] = useState("India (English)");
  const [agentStatus, setAgentStatus] = useState({ drafter: "idle", compliance: "idle", localizer: "idle", publisher: "idle" });
  const [agentOutput, setAgentOutput] = useState({});
  const [running, setRunning] = useState(false);
  const [stage, setStage] = useState("input"); // input | pipeline | approval | done
  const [approved, setApproved] = useState(false);
  const [metrics, setMetrics] = useState(null);
  const startTime = useRef(null);

  async function callClaude(prompt) {
    const apiKey = import.meta.env.VITE_ANTHROPIC_API_KEY || "";
    if (!apiKey) {
      console.warn("No VITE_ANTHROPIC_API_KEY found, using mock response for demo.");
      await new Promise(r => setTimeout(r, 1500)); // simulate network delay
      if (prompt.includes("You are a strict brand and legal compliance officer")) {
         return "STATUS: APPROVED WITH CHANGES\nRISK_SCORE: 3\nISSUES:\n- Unverifiable claim: 'reduced query processing time by 67%'\nREVISED_EXCERPT:\nOur new AI-powered analytics module has significantly reduced query processing time in internal benchmarks.\nCOMPLIANCE_NOTE:\nFlagged specific performance metrics that lack external validation.";
      } else if (prompt.includes("You are a localization expert")) {
         return "Q3 Product Update — Internal Engineering Report\n\nOur new AI-powered analytics module has significantly reduced query processing time in internal benchmarks. The feature, codenamed \"Raptor\", uses a novel indexing approach that eliminates cold-start latency. Beta customers saw noticeably faster dashboard load times. The module is scheduled for GA release in November 2024.\n\nKnown limitations: currently does not support legacy SQL dialects.\nTeam size: 8 engineers over 6 months.\nInfrastructure cost: ₹37,00,000/month at scale.";
      } else if (prompt.includes("You are a multi-channel content publisher")) {
         return "---BLOG---\nTitle: Introducing Project Raptor: Our Next-Gen Analytics Module\nSlug: introducing-project-raptor\nMeta Description: Learn about our new AI-powered analytics module that significantly reduces query processing time.\nBody:\n## Faster Insights with Project Raptor\nWe're thrilled to share our Q3 engineering update. Our new AI-powered analytics module uses a novel indexing approach to eliminate cold-start latency and speed up dashboard loads.\n\n## Coming Soon\nScheduled for General Availability in November 2024, Raptor brings unprecedented performance to your workflows. Please note: legacy SQL dialects are not currently supported.\nTags: technology, ai, analytics, engineering\n\n---LINKEDIN---\nTired of slow dashboard load times? 🐢\n\nOur engineering team has spent the last 6 months building \"Project Raptor\", a new AI-powered analytics module that significantly reduces query processing time!\n\nBy using a novel indexing approach, we've eliminated cold-start latency entirely. The result? Much faster insights for your business.\n\nReleasing in GA this November 2024!\n\nWhat features do you look for in modern analytics tools? 👇\n\n#Analytics #AI #Engineering #DataScience\n\n---EMAIL---\nSubject: Faster Dashboards Are Here: Introducing Project Raptor\nPreview: Get a sneak peek at our new AI-powered analytics module coming this November.\nBody:\nHi Team,\n\nWe're excited to share our Q3 Product Update. Over the last 6 months, our 8-person engineering team has been hard at work on \"Project Raptor\", a new AI-powered analytics module.\n\nRaptor uses a novel indexing approach that eliminates cold-start latency, resulting in noticeably faster dashboard load times. \n\nWe are on track for a General Availability release in November 2024.\n\n[Read the Full Report]\n\nBest,\nThe Engineering Team";
      } else {
         return "Our new AI-powered analytics module has significantly reduced query processing time. The feature, codenamed \"Raptor\", uses a novel indexing approach that eliminates cold-start latency. \n\nBeta customers saw noticeably faster dashboard load times.\n\nThe module is scheduled for GA release in November 2024.";
      }
    }

    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
        "anthropic-dangerous-direct-browser-access": "true"
      },
      body: JSON.stringify({
        model: "claude-3-5-sonnet-20241022",
        max_tokens: 1000,
        messages: [{ role: "user", content: prompt }],
      }),
    });
    const data = await res.json();
    if (data.error) {
       console.error("API Error", data.error);
       return `Error: ${data.error.message}`;
    }
    return data.content?.[0]?.text || "Error: no response";
  }

  async function runPipeline() {
    if (!input.trim()) return;
    setRunning(true);
    setStage("pipeline");
    setApproved(false);
    setAgentOutput({});
    setAgentStatus({ drafter: "idle", compliance: "idle", localizer: "idle", publisher: "idle" });
    startTime.current = Date.now();

    try {
      // Agent 1: Drafter
      setAgentStatus(s => ({ ...s, drafter: "running" }));
      const draft = await callClaude(AGENTS[0].prompt(input, audience));
      setAgentOutput(o => ({ ...o, drafter: draft }));
      setAgentStatus(s => ({ ...s, drafter: "done" }));

      // Agent 2: Compliance
      setAgentStatus(s => ({ ...s, compliance: "running" }));
      const compliance = await callClaude(AGENTS[1].prompt(draft));
      setAgentOutput(o => ({ ...o, compliance }));
      setAgentStatus(s => ({ ...s, compliance: "done" }));

      // Agent 3: Localizer
      setAgentStatus(s => ({ ...s, localizer: "running" }));
      const localized = await callClaude(AGENTS[2].prompt(draft, compliance, market));
      setAgentOutput(o => ({ ...o, localizer: localized }));
      setAgentStatus(s => ({ ...s, localizer: "done" }));

      // Agent 4: Publisher
      setAgentStatus(s => ({ ...s, publisher: "running" }));
      const published = await callClaude(AGENTS[3].prompt(localized));
      setAgentOutput(o => ({ ...o, publisher: published }));
      setAgentStatus(s => ({ ...s, publisher: "done" }));

      const elapsed = ((Date.now() - startTime.current) / 1000).toFixed(1);
      setMetrics({ time: elapsed, words: draft.split(" ").length, channels: 3 });
      setStage("approval");
    } catch (e) {
      console.error(e);
    }
    setRunning(false);
  }

  function reset() {
    setStage("input");
    setAgentStatus({ drafter: "idle", compliance: "idle", localizer: "idle", publisher: "idle" });
    setAgentOutput({});
    setApproved(false);
    setMetrics(null);
  }

  return (
    <div style={{
      minHeight: "100vh", background: "#080808", color: "#fff",
      fontFamily: "'IBM Plex Sans', system-ui, sans-serif", padding: "24px 20px",
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;600&family=IBM+Plex+Sans:wght@300;400;500;600&display=swap');
        @keyframes scan { 0% { transform: translateX(-100%); } 100% { transform: translateX(100%); } }
        @keyframes pulse { 0%,100% { opacity:1; } 50% { opacity:0.4; } }
        ::-webkit-scrollbar { width: 4px; } ::-webkit-scrollbar-track { background: #111; }
        ::-webkit-scrollbar-thumb { background: #333; border-radius: 2px; }
        textarea:focus, select:focus { outline: none; }
      `}</style>

      {/* Header */}
      <div style={{ maxWidth: 860, margin: "0 auto 32px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 6 }}>
          <div style={{
            width: 36, height: 36, borderRadius: 8, background: "#6C8EF5",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 18, fontWeight: 700,
          }}>⚡</div>
          <div>
            <h1 style={{ margin: 0, fontSize: 22, fontWeight: 600, letterSpacing: -0.5 }}>ContentFlow</h1>
            <p style={{ margin: 0, fontSize: 12, color: "#555", fontFamily: "'IBM Plex Mono', monospace" }}>
              4-Agent Enterprise Content Pipeline · ET AI Hackathon 2026
            </p>
          </div>
          {stage !== "input" && (
            <button onClick={reset} style={{
              marginLeft: "auto", padding: "6px 14px", background: "transparent",
              border: "1px solid #333", borderRadius: 8, color: "#666", fontSize: 12, cursor: "pointer",
            }}>← Reset</button>
          )}
        </div>
      </div>

      <div style={{ maxWidth: 860, margin: "0 auto" }}>

        {/* Input Stage */}
        {stage === "input" && (
          <div style={{ display: "grid", gap: 16 }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <div>
                <label style={{ fontSize: 11, color: "#666", fontFamily: "'IBM Plex Mono', monospace", letterSpacing: 1 }}>
                  TARGET AUDIENCE
                </label>
                <select value={audience} onChange={e => setAudience(e.target.value)} style={{
                  width: "100%", marginTop: 6, padding: "8px 12px", background: "#111",
                  border: "1px solid #222", borderRadius: 8, color: "#fff", fontSize: 13,
                }}>
                  {AUDIENCES.map(a => <option key={a}>{a}</option>)}
                </select>
              </div>
              <div>
                <label style={{ fontSize: 11, color: "#666", fontFamily: "'IBM Plex Mono', monospace", letterSpacing: 1 }}>
                  TARGET MARKET
                </label>
                <select value={market} onChange={e => setMarket(e.target.value)} style={{
                  width: "100%", marginTop: 6, padding: "8px 12px", background: "#111",
                  border: "1px solid #222", borderRadius: 8, color: "#fff", fontSize: 13,
                }}>
                  {MARKETS.map(m => <option key={m}>{m}</option>)}
                </select>
              </div>
            </div>

            <div>
              <label style={{ fontSize: 11, color: "#666", fontFamily: "'IBM Plex Mono', monospace", letterSpacing: 1 }}>
                RAW ENTERPRISE INPUT
              </label>
              <textarea value={input} onChange={e => setInput(e.target.value)} rows={8} style={{
                width: "100%", marginTop: 6, padding: "12px 14px", background: "#0d0d0d",
                border: "1px solid #222", borderRadius: 10, color: "#ccc", fontSize: 13,
                fontFamily: "'IBM Plex Mono', monospace", lineHeight: 1.7, resize: "vertical",
                boxSizing: "border-box",
              }} placeholder="Paste internal report, product spec, customer feedback, or raw notes..." />
            </div>

            {/* Pipeline Preview */}
            <div style={{ display: "flex", alignItems: "center", gap: 0, padding: "14px 0" }}>
              {AGENTS.map((a, i) => (
                <div key={a.id} style={{ display: "flex", alignItems: "center", flex: 1 }}>
                  <div style={{
                    flex: 1, padding: "10px 12px", background: "#0f0f0f",
                    border: `1px solid #1e1e1e`, borderRadius: 8, textAlign: "center",
                  }}>
                    <div style={{ fontSize: 16, color: a.color }}>{a.icon}</div>
                    <div style={{ fontSize: 10, color: "#666", marginTop: 4, fontFamily: "'IBM Plex Mono', monospace" }}>
                      {a.name}
                    </div>
                  </div>
                  {i < AGENTS.length - 1 && (
                    <div style={{ padding: "0 6px", color: "#333", fontSize: 14 }}>→</div>
                  )}
                </div>
              ))}
              <div style={{ display: "flex", alignItems: "center" }}>
                <div style={{ padding: "0 6px", color: "#333", fontSize: 14 }}>→</div>
                <div style={{
                  padding: "10px 12px", background: "#0f0f0f",
                  border: "1px dashed #2a2a2a", borderRadius: 8, textAlign: "center", minWidth: 80,
                }}>
                  <div style={{ fontSize: 16, color: "#888" }}>👤</div>
                  <div style={{ fontSize: 10, color: "#555", marginTop: 4, fontFamily: "'IBM Plex Mono', monospace" }}>
                    Human Gate
                  </div>
                </div>
              </div>
            </div>

            <button onClick={runPipeline} disabled={!input.trim()} style={{
              width: "100%", padding: "14px 0", background: "#6C8EF5", border: "none",
              borderRadius: 10, color: "#fff", fontSize: 15, fontWeight: 600, cursor: "pointer",
              letterSpacing: 0.5, transition: "opacity 0.2s",
              opacity: input.trim() ? 1 : 0.4,
            }}>
              ⚡ Run Content Pipeline
            </button>
          </div>
        )}

        {/* Pipeline Stage */}
        {(stage === "pipeline" || stage === "approval" || stage === "done") && (
          <div style={{ display: "grid", gap: 12 }}>
            {/* Metrics bar */}
            {metrics && (
              <div style={{
                display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr",
                gap: 10, padding: "14px 0",
              }}>
                {[
                  { label: "Pipeline Time", value: `${metrics.time}s`, color: "#6C8EF5" },
                  { label: "Words Drafted", value: metrics.words, color: "#F5A623" },
                  { label: "Channels", value: metrics.channels, color: "#5DCAA5" },
                  { label: "Human Touchpoints", value: 1, color: "#E05C8A" },
                ].map(m => (
                  <div key={m.label} style={{
                    background: "#0d0d0d", border: "1px solid #1a1a1a",
                    borderRadius: 10, padding: "12px 14px",
                  }}>
                    <div style={{ fontSize: 10, color: "#555", fontFamily: "'IBM Plex Mono', monospace", letterSpacing: 0.5 }}>
                      {m.label.toUpperCase()}
                    </div>
                    <div style={{ fontSize: 22, fontWeight: 600, color: m.color, marginTop: 4 }}>
                      {m.value}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {AGENTS.map((agent) => (
              <AgentCard
                key={agent.id}
                agent={agent}
                status={agentStatus[agent.id]}
                output={agentOutput[agent.id]}
                isActive={agentStatus[agent.id] === "running"}
              />
            ))}

            {/* Human Approval Gate */}
            {stage === "approval" && !approved && (
              <div style={{
                border: "1px dashed #F5A623",
                borderRadius: 12, padding: "20px 24px",
                background: "#F5A62308",
              }}>
                <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 14 }}>
                  <span style={{ fontSize: 24 }}>👤</span>
                  <div>
                    <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 13, color: "#F5A623", fontWeight: 600 }}>
                      Human Approval Gate
                    </div>
                    <div style={{ fontSize: 11, color: "#666", marginTop: 2 }}>
                      Review all agent outputs above before publishing
                    </div>
                  </div>
                </div>
                <div style={{ display: "flex", gap: 10 }}>
                  <button onClick={() => { setApproved(true); setStage("done"); }} style={{
                    flex: 1, padding: "10px 0", background: "#5DCAA5", border: "none",
                    borderRadius: 8, color: "#fff", fontSize: 13, fontWeight: 600, cursor: "pointer",
                  }}>
                    ✓ Approve & Publish
                  </button>
                  <button onClick={reset} style={{
                    flex: 1, padding: "10px 0", background: "transparent",
                    border: "1px solid #E05C8A", borderRadius: 8,
                    color: "#E05C8A", fontSize: 13, cursor: "pointer",
                  }}>
                    ✕ Reject & Revise
                  </button>
                </div>
              </div>
            )}

            {/* Final Published Output */}
            {stage === "done" && agentOutput.publisher && (
              <div style={{ marginTop: 8 }}>
                <div style={{
                  display: "flex", alignItems: "center", gap: 10,
                  marginBottom: 12, padding: "10px 14px",
                  background: "#5DCAA512", border: "1px solid #5DCAA540", borderRadius: 8,
                }}>
                  <span style={{ color: "#5DCAA5", fontSize: 16 }}>✓</span>
                  <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 12, color: "#5DCAA5" }}>
                    CONTENT APPROVED · Published to 3 channels
                  </span>
                </div>
                <ChannelOutput content={agentOutput.publisher} />
              </div>
            )}

            {running && (
              <div style={{
                textAlign: "center", padding: "16px 0",
                fontFamily: "'IBM Plex Mono', monospace", fontSize: 12, color: "#555",
                animation: "pulse 1.5s ease-in-out infinite",
              }}>
                Pipeline running... agents processing in sequence
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
