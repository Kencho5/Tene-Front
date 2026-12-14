export interface CategoryTreeNode {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  image_url?: string | null;
  children: CategoryTreeNode[];
}

export interface CategoryTreeResponse {
  categories: CategoryTreeNode[];
}
