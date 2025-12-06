const nodemailer = require('nodemailer');
require('dotenv').config();

/**
 * Create Email Transporter
 * Uses Gmail SMTP or custom SMTP based on environment variables
 */
const createTransporter = () => {
    return nodemailer.createTransport({
        service: process.env.EMAIL_SERVICE || 'gmail',
        host: process.env.EMAIL_HOST || 'smtp.gmail.com',
        port: process.env.EMAIL_PORT || 587,
        secure: false, // true for 465, false for other ports
        auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASSWORD
        }
    });
};

/**
 * Send OTP Email
 * @param {string} email - Recipient email address
 * @param {string} otp - OTP code to send
 * @returns {Promise} - Resolves when email is sent
 */
async function sendOTPEmail(email, otp) {
    const transporter = createTransporter();

    const mailOptions = {
        from: `"Social Sync" <${process.env.EMAIL_USER}>`,
        to: email,
        subject: 'Password Reset - OTP Verification',
        html: `
            <!DOCTYPE html>
            <html>
            <head>
                <style>
                    body {
                        font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                        line-height: 1.6;
                        color: #333;
                        max-width: 600px;
                        margin: 0 auto;
                        padding: 20px;
                    }
                    .container {
                        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                        border-radius: 10px;
                        padding: 30px;
                        color: white;
                    }
                    .header {
                        text-align: center;
                        margin-bottom: 30px;
                    }
                    .header h1 {
                        margin: 0;
                        font-size: 28px;
                    }
                    .content {
                        background: white;
                        color: #333;
                        padding: 30px;
                        border-radius: 8px;
                        text-align: center;
                    }
                    .otp-box {
                        background: #f7f7f7;
                        border: 2px dashed #667eea;
                        border-radius: 8px;
                        padding: 20px;
                        margin: 20px 0;
                    }
                    .otp-code {
                        font-size: 36px;
                        font-weight: bold;
                        letter-spacing: 8px;
                        color: #667eea;
                        font-family: 'Courier New', monospace;
                    }
                    .footer {
                        text-align: center;
                        margin-top: 20px;
                        font-size: 12px;
                        color: rgba(255,255,255,0.8);
                    }
                    .warning {
                        background: #fff3cd;
                        border-left: 4px solid #ffc107;
                        padding: 12px;
                        margin: 20px 0;
                        color: #856404;
                        text-align: left;
                    }
                </style>
            </head>
            <body>
                <div class="container">
                    <div class="header">
                        <h1>🔐 Social Sync</h1>
                        <p>Password Reset Request</p>
                    </div>
                    
                    <div class="content">
                        <h2>Reset Your Password</h2>
                        <p>We received a request to reset your password. Use the OTP code below to verify your identity:</p>
                        
                        <div class="otp-box">
                            <p style="margin: 0; font-size: 14px; color: #666;">Your OTP Code</p>
                            <div class="otp-code">${otp}</div>
                        </div>
                        
                        <p style="color: #666;">This code will expire in <strong>10 minutes</strong>.</p>
                        
                        <div class="warning">
                            <strong>⚠️ Security Notice:</strong><br>
                            If you didn't request this password reset, please ignore this email or contact support if you have concerns.
                        </div>
                    </div>
                    
                    <div class="footer">
                        <p>This is an automated email from Social Sync. Please do not reply to this email.</p>
                        <p>&copy; ${new Date().getFullYear()} Social Sync. All rights reserved.</p>
                    </div>
                </div>
            </body>
            </html>
        `,
        text: `
            Social Sync - Password Reset
            
            Your OTP code for password reset is: ${otp}
            
            This code will expire in 10 minutes.
            
            If you didn't request this password reset, please ignore this email.
        `
    };

    try {
        const info = await transporter.sendMail(mailOptions);
        console.log('OTP Email sent: %s', info.messageId);
        return { success: true, messageId: info.messageId };
    } catch (error) {
        console.error('Error sending OTP email:', error);
        throw new Error('Failed to send OTP email');
    }
}

/**
 * Verify email configuration
 * @returns {Promise<boolean>} - True if email is configured correctly
 */
async function verifyEmailConfig() {
    try {
        const transporter = createTransporter();
        await transporter.verify();
        console.log('✓ Email service is ready to send messages');
        return true;
    } catch (error) {
        console.error('✗ Email service configuration error:', error.message);
        return false;
    }
}

module.exports = {
    sendOTPEmail,
    verifyEmailConfig
};
