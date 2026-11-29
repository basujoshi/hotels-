# HotelHub Complete Website

This package is a responsive multi-hotel restaurant website foundation using Firebase Realtime Database.

## Main customer features
- Hotel discovery and search
- Nearby sorting with browser geolocation
- Hotel profile, image, rating, address and directions
- Menu categories and item cards
- Cart
- Dine-in / takeaway / delivery order capture
- Table availability search
- Guest count, date and time
- Table capacity matching
- Booking duration and opening hours
- Booking ID and booking lookup by mobile

## Owner features
- Google login
- Automatic hotel record per owner
- Hotel profile
- Address, phone, coordinates, cover image, rating
- Opening/closing time
- Menu & Items management
- Item name/category/price/MRP/GST/preparation time/type/availability/photo/description
- Tables and capacity
- Booking management/status
- Order management/status
- Staff records
- Booking settings

## Staff pages
- waiter.html — live waiter call desk
- kitchen.html — live kitchen order display

## Admin
- admin.html — admin hotel approval/blocking
- Set `/admins/YOUR_FIREBASE_UID` to `true` in Realtime Database manually for your first administrator.

## Firebase
The supplied Firebase web config is in firebase.js.
Enable Google Authentication and Realtime Database.
Paste firebase-rules.json into Realtime Database Rules.

## GitHub Pages
Upload all files in the same repository folder. Enable GitHub Pages and open the HTTPS Pages URL.

## Important security/production boundary
A browser-only Firebase website cannot safely calculate trusted payment totals or guarantee an atomic reservation under every concurrent request. For real commercial use, add a trusted backend/Cloud Function for payment verification, atomic reservation locking, server-side totals, rate limiting, and audit logs. The UI/data structure here is ready for that integration.
