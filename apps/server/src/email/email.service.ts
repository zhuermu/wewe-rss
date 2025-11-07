import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ConfigurationType } from '@server/configuration';
import * as nodemailer from 'nodemailer';
import { Transporter } from 'nodemailer';

@Injectable()
export class EmailService {
  private readonly logger = new Logger(this.constructor.name);
  private transporter: Transporter | null = null;
  private notificationEmail: string;
  private fromEmail: string;
  private platformUrl: string;

  constructor(private readonly configService: ConfigService) {
    const emailConfig =
      this.configService.get<ConfigurationType['email']>('email')!;
    this.notificationEmail = emailConfig.notificationEmail;
    this.fromEmail = emailConfig.smtp.from;

    this.platformUrl =
      this.configService.get<ConfigurationType['platform']>('platform')!.url;

    // 只有在配置完整时才创建 transporter
    if (
      emailConfig.smtp.host &&
      emailConfig.smtp.user &&
      emailConfig.smtp.password &&
      this.notificationEmail
    ) {
      this.transporter = nodemailer.createTransport({
        host: emailConfig.smtp.host,
        port: emailConfig.smtp.port,
        secure: emailConfig.smtp.port === 465, // true for 465, false for other ports
        auth: {
          user: emailConfig.smtp.user,
          pass: emailConfig.smtp.password,
        },
      });

      this.logger.log('邮件服务已初始化');
    } else {
      this.logger.warn('邮件配置不完整，邮件通知功能未启用');
    }
  }

  /**
   * 发送账号失效通知邮件
   * @param accountId 账号ID
   * @param accountName 账号名称
   * @param qrCodeUrl 二维码登录链接
   */
  async sendAccountExpiredNotification(
    accountId: string,
    accountName: string,
    qrCodeUrl?: string,
  ): Promise<void> {
    if (!this.transporter || !this.notificationEmail) {
      this.logger.debug('邮件服务未配置，跳过发送通知');
      return;
    }

    try {
      const subject = `【WeWe RSS】账号失效通知 - ${accountName}`;

      let htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="UTF-8">
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background-color: #f44336; color: white; padding: 20px; text-align: center; border-radius: 5px 5px 0 0; }
            .content { background-color: #f9f9f9; padding: 20px; border: 1px solid #ddd; border-top: none; }
            .info-box { background-color: white; padding: 15px; margin: 15px 0; border-left: 4px solid #2196F3; }
            .qrcode { text-align: center; margin: 20px 0; }
            .qrcode img { max-width: 300px; border: 1px solid #ddd; padding: 10px; background: white; }
            .footer { text-align: center; margin-top: 20px; color: #666; font-size: 12px; }
            .button {
              display: inline-block;
              padding: 10px 20px;
              background-color: #2196F3;
              color: white !important;
              text-decoration: none;
              border-radius: 5px;
              margin: 10px 0;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>⚠️ 账号失效通知</h1>
            </div>
            <div class="content">
              <p>您好，</p>
              <p>您的 WeWe RSS 读书账号已失效，需要重新登录。</p>

              <div class="info-box">
                <strong>账号信息：</strong><br>
                账号ID: ${accountId}<br>
                账号名称: ${accountName}<br>
                失效时间: ${new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' })}
              </div>
      `;

      if (qrCodeUrl) {
        htmlContent += `
              <div class="qrcode">
                <h3>请使用微信扫码重新登录</h3>
                <img src="${qrCodeUrl}" alt="登录二维码" />
                <p style="color: #666; font-size: 14px;">二维码有效期为 60 秒</p>
              </div>
        `;
      } else {
        htmlContent += `
              <div class="info-box">
                <p>由于技术限制，无法自动生成二维码。请访问以下链接手动添加账号：</p>
                <p style="text-align: center;">
                  <a href="${this.platformUrl}" class="button">前往添加账号</a>
                </p>
              </div>
        `;
      }

      htmlContent += `
              <p><strong>处理建议：</strong></p>
              <ul>
                <li>请尽快使用微信扫描上方二维码重新登录</li>
                <li>如果二维码已过期，请访问管理后台手动添加账号</li>
                <li>建议定期检查账号状态，确保 RSS 订阅正常更新</li>
              </ul>
            </div>
            <div class="footer">
              <p>这是一封自动发送的邮件，请勿直接回复。</p>
              <p>© ${new Date().getFullYear()} WeWe RSS</p>
            </div>
          </div>
        </body>
        </html>
      `;

      await this.transporter.sendMail({
        from: this.fromEmail,
        to: this.notificationEmail,
        subject,
        html: htmlContent,
      });

      this.logger.log(`账号失效通知邮件已发送到 ${this.notificationEmail}`);
    } catch (error) {
      this.logger.error(`发送账号失效通知邮件失败: ${error.message}`, error.stack);
    }
  }
}
