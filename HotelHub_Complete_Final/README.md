# HotelHub Complete Responsive Website

Includes customer table booking, guest count, date/time, opening hours, advance booking limit, smart capacity matching, conflict checking, booking ID, customer lookup, owner Google login, hotel settings, tables, reservation calendar/statuses, waiter live calls, kitchen display and super-admin hotel approve/block.

## Firebase setup
Enable Google Authentication and Realtime Database in project `hotel-a9b15`. Publish `firebase-rules.json`. Add your UID as `/admins/YOUR_UID = true` for admin access.

## Deploy
Upload all files to GitHub Pages or another HTTPS host. Do not use `file://`.

## Production warning
For simultaneous public bookings and real payments, move atomic reservation locking and payment verification to a trusted backend/Cloud Function. The client-only package is functional but should not be treated as a payment-grade backend.
