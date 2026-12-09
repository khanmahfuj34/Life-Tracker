import {
  ConflictResolutionStrategy,
  LanguagePreference,
  SyncEntityType,
  SyncOperationStatus,
  SyncOperationType,
  ThemePreference,
  UserStatus,
} from '../enums';

export interface ApiFieldError {
  field: string;
  message: string;
}

export interface ApiSuccessResponse<T, M = null> {
  success: true;
  message: string;
  data: T;
  meta: M;
}

export interface ApiErrorResponse {
  success: false;
  message: string;
  errors: ApiFieldError[];
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface UserPreferences {
  currency: 'BDT';
  timezone: string;
  language: LanguagePreference;
  theme: ThemePreference;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  emailVerifiedAt?: string | null;
  preferences: UserPreferences;
  status: UserStatus;
  createdAt: string;
  updatedAt: string;
}

export interface AuthSessionResponse {
  accessToken: string;
  refreshToken?: string;
  expiresInSeconds: number;
  user: UserProfile;
}

export interface HealthCheckResponse {
  status: 'ok' | 'degraded';
  api: 'ok';
  service: string;
  version: string;
  environment: string;
  uptimeSeconds: number;
  timestamp: string;
  database: {
    status: 'connected' | 'disconnected' | 'connecting' | 'disconnecting';
  };
}

export interface SyncOperationPayload {
  clientMutationId: string;
  entityType: SyncEntityType;
  operation: SyncOperationType;
  entityId?: string;
  expectedVersion?: number;
  payload: Record<string, unknown>;
  createdAt: string;
}

export interface SyncPushRequest {
  deviceId: string;
  operations: SyncOperationPayload[];
}

export interface SyncConflict {
  clientMutationId: string;
  entityType: SyncEntityType;
  entityId: string;
  expectedVersion: number;
  serverVersion: number;
  serverData: Record<string, unknown>;
  clientData: Record<string, unknown>;
  recommendedStrategy?: ConflictResolutionStrategy;
}

export interface SyncOperationResult {
  clientMutationId: string;
  status: SyncOperationStatus;
  entityId?: string;
  serverVersion?: number;
  reason?: string;
}

export interface SyncPushResponse {
  processed: number;
  rejected: number;
  conflicts: SyncConflict[];
  results: SyncOperationResult[];
  serverCursor: string;
}
