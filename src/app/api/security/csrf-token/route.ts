import { NextRequest } from 'next/server';
import { handleCSRFTokenGeneration } from '@/lib/security/csrf';

export async function GET(request: NextRequest) {
  return handleCSRFTokenGeneration(request);
}
