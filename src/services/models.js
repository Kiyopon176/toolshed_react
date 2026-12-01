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

// Enum values. Human-readable labels live in the i18n dictionaries
// (i18n/translations/*.js → enums.*) and are rendered with `tEnum(group, value)`.

export const CATEGORIES = [
  { value: 'drills', icon: '🔩' },
  { value: 'saws', icon: '🪚' },
  { value: 'sanders', icon: '🧽' },
  { value: 'garden', icon: '🌿' },
  { value: 'ladders', icon: '🪜' },
  { value: 'cleaning', icon: '🧹' },
  { value: 'painting', icon: '🎨' },
  { value: 'measuring', icon: '📏' },
  { value: 'automotive', icon: '🚗' },
  { value: 'plumbing', icon: '🚰' },
];

export const DISTRICTS = ['Almaly', 'Bostandyk', 'Medeu', 'Auezov', 'Zhetysu', 'Nauryzbay'];
export const CONDITIONS = ['new', 'excellent', 'good', 'fair'];
export const POWER_SOURCES = ['corded', 'battery', 'gas', 'manual'];
export const PRICE_TIERS = ['budget', 'standard', 'premium'];
export const SORT_OPTIONS = ['createdAt-desc', 'pricePerDay-asc', 'pricePerDay-desc', 'rating-desc', 'nameLower-asc', 'nameLower-desc'];
export const PAGE_SIZES = [6, 12, 24];
export const PROJECT_TYPES = ['renovation', 'repair', 'garden', 'build', 'cleaning'];
export const PROJECT_STATUSES = ['planned', 'in-progress', 'completed'];

export const categoryIcon = (value) => CATEGORIES.find((c) => c.value === value)?.icon ?? '🧰';
