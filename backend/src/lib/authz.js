class NotFoundError extends Error {
  constructor(message = 'Not found') {
    super(message);
    this.status = 404;
    this.code = 'NOT_FOUND';
  }
}

// Throws 404 (never 403) so callers can't learn that someone else's record exists.
function assertOwner(record, userId, field = 'userId') {
  if (!record || !userId || record[field] !== userId) throw new NotFoundError();
  return record;
}

module.exports = { assertOwner, NotFoundError };
