import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly transporter: Transporter | null = null;
  private readonly fromAddress: string;

  constructor(private readonly configService: ConfigService) {
    const host = this.configService.get<string>('smtp.host');
    const port = this.configService.get<number>('smtp.port') ?? 587;
    const user = this.configService.get<string>('smtp.user');
    const pass = this.configService.get<string>('smtp.pass');
    this.fromAddress = this.configService.get<string>('smtp.from') ?? 'no-reply@lifetracker.local';

    if (host && user && pass) {
      this.transporter = nodemailer.createTransport({
        host,
        port,
        secure: port === 465,
        auth: { user, pass },
      });
    }
  }

  async sendVerificationEmail(to: string, verificationUrl: string): Promise<void> {
    if (!this.transporter) {
      const maskedEmail = to.replace(/(^.).+(@.*$)/, '$1***$2');
      this.logger.log(
        `SMTP not configured; skipping verification email delivery for ${maskedEmail}`,
      );
      return;
    }

    await this.transporter.sendMail({
      from: this.fromAddress,
      to,
      subject: 'Verify your Life Tracker account',
      text: `Welcome to Life Tracker. Verify your email by visiting: ${verificationUrl}`,
      html: `<p>Welcome to <strong>Life Tracker</strong>.</p><p>Verify your email by clicking <a href="${verificationUrl}">this link</a>.</p>`,
    });
  }

  async sendPasswordResetEmail(to: string, resetUrl: string): Promise<void> {
    if (!this.transporter) {
      const maskedEmail = to.replace(/(^.).+(@.*$)/, '$1***$2');
      this.logger.log(
        `SMTP not configured; skipping password reset email delivery for ${maskedEmail}`,
      );
      return;
    }

    await this.transporter.sendMail({
      from: this.fromAddress,
      to,
      subject: 'Reset your Life Tracker password',
      text: `Reset your password by visiting: ${resetUrl}`,
      html: `<p>You requested a password reset for <strong>Life Tracker</strong>.</p><p>Reset your password <a href="${resetUrl}">here</a>. This link expires in 30 minutes.</p>`,
    });
  }
}
