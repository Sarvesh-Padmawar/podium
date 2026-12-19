const IST_OFFSET_MS = 5 * 60 * 60 * 1000 + 30 * 60 * 1000;

export function getIstDateString(date) {
  const sourceDate = date === undefined
    ? new Date(Date.now())
    : (date instanceof Date ? date : new Date(date));
  const istDate = new Date(sourceDate.getTime() + IST_OFFSET_MS);

  const year = istDate.getUTCFullYear();
  const month = String(istDate.getUTCMonth() + 1).padStart(2, '0');
  const day = String(istDate.getUTCDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}
