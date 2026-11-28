import { CategoryRow } from '../types/api.ts';
import { D1Database } from '../types/env.ts';

export class CategoryRepository {
  constructor(private readonly db: D1Database) {}

  async listPublicCategories(): Promise<(CategoryRow & { product_count?: number })[]> {
    const res = await this.db
      .prepare(
        `SELECT c.id, c.name, c.slug, c.description, c.image_url, c.is_active, c.sort_order,
                c.created_at, c.updated_at,
                (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id AND p.is_available = 1) AS product_count
         FROM categories c
         WHERE c.is_active = 1
         ORDER BY c.sort_order ASC, c.name ASC`
      )
      .all<CategoryRow & { product_count?: number }>();
    return res.results;
  }

  async listAdminCategories(): Promise<(CategoryRow & { product_count?: number })[]> {
    const res = await this.db
      .prepare(
        `SELECT c.id, c.name, c.slug, c.description, c.image_url, c.is_active, c.sort_order,
                c.created_at, c.updated_at,
                (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id) AS product_count
         FROM categories c
         ORDER BY c.sort_order ASC, c.name ASC`
      )
      .all<CategoryRow & { product_count?: number }>();
    return res.results;
  }

  async findById(id: string): Promise<CategoryRow | null> {
    return this.db
      .prepare(
        `SELECT id, name, slug, description, image_url, is_active, sort_order, created_at, updated_at
         FROM categories WHERE id = ? LIMIT 1`
      )
      .bind(id)
      .first<CategoryRow>();
  }

  async countProductsInCategory(categoryId: string): Promise<number> {
    const row = await this.db
      .prepare('SELECT COUNT(*) as total FROM products WHERE category_id = ?')
      .bind(categoryId)
      .first<{ total: number }>();
    return Number(row?.total ?? 0);
  }

  async createCategory(params: {
    id: string;
    name: string;
    slug: string;
    description: string;
    image_url: string;
    is_active: number;
    sort_order: number;
  }): Promise<void> {
    await this.db
      .prepare(
        `INSERT INTO categories (id, name, slug, description, image_url, is_active, sort_order)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        params.id,
        params.name,
        params.slug,
        params.description,
        params.image_url,
        params.is_active,
        params.sort_order
      )
      .run();
  }

  async updateCategory(
    id: string,
    params: {
      name: string;
      slug: string;
      description: string;
      image_url: string;
      is_active: number;
      sort_order: number;
    }
  ): Promise<void> {
    await this.db
      .prepare(
        `UPDATE categories
         SET name = ?, slug = ?, description = ?, image_url = ?, is_active = ?, sort_order = ?,
             updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
         WHERE id = ?`
      )
      .bind(
        params.name,
        params.slug,
        params.description,
        params.image_url,
        params.is_active,
        params.sort_order,
        id
      )
      .run();
  }

  async deleteCategory(id: string): Promise<void> {
    await this.db.prepare('DELETE FROM categories WHERE id = ?').bind(id).run();
  }
}
