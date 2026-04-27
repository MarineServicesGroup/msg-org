import { NextResponse } from 'next/server';
import { getConfig, setConfig } from '@/lib/supabase';
import { INITIAL_ROLES } from '@/lib/data';
import { Role } from '@/lib/types';

export async function GET() {
  try {
    const roles = await getConfig<Role[]>('roles');
    return NextResponse.json(roles ?? INITIAL_ROLES);
  } catch {
    return NextResponse.json(INITIAL_ROLES);
  }
}

export async function PUT(req: Request) {
  try {
    const roles: Role[] = await req.json();
    await setConfig('roles', roles);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
