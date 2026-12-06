export const productSortOptions = [
  { value: 'featured', label: 'Featured' },
  { value: 'newest', label: 'Newest' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'popularity', label: 'Popularity' },
];

export default function ProductSortSelect({ value, onChange }) {
  return (
    <div className="catalog-sort">
      <label htmlFor="catalog-sort-select">Sort by</label>
      <select id="catalog-sort-select" value={value} onChange={(event) => onChange(event.target.value)}>
        {productSortOptions.map((option) => (
          <option key={option.value} value={option.value}>{option.label}</option>
        ))}
      </select>
    </div>
  );
}
