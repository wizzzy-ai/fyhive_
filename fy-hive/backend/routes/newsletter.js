const express = require('express');
const Subscriber = require('../models/Subscriber');
const Newsletter = require('../models/Newsletter');
const nodemailer = require('nodemailer');
const multer = require('multer');
const csv = require('csv-parser');
const csvWriter = require('csv-writer');
const xlsx = require('xlsx');
const fs = require('fs');
const path = require('path');

const router = express.Router();

const upload = multer({
  dest: 'uploads/',
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['text/csv', 'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only CSV and Excel files are allowed.'));
    }
  },
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  }
});


// Email transporter configuration
const transporter = nodemailer.createTransport({
  service: 'gmail', // You can change this to your email service
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

// Function to send welcome email
const sendWelcomeEmail = async (email) => {
  const mailOptions = {
    from: process.env.EMAIL_USER,
    to: email,
    subject: 'Welcome to FyHive Newsletter!',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h1 style="color: #FFC83D;">Welcome to FyHive!</h1>
        <p>Thank you for subscribing to our newsletter. We're excited to have you join our community!</p>
        <p>You'll now receive the latest updates, tips, and exclusive content from FyHive.</p>
        <p>Stay connected and keep buzzing!</p>
        <br>
        <p>Best regards,<br>The FyHive Team</p>
        <hr style="border: none; border-top: 1px solid #FFC83D;">
        <p style="font-size: 12px; color: #666;">
         If you no longer wish to receive these emails, you can unsubscribe here:
       </p>
        <p style="text-align: center; margin: 20px 0;">
          <a href="${process.env.FRONTEND_URL || 'http://localhost:5173'}/unsubscribe?email=${encodeURIComponent(email)}"
            style="background-color: #FFC83D; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block;">
            Unsubscribe from Newsletter
          </a>
        </p>
      </div>
    `
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log('Welcome email sent successfully to:', email);
  } catch (error) {
    console.error('Error sending welcome email:', error);
    // Don't throw error here as we don't want to fail the subscription if email fails
  }
};

// POST /api/newsletter/subscribe
router.post('/subscribe', async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ error: 'Invalid email format' });
    }

    // Check if email already exists
    const existingSubscriber = await Subscriber.findOne({ email: email.toLowerCase() });
    if (existingSubscriber) {
      return res.status(409).json({ error: 'Email already subscribed' });
    }

    // Create new subscriber
    const subscriber = new Subscriber({ email });
    await subscriber.save();

    // Send welcome email
    await sendWelcomeEmail(email);

    res.status(201).json({ message: 'Successfully subscribed to newsletter' });
  } catch (error) {
    console.error('Subscription error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/newsletter/unsubscribe
router.post('/unsubscribe', async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ error: 'Invalid email format' });
    }

    // Find and update subscriber
    const subscriber = await Subscriber.findOneAndUpdate(
      { email: email.toLowerCase(), unsubscribed: false },
      { unsubscribed: true, unsubscribedAt: new Date() },
      { new: true }
    );

    if (!subscriber) {
      return res.status(404).json({ error: 'Subscriber not found or already unsubscribed' });
    }

    res.status(200).json({ message: 'Successfully unsubscribed from newsletter' });
  } catch (error) {
    console.error('Unsubscription error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Admin routes for newsletter management

// POST /api/newsletter/admin/compose - Create a new newsletter draft
router.post('/admin/compose', async (req, res) => {
  try {
    const { subject, content, htmlContent } = req.body;

    if (!subject || !content || !htmlContent) {
      return res.status(400).json({ error: 'Subject, content, and HTML content are required' });
    }

    const newsletter = new Newsletter({
      subject,
      content,
      htmlContent
    });

    await newsletter.save();

    res.status(201).json({
      message: 'Newsletter draft created successfully',
      newsletter: {
        id: newsletter._id,
        subject: newsletter.subject,
        createdAt: newsletter.createdAt
      }
    });
  } catch (error) {
    console.error('Error creating newsletter draft:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/newsletter/admin/send/:id - Send a newsletter to all subscribers
router.post('/admin/send/:id', async (req, res) => {
  try {
    const newsletterId = req.params.id;

    // Find the newsletter
    const newsletter = await Newsletter.findById(newsletterId);
    if (!newsletter) {
      return res.status(404).json({ error: 'Newsletter not found' });
    }

    if (newsletter.sentAt) {
      return res.status(400).json({ error: 'Newsletter has already been sent' });
    }

    // Get all active subscribers
    const subscribers = await Subscriber.find({ unsubscribed: { $ne: true } });
    const recipientEmails = subscribers.map(sub => sub.email);

    if (recipientEmails.length === 0) {
      return res.status(400).json({ error: 'No active subscribers found' });
    }

    // Regenerate HTML content with tracking elements
    const baseUrl = process.env.FRONTEND_URL || 'http://localhost:5000';
    const htmlContentWithTracking = `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>FyHive Newsletter</title>
        <style>
          body { margin: 0; padding: 0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f5f7fa; }
          .container { max-width: 600px; margin: 0 auto; background-color: #ffffff; box-shadow: 0 0 20px rgba(0,0,0,0.1); }
          .header { background: linear-gradient(135deg, #FFC83D 0%, #FF8C00 100%); padding: 40px 30px; text-align: center; }
          .header h1 { color: #2c3e50; margin: 0; font-size: 28px; font-weight: 700; }
          .content { padding: 40px 30px; line-height: 1.8; color: #34495e; }
          .content p { margin: 20px 0; }
          .cta-button { display: inline-block; background: linear-gradient(135deg, #3498db 0%, #2980b9 100%); color: white; padding: 15px 30px; text-decoration: none; border-radius: 50px; font-weight: 600; margin: 20px 0; }
          .footer { background-color: #f8f9fa; padding: 30px; text-align: center; border-top: 1px solid #dee2e6; }
          .footer p { margin: 10px 0; color: #6c757d; font-size: 14px; }
          .unsubscribe { background-color: #FFC83D; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block; margin: 10px 0; }
          .social-links { margin: 20px 0; }
          .social-links a { margin: 0 10px; text-decoration: none; color: #3498db; }
        </style>
      </head>
      <body>
        <!-- Tracking Pixel -->
        <img src="${baseUrl}/api/newsletter/track/open/${newsletterId}/{{EMAIL}}" width="1" height="1" style="display:none;" alt="" />

        <div class="container">
          <div class="header">
            <h1>FyHive Newsletter</h1>
            <p style="color: #2c3e50; margin: 10px 0; font-size: 16px;">Stay Connected with the Latest Updates</p>
          </div>
          <div class="content">
            <h2 style="color: #2c3e50; margin-bottom: 20px;">Hello FyHive Community!</h2>
            ${newsletter.content.split('\n').map(line => `<p style="margin: 15px 0;">${line}</p>`).join('')}
            <div style="text-align: center; margin: 30px 0;">
              <a href="${baseUrl}/api/newsletter/track/click/${newsletterId}/{{EMAIL}}/cta-button?url=https://fyhive.com/learn-more" class="cta-button">Learn More</a>
            </div>
          </div>
          <div class="footer">
            <p>You're receiving this because you subscribed to FyHive newsletters.</p>
            <p>
              <a href="${baseUrl}/api/newsletter/track/click/${newsletterId}/{{EMAIL}}/unsubscribe?url=${process.env.FRONTEND_URL || 'http://localhost:5173'}/unsubscribe?email={{EMAIL}}" class="unsubscribe">Unsubscribe</a>
            </p>
            <div class="social-links">
              <a href="${baseUrl}/api/newsletter/track/click/${newsletterId}/{{EMAIL}}/social-facebook?url=https://facebook.com/fyhive">Facebook</a> |
              <a href="${baseUrl}/api/newsletter/track/click/${newsletterId}/{{EMAIL}}/social-twitter?url=https://twitter.com/fyhive">Twitter</a> |
              <a href="${baseUrl}/api/newsletter/track/click/${newsletterId}/{{EMAIL}}/social-linkedin?url=https://linkedin.com/company/fyhive">LinkedIn</a>
            </div>
            <p>© 2026 FyHive. All rights reserved.</p>
            <p style="font-size: 12px;">123 FyHive Street, Innovation City, IC 12345</p>
          </div>
        </div>
      </body>
      </html>
    `;

    // Update newsletter with tracking-enabled HTML
    newsletter.htmlContent = htmlContentWithTracking;
    await newsletter.save();

    // Send newsletter to all subscribers
    const sentTo = [];
    let successCount = 0;

    for (const email of recipientEmails) {
      try {
        // Replace email placeholder in HTML content
        const personalizedHtml = htmlContentWithTracking.replace(/\{\{EMAIL\}\}/g, encodeURIComponent(email));

        const mailOptions = {
          from: process.env.EMAIL_USER,
          to: email,
          subject: newsletter.subject,
          html: personalizedHtml
        };

        await transporter.sendMail(mailOptions);
        sentTo.push({
          email,
          sentAt: new Date(),
          status: 'sent'
        });
        successCount++;
      } catch (error) {
        console.error(`Failed to send newsletter to ${email}:`, error);
        sentTo.push({
          email,
          sentAt: new Date(),
          status: 'failed'
        });
      }
    }

    // Update newsletter with send details
    newsletter.sentAt = new Date();
    newsletter.sentTo = sentTo;
    newsletter.totalRecipients = recipientEmails.length;
    await newsletter.save();

    res.status(200).json({
      message: `Newsletter sent successfully to ${successCount} out of ${recipientEmails.length} subscribers`,
      newsletter: {
        id: newsletter._id,
        subject: newsletter.subject,
        sentAt: newsletter.sentAt,
        totalRecipients: newsletter.totalRecipients,
        sentCount: successCount
      }
    });
  } catch (error) {
    console.error('Error sending newsletter:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/newsletter/admin/newsletters - Get all newsletters
router.get('/admin/newsletters', async (req, res) => {
  try {
    const newsletters = await Newsletter.find({})
      .select('subject sentAt totalRecipients createdAt sentTo')
      .sort({ createdAt: -1 });

    res.status(200).json({
      newsletters: newsletters.map(nl => ({
        id: nl._id,
        subject: nl.subject,
        sentAt: nl.sentAt,
        totalRecipients: nl.totalRecipients,
        sentCount: nl.sentTo.filter(s => s.status === 'sent').length,
        createdAt: nl.createdAt
      }))
    });
  } catch (error) {
    console.error('Error fetching newsletters:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/newsletter/admin/newsletters/:id - Get newsletter details
router.get('/admin/newsletters/:id', async (req, res) => {
  try {
    const newsletter = await Newsletter.findById(req.params.id);
    if (!newsletter) {
      return res.status(404).json({ error: 'Newsletter not found' });
    }

    res.status(200).json({
      newsletter: {
        id: newsletter._id,
        subject: newsletter.subject,
        content: newsletter.content,
        htmlContent: newsletter.htmlContent,
        sentAt: newsletter.sentAt,
        totalRecipients: newsletter.totalRecipients,
        sentCount: newsletter.sentTo.filter(s => s.status === 'sent').length,
        failedCount: newsletter.sentTo.filter(s => s.status === 'failed').length,
        createdAt: newsletter.createdAt,
        sentTo: newsletter.sentTo
      }
    });
  } catch (error) {
    console.error('Error fetching newsletter details:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/newsletter/admin/analytics/:id - Get newsletter analytics
router.get('/admin/analytics/:id', async (req, res) => {
  try {
    const newsletter = await Newsletter.findById(req.params.id);
    if (!newsletter) {
      return res.status(404).json({ error: 'Newsletter not found' });
    }

    const sentCount = newsletter.sentTo.filter(s => s.status === 'sent').length;
    const openCount = newsletter.opens.length;
    const clickCount = newsletter.clicks.length;
    const unsubscribeCount = newsletter.unsubscribes.length;

    const openRate = sentCount > 0 ? ((openCount / sentCount) * 100).toFixed(2) : 0;
    const clickRate = sentCount > 0 ? ((clickCount / sentCount) * 100).toFixed(2) : 0;
    const unsubscribeRate = sentCount > 0 ? ((unsubscribeCount / sentCount) * 100).toFixed(2) : 0;

    res.status(200).json({
      analytics: {
        newsletterId: newsletter._id,
        subject: newsletter.subject,
        sentCount,
        openCount,
        clickCount,
        unsubscribeCount,
        openRate: parseFloat(openRate),
        clickRate: parseFloat(clickRate),
        unsubscribeRate: parseFloat(unsubscribeRate),
        opens: newsletter.opens,
        clicks: newsletter.clicks,
        unsubscribes: newsletter.unsubscribes
      }
    });
  } catch (error) {
    console.error('Error fetching newsletter analytics:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Bulk Subscriber Management Routes

// POST /api/newsletter/admin/subscribers/import - Import subscribers from CSV/Excel
router.post('/admin/subscribers/import', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const filePath = req.file.path;
    const emails = [];

    // Parse file based on type
    if (req.file.mimetype === 'text/csv') {
      // Parse CSV
      await new Promise((resolve, reject) => {
        fs.createReadStream(filePath)
          .pipe(csv())
          .on('data', (row) => {
            // Look for email in common column names
            const email = row.email || row.Email || row.EMAIL || Object.values(row)[0];
            if (email && email.trim()) {
              emails.push(email.trim().toLowerCase());
            }
          })
          .on('end', resolve)
          .on('error', reject);
      });
    } else {
      // Parse Excel
      const workbook = xlsx.readFile(filePath);
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const data = xlsx.utils.sheet_to_json(worksheet);

      data.forEach(row => {
        const email = row.email || row.Email || row.EMAIL || Object.values(row)[0];
        if (email && email.toString().trim()) {
          emails.push(email.toString().trim().toLowerCase());
        }
      });
    }

    // Remove duplicates
    const uniqueEmails = [...new Set(emails)];

    let successCount = 0;
    let duplicateCount = 0;
    let invalidCount = 0;

    // Validate emails and add to database
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    for (const email of uniqueEmails) {
      if (!emailRegex.test(email)) {
        invalidCount++;
        continue;
      }

      try {
        const existingSubscriber = await Subscriber.findOne({ email });
        if (existingSubscriber) {
          duplicateCount++;
          continue;
        }

        const subscriber = new Subscriber({ email });
        await subscriber.save();
        successCount++;
      } catch (error) {
        console.error(`Error saving subscriber ${email}:`, error);
        invalidCount++;
      }
    }

    // Clean up uploaded file
    fs.unlinkSync(filePath);

    res.status(200).json({
      message: `Import completed. ${successCount} subscribers added, ${duplicateCount} duplicates skipped, ${invalidCount} invalid emails.`,
      results: {
        added: successCount,
        duplicates: duplicateCount,
        invalid: invalidCount,
        total: uniqueEmails.length
      }
    });
  } catch (error) {
    console.error('Import error:', error);
    // Clean up file if it exists
    if (req.file && req.file.path && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    res.status(500).json({ error: 'Internal server error during import' });
  }
});

// GET /api/newsletter/admin/subscribers/export - Export subscribers to CSV/Excel
router.get('/admin/subscribers/export', async (req, res) => {
  try {
    const format = req.query.format || 'csv'; // csv or excel

    // Get all subscribers
    const subscribers = await Subscriber.find({})
      .select('email subscribedAt unsubscribed unsubscribedAt')
      .sort({ subscribedAt: -1 });

    if (subscribers.length === 0) {
      return res.status(404).json({ error: 'No subscribers found' });
    }

    const data = subscribers.map(sub => ({
      email: sub.email,
      subscribedAt: sub.subscribedAt ? sub.subscribedAt.toISOString().split('T')[0] : '',
      unsubscribed: sub.unsubscribed ? 'Yes' : 'No',
      unsubscribedAt: sub.unsubscribedAt ? sub.unsubscribedAt.toISOString().split('T')[0] : ''
    }));

    if (format === 'excel') {
      // Create Excel file
      const worksheet = xlsx.utils.json_to_sheet(data);
      const workbook = xlsx.utils.book_new();
      xlsx.utils.book_append_sheet(workbook, worksheet, 'Subscribers');

      const buffer = xlsx.write(workbook, { type: 'buffer', bookType: 'xlsx' });

      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', 'attachment; filename=subscribers.xlsx');
      res.send(buffer);
    } else {
      // Create CSV file
      const csvString = csvWriter.createObjectCsvStringifier({
        header: [
          { id: 'email', title: 'Email' },
          { id: 'subscribedAt', title: 'Subscribed At' },
          { id: 'unsubscribed', title: 'Unsubscribed' },
          { id: 'unsubscribedAt', title: 'Unsubscribed At' }
        ]
      }).getHeaderString() + csvWriter.createObjectCsvStringifier({
        header: [
          { id: 'email', title: 'Email' },
          { id: 'subscribedAt', title: 'Subscribed At' },
          { id: 'unsubscribed', title: 'Unsubscribed' },
          { id: 'unsubscribedAt', title: 'Unsubscribed At' }
        ]
      }).stringifyRecords(data);

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename=subscribers.csv');
      res.send(csvString);
    }
  } catch (error) {
    console.error('Export error:', error);
    res.status(500).json({ error: 'Internal server error during export' });
  }
});

// POST /api/newsletter/admin/subscribers/bulk-unsubscribe - Bulk unsubscribe subscribers
router.post('/admin/subscribers/bulk-unsubscribe', async (req, res) => {
  try {
    const { emails } = req.body;

    if (!emails || !Array.isArray(emails) || emails.length === 0) {
      return res.status(400).json({ error: 'Emails array is required' });
    }

    let updatedCount = 0;
    let notFoundCount = 0;

    for (const email of emails) {
      if (!email || typeof email !== 'string') continue;

      const subscriber = await Subscriber.findOneAndUpdate(
        { email: email.toLowerCase(), unsubscribed: false },
        { unsubscribed: true, unsubscribedAt: new Date() },
        { new: true }
      );

      if (subscriber) {
        updatedCount++;
      } else {
        notFoundCount++;
      }
    }

    res.status(200).json({
      message: `Bulk unsubscribe completed. ${updatedCount} subscribers unsubscribed, ${notFoundCount} not found or already unsubscribed.`,
      results: {
        unsubscribed: updatedCount,
        notFound: notFoundCount,
        total: emails.length
      }
    });
  } catch (error) {
    console.error('Bulk unsubscribe error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/newsletter/admin/subscribers/bulk-delete - Bulk delete subscribers
router.post('/admin/subscribers/bulk-delete', async (req, res) => {
  try {
    const { emails } = req.body;

    if (!emails || !Array.isArray(emails) || emails.length === 0) {
      return res.status(400).json({ error: 'Emails array is required' });
    }

    let deletedCount = 0;
    let notFoundCount = 0;

    for (const email of emails) {
      if (!email || typeof email !== 'string') continue;

      const result = await Subscriber.deleteOne({ email: email.toLowerCase() });

      if (result.deletedCount > 0) {
        deletedCount++;
      } else {
        notFoundCount++;
      }
    }

    res.status(200).json({
      message: `Bulk delete completed. ${deletedCount} subscribers deleted, ${notFoundCount} not found.`,
      results: {
        deleted: deletedCount,
        notFound: notFoundCount,
        total: emails.length
      }
    });
  } catch (error) {
    console.error('Bulk delete error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/newsletter/track/open/:newsletterId/:email - Track email opens
router.get('/track/open/:newsletterId/:email', async (req, res) => {
  try {
    const { newsletterId, email } = req.params;
    const ip = req.ip || req.connection.remoteAddress;
    const userAgent = req.get('User-Agent');

    // Find the newsletter
    const newsletter = await Newsletter.findById(newsletterId);
    if (!newsletter) {
      return res.status(404).send('Newsletter not found');
    }

    // Check if this email was sent this newsletter
    const wasSent = newsletter.sentTo.some(sent => sent.email === email && sent.status === 'sent');
    if (!wasSent) {
      return res.status(404).send('Email not found in recipients');
    }

    // Check if already tracked
    const alreadyTracked = newsletter.opens.some(open => open.email === email);
    if (!alreadyTracked) {
      newsletter.opens.push({
        email,
        openedAt: new Date(),
        ip,
        userAgent
      });
      await newsletter.save();
    }

    // Return a 1x1 transparent pixel
    const pixel = Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64');
    res.set({
      'Content-Type': 'image/gif',
      'Content-Length': pixel.length,
      'Cache-Control': 'no-cache, no-store, must-revalidate',
      'Pragma': 'no-cache',
      'Expires': '0'
    });
    res.send(pixel);
  } catch (error) {
    console.error('Error tracking email open:', error);
    res.status(500).send('Internal server error');
  }
});

// GET /api/newsletter/track/click/:newsletterId/:email/:linkId - Track link clicks
router.get('/track/click/:newsletterId/:email/:linkId', async (req, res) => {
  try {
    const { newsletterId, email, linkId } = req.params;
    const ip = req.ip || req.connection.remoteAddress;
    const userAgent = req.get('User-Agent');
    const targetUrl = req.query.url;

    // Find the newsletter
    const newsletter = await Newsletter.findById(newsletterId);
    if (!newsletter) {
      return res.redirect(targetUrl || 'https://fyhive.com');
    }

    // Check if this email was sent this newsletter
    const wasSent = newsletter.sentTo.some(sent => sent.email === email && sent.status === 'sent');
    if (!wasSent) {
      return res.redirect(targetUrl || 'https://fyhive.com');
    }

    // Track the click
    newsletter.clicks.push({
      email,
      linkId,
      linkUrl: targetUrl,
      clickedAt: new Date(),
      ip,
      userAgent
    });
    await newsletter.save();

    // Redirect to the actual URL
    res.redirect(targetUrl || 'https://fyhive.com');
  } catch (error) {
    console.error('Error tracking link click:', error);
    res.redirect(req.query.url || 'https://fyhive.com');
  }
});

module.exports = router;

