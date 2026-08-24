import nodemailer from 'nodemailer'

interface MailMessage {
  to: string
  subject: string
  text: string
  attachments?: Array<{ filename: string; content: Buffer; contentType: string }>
}

const hasMailConfiguration = () =>
  Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS && process.env.MAIL_FROM)

export const sendEmail = async (message: MailMessage) => {
  if (!hasMailConfiguration()) {
    return false
  }

  try {
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT ?? 587),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
      }
    })

    await transporter.sendMail({
      from: process.env.MAIL_FROM,
      to: message.to,
      subject: message.subject,
      text: message.text,
      attachments: message.attachments
    })

    return true
  } catch (error) {
    console.log('Slanje e-maila nije uspelo:', error)
    return false
  }
}
