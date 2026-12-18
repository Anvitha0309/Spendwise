# SpendWise – Personal AI Finance Assistant

SpendWise is a minimalist, light-theme personal finance dashboard built with React, Vite, TypeScript, Tailwind CSS, Recharts, Firebase Authentication, Cloud Firestore, and Google Gemini (via Vercel Serverless Functions).

## Features

- **Authentication**: Landing page, Registration (with currency preference), Login, Password Reset, persistent sessions, and protected routes.
- **Profile & Financial Setup**: Configure monthly income, monthly budget limit, savings target, preferred currency, financial goals notes, and custom expense categories.
- **Income & Expense Management**: Add, edit, delete, search, and filter transactions by type, category, and date range.
- **Budgets & Savings Goals**: Monthly and category-level spending limits with warnings when approaching (80%+) or exceeding (100%+) limits, plus savings goals with progress bars.
- **Dashboard & Analytics**: KPI cards, 6-month spending trend chart, income vs. expense bar chart, category breakdown donut chart, date range filters, and personalized insight banner.
- **AI Financial Assistant (`/api/chat`)**: Verifies the signed-in user's Firebase ID token on the backend, fetches their actual Firestore financial data, and answers questions with Google Gemini.

## Setup Instructions

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure Firebase (Spark Free Plan)**:
   - Create a Firebase project at [https://console.firebase.google.com](https://console.firebase.google.com).
   - Enable **Authentication -> Sign-in method -> Email/Password**.
   - Create a **Cloud Firestore** database.
   - Copy the rules from `firestore.rules` into **Firestore Database -> Rules** and publish them.
   - Register a **Web App** in Project Settings and copy its config values.

3. **Configure Environment Variables**:
   - Copy `.env.example` to `.env`:
     ```bash
     cp .env.example .env
     ```
   - Fill in `VITE_FIREBASE_*` values and your `GEMINI_API_KEY` from [Google AI Studio](https://aistudio.google.com).

4. **Run Locally**:
   ```bash
   npm run dev
   ```

5. **Deploy to Vercel**:
   - Push the repository to GitHub and import it into Vercel.
   - Add all environment variables from `.env.example` in Vercel Project Settings -> Environment Variables.
   - Deploy.
