export function handleError(error: any) {
  console.error(error);
  return {
    message: "Internal server error"
  };
}