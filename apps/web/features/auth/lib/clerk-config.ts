export function isClerkConfigured(): boolean {
  const key = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.trim();
  return Boolean(
    key &&
    (key.startsWith('pk_test_') || key.startsWith('pk_live_')) &&
    !key.endsWith('replace_me'),
  );
}
