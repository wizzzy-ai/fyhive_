const express = require('express');
const nodemailer = require('nodemailer');
const User = require('../models/User');

const mainRouter = express.Router();
const verifyRoute = express.Router();
const resendRoute = express.Router();

// Configure nodemailer transporter
const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST || 'smtp.gmail.com',
  port: process.env.EMAIL_PORT || 587,
  secure: false, // true for 465, false for other ports
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

// Function to generate 6-digit OTP
const generateOTP = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

// POST /api/resend-otp
resendRoute.post('/', async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }

    const user = await User.findOne({ email: email.toLowerCase() });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (user.verified) {
      return res.status(400).json({ error: 'Account already verified' });
    }

    // Check if cooldown has expired and reset attempts if so
    if (user.cooldownUntil && new Date() > user.cooldownUntil) {
      user.resendAttempts = 0;
      user.cooldownUntil = undefined;
      await user.save();
    }

    // Check if user is in cooldown
    if (user.cooldownUntil && new Date() < user.cooldownUntil) {
      const remainingTime = Math.ceil((user.cooldownUntil - new Date()) / 1000);
      return res.status(429).json({
        error: 'Too many resend attempts. Please wait before trying again.',
        cooldownRemaining: remainingTime
      });
    }

    // Increment resend attempts
    user.resendAttempts += 1;

    // Check if user has reached the limit
    if (user.resendAttempts >= 5) {
      user.cooldownUntil = new Date(Date.now() + 60 * 60 * 1000); // 1 hour cooldown
      await user.save();
      return res.status(429).json({
        error: 'Too many resend attempts. Please wait 1 hour before trying again.',
        cooldownUntil: user.cooldownUntil
      });
    }

    // Generate new OTP
    const otp = generateOTP();
    const tokenExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes from now

    user.verificationToken = otp;
    user.tokenExpiry = tokenExpiry;
    await user.save();

    // Send OTP email
    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: email,
      subject: 'FyHive - New Verification Code',
      html: `
        <!DOCTYPE html>
        <html lang="en">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>FyHive New Verification Code</title>
        </head>
        <body style="font-family: Arial, sans-serif; background-color: #f4f4f4; margin: 0; padding: 0; color: #333;">
          <table width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #f4f4f4;">
            <tr>
              <td align="center" style="padding: 20px;">
                <table width="600" border="0" cellspacing="0" cellpadding="0" style="background-color: #ffffff; border-radius: 10px; overflow: hidden; box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);">
                  <!-- Header -->
                  <tr>
                    <td style="background-color: #FFD700; color: #333; padding: 30px 20px; text-align: center;">
                      <h1 style="margin: 0; font-size: 28px; font-weight: bold;">🐝 FyHive - New Code</h1>
                    </td>
                  </tr>
                  <!-- Content -->
                  <tr>
                    <td style="padding: 30px 20px; text-align: center;">
                      <p style="font-size: 16px; line-height: 1.6; margin-bottom: 20px;">Here's your new verification code for FyHive:</p>
                      <table border="0" cellspacing="0" cellpadding="0" style="margin: 20px auto;">
                        <tr>
                          <td style="background-color: #f8f9fa; border: 2px dashed #FFD700; border-radius: 8px; padding: 20px; text-align: center;">
                            <h2 style="margin: 0; font-size: 32px; color: #FFD700; letter-spacing: 4px; font-weight: bold;">${otp}</h2>
                          </td>
                        </tr>
                      </table>
                      <p style="font-size: 16px; line-height: 1.6; margin-bottom: 20px;"><strong>This code will expire in 10 minutes.</strong></p>
                      <table border="0" cellspacing="0" cellpadding="0" style="margin-top: 20px; background-color: #fff3cd; border: 1px solid #ffeaa7; border-radius: 5px; width: 100%;">
                        <tr>
                          <td style="padding: 15px; font-size: 14px; color: #856404; text-align: center;">
                            <strong>Security Note:</strong> If you didn't request this code, please ignore this email.
                          </td>
                        </tr>
                      </table>
                    </td>
                  </tr>
                  <!-- Footer -->
                  <tr>
                    <td style="background-color: #f8f9fa; padding: 20px; text-align: center; font-size: 12px; color: #6c757d;">
                      <p style="margin: 5px 0;">© 2025 FyHive. All rights reserved.</p>
                      <p style="margin: 5px 0;">Questions? Contact us at fyhive2025@gmail.com</p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
        </body>
        </html>
      `,
    };

    await transporter.sendMail(mailOptions);

    res.json({
      message: 'New verification code sent successfully',
      attemptsRemaining: 5 - user.resendAttempts
    });
  } catch (error) {
    console.error('Resend OTP error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/verify-otp (verify the OTP code)
verifyRoute.post('/', async (req, res) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return res.status(400).json({ error: 'Email and OTP are required' });
    }

    const user = await User.findOne({ email: email.toLowerCase() });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (user.verified) {
      return res.status(400).json({ error: 'Account already verified' });
    }

    if (user.verificationToken !== otp) {
      return res.status(400).json({ error: 'Invalid OTP' });
    }

    if (new Date() > user.tokenExpiry) {
      return res.status(400).json({ error: 'OTP has expired' });
    }

    // Verify the user
    user.verified = true;
    user.verificationToken = undefined;
    user.tokenExpiry = undefined;
    await user.save();

    res.json({ message: 'Account verified successfully' });
  } catch (error) {
    console.error('Verification error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});
 

module.exports = { verifyRoute, resendRoute };
