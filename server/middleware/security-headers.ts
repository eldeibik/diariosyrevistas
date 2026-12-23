export default async function securityHeaders(_event: unknown, next: () => Promise<unknown>) {
  const result = await next();
  if (!(result instanceof Response)) return result;
  const headers = new Headers(result.headers);
  headers.delete("x-robots-tag");
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  return new Response(result.body, {
    status: result.status,
    statusText: result.statusText,
    headers,
  });
}
