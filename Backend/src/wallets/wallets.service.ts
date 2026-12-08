import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model } from 'mongoose';
import { WalletType } from '../shared';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { parseMinorUnits } from '../common/utils/money.util';
import { parseObjectId } from '../common/utils/object-id.util';
import { ArchiveWalletDto, CreateWalletDto, UpdateWalletDto } from './dto/wallet.dto';
import { Wallet, WalletDocument } from './schemas/wallet.schema';

export interface WalletResponse {
  id: string;
  userId: string;
  name: string;
  type: WalletType;
  currency: 'BDT';
  openingBalanceMinor: string;
  balanceMinor: string;
  color: string;
  icon: string;
  isArchived: boolean;
  version: number;
  createdAt: string;
  updatedAt: string;
}

@Injectable()
export class WalletsService {
  constructor(
    @InjectModel(Wallet.name) private readonly walletModel: Model<WalletDocument>,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  async create(userId: string, dto: CreateWalletDto): Promise<WalletResponse> {
    const uid = parseObjectId(userId, 'userId');
    const openingMinor = dto.openingBalance ? parseMinorUnits(dto.openingBalance) : 0n;

    const created = await this.walletModel.create({
      userId: uid,
      name: dto.name.trim(),
      type: dto.type,
      currency: 'BDT',
      openingBalanceMinor: openingMinor,
      balanceMinor: openingMinor,
      color: dto.color?.trim() || '#059669',
      icon: dto.icon?.trim() || 'wallet',
      isArchived: false,
      version: 1,
    });

    await this.auditLogsService.record({
      userId: uid,
      action: 'WALLET_CREATE',
      entityType: 'WALLET',
      entityId: created._id,
      metadata: { openingBalanceMinor: openingMinor.toString(), type: dto.type },
    });

    return this.toResponse(created);
  }

  async list(
    userId: string,
    includeArchived = false,
  ): Promise<{ wallets: WalletResponse[]; totalActiveBalanceMinor: string }> {
    const uid = parseObjectId(userId, 'userId');
    const filter: FilterQuery<WalletDocument> = { userId: uid };
    if (!includeArchived) {
      filter.isArchived = false;
    }

    const docs = await this.walletModel.find(filter).sort({ isArchived: 1, createdAt: 1 }).exec();
    let totalActive = 0n;
    const wallets = docs.map((doc) => {
      if (!doc.isArchived) {
        totalActive += doc.balanceMinor;
      }
      return this.toResponse(doc);
    });

    return {
      wallets,
      totalActiveBalanceMinor: totalActive.toString(),
    };
  }

  async findById(userId: string, walletId: string): Promise<WalletResponse> {
    const uid = parseObjectId(userId, 'userId');
    const wid = parseObjectId(walletId, 'walletId');
    const wallet = await this.walletModel.findOne({ _id: wid, userId: uid }).exec();
    if (!wallet) {
      throw new NotFoundException('Wallet not found');
    }
    return this.toResponse(wallet);
  }

  async update(userId: string, walletId: string, dto: UpdateWalletDto): Promise<WalletResponse> {
    const uid = parseObjectId(userId, 'userId');
    const wid = parseObjectId(walletId, 'walletId');
    const wallet = await this.walletModel.findOne({ _id: wid, userId: uid }).exec();
    if (!wallet) {
      throw new NotFoundException('Wallet not found');
    }

    if (dto.name !== undefined) wallet.name = dto.name.trim();
    if (dto.type !== undefined) wallet.type = dto.type;
    if (dto.color !== undefined) wallet.color = dto.color.trim();
    if (dto.icon !== undefined) wallet.icon = dto.icon.trim();
    wallet.version += 1;

    await wallet.save();
    return this.toResponse(wallet);
  }

  async setArchived(
    userId: string,
    walletId: string,
    dto: ArchiveWalletDto,
  ): Promise<WalletResponse> {
    const uid = parseObjectId(userId, 'userId');
    const wid = parseObjectId(walletId, 'walletId');
    const wallet = await this.walletModel.findOne({ _id: wid, userId: uid }).exec();
    if (!wallet) {
      throw new NotFoundException('Wallet not found');
    }

    wallet.isArchived = dto.isArchived;
    wallet.version += 1;
    await wallet.save();

    await this.auditLogsService.record({
      userId: uid,
      action: dto.isArchived ? 'WALLET_ARCHIVE' : 'WALLET_UNARCHIVE',
      entityType: 'WALLET',
      entityId: wallet._id,
    });

    return this.toResponse(wallet);
  }

  toResponse(doc: WalletDocument): WalletResponse {
    return {
      id: doc._id.toString(),
      userId: doc.userId.toString(),
      name: doc.name,
      type: doc.type,
      currency: doc.currency,
      openingBalanceMinor: doc.openingBalanceMinor.toString(),
      balanceMinor: doc.balanceMinor.toString(),
      color: doc.color ?? '#059669',
      icon: doc.icon ?? 'wallet',
      isArchived: doc.isArchived,
      version: doc.version,
      createdAt: doc.createdAt.toISOString(),
      updatedAt: doc.updatedAt.toISOString(),
    };
  }
}
