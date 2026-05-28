import nodemailer from 'nodemailer';
import dotenv from 'dotenv';
dotenv.config();

// ─── Email transporter ──────────────────────────────────────────────────────
// Configure via .env:
//   EMAIL_HOST=smtp.gmail.com
//   EMAIL_PORT=587
//   EMAIL_USER=your@gmail.com
//   EMAIL_PASS=app-password
//   EMAIL_FROM="Elite Fitness <your@gmail.com>"
//
// For development/testing, if EMAIL_HOST is not set, uses Ethereal (fake SMTP)

let transporter: nodemailer.Transporter | null = null;

async function getTransporter(): Promise<nodemailer.Transporter> {
  if (transporter) return transporter;

  if (process.env.EMAIL_HOST && process.env.EMAIL_USER && process.env.EMAIL_PASS) {
    transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST,
      port: Number(process.env.EMAIL_PORT) || 587,
      secure: Number(process.env.EMAIL_PORT) === 465,
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });
    console.log('📧 Email: configured with', process.env.EMAIL_HOST);
  } else {
    // Ethereal test account for development
    const testAccount = await nodemailer.createTestAccount();
    transporter = nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      secure: false,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass,
      },
    });
    console.log('📧 Email: using Ethereal test account →', testAccount.user);
  }

  return transporter;
}

// ─── Send booking confirmation ───────────────────────────────────────────────
export async function sendBookingConfirmation(opts: {
  to: string;
  userName: string;
  className: string;
  date: string;
}) {
  try {
    const t = await getTransporter();
    const from = process.env.EMAIL_FROM || 'Elite Fitness <noreply@elitefitness.ua>';

    const info = await t.sendMail({
      from,
      to: opts.to,
      subject: `✅ Запис підтверджено — ${opts.className}`,
      html: `
        <div style="font-family:sans-serif;max-width:480px;margin:0 auto;background:#0a0a0a;color:#f1f5f9;padding:32px;border-radius:16px">
          <h1 style="color:#00ff87;font-size:24px;margin-bottom:4px">Elite Fitness Center</h1>
          <p style="color:#64748b;margin-top:0">Підтвердження запису</p>
          <hr style="border-color:#161616;margin:20px 0"/>
          <p>Привіт, <strong>${opts.userName}</strong>! 👋</p>
          <p>Твій запис успішно підтверджено:</p>
          <div style="background:#161616;border-radius:12px;padding:16px;margin:16px 0;border-left:4px solid #00ff87">
            <p style="margin:0 0 8px 0"><strong>🏋️ Заняття:</strong> ${opts.className}</p>
            <p style="margin:0"><strong>📅 Дата:</strong> ${opts.date}</p>
          </div>
          <p>Чекаємо тебе! Не запізнюйся 💪</p>
          <hr style="border-color:#161616;margin:20px 0"/>
          <p style="color:#64748b;font-size:12px">Elite Fitness Center · Автоматичне повідомлення</p>
        </div>
      `,
    });

    const previewUrl = nodemailer.getTestMessageUrl(info);
    if (previewUrl) {
      console.log('📧 Email preview (Ethereal):', previewUrl);
    }
    console.log(`📧 Booking confirmation sent to ${opts.to}`);
  } catch (e: any) {
    console.error('📧 Email send error:', e.message);
  }
}

// ─── Send membership activation ──────────────────────────────────────────────
export async function sendMembershipActivation(opts: {
  to: string;
  userName: string;
  planName: string;
  expiresAt: string;
}) {
  try {
    const t = await getTransporter();
    const from = process.env.EMAIL_FROM || 'Elite Fitness <noreply@elitefitness.ua>';

    await t.sendMail({
      from,
      to: opts.to,
      subject: `🎉 Абонемент «${opts.planName}» активовано!`,
      html: `
        <div style="font-family:sans-serif;max-width:480px;margin:0 auto;background:#0a0a0a;color:#f1f5f9;padding:32px;border-radius:16px">
          <h1 style="color:#00ff87;font-size:24px;margin-bottom:4px">Elite Fitness Center</h1>
          <p style="color:#64748b;margin-top:0">Абонемент активовано</p>
          <hr style="border-color:#161616;margin:20px 0"/>
          <p>Вітаємо, <strong>${opts.userName}</strong>! 🎉</p>
          <p>Твій абонемент успішно активовано:</p>
          <div style="background:#161616;border-radius:12px;padding:16px;margin:16px 0;border-left:4px solid #00ff87">
            <p style="margin:0 0 8px 0"><strong>⭐ Тариф:</strong> ${opts.planName}</p>
            <p style="margin:0"><strong>📅 Дійсний до:</strong> ${opts.expiresAt}</p>
          </div>
          <p>Насолоджуйся тренуваннями! 💪</p>
        </div>
      `,
    });
    console.log(`📧 Membership activation email sent to ${opts.to}`);
  } catch (e: any) {
    console.error('📧 Email send error:', e.message);
  }
}
