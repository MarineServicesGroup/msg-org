import { NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';
import { setConfig } from '@/lib/supabase';
import { Role, AnalysisResult } from '@/lib/types';

const client = new Anthropic();

export async function POST(req: Request) {
  try {
    const roles: Role[] = await req.json();

    const payload = roles.map(r => ({
      name: r.name, title: r.title, division: r.division,
      status: r.status, responsibilities: r.responsibilities,
    }));

    const prompt = `Analyse Marine Services Group org structure. Return ONLY valid JSON, no markdown, no extra text.

Roles data: ${JSON.stringify(payload)}

Return this exact JSON:
{"score":<0-100>,"summary":"<2 sentences>","coverage":[{"domain":"<name>","status":"covered|partial|gap","who":"<short role names>"}],"gaps":[{"area":"<name>","priority":"critical|high|medium|low","detail":"<1 sentence>","fix":"<1 sentence action>"}],"overlaps":[{"area":"<name>","roles":["<title>"],"fix":"<action>"}],"risks":[{"risk":"<text>","level":"high|medium|low"}],"actions":[{"when":"immediate|near-term|future","what":"<action text>"}]}

Coverage domains to check: Strategic Leadership, Finance & Accounting, Human Resources, HSEQ & Compliance, Business Development, Marine Operations, Subsea Operations, Marine Construction, Fleet Management, Maritime Training, Technology & IT, Procurement, Legal & Contracts, Marine Infrastructure, Client Relations, Workforce Management

Be concise. This is a marine services company operating in Australia under AMSA jurisdiction with commercial diving (AS2299), vessel operations, and subsea services.`;

    const message = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 1500,
      messages: [{ role: 'user', content: prompt }],
    });

    const text = (message.content[0].type === 'text' ? message.content[0].text : '')
      .replace(/```json|```/g, '')
      .trim();

    const result: AnalysisResult = { ...JSON.parse(text), at: new Date().toISOString() };

    try { await setConfig('analysis', result); } catch {}

    return NextResponse.json(result);
  } catch (e) {
    return NextResponse.json({ error: true, message: String(e) }, { status: 500 });
  }
}
