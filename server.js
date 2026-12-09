
// Skill Shelf: Live Query Filter System

const path = require('node:path');
const express = require('express');

const app = express();
const PORT = process.env.PORT || 3000;

const COURSES = require('./data/courses.seed.json');
const CATEGORIES = [...new Set(COURSES.map((c) => c.category))].sort();
const LEVELS = ['Beginner', 'Intermediate', 'Advanced'];
const SORTS = ['relevance', 'rating', 'newest', 'shortest'];
const DEFAULT_LIMIT = 12;
const MAX_LIMIT = 48;
const MAX_SEARCH = 100;

const SLOW = process.argv.includes('--slow');

app.disable('x-powered-by');
app.use(express.static(path.join(__dirname, 'public')));

// Precomputed search text
const TEXT = new Map(COURSES.map((c) => [c.id, {
  title: c.title.toLowerCase(),
  all: [c.title, c.summary, c.author, c.category, ...c.tags].join(' ').toLowerCase(),
}]));

function badRequest(message) {
  return Object.assign(new Error(message), { status: 400 });
}

function given(value) {
  return value !== undefined && value !== '';
}

function wholeNumber(value, fallback) {
  if (!given(value)) return fallback;
  return /^\d{1,6}$/.test(String(value)) ? Number(value) : null;
}

function searchWords(search) {
  return [...new Set(search.toLowerCase().split(/\s+/).filter(Boolean))];
}

function score(course, words) {
  const text = TEXT.get(course.id);
  return words.reduce(
    (sum, w) => sum + (text.title.includes(w) ? 2 : text.all.includes(w) ? 1 : 0),
    0
  );
}

function countByCategory(list) {
  const counts = Object.fromEntries(CATEGORIES.map((name) => [name, 0]));
  for (const course of list) counts[course.category] += 1;
  return counts;
}

// TODO 1: Read and validate query parameters
function readQuery(q) {
  const search = typeof q.search === 'string' ? q.search.trim() : '';
  if (q.search !== undefined && typeof q.search !== 'string') {
    throw badRequest('Search must be text.');
  }
  if (search.length > MAX_SEARCH) {
    throw badRequest(`Search must be ${MAX_SEARCH} characters or fewer.`);
  }

  const category = q.category || '';
  if (typeof category !== 'string') {
    throw badRequest('Category must be a comma-separated list.');
  }

  const categories = category
    ? [...new Set(category.split(',').map((c) => c.trim()).filter(Boolean))]
    : [];

  for (const name of categories) {
    if (!CATEGORIES.includes(name)) {
      throw badRequest(`Unknown category. Allowed categories: ${CATEGORIES.join(', ')}.`);
    }
  }

  const level = q.level || '';
  if (typeof level !== 'string' || (level && !LEVELS.includes(level))) {
    throw badRequest(`Level must be one of: ${LEVELS.join(', ')}.`);
  }

  const sort = q.sort || 'relevance';
  if (typeof sort !== 'string' || !SORTS.includes(sort)) {
    throw badRequest(`Sort must be one of: ${SORTS.join(', ')}.`);
  }

  const page = wholeNumber(q.page, 1);
  if (page === null || page < 1) {
    throw badRequest('Page must be a whole number starting from 1.');
  }

  const limit = wholeNumber(q.limit, DEFAULT_LIMIT);
  if (limit === null || limit < 1 || limit > MAX_LIMIT) {
    throw badRequest(`Limit must be between 1 and ${MAX_LIMIT}.`);
  }

  return {
    words: searchWords(search),
    categories,
    level,
    sort,
    page,
    limit,
  };
}

// TODO 2: Filter courses
function filterCourses(list, query) {
  return list.filter((course) => {
    const text = TEXT.get(course.id);

    const matchesWords = query.words.every((word) =>
      text.all.includes(word)
    );

    const matchesCategory =
      query.categories.length === 0 ||
      query.categories.includes(course.category);

    const matchesLevel =
      !query.level || course.level === query.level;

    return matchesWords && matchesCategory && matchesLevel;
  });
}

// Common tie-breaker: lower ID first
function compareId(a, b) {
  return String(a.id).localeCompare(String(b.id), undefined, {
    numeric: true,
  });
}

// Rating comparison: higher rating first, null ratings last,
// then more reviews.
function compareRating(a, b) {
  const ratingA = a.rating;
  const ratingB = b.rating;

  if (ratingA == null && ratingB != null) return 1;
  if (ratingA != null && ratingB == null) return -1;

  if (ratingA != null && ratingB != null && ratingA !== ratingB) {
    return ratingB - ratingA;
  }

  return (b.reviews ?? b.reviewCount ?? 0) -
    (a.reviews ?? a.reviewCount ?? 0);
}

// TODO 3a: Sort courses
function sortCourses(list, query) {
  const scores = new Map(
    list.map((course) => [
      course.id,
      score(course, query.words),
    ])
  );

  return list.toSorted((a, b) => {
    let result = 0;

    switch (query.sort) {
      case 'relevance':
        result = scores.get(b.id) - scores.get(a.id);
        if (result === 0) result = compareRating(a, b);
        break;

      case 'rating':
        result = compareRating(a, b);
        break;

      case 'newest':
        result = String(b.publishedAt).localeCompare(
          String(a.publishedAt)
        );
        break;

      case 'shortest':
        result = a.durationMinutes - b.durationMinutes;
        break;
    }

    return result || compareId(a, b);
  });
}

// TODO 3b: Pagination
function onePage(sorted, query) {
  const total = sorted.length;
  const { page, limit } = query;

  const start = (page - 1) * limit;
  const items = sorted.slice(start, start + limit);
  const totalPages = Math.ceil(total / limit);

  return {
    items,
    page,
    limit,
    total,
    totalPages,
  };
}

// API: Courses
app.get('/api/courses', async (req, res) => {
  if (SLOW) {
    await new Promise((done) =>
      setTimeout(done, 200 + Math.random() * 1300)
    );
  }

  const query = readQuery(req.query);

  const matches = filterCourses(COURSES, query);

  const counts = countByCategory(
    filterCourses(COURSES, {
      ...query,
      categories: [],
    })
  );

  res.json({
    ...onePage(sortCourses(matches, query), query),
    counts,
  });
});

// API: Categories
app.get('/api/categories', (req, res) => {
  const counts = countByCategory(COURSES);

  res.json(
    CATEGORIES.map((name) => ({
      name,
      total: counts[name],
    }))
  );
});

// Unknown API route
app.use('/api', (req, res) => {
  res.status(404).json({
    error: 'There is no API route at this address.',
  });
});

// Error handling
app.use((err, req, res, next) => {
  const status = err.status || err.statusCode || 500;

  if (status >= 500) console.error(err);

  res.status(status).json({
    error:
      status >= 500
        ? 'Something went wrong on the server.'
        : err.message,
  });
});

app.listen(PORT, () => {
  console.log(
    `Skill Shelf is running at http://localhost:${PORT}${SLOW ? ' (slow answers: on)' : ''}`
  );
});
