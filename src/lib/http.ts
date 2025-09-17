import { NextRequest } from 'next/server';

export const bearer = (req: NextRequest): string | null => {
  const h = req.headers.get('authorization');
  if (!h) return null;
  const [type, token] = h.split(" ");
  if (type !== "Bearer" || !token) return null;
  return token;
};

function buildCookie(name: string, value: string, { days = 30 }: { days?: number } = {}): string {
  const parts = [
    `${name}=${value}`,
    "HttpOnly",
    "SameSite=Strict",
    "Path=/",
    `Max-Age=${days * 24 * 60 * 60}`,
  ];
  if (process.env.NODE_ENV !== "development") parts.push("Secure"); // only add in prod/https
  return parts.join("; ");
}

export const sendRefreshCookie = (res: any, token: string): string => {
  const cookieValue = buildCookie("refreshToken", token);
  
  try {
    // For Next.js NextResponse objects, we need to use a different approach
    // NextResponse.json() creates an immutable response, so we can't modify headers after creation
    // The caller should pass the cookie in the headers option when creating the response
    console.log('sendRefreshCookie called with token:', token ? 'present' : 'missing');
    console.log('Cookie value to set:', cookieValue);
    
    // Try different methods to set the cookie based on the response object type
    if (res && typeof res.setHeader === 'function') {
      // Express-style response object
      res.setHeader('Set-Cookie', cookieValue);
      console.log('Cookie set using setHeader method');
    } else if (res && res.headers && typeof res.headers.set === 'function') {
      // Next.js Response object
      res.headers.set('Set-Cookie', cookieValue);
      console.log('Cookie set using headers.set method');
    } else {
      console.error('sendRefreshCookie: Unable to set cookie, response object has no setHeader or headers.set method');
      console.log('Response object type:', typeof res);
      console.log('Response object keys:', res ? Object.keys(res) : 'res is null/undefined');
    }
    
    return cookieValue;
  } catch (error) {
    console.error('sendRefreshCookie error:', error);
    return cookieValue;
  }
};

export const clearRefreshCookie = (res) => {
  res.setHeader("Set-Cookie", "refresh_token=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0");
};