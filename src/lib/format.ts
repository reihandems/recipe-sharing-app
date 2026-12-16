export function formatCount(value: number | null | undefined) {
  const count = value ?? 0;
  if (count < 1000) return String(count);
  const thousands = count / 1000;
  const digits = thousands >= 10 ? 0 : 1;
  return `${thousands.toFixed(digits).replace(/\.0$/, '')}k`;
}

export function formatReviews(value: number | null | undefined) {
  const count = value ?? 0;
  return `${formatCount(count)} ${count === 1 ? 'Review' : 'Reviews'}`;
}

export function formatDate(value: string | null | undefined) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function totalMinutes(prepTime: number | null, cookTime: number | null) {
  const total = (prepTime ?? 0) + (cookTime ?? 0);
  return total > 0 ? total : null;
}

export function prepTimeLabel(recipe: {
  prep_time: number | null;
  cook_time: number | null;
}) {
  const total = totalMinutes(recipe.prep_time, recipe.cook_time);
  if (!total) return null;
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  if (hours && minutes) return `${hours}h ${minutes}m`;
  if (hours) return `${hours} Hour${hours > 1 ? 's' : ''}`;
  return `${minutes} Minutes`;
}

/** Create screen stores ingredients as "Name (quantity)". */
export function parseIngredient(raw: string) {
  const match = raw.match(/^(.*?)\s*\(([^()]*)\)\s*$/);
  if (match) {
    return { name: match[1].trim(), qty: match[2].trim() };
  }
  return { name: raw.trim(), qty: '' };
}

export function recipeCategories(category: string | null | undefined) {
  if (!category) return [];
  return category
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}
