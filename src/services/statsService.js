// Dashboard statistics calculated from the user's real rentals and projects.
import { rentalPhase } from '../utils/rentalLogic';
import { todayISO, addDays } from '../utils/dates';

export const PERIODS = [
  { value: 'all', label: 'All time' },
  { value: '30', label: 'Last 30 days' },
  { value: '90', label: 'Last 90 days' },
];

export function filterByPeriod(rentals, period, today = todayISO()) {
  if (period === 'all') return rentals;
  const from = addDays(today, -Number(period));
  return rentals.filter((r) => r.startDate >= from || r.endDate >= from);
}

const sum = (list, fn) => list.reduce((acc, x) => acc + fn(x), 0);
const round2 = (n) => Math.round(n * 100) / 100;

export function computeDashboardStats({ rentals, projects }, today = todayISO()) {
  const charged = rentals.filter((r) => r.status !== 'cancelled');
  const phases = rentals.map((r) => ({ ...r, phase: rentalPhase(r, today) }));

  const totalSpent = round2(sum(charged, (r) => r.total + (r.lateFee || 0)));
  const totalDays = sum(charged, (r) => r.days);
  const savedByDiscounts = round2(sum(charged, (r) => r.subtotal - r.total));
  const openNow = phases.filter((r) => ['active', 'overdue'].includes(r.phase)).length;
  const overdue = phases.filter((r) => r.phase === 'overdue').length;
  const totalBudget = sum(projects, (p) => p.budget);
  const budgetUsedPct = totalBudget ? Math.round((sum(projects, (p) => p.spent || 0) / totalBudget) * 100) : 0;

  // Breakdown 1: spending per tool category
  const byCategoryMap = {};
  charged.forEach((r) => {
    byCategoryMap[r.toolCategory] = round2((byCategoryMap[r.toolCategory] || 0) + r.total + (r.lateFee || 0));
  });
  const spendingByCategory = Object.entries(byCategoryMap)
    .map(([key, value]) => ({ key, value }))
    .sort((a, b) => b.value - a.value);

  // Breakdown 2: rentals by lifecycle phase
  const byPhaseMap = {};
  phases.forEach((r) => {
    byPhaseMap[r.phase] = (byPhaseMap[r.phase] || 0) + 1;
  });
  const rentalsByPhase = Object.entries(byPhaseMap).map(([key, value]) => ({ key, value }));

  // Breakdown 3: projects by status, with budget usage
  const projectsBudget = projects
    .map((p) => ({ id: p.id, title: p.title, status: p.status, budget: p.budget, spent: p.spent || 0 }))
    .sort((a, b) => b.spent / b.budget - a.spent / a.budget);

  return {
    totalSpent,
    rentalsCount: charged.length,
    totalDays,
    avgPerRental: charged.length ? round2(totalSpent / charged.length) : 0,
    savedByDiscounts,
    openNow,
    overdue,
    budgetUsedPct,
    activeProjects: projects.filter((p) => p.status === 'in-progress').length,
    spendingByCategory,
    rentalsByPhase,
    projectsBudget,
  };
}
