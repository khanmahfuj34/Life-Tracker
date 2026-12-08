import {
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model, Types } from 'mongoose';
import { CategoryType } from '../shared';
import { parseObjectId } from '../common/utils/object-id.util';
import { CreateCategoryDto, UpdateCategoryDto } from './dto/category.dto';
import { Category, CategoryDocument } from './schemas/category.schema';
import { SYSTEM_DEFAULT_CATEGORIES } from './seeds/default-categories.seed';

export interface CategoryResponse {
  id: string;
  userId: string | null;
  name: string;
  type: CategoryType;
  parentId: string | null;
  icon: string;
  color: string;
  isDefault: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

@Injectable()
export class CategoriesService implements OnModuleInit {
  private readonly logger = new Logger(CategoriesService.name);

  constructor(
    @InjectModel(Category.name) private readonly categoryModel: Model<CategoryDocument>,
  ) {}

  async onModuleInit(): Promise<void> {
    try {
      await this.seedSystemDefaults();
    } catch (error) {
      this.logger.warn(
        `Skipping default category seed on init: ${error instanceof Error ? error.message : 'unknown error'}`,
      );
    }
  }

  async seedSystemDefaults(): Promise<void> {
    for (const seed of SYSTEM_DEFAULT_CATEGORIES) {
      await this.categoryModel.updateOne(
        { userId: null, name: seed.name, type: seed.type, isDefault: true },
        {
          $setOnInsert: {
            userId: null,
            name: seed.name,
            type: seed.type,
            icon: seed.icon,
            color: seed.color,
            isDefault: true,
            isActive: true,
          },
        },
        { upsert: true },
      );
    }
  }

  async list(
    userId: string,
    type?: CategoryType,
    includeInactive = false,
  ): Promise<CategoryResponse[]> {
    const uid = parseObjectId(userId, 'userId');
    const filter: FilterQuery<CategoryDocument> = {
      $or: [{ userId: null, isDefault: true }, { userId: uid }],
    };

    if (type) {
      filter.type = type;
    }
    if (!includeInactive) {
      filter.isActive = true;
    }

    const docs = await this.categoryModel.find(filter).sort({ isDefault: -1, name: 1 }).exec();
    return docs.map((doc) => this.toResponse(doc));
  }

  async create(userId: string, dto: CreateCategoryDto): Promise<CategoryResponse> {
    const uid = parseObjectId(userId, 'userId');
    const trimmedName = dto.name.trim();

    const duplicate = await this.categoryModel
      .findOne({
        $or: [{ userId: null }, { userId: uid }],
        name: { $regex: new RegExp(`^${trimmedName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') },
        type: dto.type,
      })
      .exec();

    if (duplicate) {
      throw new ConflictException(`Category "${trimmedName}" already exists for ${dto.type}`);
    }

    let parentObjectId: Types.ObjectId | null = null;
    if (dto.parentId) {
      parentObjectId = parseObjectId(dto.parentId, 'parentId');
      const parent = await this.findAccessibleCategory(parentObjectId, uid);
      if (parent.type !== dto.type) {
        throw new ForbiddenException('Subcategory type must match parent category type');
      }
    }

    const created = await this.categoryModel.create({
      userId: uid,
      name: trimmedName,
      type: dto.type,
      parentId: parentObjectId,
      icon: dto.icon?.trim() || 'tag',
      color: dto.color?.trim() || '#64748b',
      isDefault: false,
      isActive: true,
    });

    return this.toResponse(created);
  }

  async update(
    userId: string,
    categoryId: string,
    dto: UpdateCategoryDto,
  ): Promise<CategoryResponse> {
    const uid = parseObjectId(userId, 'userId');
    const cid = parseObjectId(categoryId, 'categoryId');

    const category = await this.categoryModel.findById(cid).exec();
    if (!category) {
      throw new NotFoundException('Category not found');
    }
    if (category.isDefault || !category.userId) {
      throw new ForbiddenException('System default categories cannot be modified');
    }
    if (!category.userId.equals(uid)) {
      throw new NotFoundException('Category not found');
    }

    if (dto.name !== undefined) category.name = dto.name.trim();
    if (dto.icon !== undefined) category.icon = dto.icon.trim();
    if (dto.color !== undefined) category.color = dto.color.trim();
    if (dto.isActive !== undefined) category.isActive = dto.isActive;

    await category.save();
    return this.toResponse(category);
  }

  async deactivate(userId: string, categoryId: string): Promise<CategoryResponse> {
    return this.update(userId, categoryId, { isActive: false });
  }

  async findAccessibleCategory(
    categoryId: Types.ObjectId,
    userId: Types.ObjectId,
  ): Promise<CategoryDocument> {
    const category = await this.categoryModel
      .findOne({
        _id: categoryId,
        $or: [{ userId: null, isDefault: true }, { userId }],
      })
      .exec();

    if (!category) {
      throw new NotFoundException('Category not found');
    }
    return category;
  }

  toResponse(doc: CategoryDocument): CategoryResponse {
    return {
      id: doc._id.toString(),
      userId: doc.userId ? doc.userId.toString() : null,
      name: doc.name,
      type: doc.type,
      parentId: doc.parentId ? doc.parentId.toString() : null,
      icon: doc.icon ?? 'tag',
      color: doc.color ?? '#64748b',
      isDefault: doc.isDefault,
      isActive: doc.isActive,
      createdAt: doc.createdAt.toISOString(),
      updatedAt: doc.updatedAt.toISOString(),
    };
  }
}
