// Display helpers shared by the UI. Plain CommonJS so Node unit tests can load them too.
const pad = (n) => String(n).padStart(2, '0');

// MM/DD/YYYY, HH:mm in the browser's local time; N/A when the date is missing or invalid.
const formatDateTime = (date) => {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return 'N/A';
  const day = `${pad(date.getMonth() + 1)}/${pad(date.getDate())}/${date.getFullYear()}`;
  return `${day}, ${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

const fullName = ({ firstName, lastName }) =>
  [firstName, lastName].filter(Boolean).join(' ');

module.exports = { formatDateTime, fullName };
