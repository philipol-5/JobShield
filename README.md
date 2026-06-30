# JobShield

JobShield is a React + Vite web app that helps job seekers review job descriptions for suspicious signals and potential scam indicators.

## Features

- Paste a job description and scan it for red flags
- Detect suspicious patterns such as:
  - free email addresses
  - messaging app-only contact methods
  - urgent or pushy language
  - upfront payment requests
  - unrealistic salary promises
  - vague company and role details
- View a simple risk summary and detailed findings
- Responsive UI for desktop and mobile screens

## Tech Stack

- React
- Vite
- CSS
- JavaScript

## Getting Started

1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the development server:
   ```bash
   npm run dev
   ```
4. Open the local URL shown in the terminal

## Available Scripts

- `npm run dev` — start the development server
- `npm run build` — build the project for production
- `npm run preview` — preview the production build locally
- `npm run lint` — run ESLint checks

## Project Structure

```bash
src/
  App.jsx         # Main app component and scanning logic
  App.css         # Main styling for the app
  main.jsx        # React entry point
```

## Notes

This project is intended as a simple educational tool for spotting common scam signs in job postings. It does not replace professional legal, HR, or fraud-checking advice.
