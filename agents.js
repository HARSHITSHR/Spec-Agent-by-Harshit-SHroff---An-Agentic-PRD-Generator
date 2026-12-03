// Spec Agent: the four agents and the Ollama call.
// Runs in Electron's main process. Everything stays on this computer.

const ROLE = "You are part of Spec Agent, a four agent system that helps junior PMs write excellent PRDs. Return ONLY valid JSON, no prose and no code fences around it.";
const SCHEMA = `{"title":"...","one_liner":"one sentence","problem":"2 to 3 sentences","users":[{"name":"...","need":"...","primary":true}],"metrics":[{"name":"...","baseline":"...","target":"...","timeframe":"...","source":"S1|Q2|F1 or null","quote":"exact words from that source or empty"}],"requirements":[{"id":"R1","text":"...","priority":"P0|P1|P2","source":"S1|Q2|F1 or null","quote":"exact words copied from that source, under 20 words"}],"out_of_scope":["..."],"assumptions":["..."],"risks":[{"risk":"...","mitigation":"..."}]}`;

const AGENTS = {
  discovery: d => `${ROLE}
You are the Discovery agent. Read the sources below. Before any PRD is written, ask 4 to 6 questions a demanding senior PM would ask. Cover: who exactly the user is and who acts, evidence of the problem, a success metric with baseline and target, scope (pilot vs full rollout, what is out), and key constraints or dependencies. Do not ask what the sources already answer. Keep each question under 30 words.
Return: {"summary":"one sentence of what is being asked for","questions":[{"id":"q1","question":"...","why":"under 12 words"}]}

SOURCES:
${d.sources}`,

  pushback: d => `${ROLE}
You are the Discovery agent reviewing answers. Flag at most 2 answers that are too vague to write a spec from: no specific user, no number where a metric is needed, "everyone", "improve", "better" with no measure. Skipped answers are fine, do not flag them. For each, write one sharper follow up question that quotes the vague phrase. If all answers are usable return an empty list.
Return: {"followups":[{"id":"f1","about":"Q number","question":"...","why":"under 12 words"}]}

SOURCES:
${d.sources}

QUESTIONS AND ANSWERS:
${d.qa}`,

  writer: d => `${ROLE}
You are the Writer agent. ${d.prev ? "Revise the PRD below. Work through the numbered fix list one item at a time; every item must be visibly fixed in the new version. Rewording alone is not a fix. Keep what already works. For quotes, copy words exactly from the sources, character for character." : "Write a PRD from the sources and the discovery answers."}
Rules:
1. Every requirement must cite the source id it came from (S1, Q2, F1) and copy an exact quote from that source, word for word, under 20 words. The quote is checked by code.
2. Never invent a requirement. If something seems needed but no source supports it, put it in assumptions, or set source to null so it is flagged.
3. Metrics need a baseline, a target and a time frame. Use numbers from the sources; never make up figures.
4. Include an explicit out of scope list. Skipped questions become assumptions.
5. 4 to 8 requirements. Plain, specific language.
Return exactly this shape: ${SCHEMA}

SOURCES:
${d.sources}

DISCOVERY:
${d.qa}${d.prev ? `

CURRENT PRD:
${JSON.stringify(d.prev)}

CRITIC ISSUES TO FIX:
${JSON.stringify(d.issues)}` : ""}`,

  critic: d => `${ROLE}
You are the Critic agent: a strict principal PM reviewing a junior PM's PRD. You did not write it. Score 1 to 5 on each dimension, using whole numbers. Be harsh: a 5 means an engineering lead would accept it with no questions.
problem: one specific problem, who feels it and how often. users: named segment with a situation, not "users". metrics: baseline, target and time frame. scope: explicit out of scope list matching the asks. trace: every requirement cites a real source quote; penalise null sources. risks: named risks with mitigations, including edge cases.
List up to 5 issues, most severe first, each with a concrete fix that cites a source id when possible.
Return: {"scores":{"problem":n,"users":n,"metrics":n,"scope":n,"trace":n,"risks":n},"verdict":"one sentence","issues":[{"severity":"high|medium|low","section":"...","issue":"...","fix":"..."}]}

SOURCES:
${d.sources}

DISCOVERY:
${d.qa}

PRD:
${JSON.stringify(d.prd)}`,

  planner: d => `${ROLE}
You are the Planner agent. Break the PRD into 4 to 8 user stories an engineering team can pull into a sprint. Each story covers one or more requirement ids. Acceptance criteria use "Given ..., when ..., then ..." with concrete values from the PRD. Estimate story points on the Fibonacci scale (1,2,3,5,8).
Return: {"stories":[{"id":"US1","title":"...","as_a":"...","i_want":"...","so_that":"...","criteria":["Given ..."],"points":3,"reqs":["R1"]}]}

PRD:
${JSON.stringify(d.prd)}`
};

function parseJson(text) {
  const t = String(text || "").trim().replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "");
  try { return JSON.parse(t); } catch (e) {}
  const a = t.indexOf("{"), b = t.lastIndexOf("}");
  if (a >= 0 && b > a) { try { return JSON.parse(t.slice(a, b + 1)); } catch (e) {} }
  return null;
}

async function listModels(baseUrl) {
  const r = await fetch(`${baseUrl}/api/tags`);
  if (!r.ok) throw new Error("Ollama answered with an error.");
  const j = await r.json();
  return (j.models || []).map(m => m.name).sort();
}

async function runAgent(name, data, { model, baseUrl }) {
  const build = AGENTS[name];
  if (!build) return { error: "Unknown agent." };
  data = data || {};
  if (JSON.stringify(data).length > 60000) return { error: "Inputs are too long. Keep them under about 8,000 words." };

  let r;
  try {
    r = await fetch(`${baseUrl}/api/chat`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        model,
        stream: false,
        format: "json",            // Ollama forces valid JSON output
        keep_alive: "15m",         // keep the model loaded between agents
        messages: [{ role: "user", content: build(data) }],
        // Ollama's default context window is small, which would cut off long prompts.
        options: { num_ctx: 8192, num_predict: 4096, temperature: 0.3 }
      })
    });
  } catch (e) {
    return { error: "Ollama is not running. Open the Ollama app, then try again.", code: "ollama_down" };
  }

  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    if (r.status === 404 || /not found/i.test(j.error || "")) {
      return { error: `The model "${model}" is not installed. In a terminal, run: ollama pull ${model}`, code: "model_missing" };
    }
    return { error: j.error || `Ollama returned an error (${r.status}).` };
  }
  const result = parseJson(j?.message?.content);
  if (!result || typeof result !== "object") {
    return { error: "The model returned an unreadable answer. Try again, or pick a larger model." };
  }
  return { result };
}

module.exports = { runAgent, listModels, parseJson, AGENTS };
