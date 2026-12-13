# Farmer Procurement Portal

A MERN stack app where farmers book procurement slots, get a turn number and track
their crop status, in Marathi, Hindi and English.

## Features
- Farmer, officer and admin roles
- Slot booking with capacity checks and daily token numbers
- Status workflow: Booked, Arrived, Quality checked, Weighed, Payment started, Paid
- Admin dashboard for centers, crops (MSP) and procurement schedules

## Tech
React, Node.js, Express, MongoDB, Socket.io, Tailwind CSS

## Run locally
1. Server: copy `server/.env.example` to `server/.env` and fill it in. Then run
   `npm install` and `npm run dev` inside `server`.
2. Client: copy `client/.env.example` to `client/.env`. Then run
   `npm install` and `npm run dev` inside `client`.
3. Create the admin user: run `npm run seed` inside `server`.

## My Project

🚀 **Live Demo:** 
🌐[https://my-project.onrender.com](https://farmer-procurement-portal.onrender.com)
