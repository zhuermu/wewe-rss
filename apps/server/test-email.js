const nodemailer = require('nodemailer');
const dotenv = require('dotenv');
const path = require('path');

// 加载 .env 文件
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

async function testEmail() {
  console.log('开始测试邮件发送...\n');

  // 显示配置信息（隐藏敏感部分）
  console.log('配置信息:');
  console.log('SMTP Host:', process.env.SMTP_HOST);
  console.log('SMTP Port:', process.env.SMTP_PORT);
  console.log('SMTP User:', process.env.SMTP_USER);
  console.log('SMTP Password:', process.env.SMTP_PASSWORD ? '******' : '未设置');
  console.log('发件人:', process.env.SMTP_FROM);
  console.log('收件人:', process.env.NOTIFICATION_EMAIL);
  console.log('');

  // 检查必要的配置
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASSWORD) {
    console.error('❌ 错误: SMTP 配置不完整，请检查 .env 文件');
    process.exit(1);
  }

  if (!process.env.NOTIFICATION_EMAIL) {
    console.error('❌ 错误: NOTIFICATION_EMAIL 未配置');
    process.exit(1);
  }

  // 创建传输器
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT || '587'),
    secure: parseInt(process.env.SMTP_PORT || '587') === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASSWORD,
    },
    debug: true, // 启用调试模式
    logger: true, // 启用日志
  });

  // 验证连接配置
  console.log('正在验证 SMTP 连接...');
  try {
    await transporter.verify();
    console.log('✅ SMTP 连接验证成功\n');
  } catch (error) {
    console.error('❌ SMTP 连接验证失败:', error.message);
    if (error.code) {
      console.error('错误代码:', error.code);
    }
    process.exit(1);
  }

  // 生成测试二维码 URL (使用示例)
  const testQrCodeUrl = 'https://chart.googleapis.com/chart?cht=qr&chs=300x300&chl=https://example.com/test-login';

  // 构建测试邮件内容
  const testAccountId = 'test_12345';
  const testAccountName = '测试账号';
  const currentTime = new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' });

  const htmlContent = `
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
        .test-badge {
          background-color: #ff9800;
          color: white;
          padding: 5px 10px;
          border-radius: 3px;
          display: inline-block;
          margin-bottom: 10px;
        }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>⚠️ 账号失效通知 [测试邮件]</h1>
        </div>
        <div class="content">
          <div class="test-badge">🧪 这是一封测试邮件</div>
          <p>您好，</p>
          <p>您的 WeWe RSS 读书账号已失效，需要重新登录。</p>

          <div class="info-box">
            <strong>账号信息：</strong><br>
            账号ID: ${testAccountId}<br>
            账号名称: ${testAccountName}<br>
            失效时间: ${currentTime}
          </div>

          <div class="qrcode">
            <h3>请使用微信扫码重新登录</h3>
            <img src="${testQrCodeUrl}" alt="登录二维码" />
            <p style="color: #666; font-size: 14px;">二维码有效期为 60 秒</p>
          </div>

          <p><strong>处理建议：</strong></p>
          <ul>
            <li>请尽快使用微信扫描上方二维码重新登录</li>
            <li>如果二维码已过期，请访问管理后台手动添加账号</li>
            <li>建议定期检查账号状态，确保 RSS 订阅正常更新</li>
          </ul>

          <div class="info-box" style="background-color: #fff3cd; border-left-color: #ff9800;">
            <strong>📝 测试说明：</strong><br>
            这是一封测试邮件，用于验证邮件发送功能是否正常工作。<br>
            如果您收到这封邮件，说明邮件通知功能已配置成功！
          </div>
        </div>
        <div class="footer">
          <p>这是一封自动发送的邮件，请勿直接回复。</p>
          <p>© ${new Date().getFullYear()} WeWe RSS</p>
        </div>
      </div>
    </body>
    </html>
  `;

  // 发送测试邮件
  console.log('正在发送测试邮件...');
  try {
    const info = await transporter.sendMail({
      from: process.env.SMTP_FROM,
      to: process.env.NOTIFICATION_EMAIL,
      subject: '【WeWe RSS】邮件功能测试 - 账号失效通知',
      html: htmlContent,
    });

    console.log('✅ 邮件发送成功！');
    console.log('Message ID:', info.messageId);
    console.log('预览 URL:', nodemailer.getTestMessageUrl(info) || 'N/A');
    console.log('\n请检查邮箱:', process.env.NOTIFICATION_EMAIL);
    console.log('\n💡 提示: 如果收件箱没有收到，请检查垃圾邮件文件夹');
  } catch (error) {
    console.error('❌ 邮件发送失败:', error.message);
    if (error.code) {
      console.error('错误代码:', error.code);
    }
    if (error.response) {
      console.error('服务器响应:', error.response);
    }
    process.exit(1);
  }
}

// 运行测试
testEmail()
  .then(() => {
    console.log('\n✅ 测试完成');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ 测试失败:', error);
    process.exit(1);
  });
