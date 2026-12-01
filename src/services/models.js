/**
 * Data models (Firestore schemas) and shared enums for ToolShed.
 *
 * Collections:
 *   tools/{toolId}                       — primary entity, public catalog (120+ records)
 *   users/{uid}/projects/{projectId}     — secondary entity, full CRUD (private)
 *   rentals/{rentalId}                   — business entity: tool ⇄ project rental (private, userId field)
 *   toolBookings/{rentalId}              — public availability calendar (dates only, no user data)
 *   users/{uid}/favorites/{toolId}       — personalised feature (private)
 *
 * @typedef {Object} Tool
 * @property {string} id
 * @property {string} name            e.g. "Bosch Cordless Drill Driver"
 * @property {string} nameLower       lowercase name, used for sorting by name
 * @property {string} brand
 * @property {string} model
 * @property {ToolCategory} category
 * @property {string} description
 * @property {string[]} features
 * @property {number} pricePerDay     USD per day
 * @property {number} deposit         refundable deposit, USD
 * @property {'budget'|'standard'|'premium'} priceTier  derived from pricePerDay (<8 / ≤18 / >18)
 * @property {'new'|'excellent'|'good'|'fair'} condition
 * @property {'corded'|'battery'|'gas'|'manual'} powerSource
 * @property {string} district        neighbourhood where the tool is picked up
 * @property {boolean} deliveryAvailable
 * @property {number} minRentalDays
 * @property {number} weightKg
 * @property {number} rating          0–5
 * @property {number} reviewsCount
 * @property {string} ownerId         uid of the neighbour who lists the tool
 * @property {string} ownerName
 * @property {string} image           path to illustration
 * @property {number} createdAt       epoch ms
 * @property {string[]} searchTokens  lowercase word prefixes for server-side search
 *
 * @typedef {Object} Project
 * @property {string} id
 * @property {string} title           3–60 chars
 * @property {string} description
 * @property {ProjectType} type
 * @property {'planned'|'in-progress'|'completed'} status
 * @property {string} startDate       YYYY-MM-DD
 * @property {string} endDate         YYYY-MM-DD, ≥ startDate
 * @property {number} budget          USD > 0
 * @property {number} spent           USD, maintained by rental operations
 * @property {number} createdAt
 * @property {number} updatedAt
 *
 * @typedef {Object} Rental
 * @property {string} id
 * @property {string} userId
 * @property {string} toolId
 * @property {string} toolName
 * @property {string} toolCategory
 * @property {string} toolImage
 * @property {string} ownerName
 * @property {string} district
 * @property {string} projectId
 * @property {string} projectTitle
 * @property {string} startDate       YYYY-MM-DD
 * @property {string} endDate         YYYY-MM-DD (inclusive)
 * @property {number} days
 * @property {number} pricePerDay
 * @property {number} discountPct
 * @property {number} subtotal
 * @property {number} total           what is charged to the project budget
 * @property {number} deposit
 * @property {number} lateFee
 * @property {'booked'|'returned'|'cancelled'} status
 * @property {number} createdAt
 * @property {number|null} returnedAt
 *
 * @typedef {Object} ToolBooking
 * @property {string} toolId
 * @property {string} startDate
 * @property {string} endDate
 * @property {boolean} active
 *
 * @typedef {Object} Favorite
 * @property {string} toolId
 * @property {string} name
 * @property {string} category
 * @property {number} pricePerDay
 * @property {string} district
 * @property {string} image
 * @property {string} note            personal note, editable
 * @property {number} addedAt
 */

export const CATEGORIES = [
  { value: 'drills', label: 'Drills', icon: '🔩' },
  { value: 'saws', label: 'Saws', icon: '🪚' },
  { value: 'sanders', label: 'Sanders & Grinders', icon: '🧽' },
  { value: 'garden', label: 'Garden', icon: '🌿' },
  { value: 'ladders', label: 'Ladders', icon: '🪜' },
  { value: 'cleaning', label: 'Cleaning', icon: '🧹' },
  { value: 'painting', label: 'Painting', icon: '🎨' },
  { value: 'measuring', label: 'Measuring', icon: '📏' },
  { value: 'automotive', label: 'Automotive', icon: '🚗' },
  { value: 'plumbing', label: 'Plumbing', icon: '🚰' },
];

export const DISTRICTS = ['Almaly', 'Bostandyk', 'Medeu', 'Auezov', 'Zhetysu', 'Nauryzbay'];

export const CONDITIONS = [
  { value: 'new', label: 'New' },
  { value: 'excellent', label: 'Excellent' },
  { value: 'good', label: 'Good' },
  { value: 'fair', label: 'Fair' },
];

export const POWER_SOURCES = [
  { value: 'corded', label: 'Corded' },
  { value: 'battery', label: 'Battery' },
  { value: 'gas', label: 'Petrol' },
  { value: 'manual', label: 'Manual' },
];

export const PRICE_TIERS = [
  { value: 'budget', label: 'Budget (< $8/day)' },
  { value: 'standard', label: 'Standard ($8–18/day)' },
  { value: 'premium', label: 'Premium (> $18/day)' },
];

export const SORT_OPTIONS = [
  { value: 'createdAt-desc', label: 'Newest first' },
  { value: 'pricePerDay-asc', label: 'Price: low to high' },
  { value: 'pricePerDay-desc', label: 'Price: high to low' },
  { value: 'rating-desc', label: 'Top rated' },
  { value: 'nameLower-asc', label: 'Name A–Z' },
  { value: 'nameLower-desc', label: 'Name Z–A' },
];

export const PAGE_SIZES = [6, 12, 24];

export const PROJECT_TYPES = [
  { value: 'renovation', label: 'Renovation' },
  { value: 'repair', label: 'Repair' },
  { value: 'garden', label: 'Garden' },
  { value: 'build', label: 'Build / DIY' },
  { value: 'cleaning', label: 'Cleaning' },
];

export const PROJECT_STATUSES = [
  { value: 'planned', label: 'Planned' },
  { value: 'in-progress', label: 'In progress' },
  { value: 'completed', label: 'Completed' },
];

export const labelOf = (list, value) => list.find((x) => x.value === value)?.label ?? value;
export const categoryOf = (value) => CATEGORIES.find((c) => c.value === value) ?? { value, label: value, icon: '🧰' };
