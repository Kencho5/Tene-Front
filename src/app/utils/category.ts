import { ComboboxItems } from '@core/interfaces/combobox.interface';
import { CategoryTreeNode } from '@core/interfaces/categories.interface';

export function flattenCategoryTree(
  nodes: CategoryTreeNode[],
  depth: number = 0,
): ComboboxItems[] {
  let result: ComboboxItems[] = [];

  nodes.forEach((node) => {
    result.push({
      label: node.name,
      value: `${depth}:${node.id}`,
    });

    if (node.children && node.children.length > 0) {
      result = result.concat(flattenCategoryTree(node.children, depth + 1));
    }
  });

  return result;
}

export interface CategoryMatch {
  node: CategoryTreeNode;
  parent: CategoryTreeNode | null;
}

export function findCategoryBySlug(tree: CategoryTreeNode[], slug: string): CategoryMatch | null {
  for (const parent of tree) {
    if (parent.slug === slug) return { node: parent, parent: null };
    const child = parent.children.find((c) => c.slug === slug);
    if (child) return { node: child, parent };
  }
  return null;
}

export function findCategoryById(tree: CategoryTreeNode[], id: string): CategoryTreeNode | null {
  for (const parent of tree) {
    if ('' + parent.id === id) return parent;
    const child = parent.children.find((c) => '' + c.id === id);
    if (child) return child;
  }
  return null;
}

export function resolveCategoryRoute(
  tree: CategoryTreeNode[],
  parentId: string | null | undefined,
  childIds: string | null | undefined,
): { slug: string; childIds: string | null } | null {
  const ids = childIds ? childIds.split(',').filter(Boolean) : [];
  if (ids.length === 1) {
    const child = findCategoryById(tree, ids[0]);
    return child ? { slug: child.slug, childIds: null } : null;
  }
  const parent = parentId
    ? findCategoryById(tree, parentId)
    : ids.length
      ? (tree.find((p) => p.children.some((c) => '' + c.id === ids[0])) ?? null)
      : null;
  return parent ? { slug: parent.slug, childIds: ids.length ? ids.join(',') : null } : null;
}

export function addNoneOption(
  categories: ComboboxItems[],
  noneLabel: string = 'არცერთი (მთავარი კატეგორია)',
): ComboboxItems[] {
  return [{ label: noneLabel, value: 'null' }, ...categories];
}
