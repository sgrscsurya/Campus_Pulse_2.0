# Razorpay Payment Integration Setup Guide for Campus Pulse

This comprehensive guide will help you integrate Razorpay payment gateway for paid events in the Campus Pulse event management system.

## Overview

Razorpay integration enables:
- Paid event registrations
- Secure payment processing
- Payment verification
- Refund management
- Transaction history

## Prerequisites

- Razorpay Account (https://razorpay.com/)
- Python 3.8+
- Node.js 14+ (for frontend)

## Step 1: Razorpay Account Setup

### 1.1 Create Razorpay Account

1. Visit https://razorpay.com/
2. Click "Sign Up" and complete registration
3. Verify your email and mobile number
4. Complete KYC (for production)

### 1.2 Get API Keys

1. Log in to Razorpay Dashboard
2. Go to Settings → API Keys
3. Generate Test/Live API Keys
4. Copy:
   - **Key ID** (starts with `rzp_test_` or `rzp_live_`)
   - **Key Secret**

## Step 2: Backend Setup

### 2.1 Install Razorpay SDK

```bash
cd /app/backend
pip install razorpay
pip freeze > requirements.txt
```

### 2.2 Environment Variables

Add to `/app/backend/.env`:

```env
# Razorpay Configuration
RAZORPAY_KEY_ID=rzp_test_your_key_id
RAZORPAY_KEY_SECRET=your_key_secret
RAZORPAY_WEBHOOK_SECRET=your_webhook_secret
```

### 2.3 Create Payment Service

Create `/app/backend/payment_service.py`:

```python
import os
import razorpay
import hmac
import hashlib
from datetime import datetime, timezone

class PaymentService:
    def __init__(self):
        self.client = razorpay.Client(
            auth=(os.environ['RAZORPAY_KEY_ID'], os.environ['RAZORPAY_KEY_SECRET'])
        )
        self.webhook_secret = os.environ.get('RAZORPAY_WEBHOOK_SECRET', '')
    
    def create_order(self, amount, currency='INR', receipt=None, notes=None):
        """
        Create a Razorpay order
        Amount should be in paise (multiply by 100)
        """
        try:
            order_data = {
                'amount': int(amount * 100),  # Convert to paise
                'currency': currency,
                'receipt': receipt or f'order_{datetime.now().timestamp()}',
                'notes': notes or {}
            }
            order = self.client.order.create(data=order_data)
            return order
        except Exception as e:
            print(f"Order creation failed: {e}")
            return None
    
    def verify_payment_signature(self, razorpay_order_id, razorpay_payment_id, razorpay_signature):
        """
        Verify payment signature for security
        """
        try:
            params_dict = {
                'razorpay_order_id': razorpay_order_id,
                'razorpay_payment_id': razorpay_payment_id,
                'razorpay_signature': razorpay_signature
            }
            self.client.utility.verify_payment_signature(params_dict)
            return True
        except razorpay.errors.SignatureVerificationError:
            return False
    
    def get_payment_details(self, payment_id):
        """
        Fetch payment details
        """
        try:
            return self.client.payment.fetch(payment_id)
        except Exception as e:
            print(f"Failed to fetch payment: {e}")
            return None
    
    def refund_payment(self, payment_id, amount=None):
        """
        Refund a payment (full or partial)
        """
        try:
            refund_data = {}
            if amount:
                refund_data['amount'] = int(amount * 100)
            
            return self.client.payment.refund(payment_id, refund_data)
        except Exception as e:
            print(f"Refund failed: {e}")
            return None
    
    def verify_webhook_signature(self, webhook_body, webhook_signature):
        """
        Verify webhook signature
        """
        try:
            expected_signature = hmac.new(
                self.webhook_secret.encode('utf-8'),
                webhook_body.encode('utf-8'),
                hashlib.sha256
            ).hexdigest()
            
            return hmac.compare_digest(expected_signature, webhook_signature)
        except Exception as e:
            print(f"Webhook verification failed: {e}")
            return False

payment_service = PaymentService()
```

### 2.4 Update Database Models

Add to `server.py`:

```python
class EventCreate(EventBase):
    is_paid: bool = False
    ticket_price: float = 0.0

class Event(EventBase):
    # ... existing fields ...
    is_paid: bool = False
    ticket_price: float = 0.0

class PaymentOrder(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    event_id: str
    user_id: str
    razorpay_order_id: str
    amount: float
    currency: str
    status: str  # created, paid, failed
    created_at: datetime

class PaymentVerification(BaseModel):
    razorpay_order_id: str
    razorpay_payment_id: str
    razorpay_signature: str
    event_id: str
```

### 2.5 Add Payment Endpoints

Add to `server.py`:

```python
from payment_service import payment_service

@api_router.post("/payments/create-order")
async def create_payment_order(event_id: str, current_user: User = Depends(get_current_user)):
    # Get event details
    event = await db.events.find_one({"id": event_id})
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    
    if not event.get('is_paid', False):
        raise HTTPException(status_code=400, detail="This is a free event")
    
    # Check if already registered
    existing = await db.registrations.find_one({"event_id": event_id, "user_id": current_user.id})
    if existing:
        raise HTTPException(status_code=400, detail="Already registered")
    
    # Create Razorpay order
    order = payment_service.create_order(
        amount=event['ticket_price'],
        receipt=f"event_{event_id}_user_{current_user.id}",
        notes={
            'event_id': event_id,
            'event_title': event['title'],
            'user_id': current_user.id,
            'user_name': current_user.name
        }
    )
    
    if not order:
        raise HTTPException(status_code=500, detail="Failed to create payment order")
    
    # Save order to database
    payment_order = {
        "id": str(uuid.uuid4()),
        "event_id": event_id,
        "user_id": current_user.id,
        "razorpay_order_id": order['id'],
        "amount": event['ticket_price'],
        "currency": order['currency'],
        "status": "created",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.payment_orders.insert_one(payment_order)
    
    return {
        "order_id": order['id'],
        "amount": order['amount'],
        "currency": order['currency'],
        "key_id": os.environ['RAZORPAY_KEY_ID']
    }

@api_router.post("/payments/verify")
async def verify_payment(verification: PaymentVerification, current_user: User = Depends(get_current_user)):
    # Verify signature
    is_valid = payment_service.verify_payment_signature(
        verification.razorpay_order_id,
        verification.razorpay_payment_id,
        verification.razorpay_signature
    )
    
    if not is_valid:
        raise HTTPException(status_code=400, detail="Invalid payment signature")
    
    # Update payment order status
    await db.payment_orders.update_one(
        {"razorpay_order_id": verification.razorpay_order_id},
        {"$set": {"status": "paid", "razorpay_payment_id": verification.razorpay_payment_id}}
    )
    
    # Create registration
    event = await db.events.find_one({"id": verification.event_id})
    registration_id = str(uuid.uuid4())
    qr_data = f"{registration_id}:{current_user.id}:{verification.event_id}"
    qr_code = generate_qr_code(qr_data)
    
    registration = {
        "id": registration_id,
        "event_id": verification.event_id,
        "user_id": current_user.id,
        "user_name": current_user.name,
        "user_email": current_user.email,
        "qr_code": qr_code,
        "registered_at": datetime.now(timezone.utc).isoformat(),
        "checked_in": False,
        "payment_id": verification.razorpay_payment_id
    }
    
    await db.registrations.insert_one(registration)
    await db.events.update_one({"id": verification.event_id}, {"$inc": {"registered_count": 1}})
    
    return {"message": "Payment verified and registration complete", "registration_id": registration_id}

@api_router.post("/payments/webhook")
async def payment_webhook(request: Request):
    # Get webhook data
    body = await request.body()
    signature = request.headers.get('X-Razorpay-Signature', '')
    
    # Verify webhook signature
    if not payment_service.verify_webhook_signature(body.decode('utf-8'), signature):
        raise HTTPException(status_code=400, detail="Invalid webhook signature")
    
    # Process webhook event
    data = await request.json()
    event_type = data.get('event')
    
    if event_type == 'payment.captured':
        # Payment successful
        payment = data['payload']['payment']['entity']
        # Handle successful payment
    elif event_type == 'payment.failed':
        # Payment failed
        payment = data['payload']['payment']['entity']
        # Handle failed payment
    
    return {"status": "ok"}
```

## Step 3: Frontend Setup

### 3.1 Add Razorpay Script

Update `/app/frontend/public/index.html`:

```html
<!DOCTYPE html>
<html lang="en">
  <head>
    <!-- ... existing meta tags ... -->
    <script src="https://checkout.razorpay.com/v1/checkout.js"></script>
  </head>
  <body>
    <!-- ... -->
  </body>
</html>
```

### 3.2 Create Payment Component

Create `/app/frontend/src/components/PaymentButton.js`:

```javascript
import React, { useState } from 'react';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const PaymentButton = ({ event, user, onSuccess }) => {
  const [loading, setLoading] = useState(false);

  const handlePayment = async () => {
    setLoading(true);

    try {
      // Create order
      const orderRes = await axios.post(
        `${API}/payments/create-order`,
        { event_id: event.id },
        { headers: { Authorization: `Bearer ${localStorage.getItem('campus-pulse-token')}` } }
      );

      const { order_id, amount, currency, key_id } = orderRes.data;

      // Razorpay options
      const options = {
        key: key_id,
        amount: amount,
        currency: currency,
        name: 'Campus Pulse',
        description: event.title,
        order_id: order_id,
        handler: async function (response) {
          try {
            // Verify payment
            await axios.post(
              `${API}/payments/verify`,
              {
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                event_id: event.id
              },
              { headers: { Authorization: `Bearer ${localStorage.getItem('campus-pulse-token')}` } }
            );

            toast.success('Payment successful! Registration complete.');
            if (onSuccess) onSuccess();
          } catch (error) {
            toast.error('Payment verification failed');
          }
        },
        prefill: {
          name: user.name,
          email: user.email
        },
        theme: {
          color: '#8b5cf6'
        }
      };

      const razorpay = new window.Razorpay(options);
      razorpay.open();
    } catch (error) {
      toast.error('Failed to initiate payment');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button
      onClick={handlePayment}
      disabled={loading}
      className="w-full"
    >
      {loading ? 'Processing...' : `Pay ₹${event.ticket_price} & Register`}
    </Button>
  );
};

export default PaymentButton;
```

### 3.3 Update Event Details Page

In `EventDetailsPage.js`, replace the register button for paid events:

```javascript
import PaymentButton from '@/components/PaymentButton';

// In the component:
{event.is_paid ? (
  <PaymentButton
    event={event}
    user={user}
    onSuccess={() => fetchEventDetails()}
  />
) : (
  <Button onClick={handleRegister} disabled={isRegistered}>
    {isRegistered ? 'Already Registered' : 'Register Now'}
  </Button>
)}
```

## Step 4: Testing

### 4.1 Test Mode

Use Razorpay test credentials:
- Test cards: https://razorpay.com/docs/payments/payments/test-card-upi-details/
- Test Card: `4111 1111 1111 1111`
- CVV: Any 3 digits
- Expiry: Any future date

### 4.2 Test Payment Flow

1. Create a paid event with ticket price
2. Try to register for the event
3. Complete payment using test card
4. Verify registration is created after successful payment

## Step 5: Production Deployment

### 5.1 Switch to Live Keys

1. Complete KYC on Razorpay
2. Get live API keys
3. Update environment variables with live keys

### 5.2 Setup Webhooks

1. Go to Razorpay Dashboard → Webhooks
2. Add webhook URL: `https://your-domain.com/api/payments/webhook`
3. Select events: `payment.captured`, `payment.failed`
4. Copy webhook secret and add to `.env`

### 5.3 Security Checklist

- ✅ Never expose secret key in frontend
- ✅ Always verify payment signature on backend
- ✅ Implement webhook verification
- ✅ Use HTTPS in production
- ✅ Implement rate limiting on payment endpoints
- ✅ Log all payment transactions
- ✅ Set up monitoring and alerts

## Troubleshooting

### Common Issues

1. **Payment fails immediately**: Check API credentials
2. **Signature verification fails**: Ensure correct order_id and payment_id
3. **Webhook not received**: Check webhook URL and firewall settings
4. **Amount mismatch**: Remember to multiply by 100 for paise

## Advanced Features

### Refund Management

```python
@api_router.post("/payments/refund/{registration_id}")
async def refund_registration(registration_id: str, admin: User = Depends(get_admin_user)):
    registration = await db.registrations.find_one({"id": registration_id})
    if not registration or not registration.get('payment_id'):
        raise HTTPException(status_code=404, detail="Registration or payment not found")
    
    # Issue refund
    refund = payment_service.refund_payment(registration['payment_id'])
    
    if refund:
        # Delete registration
        await db.registrations.delete_one({"id": registration_id})
        await db.events.update_one(
            {"id": registration['event_id']},
            {"$inc": {"registered_count": -1}}
        )
        return {"message": "Refund processed successfully", "refund_id": refund['id']}
    
    raise HTTPException(status_code=500, detail="Refund failed")
```

## Resources

- [Razorpay Documentation](https://razorpay.com/docs/)
- [Razorpay Python SDK](https://github.com/razorpay/razorpay-python)
- [Razorpay Test Cards](https://razorpay.com/docs/payments/payments/test-card-upi-details/)
- [Webhook Documentation](https://razorpay.com/docs/webhooks/)

## Support

For Razorpay-specific issues:
- Email: support@razorpay.com
- Documentation: https://razorpay.com/docs/
- Status Page: https://status.razorpay.com/

For integration issues, contact the Campus Pulse development team.