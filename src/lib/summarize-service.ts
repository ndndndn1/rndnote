import type { Paper } from '@/types';
import { chat } from './ollama-client';

export interface PaperSummary {
  paperId: string;
  summary: string;
  keyFindings: string[];
  relevance: string;
  generatedAt: string;
}

const MAX_ABSTRACT_LENGTH = 2000;

function buildPrompt(paper: Paper): string {
  const abstract = paper.abstract
    ? paper.abstract.slice(0, MAX_ABSTRACT_LENGTH)
    : '(No abstract available)';

  return `Summarize this academic paper concisely in Korean.

Title: ${paper.title}
Authors: ${paper.authors.join(', ')}
Abstract: ${abstract}

Provide:
1. A 3-5 sentence summary
2. Key findings (as bullet points)
3. A brief comment on potential research relevance

Format your response as JSON:
{
  "summary": "...",
  "keyFindings": ["...", "..."],
  "relevance": "..."
}`;
}

function extractJson(text: string): { summary: string; keyFindings: string[]; relevance: string } | null {
  // Try direct parse first
  try {
    const parsed = JSON.parse(text);
    if (parsed.summary) return parsed;
  } catch {
    // Try to extract JSON from text
  }

  // Try to find JSON block in the text
  const jsonMatch = text.match(/\{[\s\S]*"summary"[\s\S]*\}/);
  if (jsonMatch) {
    try {
      const parsed = JSON.parse(jsonMatch[0]);
      if (parsed.summary) return parsed;
    } catch {
      // Fall through
    }
  }

  return null;
}

export async function summarizePaper(paper: Paper): Promise<PaperSummary> {
  const prompt = buildPrompt(paper);

  const response = await chat([{ role: 'user', content: prompt }]);
  const content = response.message.content;

  const parsed = extractJson(content);

  if (parsed) {
    return {
      paperId: paper.id,
      summary: parsed.summary,
      keyFindings: Array.isArray(parsed.keyFindings) ? parsed.keyFindings : [],
      relevance: parsed.relevance || '',
      generatedAt: new Date().toISOString(),
    };
  }

  // Fallback: use raw text as summary
  return {
    paperId: paper.id,
    summary: content,
    keyFindings: [],
    relevance: '',
    generatedAt: new Date().toISOString(),
  };
}

export async function summarizePapers(papers: Paper[]): Promise<PaperSummary[]> {
  const results: PaperSummary[] = [];
  for (const paper of papers) {
    const summary = await summarizePaper(paper);
    results.push(summary);
  }
  return results;
}

export function summaryToMarkdown(summary: PaperSummary, paper: Paper): string {
  const lines: string[] = [];

  lines.push(`## 📄 ${paper.title}`);
  lines.push(`**Authors**: ${paper.authors.join(', ')} | **Year**: ${paper.year} | **Source**: ${paper.source}`);
  lines.push('');
  lines.push('### Summary');
  lines.push(summary.summary);
  lines.push('');

  if (summary.keyFindings.length > 0) {
    lines.push('### Key Findings');
    for (const finding of summary.keyFindings) {
      lines.push(`- ${finding}`);
    }
    lines.push('');
  }

  lines.push('### Relevance');
  lines.push(summary.relevance);
  lines.push('');
  lines.push(`[Link](${paper.url})`);
  lines.push('');
  lines.push('---');

  return lines.join('\n');
}
