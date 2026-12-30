import fs from 'fs';
import path from 'path';
import PDFDocument from 'pdfkit';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const OUTPUT_DIR = path.resolve(__dirname, '../../data');
const OUTPUT_FILE = path.join(OUTPUT_DIR, 'rideconnect-guide.pdf');

const SECTIONS = [
  {
    title: '1. About Rideconnect',
    body: 'Rideconnect ("Share Routes. Share Costs. Travel Together.") is an intelligent, community-driven full-stack MERN carpooling platform. It connects drivers and passengers travelling in similar directions across daily office/college commutes and long-distance intercity highways. Unlike basic CRUD ride boards, Rideconnect provides route-segment matching, flexible intermediate pickup and drop-off stops, transparent fuel and toll cost sharing with zero hidden platform fees, verified trusted communities, dedicated women-only rides, real-time Socket.IO messaging, Razorpay payments, and emergency SOS tools.',
  },
  {
    title: '2. Intelligent Route-Segment Matching',
    body: 'Rideconnect does not restrict matching to passengers travelling between the exact same origin and destination. Example: If a driver travels Hyderabad -> LB Nagar -> Suryapet -> Kodad -> Nandigama -> Vijayawada -> Visakhapatnam, Passenger A can book LB Nagar -> Suryapet while Passenger B books Suryapet -> Nandigama. Each passenger occupies a seat ONLY during their booked atomic road legs [segmentStartIndex, segmentEndIndex). Optimistic version locking on the Ride document prevents concurrent overlapping bookings from ever exceeding vehicle capacity. The matching engine evaluates geographic coordinates, road-route polyline proximity, directional stop ordering, departure time compatibility, detour distance, additional travel time, and overall match percentage.',
  },
  {
    title: '3. Smart Alternative Ride Suggestions',
    body: 'When an exact ride is unavailable, Rideconnect never simply shows "No rides found." Instead, it recommends real published alternative rides from nearby pickup hubs (for example, Kondapur or Hafeezpet when searching Miyapur -> Gachibowli), nearby drop-off points, alternate departure dates or times, and partially overlapping corridors with acceptable detours. Every alternative clearly explains why it fits the passenger search. Rideconnect never fabricates unavailable rides.',
  },
  {
    title: '4. Transparent Cost-Sharing Fare Formula',
    body: 'Fares on Rideconnect are strictly transparent cost-sharing contributions, never arbitrary surge prices. The platform calculates total distance, estimated fuel cost from vehicle mileage and fuel price assumptions (defaults: petrol ₹108/L, diesel ₹96/L, EV ₹1.8/km), plus highway tolls and other shared costs. The pool is divided evenly across totalSeats + 1 (including the driver) and scaled proportionally by each passenger segment distance ratio. Rideconnect charges ₹0 hidden platform fee and shows an estimated solo cab savings comparison before booking.',
  },
  {
    title: '5. Women-Only Rides & Backend Verification',
    body: 'Women-Only rides are strictly reserved for identity-verified female drivers and female passengers. Eligibility is enforced at the backend authorization layer (requireWomenEligible middleware and ride/booking controllers) rather than only frontend filters. Steps to unlock Women-Only access: (1) Open Profile, set Gender to Female, and save changes. (2) Under Private Verification Documents, upload an Identity / Women-Only Proof file (JPG, PNG, WebP, or PDF). (3) Wait for an administrator to approve verification in the Admin Console. Sensitive verification documents are stored privately and are never exposed to other users.',
  },
  {
    title: '6. Driver Verification & Private Document Vault',
    body: 'A single Rideconnect account can act as both passenger and driver. Drivers can submit Driving Licence, Vehicle Registration Certificate (RC), and Vehicle Insurance under Profile -> Private Verification Documents. All documents are saved in segregated private storage outside public static folders and are streamed strictly to the document owner or an authorized administrator via GET /api/users/:userId/documents/:docType. Once approved, a Verified Driver badge appears on published rides and public profiles.',
  },
  {
    title: '7. Emergency SOS & Safety Guidelines',
    body: 'During active trips or from the Safety Center, members can trigger an Emergency SOS alert. It captures available GPS coordinates with permission, queues alerts for up to 5 configured emergency contacts, and logs a critical safety incident for administrators. IMPORTANT DISCLAIMER: In-app SOS alerts do NOT replace official emergency services. If you are in immediate danger, always dial 112 (National Emergency) or 181 / 1091 (Women Helpline) immediately. Users can also copy shareable trip tracking details, report misconduct, and block other accounts.',
  },
  {
    title: '8. Trusted Communities & Private Invite Circles',
    body: 'Users can create and join public or private communities for IT employees, office commuters, college campuses, gated apartments, neighbourhoods, friends/family groups, and women-only circles (such as SheRides Hyderabad Circle and HITEC & Gachibowli Commuters). Private communities require a valid invite code or admin approval. Community-only rides, member lists, and chats are strictly restricted by backend authorization so non-members cannot access them.',
  },
  {
    title: '9. Transparent Reliability Score (0–100)',
    body: 'Every Rideconnect member displays a transparent Reliability Score from 0 to 100 calculated from four weighted signals: Completion Rate (30%), On-Time Punctuality (25%), Booking Fulfilment (20%), and Verified Average Community Ratings (25%), minus penalties for confirmed cancellations (-2.5 points each, max -18) and no-shows (-8 points each, max -25). Reliability tiers are Platinum (92+), Gold (84+), Trusted (72+), Building (55+), and At Risk (<55).',
  },
  {
    title: '10. Payments, Razorpay Checkout & Refunds',
    body: 'Rideconnect integrates official Razorpay Checkout (supporting both Test Mode with rzp_test_ keys and Live Mode) with server-side HMAC SHA-256 signature verification. When Razorpay keys are omitted, Rideconnect falls back cleanly to a free Demo Sandbox mode. Passengers pay from My Rides after the driver confirms their booking. In Razorpay Test Mode, enter UPI ID "success@razorpay" to simulate success or "failure@razorpay" to test failure handling. Paid bookings cancelled by the driver or passenger are marked refunded.',
  },
  {
    title: '11. Daily Commute vs Intercity Travel',
    body: 'Rideconnect organizes travel into two distinct categories: (1) Daily Commute for recurring weekday home-to-office or college routes (such as Kondapur -> Gachibowli, Miyapur -> Financial District, and LB Nagar -> Hitech City) featuring weekday schedules, fixed pickups, and monthly distance/CO2 savings stats; (2) Intercity Travel for long-distance highway corridors (Hyderabad -> Vijayawada, Visakhapatnam, Bengaluru, and Warangal) featuring multiple intermediate stops, flexible pickup/drop-off, distance-based pricing, and luggage preferences.',
  },
  {
    title: '12. Publishing a Ride & Managing Requests',
    body: 'Drivers open Offer a Ride, choose Daily Commute or Intercity, enter starting location, destination, and optional ordered intermediate stops, pick departure date/time and available seats, select a saved vehicle (or enter vehicle details), and click Preview Route Geometry & Recommended Fare. Drivers can accept or reject passenger requests, start trips (activating live Socket.IO location streaming & SOS), complete trips (updating reliability scores and CO2 stats), cancel rides, and track earnings in Payments.',
  },
  {
    title: '13. Real-Time Chat, Live Tracking & Notifications',
    body: 'Rideconnect uses Socket.IO for instant ride-room messaging, community group chats, typing indicators, live driver GPS location updates during active trips, and real-time notifications for booking requests, confirmations, cancellations, payments, verifications, and SOS incidents. Room authorization ensures only ride participants or authorized community members can read or send messages.',
  },
  {
    title: '14. Security, Privacy & Database Architecture',
    body: 'All Rideconnect data (users, vehicles, rides, bookings, communities, messages, reviews, notifications, payments, safety incidents, reports, and RAG vector knowledge chunks) is stored securely in MongoDB Atlas. Passwords are hashed using bcryptjs and excluded from API responses. Authentication uses signed JWT tokens stored client-side in browser localStorage under "rc_token". API keys, secrets, and database credentials stay strictly in environment variables (.env) and are never exposed in frontend code.',
  },
  {
    title: '15. Seeded Demo Accounts (Testing Guide)',
    body: 'All seeded demo accounts share password "Password@123": ananya@rideconnect.in (Verified Female Driver hosting Women-Only & NH-65 rides), vikram@rideconnect.in (Verified Male Driver hosting Hyderabad -> Visakhapatnam & Bengaluru rides), priya@rideconnect.in (Verified EV Women-Only Daily Commute Driver), rohan@rideconnect.in (Passenger), sneha@rideconnect.in (Verified Female Passenger with confirmed bookings ready for Women-Only & Razorpay tests), and admin@rideconnect.in (Admin Trust & Safety Console).',
  },
];

if (!fs.existsSync(OUTPUT_DIR)) {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

const doc = new PDFDocument({ margin: 50, size: 'A4', compress: false, pdfVersion: '1.4' });
const stream = fs.createWriteStream(OUTPUT_FILE);
doc.pipe(stream);

// Title Cover Header
doc.font('Helvetica-Bold').fontSize(26).fillColor('#19171c').text('Rideconnect Knowledge Manual');
doc.moveDown(0.3);
doc.font('Helvetica').fontSize(12).fillColor('#6e6e73').text('Share Routes. Share Costs. Travel Together. — Official RAG Source Document');
doc.moveDown(0.5);
doc.moveTo(50, doc.y).lineTo(545, doc.y).strokeColor('#7a40ed').lineWidth(2).stroke();
doc.moveDown(1);

for (const sec of SECTIONS) {
  if (doc.y > 680) doc.addPage();
  doc.font('Helvetica-Bold').fontSize(13).fillColor('#19171c').text(sec.title);
  doc.moveDown(0.3);
  doc.font('Helvetica').fontSize(10.5).fillColor('#303030').text(sec.body, {
    align: 'left',
    lineGap: 3.5,
  });
  doc.moveDown(1);
}

doc.font('Helvetica-Oblique').fontSize(9).fillColor('#6e6e73').text('Generated for Rideconnect Vector RAG Ingestion (MongoDB Atlas + Gemini Embeddings).', { align: 'center' });
doc.end();

stream.on('finish', () => {
  const stats = fs.statSync(OUTPUT_FILE);
  console.log(`[PDF Generator] Created ${OUTPUT_FILE} (${Math.round(stats.size / 1024)} KB, ${SECTIONS.length} sections)`);
});
