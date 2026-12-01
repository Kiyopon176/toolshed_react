// Validation rules shared by the auth and project forms.

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function passwordProblems(password) {
  const problems = [];
  if (password.length < 8) problems.push('at least 8 characters');
  if (!/\d/.test(password)) problems.push('one number');
  if (!/[^A-Za-z0-9]/.test(password)) problems.push('one special character');
  return problems;
}

export function validateSignup(v) {
  const e = {};
  if (!v.name.trim()) e.name = 'Enter your name.';
  else if (v.name.trim().length < 2) e.name = 'Name is too short.';
  if (!v.email.trim()) e.email = 'Enter your email.';
  else if (!EMAIL_RE.test(v.email.trim())) e.email = 'Enter a valid email, e.g. name@example.com.';
  const problems = passwordProblems(v.password);
  if (!v.password) e.password = 'Create a password.';
  else if (problems.length) e.password = `Password needs ${problems.join(', ')}.`;
  if (!v.confirm) e.confirm = 'Repeat the password.';
  else if (v.confirm !== v.password) e.confirm = 'Passwords do not match.';
  return e;
}

export function validateLogin(v) {
  const e = {};
  if (!v.email.trim()) e.email = 'Enter your email.';
  else if (!EMAIL_RE.test(v.email.trim())) e.email = 'Enter a valid email.';
  if (!v.password) e.password = 'Enter your password.';
  return e;
}

export function validateProject(v) {
  const e = {};
  const title = v.title.trim();
  if (!title) e.title = 'Give your project a title.';
  else if (title.length < 3) e.title = 'Title must be at least 3 characters.';
  else if (title.length > 60) e.title = 'Title must be at most 60 characters.';
  if (v.description.length > 500) e.description = 'Description must be at most 500 characters.';
  if (!v.type) e.type = 'Choose a type.';
  if (!v.status) e.status = 'Choose a status.';
  if (!v.startDate) e.startDate = 'Choose a start date.';
  if (!v.endDate) e.endDate = 'Choose an end date.';
  else if (v.startDate && v.endDate < v.startDate) e.endDate = 'End date must be after the start date.';
  const budget = Number(v.budget);
  if (v.budget === '' || Number.isNaN(budget)) e.budget = 'Enter a budget.';
  else if (budget <= 0) e.budget = 'Budget must be greater than 0.';
  else if (budget > 100000) e.budget = 'Budget looks too large (max $100,000).';
  return e;
}
