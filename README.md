# DocEase
Doctor appointment booking (MongoDB, Express, React, Node).

## Features
- Patient: register, login, edit profile, filter doctors, book, cancel, demo payment
- Doctor: appointments, complete or cancel, earnings, fee and availability
- Admin: stats, add doctors, availability, all appointments

## Planned
- AI assistant (Gemini) for website guidance and speciality suggestions

## Run
Needs Node 20+ and MongoDB (local or Atlas).

    cd server && npm install && cp .env.example .env   # edit .env
    npm run seed     # sample doctors, password: doctor123
    npm run dev

    cd client && npm install && npm run dev            # http://localhost:5173

Admin login uses ADMIN_EMAIL and ADMIN_PASSWORD from `server/.env`.

## Deploy
Set `VITE_API_URL` to your API address (e.g. https://my-api.onrender.com) before building the client, and `CLIENT_URL` on the server.

## Note
Payment is a demo: no money moves. Sample doctor accounts are for local testing only.

