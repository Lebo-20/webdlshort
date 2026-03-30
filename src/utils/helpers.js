/**
 * Formats seconds into MM:SS format
 * @param {number} seconds 
 */
export const formatTime = (seconds) => {
  if (!seconds || isNaN(seconds)) return "00:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
};

/**
 * Truncates text with ellipsis
 * @param {string} text 
 * @param {number} limit 
 */
export const truncateText = (text, limit = 50) => {
  if (!text) return "";
  return text.length > limit ? text.substring(0, limit) + "..." : text;
};

/**
 * Formats a number with K/M suffix (e.g., 1500 to 1.5K)
 * @param {number} num 
 */
export const formatNumber = (num) => {
  if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
  if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
  return num;
};
