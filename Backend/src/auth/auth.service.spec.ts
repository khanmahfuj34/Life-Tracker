import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { getModelToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import * as argon2 from 'argon2';
import { Types } from 'mongoose';
import { UserProfile, UserStatus, LanguagePreference, ThemePreference } from '../shared';
import { MailService } from '../common/services/mail.service';
import { UsersService } from '../users/users.service';
import { AuthService } from './auth.service';
import { RefreshToken } from './schemas/refresh-token.schema';

describe('AuthService', () => {
  let authService: AuthService;
  let usersService: jest.Mocked<UsersService>;
  let jwtService: jest.Mocked<JwtService>;
  let mailService: jest.Mocked<MailService>;
  let refreshTokenModel: {
    create: jest.Mock;
    findOne: jest.Mock;
    updateOne: jest.Mock;
    updateMany: jest.Mock;
  };

  const mockUserId = new Types.ObjectId();
  const now = new Date();

  interface MockUserDoc {
    _id: Types.ObjectId;
    name: string;
    email: string;
    passwordHash: string;
    emailVerified: boolean;
    emailVerifiedAt: Date | null;
    preferences: {
      currency: 'BDT';
      timezone: string;
      language: LanguagePreference;
      theme: ThemePreference;
    };
    status: UserStatus;
    createdAt: Date;
    updatedAt: Date;
    save: jest.Mock<Promise<void>, []>;
  }

  const buildMockUserDoc = (overrides: Partial<MockUserDoc> = {}): MockUserDoc => ({
    _id: mockUserId,
    name: 'Ahsan Rahman',
    email: 'ahsan@example.com',
    passwordHash: 'hashed-password',
    emailVerified: false,
    emailVerifiedAt: null,
    preferences: {
      currency: 'BDT' as const,
      timezone: 'Asia/Dhaka',
      language: LanguagePreference.EN,
      theme: ThemePreference.SYSTEM,
    },
    status: UserStatus.ACTIVE,
    createdAt: now,
    updatedAt: now,
    save: jest.fn<Promise<void>, []>().mockResolvedValue(undefined),
    ...overrides,
  });

  beforeEach(async () => {
    refreshTokenModel = {
      create: jest.fn().mockResolvedValue({}),
      findOne: jest.fn(),
      updateOne: jest.fn().mockReturnValue({ exec: jest.fn().mockResolvedValue({}) }),
      updateMany: jest.fn().mockResolvedValue({ modifiedCount: 1 }),
    };

    const moduleRef = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: UsersService,
          useValue: {
            findByEmail: jest.fn(),
            findById: jest.fn(),
            createUser: jest.fn(),
            toPublicUser: jest.fn(
              (user: MockUserDoc): UserProfile => ({
                id: user._id.toString(),
                name: user.name,
                email: user.email,
                emailVerified: user.emailVerified,
                emailVerifiedAt: null,
                preferences: user.preferences,
                status: user.status,
                createdAt: now.toISOString(),
                updatedAt: now.toISOString(),
              }),
            ),
          },
        },
        {
          provide: JwtService,
          useValue: {
            signAsync: jest.fn().mockResolvedValue('signed-jwt-token'),
            verifyAsync: jest.fn(),
          },
        },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((key: string) => {
              const map: Record<string, string> = {
                frontendUrl: 'http://localhost:3000',
                'jwt.accessSecret': 'test-access-secret-key-123456',
                'jwt.refreshSecret': 'test-refresh-secret-key-123456',
                'jwt.accessExpiresIn': '15m',
                'jwt.refreshExpiresIn': '30d',
              };
              return map[key];
            }),
          },
        },
        {
          provide: MailService,
          useValue: {
            sendVerificationEmail: jest.fn().mockResolvedValue(undefined),
            sendPasswordResetEmail: jest.fn().mockResolvedValue(undefined),
          },
        },
        {
          provide: getModelToken(RefreshToken.name),
          useValue: refreshTokenModel,
        },
      ],
    }).compile();

    authService = moduleRef.get(AuthService);
    usersService = moduleRef.get(UsersService);
    jwtService = moduleRef.get(JwtService);
    mailService = moduleRef.get(MailService);
  });

  it('registers a new user, hashes password with argon2id, and issues session tokens', async () => {
    usersService.findByEmail.mockResolvedValue(null);
    const createdUser = buildMockUserDoc();
    usersService.createUser.mockResolvedValue(createdUser as never);

    const result = await authService.register(
      { name: 'Ahsan Rahman', email: 'ahsan@example.com', password: 'StrongPass@123' },
      { userAgent: 'Jest', ipAddress: '127.0.0.1' },
    );

    const sendVerificationSpy = jest.spyOn(mailService, 'sendVerificationEmail');
    const createUserSpy = jest.spyOn(usersService, 'createUser');
    expect(createUserSpy).toHaveBeenCalledTimes(1);
    const createCall = createUserSpy.mock.calls[0][0];
    expect(createCall.passwordHash.startsWith('$argon2id$')).toBe(true);
    expect(sendVerificationSpy).toHaveBeenCalledTimes(1);
    expect(refreshTokenModel.create).toHaveBeenCalledTimes(1);
    expect(result.session.accessToken).toBe('signed-jwt-token');
    expect(result.session.user.email).toBe('ahsan@example.com');
  });

  it('throws ConflictException when registering an existing email', async () => {
    usersService.findByEmail.mockResolvedValue(buildMockUserDoc() as never);

    await expect(
      authService.register(
        { name: 'Ahsan', email: 'ahsan@example.com', password: 'StrongPass@123' },
        {},
      ),
    ).rejects.toThrow(ConflictException);
  });

  it('authenticates valid credentials and rejects invalid password', async () => {
    const hash = await argon2.hash('StrongPass@123', { type: argon2.argon2id });
    usersService.findByEmail.mockResolvedValue(buildMockUserDoc({ passwordHash: hash }) as never);

    const ok = await authService.login(
      { email: 'ahsan@example.com', password: 'StrongPass@123' },
      {},
    );
    expect(ok.session.accessToken).toBe('signed-jwt-token');

    await expect(
      authService.login({ email: 'ahsan@example.com', password: 'WrongPassword@1' }, {}),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('rotates refresh token and revokes the entire token family on reuse', async () => {
    const rawRefresh = 'raw-refresh-jwt';
    const tokenHash = await argon2.hash(rawRefresh, { type: argon2.argon2id });

    jwtService.verifyAsync.mockResolvedValue({
      sub: mockUserId.toString(),
      jti: 'jti-1',
      familyId: 'fam-1',
      type: 'refresh',
    });
    usersService.findById.mockResolvedValue(buildMockUserDoc() as never);

    const storedActive = {
      jti: 'jti-1',
      familyId: 'fam-1',
      userId: mockUserId,
      tokenHash,
      expiresAt: new Date(Date.now() + 60000),
      revokedAt: null as Date | null,
      replacedByJti: null as string | null,
      save: jest.fn().mockResolvedValue(undefined),
    };

    refreshTokenModel.findOne.mockReturnValueOnce({
      exec: jest.fn().mockResolvedValue(storedActive),
    });

    const rotated = await authService.refresh(rawRefresh, {});
    expect(rotated.session.accessToken).toBe('signed-jwt-token');
    expect(storedActive.revokedAt).toBeInstanceOf(Date);
    expect(storedActive.replacedByJti).toBeTruthy();

    // Now replay the already-revoked token -> family revocation must trigger
    refreshTokenModel.findOne.mockReturnValueOnce({
      exec: jest.fn().mockResolvedValue({
        ...storedActive,
        revokedAt: new Date(),
      }),
    });

    await expect(authService.refresh(rawRefresh, {})).rejects.toThrow(UnauthorizedException);
    expect(refreshTokenModel.updateMany).toHaveBeenCalledTimes(1);
    const updateArgs = refreshTokenModel.updateMany.mock.calls[0] as [
      { familyId: string; revokedAt: null },
      { $set: { revokedAt: Date } },
    ];
    expect(updateArgs[0]).toEqual({ familyId: 'fam-1', revokedAt: null });
    expect(updateArgs[1].$set.revokedAt).toBeInstanceOf(Date);
  });

  it('logs out a single session and logs out all sessions', async () => {
    jwtService.verifyAsync.mockResolvedValue({
      sub: mockUserId.toString(),
      jti: 'jti-2',
      familyId: 'fam-2',
      type: 'refresh',
    });

    await authService.logout('some-token');
    expect(refreshTokenModel.updateOne).toHaveBeenCalledWith(
      { jti: 'jti-2', revokedAt: null },
      expect.any(Object),
    );

    await authService.logoutAll(mockUserId.toString());
    expect(refreshTokenModel.updateMany).toHaveBeenCalledWith(
      { userId: mockUserId, revokedAt: null },
      expect.any(Object),
    );
  });
});
