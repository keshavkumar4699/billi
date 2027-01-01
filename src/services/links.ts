import { Linking } from 'react-native';

/**
 * The two pages Apple wants linked wherever a subscription is sold: here, and on the store page.
 * Fill them in before the first store upload. While they are empty the app shows nothing.
 */
export const TERMS: string = '';
export const PRIVACY: string = '';

/** Opens a page in the phone's browser. */
export const visit = (page: string) => void Linking.openURL(page);
