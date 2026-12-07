
export function paginationWindow(itemCount: number, pageSize: number, requestedPage: number) {
  const pageCount = Math.max(1, Math.ceil(itemCount / pageSize));
  const page = Number.isInteger(requestedPage) ? Math.max(1, Math.min(requestedPage, pageCount)) : 1;
  return { page, pageCount, start: (page - 1) * pageSize, end: Math.min(page * pageSize, itemCount) };
}
