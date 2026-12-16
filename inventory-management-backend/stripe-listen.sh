#!/usr/bin/env bash
# Forwards Stripe test events to the local backend.
# Keep it running while testing payments. Usage: ./stripe-listen.sh [port]
PORT="${1:-5151}"

exec stripe listen \
  --events checkout.session.completed,checkout.session.expired,customer.subscription.created,customer.subscription.updated,customer.subscription.deleted \
  --forward-to "http://localhost:${PORT}/api/webhooks/stripe"