import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { CategoryType } from '../shared';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { RequireVerifiedEmail } from '../common/decorators/require-verified-email.decorator';
import { ResponseMessage } from '../common/decorators/response-message.decorator';
import { CategoriesService } from './categories.service';
import { CreateCategoryDto, UpdateCategoryDto } from './dto/category.dto';

@ApiTags('Categories')
@ApiBearerAuth('access-token')
@RequireVerifiedEmail()
@Controller('categories')
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Get()
  @ResponseMessage('Categories retrieved successfully')
  @ApiQuery({ name: 'type', enum: CategoryType, required: false })
  @ApiQuery({ name: 'includeInactive', type: Boolean, required: false })
  @ApiOperation({ summary: 'List system default and user custom categories' })
  list(
    @CurrentUser('userId') userId: string,
    @Query('type') type?: CategoryType,
    @Query('includeInactive') includeInactive?: string,
  ) {
    return this.categoriesService.list(userId, type, includeInactive === 'true');
  }

  @Post()
  @ResponseMessage('Category created successfully')
  @ApiOperation({ summary: 'Create a custom category' })
  create(@CurrentUser('userId') userId: string, @Body() dto: CreateCategoryDto) {
    return this.categoriesService.create(userId, dto);
  }

  @Patch(':id')
  @ResponseMessage('Category updated successfully')
  @ApiOperation({ summary: 'Update a custom user category' })
  update(
    @CurrentUser('userId') userId: string,
    @Param('id') id: string,
    @Body() dto: UpdateCategoryDto,
  ) {
    return this.categoriesService.update(userId, id, dto);
  }

  @Delete(':id')
  @ResponseMessage('Category deactivated successfully')
  @ApiOperation({ summary: 'Deactivate a custom user category' })
  deactivate(@CurrentUser('userId') userId: string, @Param('id') id: string) {
    return this.categoriesService.deactivate(userId, id);
  }
}
