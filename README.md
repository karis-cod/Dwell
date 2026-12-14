# Dwell

**Pay safely. Get your key. Then the lister gets paid.**

Dwell is a student-first rental web app for around Obafemi Awolowo University (OAU), also open to non-students. It targets agent scams: the renter's payment is held until they have seen the place and released it.

> Built for Builders Jam Hackathon by DBK builders.

## The problem

In a survey of 80 OAU students, about 60% said they paid exorbitant agent fees and later discovered they had been deceived. Rooms are advertised across WhatsApp groups, and people often pay before seeing them.

## How it works

1. A lister uploads ID and an owner letter, and the Dwell team reviews them.
2. A renter browses approved places (list or map), chats with the lister (text, files, voice notes) and requests a room. The lister can send a price offer; the renter accepts it and books at that price.
3. The lister accepts, and the renter pays. The money is marked as held.
4. The renter inspects, gets the key and releases the money, or reports a problem.
5. The lister accepts it. Admins settle disputes.

Chats are kept on Dwell: contact details, off-platform payment and meeting talk before payment are blocked and logged, and admins can review chats, including voice notes and files.

## Status: hackathon prototype

Payments use Novac in test/sandbox mode. Payouts and refunds are only recorded, never sent to a bank.

Coming next: live video tours, roommate finder, reviews, premium listings and editing listings.

## Run it

    cd dwell
    cp .env.example .env    # fill in the two Supabase values
    npm install
    npm run dev
    npm run build           # must pass before every push

React, TypeScript, Vite, Tailwind, Leaflet and Supabase. Hosted on Netlify. Database setup: [dwell-supabase/SETUP.md](dwell-supabase/SETUP.md).
