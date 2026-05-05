const nodemailer = require('nodemailer');
const logger = require('../utils/logger');

class EmailService {
  constructor() {
    // Initialize email transporter based on environment
    const emailProvider = process.env.EMAIL_PROVIDER || 'smtp';

    if (emailProvider === 'resend') {
      // Using Resend API (recommended for production)
      this.transporter = {
        type: 'resend',
        apiKey: process.env.RESEND_API_KEY,
      };
    } else if (emailProvider === 'sendgrid') {
      // Using SendGrid
      this.transporter = {
        type: 'sendgrid',
        apiKey: process.env.SENDGRID_API_KEY,
      };
    } else {
      // Using SMTP (Gmail, Mailgun, etc.)
      this.transporter = nodemailer.createTransport({
        service: process.env.EMAIL_SERVICE || 'gmail',
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASSWORD,
        },
      });
    }
  }

  /**
   * Send voting invitation to a selected donor
   */
  async sendVotingInvitation(options) {
    const {
      voterEmail,
      voterName,
      requestTitle,
      requestDescription,
      requestAmount,
      votingDeadline,
      votingLink,
    } = options;

    const deadline = new Date(votingDeadline).toLocaleString();

    const htmlContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; border-radius: 8px; text-align: center; }
            .content { padding: 20px; background: #f9f9f9; margin: 20px 0; border-radius: 8px; }
            .button { display: inline-block; padding: 12px 30px; background: #667eea; color: white; text-decoration: none; border-radius: 5px; margin: 20px 0; }
            .footer { color: #888; font-size: 12px; text-align: center; margin-top: 30px; }
            .amount { font-size: 24px; font-weight: bold; color: #667eea; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>📋 You're Invited to Vote!</h1>
              <p>A donation support request needs your approval</p>
            </div>

            <div class="content">
              <p>Hello ${voterName},</p>
              
              <p>Thank you for being a valued donor to our charity fund. We're reaching out because a new request has been submitted that requires community approval through weighted voting.</p>

              <h3>Request Details:</h3>
              <ul>
                <li><strong>Title:</strong> ${requestTitle}</li>
                <li><strong>Description:</strong> ${requestDescription}</li>
                <li><strong>Amount Requested:</strong> <span class="amount">$${requestAmount}</span></li>
              </ul>

              <h3>Your Vote Weight:</h3>
              <p>Your vote will be weighted based on your total contributions to this fund. The more you've donated, the more influence your vote has.</p>

              <h3>Voting Deadline:</h3>
              <p><strong>${deadline}</strong></p>
              <p>Please cast your vote before the deadline. If we don't receive enough votes by then, the request will be marked as expired.</p>

              <center>
                <a href="${votingLink}" class="button">Cast Your Vote Now →</a>
              </center>

              <h3>How Weighted Voting Works:</h3>
              <ul>
                <li>Each donor's vote weight = total amount donated to this fund</li>
                <li>Request is approved if weighted approval ≥ 60%</li>
                <li>All votes are secure and transparent</li>
              </ul>
            </div>

            <div class="footer">
              <p>This is an automated message. Please do not reply to this email.</p>
              <p>&copy; ${new Date().getFullYear()} ClarityChain - Transparent Charity Funding</p>
            </div>
          </div>
        </body>
      </html>
    `;

    const textContent = `
You're Invited to Vote!

Hello ${voterName},

A new support request has been submitted requiring your vote.

Request: ${requestTitle}
Amount: $${requestAmount}
Description: ${requestDescription}

Voting Deadline: ${deadline}

Your vote weight is based on your total donations to the fund.
The request needs 60% weighted approval to pass.

Vote here: ${votingLink}

Thank you for supporting our community!
    `.trim();

    return this.sendEmail({
      to: voterEmail,
      subject: `[Vote Needed] ${requestTitle} - $${requestAmount}`,
      html: htmlContent,
      text: textContent,
    });
  }

  /**
   * Send voting finalization notification
   */
  async sendVotingFinalized(options) {
    const {
      voterEmail,
      voterName,
      requestTitle,
      finalDecision,
      approvalPercentage,
      votesReceived,
      totalVoters,
    } = options;

    const isApproved = finalDecision === 'approved';
    const headerBg = isApproved
      ? 'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)'
      : 'linear-gradient(135deg, #ee0979 0%, #ff6a00 100%)';
    const statusText = isApproved ? '✅ APPROVED' : '❌ REJECTED';
    const statusColor = isApproved ? '#38ef7d' : '#ff6a00';

    const htmlContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: ${headerBg}; color: white; padding: 30px; border-radius: 8px; text-align: center; }
            .content { padding: 20px; background: #f9f9f9; margin: 20px 0; border-radius: 8px; }
            .stats { display: flex; justify-content: space-around; margin: 20px 0; }
            .stat { background: white; padding: 15px; border-radius: 5px; text-align: center; }
            .stat-number { font-size: 24px; font-weight: bold; color: ${statusColor}; }
            .stat-label { color: #888; font-size: 12px; }
            .footer { color: #888; font-size: 12px; text-align: center; margin-top: 30px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>${statusText}</h1>
              <p>Voting has been finalized</p>
            </div>

            <div class="content">
              <p>Hello ${voterName},</p>
              
              <p>The voting for the request <strong>"${requestTitle}"</strong> has been completed.</p>

              <h3>Voting Results:</h3>
              <div class="stats">
                <div class="stat">
                  <div class="stat-number">${approvalPercentage}%</div>
                  <div class="stat-label">Approval Rate</div>
                </div>
                <div class="stat">
                  <div class="stat-number">${votesReceived}</div>
                  <div class="stat-label">Votes Received</div>
                </div>
                <div class="stat">
                  <div class="stat-number">${totalVoters}</div>
                  <div class="stat-label">Total Voters</div>
                </div>
              </div>

              <h3>Final Decision:</h3>
              <p style="font-size: 18px; color: ${statusColor}; font-weight: bold;">
                ${isApproved ? '✅ REQUEST APPROVED' : '❌ REQUEST REJECTED'}
              </p>

              <p>
                ${isApproved
                  ? 'Congratulations! The request has reached the 60% weighted approval threshold and will now proceed to disbursement.'
                  : 'The request did not reach the 60% weighted approval threshold and has been rejected.'}
              </p>

              ${isApproved
                ? `
              <h3>Next Steps:</h3>
              <ul>
                <li>The fund administrator will verify the beneficiary information</li>
                <li>Funds will be disbursed according to the request details</li>
                <li>You'll receive a confirmation once the disbursement is complete</li>
              </ul>
              `
                : ''}
            </div>

            <div class="footer">
              <p>This is an automated message. Please do not reply to this email.</p>
              <p>&copy; ${new Date().getFullYear()} ClarityChain - Transparent Charity Funding</p>
            </div>
          </div>
        </body>
      </html>
    `;

    const textContent = `
Voting Finalized - ${statusText}

Hello ${voterName},

The voting for "${requestTitle}" has been completed.

Results:
- Approval Rate: ${approvalPercentage}%
- Votes Received: ${votesReceived} / ${totalVoters}
- Final Decision: ${isApproved ? 'APPROVED' : 'REJECTED'}

${
  isApproved
    ? 'The request has been approved and will proceed to disbursement.'
    : 'The request did not reach the approval threshold and has been rejected.'
}

Thank you for your participation!
    `.trim();

    return this.sendEmail({
      to: voterEmail,
      subject: `Voting Complete: ${requestTitle} - ${statusText}`,
      html: htmlContent,
      text: textContent,
    });
  }

  /**
   * Send reminder email for pending votes
   */
  async sendVotingReminder(options) {
    const { voterEmail, voterName, requestTitle, requestAmount, hoursRemaining, votingLink } = options;

    const htmlContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%); color: white; padding: 30px; border-radius: 8px; text-align: center; }
            .content { padding: 20px; background: #f9f9f9; margin: 20px 0; border-radius: 8px; }
            .warning { background: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; margin: 20px 0; }
            .button { display: inline-block; padding: 12px 30px; background: #f5576c; color: white; text-decoration: none; border-radius: 5px; margin: 20px 0; }
            .footer { color: #888; font-size: 12px; text-align: center; margin-top: 30px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>⏰ Voting Reminder</h1>
              <p>Don't miss your chance to vote!</p>
            </div>

            <div class="content">
              <p>Hello ${voterName},</p>
              
              <p>This is a friendly reminder that you still have <strong>${hoursRemaining} hours</strong> left to vote on:</p>

              <h3>"${requestTitle}" - $${requestAmount}</h3>

              <div class="warning">
                <strong>⚠️ Time Running Out!</strong>
                <p>If you don't cast your vote before the deadline, it will be counted as not voting, which may affect the final decision.</p>
              </div>

              <center>
                <a href="${votingLink}" class="button">Cast Your Vote Now →</a>
              </center>

              <p>Your weighted vote is important and helps ensure fair and transparent fund allocation.</p>
            </div>

            <div class="footer">
              <p>This is an automated message. Please do not reply to this email.</p>
              <p>&copy; ${new Date().getFullYear()} ClarityChain</p>
            </div>
          </div>
        </body>
      </html>
    `;

    const textContent = `
⏰ Voting Reminder

Hello ${voterName},

You have ${hoursRemaining} hours left to vote on:
"${requestTitle}" - $${requestAmount}

Vote here: ${votingLink}

Your vote matters!
    `.trim();

    return this.sendEmail({
      to: voterEmail,
      subject: `⏰ Reminder: Vote on "${requestTitle}" - ${hoursRemaining} hours left`,
      html: htmlContent,
      text: textContent,
    });
  }

  /**
   * Core email sending method
   */
  async sendEmail(options) {
    const { to, subject, html, text } = options;

    try {
      if (this.transporter.type === 'resend') {
        // Using Resend API
        return await this.sendViaResend({ to, subject, html, text });
      } else if (this.transporter.type === 'sendgrid') {
        // Using SendGrid
        return await this.sendViaSendGrid({ to, subject, html, text });
      } else {
        // Using SMTP
        const info = await this.transporter.sendMail({
          from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
          to,
          subject,
          text,
          html,
        });

        logger.info('Email sent', { to, subject, messageId: info.messageId });
        return { success: true, messageId: info.messageId };
      }
    } catch (error) {
      logger.error('Email sending failed', { to, subject, error: error.message });
      throw error;
    }
  }

  /**
   * Send email via Resend API
   */
  async sendViaResend(options) {
    const { to, subject, html, text } = options;

    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.transporter.apiKey}`,
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM || 'noreply@claritychain.io',
        to,
        subject,
        html,
        text,
      }),
    });

    if (!response.ok) {
      throw new Error(`Resend API error: ${response.statusText}`);
    }

    const data = await response.json();
    logger.info('Email sent via Resend', { to, subject, messageId: data.id });

    return { success: true, messageId: data.id };
  }

  /**
   * Send email via SendGrid
   */
  async sendViaSendGrid(options) {
    const { to, subject, html, text } = options;

    const response = await fetch('https://api.sendgrid.com/v3/mail/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.transporter.apiKey}`,
      },
      body: JSON.stringify({
        personalizations: [
          {
            to: [{ email: to }],
            subject,
          },
        ],
        from: {
          email: process.env.EMAIL_FROM || 'noreply@claritychain.io',
        },
        content: [
          {
            type: 'text/html',
            value: html,
          },
          {
            type: 'text/plain',
            value: text,
          },
        ],
      }),
    });

    if (!response.ok) {
      throw new Error(`SendGrid API error: ${response.statusText}`);
    }

    logger.info('Email sent via SendGrid', { to, subject });

    return { success: true };
  }
}

module.exports = new EmailService();
