import { CategoryRepository } from '../repositories/category.repository.ts';
import { generateId } from '../utils/crypto.ts';
import { conflict, notFound } from '../utils/errors.ts';
import { validateCreateCategoryBody } from '../validators/product.validator.ts';
import { AuditService } from './audit.service.ts';

export class CategoryService {
  constructor(
    private readonly categoryRepo: CategoryRepository,
    private readonly audit?: AuditService
  ) {}

  async listPublicCategories() {
    const rows = await this.categoryRepo.listPublicCategories();
    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      slug: row.slug,
      description: row.description,
      imageUrl: row.image_url,
      sortOrder: row.sort_order,
      productCount: Number(row.product_count ?? 0),
    }));
  }

  async listAdminCategories() {
    const rows = await this.categoryRepo.listAdminCategories();
    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      slug: row.slug,
      description: row.description,
      imageUrl: row.image_url,
      isActive: row.is_active === 1,
      sortOrder: row.sort_order,
      productCount: Number(row.product_count ?? 0),
      createdAt: row.created_at,
    }));
  }

  async createAdminCategory(body: unknown, adminId: string | null = null) {
    const input = validateCreateCategoryBody(body);
    const id = generateId();
    try {
      await this.categoryRepo.createCategory({
        id,
        ...input,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('UNIQUE')) {
        throw conflict('A category with this slug already exists', 'DUPLICATE_SLUG');
      }
      throw err;
    }

    await this.audit?.log({
      adminId,
      actionType: 'CATEGORY_CREATED',
      resourceType: 'category',
      resourceId: id,
      metadata: { name: input.name, slug: input.slug },
    });

    return {
      id,
      name: input.name,
      slug: input.slug,
      description: input.description,
      imageUrl: input.image_url,
      isActive: input.is_active === 1,
      sortOrder: input.sort_order,
    };
  }

  async updateAdminCategory(id: string, body: unknown, adminId: string | null = null) {
    const existing = await this.categoryRepo.findById(id);
    if (!existing) {
      throw notFound('Category not found', 'CATEGORY_NOT_FOUND');
    }
    const input = validateCreateCategoryBody(body);
    try {
      await this.categoryRepo.updateCategory(id, input);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('UNIQUE')) {
        throw conflict('Another category with this slug already exists', 'DUPLICATE_SLUG');
      }
      throw err;
    }

    await this.audit?.log({
      adminId,
      actionType: 'CATEGORY_UPDATED',
      resourceType: 'category',
      resourceId: id,
      metadata: { name: input.name, slug: input.slug },
    });

    return {
      id,
      name: input.name,
      slug: input.slug,
      description: input.description,
      imageUrl: input.image_url,
      isActive: input.is_active === 1,
      sortOrder: input.sort_order,
    };
  }

  async deleteAdminCategory(id: string, adminId: string | null = null) {
    const existing = await this.categoryRepo.findById(id);
    if (!existing) {
      throw notFound('Category not found', 'CATEGORY_NOT_FOUND');
    }

    const productCount = await this.categoryRepo.countProductsInCategory(id);
    if (productCount > 0) {
      throw conflict(
        `Cannot delete "${existing.name}" while ${productCount} product(s) belong to it. Reassign those cakes to another category first.`,
        'CATEGORY_HAS_PRODUCTS'
      );
    }

    await this.categoryRepo.deleteCategory(id);
    await this.audit?.log({
      adminId,
      actionType: 'CATEGORY_DELETED',
      resourceType: 'category',
      resourceId: id,
      metadata: { name: existing.name },
    });

    return { deleted: true, id };
  }
}
