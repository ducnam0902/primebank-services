import {
  Injectable,
  ServiceUnavailableException,
  Inject,
  Logger,
} from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { Resend } from 'resend';
import { mailConfig } from '../config';

interface SendVerificationCodeParams {
  email: string;
  code: string;
  verificationId: string;
  expiresInMinutes: number;
}

interface SendTransferCodeParams extends SendVerificationCodeParams {
  referenceNumber: string;
  amount: string;
  toAccountNumber: string;
}

@Injectable()
export class EmailService {
  private readonly resend: Resend;
  private readonly from: string;
  private readonly driver: string;
  private readonly logger = new Logger();
  constructor(
    @Inject(mailConfig.KEY)
    private readonly mailCfg: ConfigType<typeof mailConfig>,
  ) {
    this.resend = new Resend(this.mailCfg.apiKey);

    this.from = this.mailCfg.from || '';
    this.driver = this.mailCfg.mailDriver || 'resend';
  }

  async sendVerificationCode({
    email,
    code,
    verificationId,
    expiresInMinutes,
  }: SendVerificationCodeParams): Promise<void> {
    if (this.driver === 'log') {
      this.logger.log(
        `[MAIL] to=${email} | [VERIFICATION] id=${verificationId} | [CODE] id=${code}\n`,
      );
      return;
    }
    const { error } = await this.resend.emails.send(
      {
        from: this.from,
        to: [email],
        subject: 'PrimeBank verification code',
        text: [
          `Your PrimeBank verification code is: ${code}`,
          `This code expires in ${expiresInMinutes} minutes.`,
          'Do not share this code with anyone.',
        ].join('\n'),
        html: `
          <div style="font-family: Arial, sans-serif">
            <h2>Verify your PrimeBank account</h2>

            <p>Your verification code is:</p>

            <p style="
              font-size: 32px;
              font-weight: bold;
              letter-spacing: 8px;
            ">
              ${code}
            </p>

            <p>
              This code expires in
              ${expiresInMinutes} minutes.
            </p>

            <p>
              Do not share this code with anyone.
            </p>
          </div>
        `,
      },
      {
        idempotencyKey: `verify-email/${verificationId}`,
      },
    );

    if (error) {
      throw new ServiceUnavailableException(
        'Unable to send verification email',
      );
    }
  }

  async sendPasswordResetCode({
    email,
    code,
    verificationId,
    expiresInMinutes,
  }: SendVerificationCodeParams): Promise<void> {
    if (this.driver === 'log') {
      this.logger.log(
        `[MAIL] to=${email} | [VERIFICATION] id=${verificationId} | [CODE] id=${code}\n`,
      );
      return;
    }
    const { error } = await this.resend.emails.send(
      {
        from: this.from,
        to: [email],
        subject: 'Reset your PrimeBank password',
        text: [
          `You requested a password reset for your PrimeBank account.`,
          `Your PrimeBank verification code is: ${code}`,
          `This code expires in ${expiresInMinutes} minutes.`,
          'Do not share this code with anyone.',
          'If you did not ask for this, ignore this email.',
        ].join('\n'),
        html: `
          <div style="font-family: Arial, sans-serif">
            <h2>Reset your PrimeBank password</h2>
            <h3>If you did not ask for this, ignore this email.</h3>
            <p>Your verification code is:</p>

            <p style="
              font-size: 32px;
              font-weight: bold;
              letter-spacing: 8px;
            ">
              ${code}
            </p>

            <p>
              This code expires in
              ${expiresInMinutes} minutes.
            </p>

            <p>
              Do not share this code with anyone.
            </p>
            
          </div>
        `,
      },
      {
        idempotencyKey: `reset-password/${verificationId}`,
      },
    );

    if (error) {
      throw new ServiceUnavailableException(
        'Unable to send verification email',
      );
    }
  }

  async sendTransferCode({
    email,
    code,
    verificationId,
    expiresInMinutes,
    referenceNumber,
    amount,
    toAccountNumber,
  }: SendTransferCodeParams): Promise<void> {
    if (this.driver === 'log') {
      this.logger.log(
        `[MAIL] to=${email} | [VERIFICATION] id=${verificationId} | [CODE] id=${code}\n`,
      );
      return;
    }
    const { error } = await this.resend.emails.send(
      {
        from: this.from,
        to: [email],
        subject: 'Confirm your PrimeBank transfer',
        text: [
          `Confirm transfer ${referenceNumber}: ${amount} VND to account ${toAccountNumber}.`,
          `Your PrimeBank confirmation code is: ${code}`,
          `This code expires in ${expiresInMinutes} minutes.`,
          'Do not share this code with anyone.',
          'If you did not request this transfer, ignore this email.',
        ].join('\n'),
      },
      { idempotencyKey: `transfer-otp/${verificationId}` },
    );
    if (error) {
      throw new ServiceUnavailableException(
        'Unable to send transfer confirmation email',
      );
    }
  }
}
