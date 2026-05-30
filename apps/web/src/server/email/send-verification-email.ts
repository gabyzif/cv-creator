interface SendVerificationEmailInput {
  email: string;
  name: string;
  token: string;
}

function getVerificationUrl(token: string) {
  const appUrl = process.env.NEXTAUTH_URL ?? "http://localhost:3000";
  return `${appUrl}/verify-email?token=${encodeURIComponent(token)}`;
}

export async function sendVerificationEmail(input: SendVerificationEmailInput) {
  const resendApiKey = process.env.RESEND_API_KEY;
  const emailFrom = process.env.EMAIL_FROM ?? "CV Upgrader <onboarding@resend.dev>";

  if (!resendApiKey) {
    console.warn("[cv-upgrader][email] Missing RESEND_API_KEY. Verification email was not sent.");
    return {
      sent: false
    } as const;
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${resendApiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      from: emailFrom,
      to: [input.email],
      subject: "Verify your CV Upgrader account",
      html: `
        <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #20303c;">
          <h1 style="font-size: 24px; margin-bottom: 12px;">Verify your email</h1>
          <p>Hello ${input.name || "there"},</p>
          <p>Finish setting up your CV Upgrader account by confirming this email address.</p>
          <p>
            <a href="${getVerificationUrl(input.token)}" style="display: inline-block; padding: 12px 18px; background: #2f5f67; color: #ffffff; border-radius: 999px; text-decoration: none; font-weight: 700;">
              Verify email
            </a>
          </p>
          <p>If the button does not work, copy and paste this link into your browser:</p>
          <p>${getVerificationUrl(input.token)}</p>
        </div>
      `
    })
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Verification email failed: ${errorText}`);
  }

  return {
    sent: true
  } as const;
}
