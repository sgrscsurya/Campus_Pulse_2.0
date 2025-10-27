# Email Notifications Setup Guide for Campus Pulse

This guide will help you set up email notifications for the Campus Pulse event management system.

## Overview

Email notifications can be triggered for:
- Event registration confirmations
- Event approval/rejection notifications for organizers
- Organizer account approval notifications
- Event reminders (24 hours before the event)
- Event updates and cancellations

## Prerequisites

- Python 3.8+
- SMTP email service (Gmail, SendGrid, AWS SES, etc.)

## Installation

### 1. Install Required Packages

```bash
cd /app/backend
pip install python-emails jinja2
pip freeze > requirements.txt
```

### 2. Environment Variables

Add the following to your `/app/backend/.env` file:

```env
# Email Configuration
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASSWORD=your-app-password
SMTP_FROM_EMAIL=Campus Pulse <noreply@campuspulse.edu>
SMTP_FROM_NAME=Campus Pulse
```

### For Gmail:
1. Enable 2-Factor Authentication on your Google Account
2. Generate an App Password: https://myaccount.google.com/apppasswords
3. Use the generated 16-character password as `SMTP_PASSWORD`

### For SendGrid:
```env
SMTP_HOST=smtp.sendgrid.net
SMTP_PORT=587
SMTP_USER=apikey
SMTP_PASSWORD=your-sendgrid-api-key
```

### For AWS SES:
```env
SMTP_HOST=email-smtp.us-east-1.amazonaws.com
SMTP_PORT=587
SMTP_USER=your-aws-smtp-username
SMTP_PASSWORD=your-aws-smtp-password
```

## Implementation

### 1. Create Email Service Module

Create `/app/backend/email_service.py`:

```python
import os
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from jinja2 import Template

class EmailService:
    def __init__(self):
        self.smtp_host = os.environ.get('SMTP_HOST')
        self.smtp_port = int(os.environ.get('SMTP_PORT', 587))
        self.smtp_user = os.environ.get('SMTP_USER')
        self.smtp_password = os.environ.get('SMTP_PASSWORD')
        self.from_email = os.environ.get('SMTP_FROM_EMAIL')
    
    def send_email(self, to_email, subject, html_content):
        msg = MIMEMultipart('alternative')
        msg['Subject'] = subject
        msg['From'] = self.from_email
        msg['To'] = to_email
        
        html_part = MIMEText(html_content, 'html')
        msg.attach(html_part)
        
        try:
            with smtplib.SMTP(self.smtp_host, self.smtp_port) as server:
                server.starttls()
                server.login(self.smtp_user, self.smtp_password)
                server.send_message(msg)
            return True
        except Exception as e:
            print(f"Email send failed: {e}")
            return False
    
    def send_registration_confirmation(self, user_email, user_name, event_title, event_date, qr_code_url):
        template = Template("""
        <!DOCTYPE html>
        <html>
        <body style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h1 style="color: #8b5cf6;">Registration Confirmed!</h1>
            <p>Hi {{ user_name }},</p>
            <p>You have successfully registered for <strong>{{ event_title }}</strong>.</p>
            <p><strong>Date:</strong> {{ event_date }}</p>
            <p>Please find your QR code ticket attached. Show this at the event entrance.</p>
            <p>See you there!</p>
            <p>Best regards,<br>Campus Pulse Team</p>
        </body>
        </html>
        """)
        
        html = template.render(
            user_name=user_name,
            event_title=event_title,
            event_date=event_date
        )
        
        return self.send_email(
            to_email=user_email,
            subject=f"Registration Confirmed: {event_title}",
            html_content=html
        )
    
    def send_organizer_approval(self, user_email, user_name, approved):
        status = "approved" if approved else "rejected"
        template = Template("""
        <!DOCTYPE html>
        <html>
        <body style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h1 style="color: {{ color }};">Account {{ status|title }}</h1>
            <p>Hi {{ user_name }},</p>
            {% if approved %}
            <p>Great news! Your Event Organizer account has been approved.</p>
            <p>You can now login and start creating amazing campus events.</p>
            {% else %}
            <p>We're sorry, but your Event Organizer account request has been rejected.</p>
            <p>Please contact admin for more information.</p>
            {% endif %}
            <p>Best regards,<br>Campus Pulse Team</p>
        </body>
        </html>
        """)
        
        html = template.render(
            user_name=user_name,
            status=status,
            approved=approved,
            color="#10b981" if approved else "#ef4444"
        )
        
        return self.send_email(
            to_email=user_email,
            subject=f"Campus Pulse Account {status.title()}",
            html_content=html
        )

# Initialize email service
email_service = EmailService()
```

### 2. Integrate with Server Routes

In your `server.py`, import and use the email service:

```python
from email_service import email_service

# After successful registration
@api_router.post("/registrations", response_model=Registration)
async def register_for_event(registration_data: RegistrationBase, current_user: User = Depends(get_current_user)):
    # ... existing registration logic ...
    
    # Send confirmation email
    email_service.send_registration_confirmation(
        user_email=current_user.email,
        user_name=current_user.name,
        event_title=event['title'],
        event_date=event['date'],
        qr_code_url=qr_code
    )
    
    return Registration(**registration)

# After organizer approval
@api_router.put("/admin/approve-organizer/{user_id}")
async def approve_organizer(user_id: str, action: ApprovalAction, admin: User = Depends(get_admin_user)):
    # ... existing approval logic ...
    
    # Send approval/rejection email
    user = await db.users.find_one({"id": user_id})
    email_service.send_organizer_approval(
        user_email=user['email'],
        user_name=user['name'],
        approved=action.approved
    )
    
    return {"message": "Organizer approval status updated"}
```

### 3. Email Templates Location

Create a `/app/backend/templates/` directory for storing HTML email templates:

```bash
mkdir -p /app/backend/templates
```

Store your templates as `.html` files and load them using Jinja2.

## Testing

### Test Email Sending

Create a test script `/app/backend/test_email.py`:

```python
from email_service import email_service

result = email_service.send_email(
    to_email="test@example.com",
    subject="Test Email",
    html_content="<h1>Test Email from Campus Pulse</h1>"
)

print("Email sent:" if result else "Email failed")
```

Run:
```bash
cd /app/backend
python test_email.py
```

## Best Practices

1. **Use Background Tasks**: For production, use Celery or FastAPI BackgroundTasks to send emails asynchronously
2. **Rate Limiting**: Implement rate limiting to avoid spamming
3. **Email Verification**: Add email verification during signup
4. **Unsubscribe Links**: Include unsubscribe options in emails
5. **Email Logs**: Log all sent emails for debugging and tracking
6. **Error Handling**: Implement retry logic for failed email sends

## Troubleshooting

### Common Issues

1. **Gmail "Less secure apps"**: Use App Passwords instead of your main password
2. **Connection timeout**: Check firewall and SMTP port settings
3. **Authentication failed**: Verify SMTP credentials
4. **Emails in spam**: Configure SPF, DKIM, and DMARC records for your domain

## Advanced Features

### Scheduled Event Reminders

Use a task scheduler like APScheduler:

```python
from apscheduler.schedulers.asyncio import AsyncIOScheduler

scheduler = AsyncIOScheduler()

@scheduler.scheduled_job('cron', hour=9)  # Run daily at 9 AM
async def send_event_reminders():
    # Find events happening in 24 hours
    tomorrow = datetime.now() + timedelta(days=1)
    events = await db.events.find({"date": tomorrow.strftime("%Y-%m-%d")}).to_list(1000)
    
    for event in events:
        registrations = await db.registrations.find({"event_id": event['id']}).to_list(1000)
        for reg in registrations:
            email_service.send_event_reminder(
                user_email=reg['user_email'],
                user_name=reg['user_name'],
                event_title=event['title'],
                event_date=event['date'],
                event_time=event['time']
            )

scheduler.start()
```

## Resources

- [Python SMTP Documentation](https://docs.python.org/3/library/smtplib.html)
- [Jinja2 Templates](https://jinja.palletsprojects.com/)
- [SendGrid Python](https://github.com/sendgrid/sendgrid-python)
- [AWS SES Python](https://boto3.amazonaws.com/v1/documentation/api/latest/reference/services/ses.html)

## Support

For issues or questions, please contact the development team or refer to the main project documentation.