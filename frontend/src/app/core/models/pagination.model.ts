export interface Pagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface PaginatedResponse<T> {
  success: boolean;
  count: number;
  pagination: Pagination;
  [key: string]: any; // To support different keys like 'students', 'teachers', etc.
}
