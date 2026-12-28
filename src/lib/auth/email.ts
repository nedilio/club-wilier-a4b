import { Resend } from "resend";
import { isPreview } from "@/lib/env";

const resend = new Resend(process.env.RESEND_API_KEY);

const FROM_EMAIL =
  process.env.NEXT_PUBLIC_FROM_EMAIL ||
  "Club All4bikers <onboarding@resend.dev>";

interface SendOtpEmailParams {
  to: string;
  name: string;
  otp: string;
}

export async function sendOtpEmail({
  to,
  name,
  otp,
}: SendOtpEmailParams): Promise<void> {
  // Colores y tipografía del manual de marca. Montserrat solo se ve si el
  // cliente de correo la tiene instalada; si no, cae a Arial.
  const html = `
    <div style="font-family: Montserrat, Arial, sans-serif; font-weight: 500; max-width: 600px; margin: 0 auto; background-color: #ffffff; color: #000000;">
      <div style="background-color: #90b083; padding: 32px;">
        <h1 style="color: #000000; margin: 0; font-size: 28px; line-height: 1.2; font-weight: 800;">Club All4Bikers</h1>
      </div>
      <div style="padding: 32px;">
        <p style="font-size: 16px; line-height: 1.5; margin: 0 0 8px;">
          Hola ${name},
        </p>
        <p style="font-size: 16px; line-height: 1.5; margin: 0;">
          Tu código de verificación es:
        </p>
        <div style="background-color: #000000; padding: 24px; text-align: center; margin: 24px 0;">
          <span style="font-size: 36px; font-weight: 800; letter-spacing: 8px; color: #ffffff;">
            ${otp}
          </span>
        </div>
        <p style="font-size: 14px; line-height: 1.5; margin: 0 0 8px; color: #595551;">
          Este código expira en 5 minutos.
        </p>
        <p style="font-size: 14px; line-height: 1.5; margin: 0; color: #595551;">
          Si no solicitaste este código, puedes ignorar este email.
        </p>
      </div>
      <div style="padding: 20px 32px; background-color: #dcd2ca; font-size: 12px; color: #000000;">
        Club All4Bikers - Chile
      </div>
    </div>
  `;

  const text = `
    Hola ${name},

    Tu código de verificación es: ${otp}

    Este código expira en 5 minutos.

    Si no solicitaste este código, puedes ignorar este email.

    Club All4bikers - Chile
  `;

  await resend.emails.send({
    from: FROM_EMAIL,
    to,
    subject: `${isPreview() ? "[Preview] " : ""}Tu código de acceso - Club All4bikers`,
    text,
    html,
  });
}
