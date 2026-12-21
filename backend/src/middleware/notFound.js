exports.notFound = (req, res) => {
  res.status(404).json({
    success: false,
    message: 'Not found',
    error: { code: 'NOT_FOUND', message: 'Not found' },
  });
};
