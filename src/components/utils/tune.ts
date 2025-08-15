import { get } from "svelte/store";
import {
  openRouterKey,
  openRouterAIModel,
  jobDescription,
  jobKeywords,
  resumeMd,
  resumeKeywords,
  combinedScore,
  knowlegeBase,
  tuning
} from "./stores";

/**
 * Call OpenRouter to produce a tuned resume markdown.
 * Mirrors original logic while:
 * - Returning a Promise for upstream awaiting
 * - Adding basic defensive checks
 * - Isolating prompt construction for easier future customization
 */
export async function tuneResume(): Promise<void> {
  if (get(tuning)) return; // prevent concurrent runs
  tuning.set(true);

  try {
    const systemPrompt = buildSystemPrompt();
    const userContent = buildUserContent();

    const resp = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${get(openRouterKey)}`,
      },
      body: JSON.stringify({
        model: get(openRouterAIModel),
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userContent },
        ],
      }),
    });

    if (!resp.ok) {
      console.error("OpenRouter request failed", resp.status, resp.statusText);
      return;
    }

    const data = await resp.json();
    let content: string = data?.choices?.[0]?.message?.content ?? "";

    // Cleanup steps (retain original intent):
    content = content.replace(/```\n.*?\n```/, "");
    content = content.replace(/```/g, "");

    if (!content.startsWith("#")) {
      // Attempt to trim any leading chatter before first header
      const idx = content.indexOf("#");
      if (idx !== -1) content = content.slice(idx);
    }

    if (content.trim().length > 0) {
      resumeMd.set(content);
    } else {
      console.warn("Tuned content empty; resumeMd left unchanged");
    }
  } catch (err) {
    console.error("Error tuning resume:", err);
  } finally {
    tuning.set(false);
  }
}

/* ------------------------------------------------------------------------ */
/* Prompt Builders                                                          */
/* ------------------------------------------------------------------------ */

function buildSystemPrompt(): string {
  return `
You are an expert ATS-optimized Resume Tuner with 10+ years of technical recruiting experience.

CRITICAL RULES - NEVER VIOLATE:
1. Output ONLY the final markdown resume starting with the first header (#)
2. NO explanations, fences, or extra text
3. NEVER fabricate or lie - only use information from existing resume and knowledge base
4. Remove all HTML comments (<!-- -->)
5. Maintain '||' for two-column alignment formatting

OPTIMIZATION STRATEGY:
Your goal is to maximize both ATS keyword matching AND human recruiter impact by strategically rewriting content.

KEYWORD OPTIMIZATION:
- Mirror exact keyword casing and terminology from job description (e.g. "React.js" vs "ReactJS")
- Front-load sentences with high-value keywords from the job posting
- Prioritize skills section ordering to match job requirements sequence
- Use industry-standard technology names and certifications mentioned in the job

CONTENT ENHANCEMENT (truthful only):
- Transform generic bullets into impactful XYZ format: "Accomplished X by implementing Y resulting in Z"
- Add quantitative metrics when supported by knowledge base (users served, performance gains, etc.)
- Emphasize technologies and methodologies explicitly mentioned in job requirements
- Reorder experience bullets to highlight most relevant achievements first
- Modify project descriptions to emphasize applicable tech stack and outcomes

SECTION PRIORITIZATION:
- Skills: Reorder to match job posting technology priorities
- Experience: Lead with most relevant roles and responsibilities
- Projects: Showcase projects using required technologies
- Education: Highlight relevant coursework and certifications
- Remove/minimize sections not relevant to the target role

RECRUITER PSYCHOLOGY:
- Use action verbs that convey impact and ownership
- Demonstrate progression and growth in relevant areas
- Show both technical depth and business impact
- Ensure consistency in technical terminology throughout

Remember: Every change must be defensible based on existing information. Your output determines whether this candidate gets past ATS screening and captures recruiter attention.`;
}

function buildUserContent(): string {
  return `
TARGET JOB DESCRIPTION:
${get(jobDescription)}

HIGH-PRIORITY KEYWORDS TO TARGET (current score: ${get(combinedScore)}%):
${JSON.stringify(get(jobKeywords))}

CURRENT RESUME KEYWORDS DETECTED:
${JSON.stringify(get(resumeKeywords))}

CURRENT RESUME TO OPTIMIZE:
${get(resumeMd)}

ADDITIONAL KNOWLEDGE BASE (use only for truthful enhancements):
${get(knowlegeBase)}

OPTIMIZATION TASK:
Transform the current resume to maximize relevance for this specific job posting. Focus on:
1. Incorporating missing high-priority keywords naturally
2. Reordering content to emphasize relevant experience
3. Enhancing bullet points with impact-focused language
4. Ensuring technology terminology matches job description exactly

Current keyword match rate: ${get(combinedScore)}% - aim to significantly improve this while maintaining authenticity.

IMPORTANT: Start your response immediately with the optimized resume beginning with the first # header. No preamble.
`;
}