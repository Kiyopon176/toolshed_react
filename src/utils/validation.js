// Validation rules shared by the auth and project forms.
// Errors are translation keys (see i18n/translations/*.js) — the UI translates them.

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const PASSWORD_RULES = [
  { id: 'length', test: (p) => p.length >= 8, error: 'validation.pwLength', label: 'auth.pwRuleLength' },
  { id: 'number', test: (p) => /\d/.test(p), error: 'validation.pwNumber', label: 'auth.pwRuleNumber' },
  { id: 'special', test: (p) => /[^A-Za-z0-9]/.test(p), error: 'validation.pwSpecial', label: 'auth.pwRuleSpecial' },
];

export function validateSignup(v) {
  const e = {};
  if (!v.name.trim()) e.name = 'validation.nameRequired';
  else if (v.name.trim().length < 2) e.name = 'validation.nameShort';
  if (!v.email.trim()) e.email = 'validation.emailRequired';
  else if (!EMAIL_RE.test(v.email.trim())) e.email = 'validation.emailInvalid';
  if (!v.password) e.password = 'validation.passwordRequired';
  else {
    const failed = PASSWORD_RULES.find((r) => !r.test(v.password));
    if (failed) e.password = failed.error;
  }
  if (!v.confirm) e.confirm = 'validation.confirmRequired';
  else if (v.confirm !== v.password) e.confirm = 'validation.confirmMismatch';
  return e;
}

export function validateLogin(v) {
  const e = {};
  if (!v.email.trim()) e.email = 'validation.emailRequired';
  else if (!EMAIL_RE.test(v.email.trim())) e.email = 'validation.emailInvalid';
  if (!v.password) e.password = 'validation.passwordEnter';
  return e;
}

export function validateProject(v) {
  const e = {};
  const title = v.title.trim();
  if (!title) e.title = 'validation.titleRequired';
  else if (title.length < 3) e.title = 'validation.titleShort';
  else if (title.length > 60) e.title = 'validation.titleLong';
  if (v.description.length > 500) e.description = 'validation.descriptionLong';
  if (!v.type) e.type = 'validation.typeRequired';
  if (!v.status) e.status = 'validation.statusRequired';
  if (!v.startDate) e.startDate = 'validation.startRequired';
  if (!v.endDate) e.endDate = 'validation.endRequired';
  else if (v.startDate && v.endDate < v.startDate) e.endDate = 'validation.endBeforeStart';
  const budget = Number(v.budget);
  if (v.budget === '' || Number.isNaN(budget)) e.budget = 'validation.budgetRequired';
  else if (budget <= 0) e.budget = 'validation.budgetPositive';
  else if (budget > 100000) e.budget = 'validation.budgetTooLarge';
  return e;
}

export function validateTool(v) {
  const e = {};
  const name = v.name.trim();
  if (!name) e.name = 'validation.toolNameRequired';
  else if (name.length < 3 || name.length > 60) e.name = 'validation.toolNameLength';
  if (!v.brand.trim()) e.brand = 'validation.brandRequired';
  else if (v.brand.trim().length > 30) e.brand = 'validation.brandLong';
  const desc = v.description.trim();
  if (desc.length < 10) e.description = 'validation.descriptionShort';
  else if (desc.length > 600) e.description = 'validation.descriptionLong600';
  const price = Number(v.pricePerDay);
  if (v.pricePerDay === '' || Number.isNaN(price) || price <= 0) e.pricePerDay = 'validation.pricePositive';
  else if (price > 500) e.pricePerDay = 'validation.priceTooHigh';
  const deposit = Number(v.deposit);
  if (v.deposit === '' || Number.isNaN(deposit) || deposit < 0) e.deposit = 'validation.depositInvalid';
  else if (deposit > 5000) e.deposit = 'validation.depositTooHigh';
  const minDays = Number(v.minRentalDays);
  if (!Number.isInteger(minDays) || minDays < 1 || minDays > 14) e.minRentalDays = 'validation.minDaysRange';
  const weight = Number(v.weightKg);
  if (v.weightKg === '' || Number.isNaN(weight) || weight <= 0 || weight > 200) e.weightKg = 'validation.weightRange';
  return e;
}
