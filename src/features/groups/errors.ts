type Operation = 'create' | 'join' | 'load';
type ApiError = { message: string; code: string };

export function householdError(operation: Operation, status: number, error: ApiError | null) {
  const message = error?.message ?? '';
  if (status === 401 || /jwt expired|sign in required/i.test(message)) {
    return new Error('Your session expired. Log in again.');
  }
  if (status === 403) return new Error('You don’t have permission to do that.');
  if (status === 429) return new Error('Too many attempts. Wait a moment and try again.');
  if (error?.code === 'PGRST202' || error?.code === 'PGRST205') {
    return new Error('Households aren’t set up on the server yet. Contact the app administrator.');
  }
  if (/invalid invite code/i.test(message)) return new Error('That invite code is invalid. Check it and try again.');
  if (/already a member/i.test(message)) return new Error('You already belong to this household.');

  // A lost response can mean a successful insert. Retrying creation could create a second household.
  if (operation === 'create') {
    if (status >= 400 && status < 500 && status !== 408) {
      return new Error('Couldn’t create this household. Check the name and try again.');
    }
    return new Error('Couldn’t confirm creation. Check Home before trying again.');
  }
  if (status === 0 || /fetch|network|timeout/i.test(message)) {
    return new Error('Check your connection and try again.');
  }
  return new Error(operation === 'join'
    ? 'Couldn’t join this household. Try again.'
    : 'Couldn’t load households. Please try again.');
}
