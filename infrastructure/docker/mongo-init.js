// Helper script for manual replica-set initialization when needed:
// mongosh --host localhost:27017 --file infrastructure/docker/mongo-init.js
try {
  const status = rs.status();
  print('Replica set already initialized: ' + status.set);
} catch (error) {
  print('Initializing replica set rs0...');
  rs.initiate({
    _id: 'rs0',
    members: [{ _id: 0, host: 'localhost:27017' }],
  });
}
