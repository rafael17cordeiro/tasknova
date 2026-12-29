// Returns the most useful error message to show to the user
export const getErrorMessage = (error, fallback) => {
  // The server did not respond (down or no network)
  if (!error.response) {
    return "Could not reach the server. Check your connection.";
  }
  // Validation errors (400): the server explains the reason
  if (error.response.status === 400 && error.response.data?.message) {
    return error.response.data.message;
  }
  return fallback;
};
