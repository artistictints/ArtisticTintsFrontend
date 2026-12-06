import { filterCategories } from './catalogSearch.js';

export const categoryPages = [
  {
    slug: 'original-artworks',
    label: 'Original Artworks',
    categoryName: 'Original Art',
  },
  {
    slug: 'keychains',
    label: 'Keychains',
    categoryName: 'Keychains',
  },
  {
    slug: 'bookmarks',
    label: 'Bookmarks',
    categoryName: 'Bookmarks',
  },
  {
    slug: 'fridge-magnets',
    label: 'Fridge magnets',
    categoryName: 'Fridge magnets',
  },
  {
    slug: 'coasters',
    label: 'Coasters',
    categoryName: 'Coasters',
  },
  {
    slug: 'lippan-art',
    label: 'Lippan art',
    categoryName: 'Lippan art',
  },
];

const searchEntries = categoryPages.flatMap((page) => [
  page.label,
  page.categoryName,
].map((name, index) => ({
  id: `${page.slug}-${index}`,
  name,
  page,
})));

export function categoryPageHref(page) {
  return `/categories/${page.slug}`;
}

export function findCategoryPage(query) {
  return filterCategories(searchEntries, query)[0]?.page || null;
}
