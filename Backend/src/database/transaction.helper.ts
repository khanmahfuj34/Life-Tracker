import { ClientSession, Connection } from 'mongoose';

/**
 * Executes an operation inside a MongoDB multi-document ACID transaction.
 * Requires a MongoDB replica set or sharded cluster.
 */
export async function runInTransaction<T>(
  connection: Connection,
  work: (session: ClientSession) => Promise<T>,
): Promise<T> {
  const session = await connection.startSession();
  try {
    let result!: T;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return result;
  } finally {
    await session.endSession();
  }
}
