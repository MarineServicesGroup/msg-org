import { NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';

const client = new Anthropic();

export async function POST(req: Request) {
  try {
    const { title, existing } = await req.json();

    const message = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 600,
      messages: [{
        role: 'user',
        content: `Suggest 5 additional key responsibilities for the role of "${title}" at Marine Services Group, a marine, subsea, and construction company operating in Australia under AMSA jurisdiction.

Existing responsibilities already covered: ${JSON.stringify(existing)}

Return ONLY a JSON array of 5 strings. No markdown, no extra text. Example: ["Responsibility one","Responsibility two"]`,
      }],
    });

    const text = (message.content[0].type === 'text' ? message.content[0].text : '')
      .replace(/```json|```/g, '')
      .trim();

    const suggestions: string[] = JSON.parse(text);
    return NextResponse.json({ suggestions });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
