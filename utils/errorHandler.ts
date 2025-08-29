export const handleError = (error: any, setError: (message: string) => void) => {
    const message = error.message || "An unexpected error occurred.";
    setError(message);
    console.error(message);
  };