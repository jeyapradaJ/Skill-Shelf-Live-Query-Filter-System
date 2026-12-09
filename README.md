# Skill Shelf – Live Query Filter System

Skill Shelf is a full-stack course finder application with 250 fictional courses. It allows users to search, filter, sort and browse courses through a responsive interface.

## Features

- Live search with debounce.
- Search across course titles, summaries, teachers and tags.
- Filter by multiple categories and course levels.
- Sort by rating, newest, shortest duration and best match.
- Pagination with page navigation.
- Loading and error states.
- Cancels outdated requests using AbortController.
- Keeps search and filter settings in the browser URL.
- Express backend API with input validation.

## Technologies Used

- HTML
- CSS
- JavaScript
- Node.js
- Express.js

## Installation and Setup

1. Clone the repository.
2. Open the project folder in the terminal.
3. Install dependencies:

   `npm install`

4. Start the application:

   `npm start`

5. Open `http://localhost:3000` in your browser.

## Testing

Run unit tests:

`npm test`

Run API checks against the running local server:

`npm run check`

For live API checks:

`node check-api.mjs https://skill-shelf-live-query-filter-system.onrender.com`

## Manual Testing

I tested live search, multiple category filters, level selection, sorting and pagination. I also tested loading indicators, cancellation of outdated requests, refreshing the page and restoring filters from a copied URL.

## What This Project Taught Me

I learned how to build a full-stack application using JavaScript, Node.js and Express. Implementing debounced search, API filtering, pagination and request cancellation was challenging but helped me understand how frontend and backend communicate. I would next improve the application with user accounts and a database.

## Project Links

- GitHub Repository: https://github.com/jeyapradaJ/Skill-Shelf-Live-Query-Filter-System
- Live Application: https://skill-shelf-live-query-filter-system.onrender.com

## Screenshots

### Main Page
![Main Page](screenshot.png)

### Course Results, Filters and Pagination
![Search and Filters](search-filter.png)
