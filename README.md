# Outlease

A marketplace for renting items from people nearby. Everyone sees only items within 10 km of them, measured from their GPS location or a city they pick. React + Vite frontend, Express + MongoDB backend, Stripe payments, Socket.io chat.

## Run it locally

You need Node.js 20 or newer, MongoDB, and test keys for Stripe.

```bash
# Backend: http://localhost:3000
cd backend
npm install
cp .env.example .env     # then fill in the values
npm run server

# Frontend: http://localhost:5173
cd frontend
npm install
cp .env.example .env
npm run dev
```

To receive Stripe events locally, run this and put the secret it prints in `STRIPE_WEBHOOK_SECRET`:

```bash
stripe listen --forward-to localhost:3000/api/booking/webhook
```

To fill the site with sample items, register an account and then run:

```bash
cd backend
npm run seed -- --owner=you@example.com   # add 22 items to your account
npm run seed -- --remove                  # remove them again
```

## Checks

```bash
cd backend && npm test        # needs Node.js 24; uses a temporary database, never .env
cd frontend && npm run lint && npm run build
```

## How a booking works

| Status | Meaning |
| --- | --- |
| `awaiting_payment` | The customer is on the Stripe page. The dates are held for 35 minutes. |
| `pending` | Paid. Waiting for the owner. |
| `confirmed` | Approved by the owner. |
| `completed` | The item came back. The deposit is refunded. |
| `cancelled` | Declined or cancelled. `refundStatus` says what happened to the money. |
| `expired` | Never paid. |

Prices are calculated only on the server, in `backend/utils/pricing.js`. The cancellation rules are in the same file:

- Before the owner approves: full refund.
- Approved, 48 hours or more before pickup: everything except the service fee.
- Approved, less than 48 hours: half the rent and the full deposit.
- Declined or cancelled by the owner, or not answered before the pickup day ends: full refund.

If Stripe refuses a refund, an alert goes to `EMAIL_USER` and the refund must be made from the Stripe dashboard.

## Deployment

1. Set every variable from `backend/.env.example` on the backend host, and `NODE_ENV=production`.
2. In Stripe, add a webhook for `https://<backend>/api/booking/webhook` with the events `checkout.session.completed`, `checkout.session.async_payment_succeeded` and `checkout.session.expired`.
3. Deploy the backend and the frontend together: the API changed for both.
4. Once, for data from before this version: `npm run migrate`, then `npm run migrate -- --apply`.

Host the backend somewhere that keeps a process running, such as Render or Railway. Render's free plan blocks the ports Gmail needs, so set `BREVO_API_KEY` there or no email will be sent. On Vercel, chat, live updates and the job that refunds unanswered requests do not work reliably.
