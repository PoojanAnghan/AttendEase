/**
 * Helper to generate pagination metadata and skip/limit values
 * @param {Object} query - Express request query object
 * @param {Number} defaultLimit - Default number of records per page
 * @returns {Object} { skip, limit, page }
 */
exports.getPaginationParams = (query, defaultLimit = 50) => {
  const page = parseInt(query.page, 10) || 1;
  const limit = parseInt(query.limit, 10) || defaultLimit;
  const skip = (page - 1) * limit;

  return { skip, limit, page };
};

/**
 * Helper to generate standardized paginated response metadata
 * @param {Number} total - Total number of records
 * @param {Number} page - Current page number
 * @param {Number} limit - Records per page
 * @returns {Object} pagination metadata
 */
exports.getPaginationMetadata = (total, page, limit) => {
  return {
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
    hasNextPage: page * limit < total,
    hasPrevPage: page > 1,
  };
};
