const express = require('express');
const bcrypt = require('bcrypt');
const nodemailer = require('nodemailer');
const User = require('../models/User');
const { generateUsernameSuggestions } = require('../utils/usernameUtils');

const router = express.Router();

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

// POST /api/register
router.post('/', async (req, res) => {
  try {
    const { username, email, password } = req.body;

    // Validation
    if (!username || !email || !password) {
      return res.status(400).json({ error: 'Username, email, and password are required' });
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(String(email).toLowerCase())) {
      return res.status(400).json({ error: 'Please enter a valid email address' });
    }

    const strongPasswordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;
    if (!strongPasswordRegex.test(password)) {
      return res.status(400).json({ error: 'Password must be at least 8 chars and include uppercase, lowercase, and number' });
    }

    // Check if user already exists
    const existingUser = await User.findOne({
      $or: [{ email: email.toLowerCase() }, { username: username.toLowerCase() }]
    });
    if (existingUser) {
      let errorMessage = 'User with this email or username already exists';
      let suggestions = [];

      if (existingUser.username === username.toLowerCase()) {
        // Username exists, provide suggestions
        suggestions = await generateUsernameSuggestions(username);
        errorMessage = 'Username already exists. Here are some suggestions:';
      }

      return res.status(409).json({ error: errorMessage, suggestions });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Generate OTP
    const otp = generateOTP();
    const tokenExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes from now

    // Create user
    const newUser = new User({
      username: username.toLowerCase(),
      email: email.toLowerCase(),
      password: hashedPassword,
      verified: false,
      verificationToken: otp,
      tokenExpiry,
    });

    await newUser.save();

    // Send OTP email
    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: email,
      subject: 'FyHive - Verify Your Account',
      html: `
        <!DOCTYPE html>
        <html lang="en">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>FyHive Account Verification</title>
        </head>
        <body style="font-family: Arial, sans-serif; background-color: #f4f4f4; margin: 0; padding: 0; color: #333;">
          <table width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #f4f4f4;">
            <tr>
              <td align="center" style="padding: 20px;">
                <table width="600" border="0" cellspacing="0" cellpadding="0" style="background-color: #ffffff; border-radius: 10px; overflow: hidden; box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);">
                  <!-- Header -->
                  <tr>
                    <td style="background-color: #FFD700; color: #333; padding: 30px 20px; text-align: center;">
                      <h1 style="margin: 0; font-size: 28px; font-weight: bold;">🐝 Welcome to FyHive!</h1>
                    </td>
                  </tr>
                  <!-- Content -->
                  <tr>
                    <td style="padding: 30px 20px; text-align: center;">
                      <p style="font-size: 16px; line-height: 1.6; margin-bottom: 20px;">Thank you for joining FyHive! To complete your registration and start connecting with amazing communities, please verify your email address.</p>
                      <p style="font-size: 16px; line-height: 1.6; margin-bottom: 20px;">Your one-time verification code is:</p>
                      <table border="0" cellspacing="0" cellpadding="0" style="margin: 20px auto;">
                        <tr>
                          <td style="background-color: #f8f9fa; border: 2px dashed #FFD700; border-radius: 8px; padding: 20px; text-align: center;">
                            <h2 style="margin: 0; font-size: 32px; color: #FFD700; letter-spacing: 4px; font-weight: bold;">${otp}</h2>
                          </td>
                        </tr>
                      </table>
                      <p style="font-size: 16px; line-height: 1.6; margin-bottom: 20px;"><strong>This code will expire in 10 minutes.</strong></p>
                      <p style="font-size: 16px; line-height: 1.6; margin-bottom: 20px;">Enter this code on the verification page to activate your account.</p>
                      <table border="0" cellspacing="0" cellpadding="0" style="margin-top: 20px; background-color: #fff3cd; border: 1px solid #ffeaa7; border-radius: 5px; width: 100%;">
                        <tr>
                          <td style="padding: 15px; font-size: 14px; color: #856404; text-align: center;">
                            <strong>Security Note:</strong> If you didn't create an account with FyHive, please ignore this email. Your email address will not be used.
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

    res.status(201).json({
      message: 'Registration successful. Please check your email for the OTP to verify your account.'
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
