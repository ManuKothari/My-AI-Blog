const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(req: Request) {
  const { email } = await req.json();

  if (!email || !EMAIL_RE.test(email)) {
    return Response.json({ error: "Invalid email address" }, { status: 400 });
  }

  // TODO: Connect to Buttondown, Resend, or ConvertKit API here.
  // For now, log the subscription and return success.
  // In production, replace this with your email service provider's API call.
  console.log(`[newsletter] New subscriber: ${email}`);

  return Response.json({ success: true });
}
